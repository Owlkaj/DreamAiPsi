from __future__ import annotations

import json
import re
from dataclasses import dataclass

from llm.base import LLMRuntimeConfig
from llm.provider import LLMRouter


@dataclass
class SummaryExtraction:
    memories: list[dict[str, str]]  # [{"summary": ..., "category": ...}]
    stressors: list[str]
    thought_patterns: list[str]
    protective_factors: list[str]
    act_values: list[str]


def _extract_json_block(raw: str) -> dict | None:
    cleaned = raw.strip()
    cleaned = re.sub(r"^```(?:json)?\s*", "", cleaned)
    cleaned = re.sub(r"\s*```$", "", cleaned)
    try:
        data = json.loads(cleaned)
        return data if isinstance(data, dict) else None
    except Exception:
        match = re.search(r"\{.*\}", cleaned, re.DOTALL)
        if not match:
            return None
        try:
            data = json.loads(match.group(0))
            return data if isinstance(data, dict) else None
        except Exception:
            return None


def _heuristic_extract(user_messages: list[str]) -> SummaryExtraction:
    joined = " ".join(user_messages)
    lower = joined.lower()

    memories: list[dict[str, str]] = []
    stressors: list[str] = []
    thought_patterns: list[str] = []
    protective_factors: list[str] = []
    act_values: list[str] = []

    if re.search(r"(deadline|tugas|kerjaan|rapat|atasan|kantor|kuliah|skripsi)", lower):
        stressors.append("Beban tugas atau tenggat waktu pekerjaan/studi")
        memories.append(
            {
                "summary": "Pengguna merasakan tekanan pikiran menjelang tidur terkait tugas atau tenggat waktu.",
                "category": "stressor",
            }
        )
    if re.search(r"(keluarga|pasangan|teman|konflik|orang tua|sendirian)", lower):
        stressors.append("Dinamika relasi interpersonal atau keluarga")
        memories.append(
            {
                "summary": "Topik hubungan dengan orang terdekat menjadi salah satu beban refleksi malam.",
                "category": "context",
            }
        )
    if re.search(r"(tidur|insomnia|begadang|muter|overthinking|capek|lelah)", lower):
        thought_patterns.append("Pikiran cenderung berputar ulang saat malam menjelang tidur")
    if re.search(r"(sempurna|gagal|takut salah|kurang baik)", lower):
        thought_patterns.append("Standar tinggi atau kekhawatiran hasil belum cukup sempurna")
    if re.search(r"(titip|tulis|kopi|jalan|napas|musik|istirahat|bersyukur|lega)", lower):
        protective_factors.append("Menuliskan beban atau mengambil jeda tenang sebelum tidur")
        memories.append(
            {
                "summary": "Pengguna terbantu oleh aktivitas pelepasan beban ringan sebelum beristirahat.",
                "category": "strength",
            }
        )
    if re.search(r"(tenang|sehat|keluarga|tumbuh|belajar|istirahat)", lower):
        act_values.append("Menjaga ketenangan batin dan keseimbangan istirahat")

    if not memories and user_messages:
        snippet = user_messages[-1].strip()
        short = snippet[:140] + ("..." if len(snippet) > 140 else "")
        memories.append(
            {
                "summary": f"Refleksi malam membahas kondisi harian: {short}",
                "category": "context",
            }
        )

    return SummaryExtraction(
        memories=memories[:3],
        stressors=stressors[:3],
        thought_patterns=thought_patterns[:3],
        protective_factors=protective_factors[:3],
        act_values=act_values[:3],
    )


async def summarize_session_to_memory_and_formulation(
    *,
    user_messages: list[str],
    llm_config: LLMRuntimeConfig,
    llm_router: LLMRouter,
) -> SummaryExtraction:
    if not user_messages:
        return SummaryExtraction([], [], [], [], [])

    system_prompt = (
        "Kamu adalah Formulation & Memory Summarizer untuk DreamPsi (mengacu Case Formulation Persons 2006). "
        "Ekstrak ringkasan memori episodik NON-VERBATIM dan hipotesis pola dalam JSON valid bahasa Indonesia "
        "dengan key persis: "
        '{"memories":[{"summary":"...","category":"stressor|strength|preference|context"}],'
        '"stressors":["..."],"thought_patterns":["..."],"protective_factors":["..."],"act_values":["..."]}. '
        "Jangan memberi diagnosis klinis. Maksimal 2 item per array."
    )
    user_prompt = "Pesan pengguna pada sesi malam ini:\n" + "\n".join(
        f"- {m[:400]}" for m in user_messages[-8:]
    )

    raw = await llm_router.generate_text_or_none(
        config=llm_config,
        system_prompt=system_prompt,
        user_prompt=user_prompt,
    )
    if raw:
        parsed = _extract_json_block(raw)
        if parsed:
            valid_cats = {"stressor", "strength", "preference", "context"}
            memories = []
            for item in (parsed.get("memories") or [])[:3]:
                if isinstance(item, dict) and str(item.get("summary") or "").strip():
                    cat = str(item.get("category") or "context").strip()
                    memories.append(
                        {
                            "summary": str(item["summary"]).strip()[:300],
                            "category": cat if cat in valid_cats else "context",
                        }
                    )
            return SummaryExtraction(
                memories=memories,
                stressors=[str(x).strip()[:200] for x in (parsed.get("stressors") or []) if str(x).strip()][:3],
                thought_patterns=[str(x).strip()[:200] for x in (parsed.get("thought_patterns") or []) if str(x).strip()][:3],
                protective_factors=[str(x).strip()[:200] for x in (parsed.get("protective_factors") or []) if str(x).strip()][:3],
                act_values=[str(x).strip()[:200] for x in (parsed.get("act_values") or []) if str(x).strip()][:3],
            )

    return _heuristic_extract(user_messages)


def merge_unique_items(existing: list[str], additions: list[str], max_items: int = 12) -> tuple[list[str], bool]:
    seen = {x.strip().lower() for x in existing if x.strip()}
    merged = list(existing)
    changed = False
    for item in additions:
        cleaned = item.strip()
        if cleaned and cleaned.lower() not in seen:
            merged.append(cleaned)
            seen.add(cleaned.lower())
            changed = True
    return merged[:max_items], changed
