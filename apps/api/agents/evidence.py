from __future__ import annotations

import json
import re
from functools import lru_cache
from pathlib import Path

import httpx

from app.config import get_settings
from app.schemas import VerifiedReferenceSchema

_MODALITY_TAG_MAP: dict[str, list[str]] = {
    "rapport_warmup": [
        "cachia-2026-proactive-ai-rct",
        "sommers-flanagan-2024-relational-trust",
        "peng-2025-chatbot-self-disclosure",
        "liu-2024-compeer-proactive",
        "saluk-2026-listening-wellbeing",
        "jo-2024-ltm-self-disclosure",
        "geller-2010-therapeutic-presence",
    ],
    "low_friction_scaffolding": [
        "brown-2023-mi-generative-reflections",
        "guo-2026-hopebot-conversational",
        "mint-2023-mi-guiding-style",
        "itzchakov-2022-psychological-safety",
        "vittorio-2022-socratic-mediator",
    ],
    "socratic_discovery": [
        "held-2025-socrates2",
        "overholser-beale-2023-socratic",
        "lee-2026-psystep-proactive-cbt",
        "vittorio-2022-socratic-mediator",
    ],
    "sfbt_scaling": [
        "zak-pekala-2025-sfbt-umbrella",
        "kumar-2024-mi-complex-reflections",
    ],
    "bedtime_offload": ["scullin-2018-bedtime-writing", "harvey-2002-cognitive-insomnia"],
    "constructive_worry": ["carney-2006-constructive-worry", "harvey-2002-cognitive-insomnia"],
    "good_thing": ["seligman-2005-three-good-things", "vachon-2019-ema-compliance"],
    "wind_down": ["harvey-2002-cognitive-insomnia", "scullin-2018-bedtime-writing"],
    "mi_oars": [
        "rubak-2005-mi-meta",
        "karve-2025-mi-ai-scoping",
        "brown-2023-mi-generative-reflections",
        "mint-2023-mi-guiding-style",
    ],
    "cbt_reframe": [
        "hofmann-2012-cbt-efficacy",
        "held-2025-socrates2",
        "lee-2026-psystep-proactive-cbt",
    ],
    "act_defusion": ["atjak-2015-act-meta", "norcross-2018-psychotherapy-relationships"],
    "crisis_protocol": ["posner-2011-cssrs", "apa-2025-genai-advisory"],
    "daily_checkin": ["vachon-2019-ema-compliance", "cachia-2026-proactive-ai-rct"],
    "weekly_review": ["fortney-2017-mbc", "li-2023-ai-agents-meta"],
    "phq9": ["kroenke-2001-phq9"],
    "gad7": ["spitzer-2006-gad7"],
    "case_formulation": ["persons-2006-case-formulation"],
    "therapeutic_alliance": [
        "bordin-1979-working-alliance",
        "norcross-2018-psychotherapy-relationships",
        "saluk-2026-listening-wellbeing",
        "geller-2010-therapeutic-presence",
    ],
    "anti_sycophancy": ["moore-2025-llm-stigma", "apa-2025-genai-advisory"],
}

_PUBMED_ESEARCH_URL = "https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esearch.fcgi"
_PUBMED_ESUMMARY_URL = "https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esummary.fcgi"


class EvidenceVerifier:
    """Loads curated Golden Evidence KB and verifies live citations via NCBI PubMed E-utilities."""

    def __init__(self, kb_path: Path | None = None) -> None:
        self._kb_path = kb_path or get_settings().golden_kb_path
        raw_items = json.loads(self._kb_path.read_text(encoding="utf-8"))
        self._refs: list[VerifiedReferenceSchema] = [
            VerifiedReferenceSchema.model_validate(item) for item in raw_items
        ]
        self._by_id: dict[str, VerifiedReferenceSchema] = {r.id: r for r in self._refs}

    @property
    def count(self) -> int:
        return len(self._refs)

    def get_all(self) -> list[VerifiedReferenceSchema]:
        return list(self._refs)

    def get_by_id(self, ref_id: str) -> VerifiedReferenceSchema | None:
        return self._by_id.get(ref_id)

    def get_by_ids(self, ref_ids: list[str]) -> list[VerifiedReferenceSchema]:
        result: list[VerifiedReferenceSchema] = []
        seen: set[str] = set()
        for ref_id in ref_ids:
            if ref_id in seen:
                continue
            ref = self._by_id.get(ref_id)
            if ref is not None:
                result.append(ref)
                seen.add(ref_id)
        return result

    def get_for_modality(self, modality_tag: str, limit: int = 2) -> list[VerifiedReferenceSchema]:
        ids = _MODALITY_TAG_MAP.get(modality_tag)
        if ids:
            refs = self.get_by_ids(ids)[:limit]
            if refs:
                return refs
        # Fallback match against technique_tags in Golden KB
        matched = [r for r in self._refs if modality_tag in r.technique_tags]
        if matched:
            return matched[:limit]
        return self.get_by_ids(["norcross-2018-psychotherapy-relationships"])[:limit]

    def search_golden(self, query: str, limit: int = 10) -> list[VerifiedReferenceSchema]:
        q = query.strip().lower()
        if not q:
            return self._refs[:limit]
        tokens = [t for t in re.split(r"\s+", q) if t]
        scored: list[tuple[int, VerifiedReferenceSchema]] = []
        for ref in self._refs:
            haystack = " ".join(
                [
                    ref.id,
                    ref.citation_key,
                    ref.title,
                    ref.authors,
                    ref.journal,
                    str(ref.year),
                    ref.pmid or "",
                    ref.doi or "",
                    " ".join(ref.technique_tags),
                    ref.plain_summary_id,
                ]
            ).lower()
            score = sum(1 for tok in tokens if tok in haystack)
            if score > 0:
                scored.append((score, ref))
        scored.sort(key=lambda pair: (-pair[0], -pair[1].year))
        return [ref for _, ref in scored[:limit]]

    async def search_pubmed_live(
        self, query: str, limit: int = 5, timeout_seconds: float = 6.0
    ) -> tuple[list[VerifiedReferenceSchema], bool]:
        """Queries NCBI PubMed E-utilities directly (zero fabricated fields)."""
        q = query.strip()
        if not q:
            return [], False

        try:
            async with httpx.AsyncClient(timeout=timeout_seconds) as client:
                esearch_resp = await client.get(
                    _PUBMED_ESEARCH_URL,
                    params={
                        "db": "pubmed",
                        "term": q,
                        "retmax": str(limit),
                        "retmode": "json",
                        "tool": "dreampsi-backend",
                    },
                )
                esearch_resp.raise_for_status()
                esearch_data = esearch_resp.json()
                id_list = esearch_data.get("esearchresult", {}).get("idlist", [])
                if not id_list:
                    return [], True

                esummary_resp = await client.get(
                    _PUBMED_ESUMMARY_URL,
                    params={
                        "db": "pubmed",
                        "id": ",".join(id_list[:limit]),
                        "retmode": "json",
                        "tool": "dreampsi-backend",
                    },
                )
                esummary_resp.raise_for_status()
                summary_root = esummary_resp.json().get("result", {})
        except Exception:
            return [], False

        results: list[VerifiedReferenceSchema] = []
        for pmid in id_list[:limit]:
            entry = summary_root.get(str(pmid))
            if not isinstance(entry, dict):
                continue
            title = str(entry.get("title") or "").strip().rstrip(".")
            if not title:
                continue
            authors_raw = entry.get("authors") or []
            author_names = [a.get("name", "").strip() for a in authors_raw if isinstance(a, dict) and a.get("name")]
            authors_str = ", ".join(author_names[:6])
            if len(author_names) > 6:
                authors_str += ", et al."
            first_surname = author_names[0].split()[0] if author_names else "PubMed"
            pubdate = str(entry.get("pubdate") or "")
            year_match = re.search(r"\b(19\d{2}|20\d{2})\b", pubdate)
            year = int(year_match.group(1)) if year_match else 0
            journal = str(entry.get("fulljournalname") or entry.get("source") or "PubMed Indexed Journal")
            doi = None
            for aid in entry.get("articleids") or []:
                if isinstance(aid, dict) and aid.get("idtype") == "doi":
                    doi = str(aid.get("value") or "").strip() or None
                    break
            citation_key = (
                f"{first_surname}{' et al.' if len(author_names) > 1 else ''}, {year}"
                if year
                else f"PubMed {pmid}"
            )
            results.append(
                VerifiedReferenceSchema(
                    id=f"pubmed-{pmid}",
                    citation_key=citation_key,
                    title=title,
                    authors=authors_str or "PubMed Authors",
                    journal=journal,
                    year=year,
                    pmid=str(pmid),
                    doi=doi,
                    canonical_url=f"https://pubmed.ncbi.nlm.nih.gov/{pmid}/",
                    technique_tags=["pubmed_live"],
                    plain_summary_id=(
                        f"Artikel terindeks PubMed ({journal}, {year or 'terverifikasi'}). "
                        "Ringkasan detail dapat dibaca langsung melalui tautan resmi PubMed."
                    ),
                    limitations_id=(
                        "Diambil langsung dari NCBI PubMed E-utilities tanpa penafsiran klinis otomatis."
                    ),
                    verification_source="pubmed_live",
                )
            )
        return results, True

    async def search(
        self, query: str, include_live_pubmed: bool = True, limit: int = 8
    ) -> tuple[list[VerifiedReferenceSchema], int, int, bool]:
        golden = self.search_golden(query, limit=limit)
        golden_pmids = {r.pmid for r in golden if r.pmid}
        pubmed_results: list[VerifiedReferenceSchema] = []
        live_ok = False
        if include_live_pubmed and query.strip():
            raw_pm, live_ok = await self.search_pubmed_live(query, limit=min(5, limit))
            pubmed_results = [r for r in raw_pm if r.pmid not in golden_pmids]

        combined = golden + pubmed_results
        return combined[:limit], len(golden), len(pubmed_results), live_ok


@lru_cache(maxsize=1)
def get_evidence_verifier() -> EvidenceVerifier:
    return EvidenceVerifier()
