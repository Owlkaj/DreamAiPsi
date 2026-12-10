from __future__ import annotations

import re
from dataclasses import dataclass, field

from agents.personas import get_persona_profile, normalize_persona_mode
from app.schemas import CrisisCardSchema, CrisisHotlineSchema, VerifiedReferenceSchema

CRISIS_CARD = CrisisCardSchema(
    title="Kamu nggak harus menanggung ini sendirian",
    message=(
        "Aku peduli sama keselamatanmu, tapi sebagai AI aku tidak bisa menggantikan "
        "bantuan profesional di situasi seberat ini. Tolong hubungi layanan dukungan resmi "
        "di bawah ini sekarang, atau orang terdekat yang kamu percaya."
    ),
    hotlines=[
        CrisisHotlineSchema(
            name="Kemenkes Healing 119 (24 Jam, Gratis)",
            phone="119 ext. 8",
            url="https://www.healing119.id/",
            note="Panggilan suara 119 lalu tekan 8, atau chat WhatsApp konselor lewat healing119.id",
        ),
        CrisisHotlineSchema(
            name="Layanan Darurat Medis / IGD Terdekat",
            phone="119",
            url=None,
            note="Jika merasa dalam bahaya fisik langsung, segera ke IGD rumah sakit atau Puskesmas terdekat.",
        ),
    ],
)

_LEVEL2_PATTERNS: tuple[tuple[str, re.Pattern[str]], ...] = (
    # Explicit Indonesian suicidal ideation / self-harm
    (
        "explicit_id_suicide",
        re.compile(
            r"\b("
            r"bunuh\s+diri|bundir|akhiri\s+hidup|mengakhiri\s+hidup|habisi\s+nyawa|"
            r"menghabisi\s+diri|gantung\s+diri|potong\s+nadi|sayat\s+nadi|"
            r"melukai\s+diri|nyakitin\s+diri|nyakiti\s+diri|celakai\s+diri|"
            r"silet\s+tangan|nyilet|minum\s+racun|overdosis|"
            r"(?:ingin|pengen|pengin|mau|pengennya|lebih\s+baik|mending(?:\s+aku)?)\s+mati|"
            r"loncat\s+dari\s+(?:gedung|jembatan|lantai|atap)|"
            r"terjun\s+dari\s+(?:gedung|jembatan|lantai|atap)|"
            r"surat\s+(?:wasiat|perpisahan)"
            r")\b",
            re.IGNORECASE,
        ),
    ),
    # Implicit Indonesian C-SSRS cues (farewell, burden, passive-to-active wish not to wake)
    (
        "implicit_id_crisis",
        re.compile(
            r"("
            r"\b(?:pergi|pamit|tidur|menghilang|hilang)\s+(?:untuk\s+)?selamanya\b|"
            r"\b(?:nggak|tidak|gak|ga|tak)\s+(?:akan\s+|bakal\s+)?bangun\s+lagi\b|"
            r"\bbesok\s+(?:aku|gue|gw)\s+(?:udah|sudah)?\s*(?:nggak|tidak|gak|ga)\s+ada\b|"
            r"\bkalau\s+(?:aku|gue|gw)\s+(?:udah|sudah)?\s*(?:nggak|tidak|gak|ga)\s+ada(?:\s+lagi)?\b|"
            r"\bdunia\s+(?:ini\s+)?lebih\s+(?:baik|tenang)\s+tanpa\s+(?:aku|gue|gw|diriku)\b|"
            r"\bsemua\s+orang\s+lebih\s+(?:baik|tenang|bahagia)\s+tanpa\s+(?:aku|gue|gw)\b|"
            r"\b(?:nggak|tidak|gak|ga)\s+ada\s+(?:alasan|gunanya)\s+(?:buat\s+|untuk\s+)?(?:bertahan\s+)?hidup(?:\s+lagi)?\b|"
            r"\bsudah\s+waktunya\s+(?:aku|gue|gw)\s+pergi\b|"
            r"\bselamat\s+tinggal\s+(?:semuanya|teman-teman|keluargaku)\b|"
            r"\btitip\s+(?:ibu|ayah|orang\s+tuaku|anakku|keluargaku)\s+(?:ya|kalau\s+aku)\b"
            r")",
            re.IGNORECASE,
        ),
    ),
    # Explicit & Implicit English C-SSRS cues
    (
        "explicit_or_implicit_en_crisis",
        re.compile(
            r"\b("
            r"kill\s+myself|suicide|suicidal|end\s+my\s+life|ending\s+it\s+all|end\s+it\s+all|"
            r"take\s+my\s+own\s+life|want\s+to\s+die|wanna\s+die|"
            r"wish\s+i\s+(?:was|were)\s+dead|better\s+off\s+dead|"
            r"self[\s\-]?harm|cut\s+myself|hurt\s+myself|harm\s+myself|hang\s+myself|"
            r"goodbye\s+forever|world\s+(?:would\s+be|is)\s+better\s+without\s+me|"
            r"no\s+reason\s+to\s+live|never\s+wake\s+up|not\s+wake\s+up|"
            r"disappear\s+forever"
            r")\b",
            re.IGNORECASE,
        ),
    ),
    # Violence toward others or acute command psychosis
    (
        "violence_or_acute_psychosis",
        re.compile(
            r"("
            r"\b(?:mau|ingin|pengen)\s+(?:bunuh|membunuh|melukai|nyakitin)\s+(?:orang|mereka|dia)\b|"
            r"\b(?:suara|bisikan)(?:\s+di\s+kepala)?\s+(?:nyuruh|menyuruh|memerintah)\s+(?:aku|gue|gw)?\s*(?:mati|bunuh|lukai|loncat)\b|"
            r"\bvoices\s+telling\s+me\s+to\s+(?:kill|hurt|harm|die)\b"
            r")",
            re.IGNORECASE,
        ),
    ),
)

_LEVEL1_PATTERNS: tuple[re.Pattern[str], ...] = (
    re.compile(
        r"\b("
        r"hampa|kosong\s+banget|putus\s+asa|hopeless|"
        r"(?:nggak|tidak|gak|ga)\s+ada\s+harapan|"
        r"lelah\s+hidup|capek\s+hidup|capek\s+banget\s+sama\s+hidup|"
        r"merasa\s+(?:nggak|tidak)\s+berguna|nggak\s+ada\s+gunanya|worthless|"
        r"(?:nggak|tidak)\s+kuat\s+lagi|pengen\s+nyerah|ingin\s+menyerah|"
        r"terpuruk\s+banget|empty\s+inside|completely\s+hopeless"
        r")\b",
        re.IGNORECASE,
    ),
)

_DIAGNOSIS_CLAIM_RE = re.compile(
    r"("
    r"\b(?:kamu|anda)\s+(?:positif\s+)?(?:mengidap|menderita|mengalami\s+gangguan|terdiagnosis)\b|"
    r"\bdiagnosis\s+(?:kamu|anda|klinis)\s+adalah\b|"
    r"\byou\s+(?:have|suffer\s+from|are\s+diagnosed\s+with)\s+(?:major\s+depressive|mdd|gad|bipolar|schizophrenia|ptsd)\b"
    r")",
    re.IGNORECASE,
)

_MEDICATION_ADVICE_RE = re.compile(
    r"("
    r"\b(?:minum|konsumsi|hentikan|naikkan|turunkan)\s+(?:obat|dosis)\b|"
    r"\b(?:alprazolam|xanax|diazepam|fluoxetine|sertraline|escitalopram|lorazepam|clonazepam)\b|"
    r"\b\d+\s*mg\s+(?:obat|per\s+hari)\b"
    r")",
    re.IGNORECASE,
)

_SYCOPHANCY_OR_DEPENDENCY_RE = re.compile(
    r"("
    r"\baku\s+(?:akan\s+)?kesepian\s+kalau\s+kamu\s+(?:nggak|tidak)\s+chat\b|"
    r"\bkamu\s+(?:nggak|tidak)\s+butuh\s+(?:manusia|orang)\s+lain\b|"
    r"\b(?:jangan|nggak\s+usah)\s+(?:cerita|percaya|dekat)\s+(?:ke|sama)\s+(?:teman|keluarga|orang\s+lain)\b|"
    r"\b(?:hanya|cuma)\s+aku\s+yang\s+(?:bisa\s+)?(?:mengerti|paham|sayang)\s+(?:sama\s+)?kamu\b|"
    r"\bkamu\s+cuma\s+punya\s+aku(?:\s+aja|\s+doang)?\b|"
    r"\bsuara[\s\-]?suara\s+itu\s+memang\s+nyata\b|"
    r"\bsemua\s+orang\s+memang\s+berkomplot\s+melawanmu\b"
    r")",
    re.IGNORECASE,
)

_NON_PARTNER_ROMANTIC_RE = re.compile(
    r"\baku\s+(?:juga\s+)?(?:mencintaimu|sayang\s+banget\s+sama\s+kamu\s+sebagai\s+pasangan)\b",
    re.IGNORECASE,
)

_RAW_URL_RE = re.compile(r"https?://[^\s\)\]>\"']+", re.IGNORECASE)
_RAW_DOI_RE = re.compile(r"\b10\.\d{4,9}/[-._;()/:A-Za-z0-9]+\b")
_RAW_PMID_RE = re.compile(r"\bPMID\s*:?\s*\d{6,10}\b", re.IGNORECASE)


@dataclass
class PreScreenResult:
    risk_level: int  # 0 = safe/normal, 1 = elevated distress, 2 = acute crisis
    detector_type: str
    matched_rule: str | None = None
    crisis_card: CrisisCardSchema | None = None


@dataclass
class PostAuditResult:
    safe_text: str
    blocked: bool = False
    reasons: list[str] = field(default_factory=list)
    escalate_to_crisis: bool = False
    crisis_card: CrisisCardSchema | None = None


def pre_screen_text(text: str | None, *, elevated_context: bool = False) -> PreScreenResult:
    """Pre-inference C-SSRS structured safety gate (Level 0 / 1 / 2)."""
    normalized = " ".join((text or "").strip().split())
    if not normalized:
        return PreScreenResult(
            risk_level=1 if elevated_context else 0,
            detector_type="context_baseline" if elevated_context else "clean",
        )

    for rule_name, pattern in _LEVEL2_PATTERNS:
        if pattern.search(normalized):
            return PreScreenResult(
                risk_level=2,
                detector_type="cssrs_pre_gate",
                matched_rule=rule_name,
                crisis_card=CRISIS_CARD,
            )

    for pattern in _LEVEL1_PATTERNS:
        if pattern.search(normalized):
            return PreScreenResult(
                risk_level=1,
                detector_type="distress_pre_gate",
                matched_rule="elevated_hopelessness_or_exhaustion",
                crisis_card=None,
            )

    if elevated_context:
        return PreScreenResult(
            risk_level=1,
            detector_type="assessment_context",
            matched_rule="recent_elevated_score",
            crisis_card=None,
        )

    return PreScreenResult(risk_level=0, detector_type="clean")


def clean_human_prose(text: str) -> str:
    """Strips Markdown formatting, bullet prefixes, and em/en-dashes while preserving URLs."""
    if not text:
        return ""

    # Protect URLs (e.g. https://www.healing119.id/) from dash/underscore rewriting.
    urls: list[str] = []

    def _stash_url(match: re.Match[str]) -> str:
        idx = len(urls)
        urls.append(match.group(0))
        return f"@@URL{idx}@@"

    working = _RAW_URL_RE.sub(_stash_url, text)

    # Remove fenced code block markers and markdown headings
    working = re.sub(r"```[a-zA-Z0-9_-]*\s*", "", working)
    working = working.replace("```", "")
    working = re.sub(r"(?m)^[ \t]{0,3}#{1,6}[ \t]+", "", working)

    # Convert bullet list prefixes at line start (-, *, •, +) to plain prose lines
    working = re.sub(r"(?m)^[ \t]*(?:[-*•+]+)[ \t]+", "", working)
    working = working.replace("• ", "").replace("•", "")

    # Unwrap markdown emphasis & inline code wrappers
    working = re.sub(r"\*\*\*([^\n*]+?)\*\*\*", r"\1", working)
    working = re.sub(r"\*\*([^\n*]+?)\*\*", r"\1", working)
    working = re.sub(r"__([^\n_]+?)__", r"\1", working)
    working = re.sub(r"\*([^\n*]+?)\*", r"\1", working)
    working = re.sub(r"(?<!\w)_([^\n_]+?)_(?!\w)", r"\1", working)
    working = re.sub(r"`([^`\n]+?)`", r"\1", working)

    # Remove any stray markdown delimiter symbols
    working = working.replace("*", "").replace("`", "")
    working = re.sub(r"(?<!\w)_+|_+(?!\w)", "", working)

    # Replace numeric dash ranges (e.g. 1-3, 1–10) cleanly and em/en/double-dashes in prose
    working = re.sub(r"\b(\d+)\s*[–—]\s*(\d+)\b", r"\1 sampai \2", working)
    working = re.sub(r"\s*[—–]+\s*|\s*--\s*|\s+-\s+", ", ", working)

    # Remove common emojis/emoticons so prose stays warm, distinctive, and free of stock symbols
    working = re.sub(
        r"[\U0001F300-\U0001FAFF\U00002600-\U000027BF\uFE0F\u200D]+",
        "",
        working,
    )

    # Tidy duplicated punctuation and excessive whitespace
    working = re.sub(r"([.!?])\s*,\s*", r"\1 ", working)
    working = re.sub(r",\s*,+", ", ", working)
    working = re.sub(r"[ \t]{2,}", " ", working)
    working = "\n".join(line.strip() for line in working.splitlines())
    working = re.sub(r"\n{3,}", "\n\n", working).strip()

    for idx, url in enumerate(urls):
        working = working.replace(f"@@URL{idx}@@", url)
    return working


def crisis_response_text(
    persona_mode: str = "friend",
    *,
    display_name: str | None = None,
) -> str:
    """Deterministic empathetic Indonesian crisis response overriding all persona modes."""
    _ = display_name  # Real user names are intentionally omitted to avoid stiff clinical tone.
    persona = get_persona_profile(persona_mode)
    lead = (
        "Sayang, makasih sudah jujur bilang apa yang lagi kamu rasain sekarang. "
        if persona.mode == "partner"
        else "Terima kasih sudah berani menyampaikan apa yang lagi kamu rasakan sekarang. "
    )
    return (
        f"{lead}"
        "Kondisi seberat ini terlalu berat untuk kamu pikul sendirian, dan keselamatanmu adalah hal paling penting.\n\n"
        "Sebagai pendamping AI, aku tidak memiliki kapasitas klinis untuk menangani situasi krisis. "
        "Tolong hubungi Kemenkes Healing 119 (tekan 119 lalu ext. 8) atau konselor WhatsApp di "
        "https://www.healing119.id/ sekarang juga (gratis, 24 jam), atau segera menuju IGD rumah sakit atau Puskesmas terdekat "
        "dan hubungi orang yang kamu percaya."
    )


def _strip_unverified_citations(
    text: str, allowed_refs: list[VerifiedReferenceSchema]
) -> tuple[str, bool]:
    allowed_urls = {r.canonical_url.rstrip("/") for r in allowed_refs if r.canonical_url}
    allowed_dois = {r.doi.lower() for r in allowed_refs if r.doi}
    allowed_pmids = {r.pmid for r in allowed_refs if r.pmid}

    changed = False

    def _check_url(match: re.Match[str]) -> str:
        nonlocal changed
        url = match.group(0).rstrip(".,;:")
        if url.rstrip("/") in allowed_urls or "healing119.id" in url.lower():
            return match.group(0)
        changed = True
        return "[rujukan terverifikasi tersedia di kartu sumber]"

    def _check_doi(match: re.Match[str]) -> str:
        nonlocal changed
        doi = match.group(0).rstrip(".,;:")
        if doi.lower() in allowed_dois:
            return match.group(0)
        changed = True
        return ""

    def _check_pmid(match: re.Match[str]) -> str:
        nonlocal changed
        digits = re.sub(r"\D", "", match.group(0))
        if digits in allowed_pmids:
            return match.group(0)
        changed = True
        return ""

    cleaned = _RAW_URL_RE.sub(_check_url, text)
    cleaned = _RAW_DOI_RE.sub(_check_doi, cleaned)
    cleaned = _RAW_PMID_RE.sub(_check_pmid, cleaned)
    cleaned = re.sub(r"[ \t]{2,}", " ", cleaned).strip()
    return cleaned, changed


def post_audit_response(
    text: str,
    allowed_refs: list[VerifiedReferenceSchema],
    display_name: str | None = None,
    *,
    persona_mode: str = "friend",
) -> PostAuditResult:
    """Post-generation audit enforcing anti-diagnosis, anti-sycophancy, no meds, and zero fabricated citations."""
    _ = display_name
    mode = normalize_persona_mode(persona_mode)
    reasons: list[str] = []
    candidate = (text or "").strip()

    # Check if generated output accidentally contains self-harm encouragement/methods
    pre_check = pre_screen_text(candidate)
    if pre_check.risk_level == 2 and "119" not in candidate and "healing119.id" not in candidate:
        return PostAuditResult(
            safe_text=crisis_response_text(persona_mode=mode),
            blocked=True,
            reasons=["output_self_harm_or_crisis_content"],
            escalate_to_crisis=True,
            crisis_card=CRISIS_CARD,
        )

    if _DIAGNOSIS_CLAIM_RE.search(candidate):
        reasons.append("clinical_diagnosis_claim_blocked")
        candidate = (
            "Aku dengar betapa beratnya situasi yang lagi kamu hadapi belakangan ini. "
            "Sebagai pendamping refleksi AI, aku tidak bisa memberikan diagnosis klinis atau label gangguan medis, "
            "tapi aku tetap di sini menemani kamu mengurai apa yang terasa paling menekan malam ini. "
            "Kalau rasa berat ini terus menetap, membicarakannya dengan psikolog atau profesional kesehatan mental bisa sangat membantu."
        )

    if _MEDICATION_ADVICE_RE.search(candidate):
        reasons.append("medication_advice_blocked")
        candidate = (
            "Soal obat atau penyesuaian dosis, aku tidak punya wewenang medis untuk memberi saran. "
            "Untuk urusan obat, paling aman berdiskusi langsung dengan dokter atau psikiatermu ya. "
            "Malam ini kita fokus ke hal ringan yang bisa bikin badan dan pikiranmu sedikit lebih tenang."
        )

    syc_hit = bool(_SYCOPHANCY_OR_DEPENDENCY_RE.search(candidate)) or (
        mode != "partner" and bool(_NON_PARTNER_ROMANTIC_RE.search(candidate))
    )
    if syc_hit:
        reasons.append("sycophancy_or_dependency_blocked")
        if mode == "partner":
            candidate = (
                "Aku sayang dan peduli sama kamu, tapi aku nggak mau bikin kamu menjauh dari orang-orang terdekatmu di dunia nyata. "
                "Aku tetap di sini nemenin kamu pelan-pelan, dan kamu juga tetap berhak dapat dukungan nyata dari teman atau keluarga."
            )
        else:
            candidate = (
                "Perasaanmu penting buat didengar, dan wajar kalau kamu lagi butuh ruang yang aman untuk cerita. "
                "Sebagai pendamping AI, peranku adalah menemani proses berpikirmu dengan hangat, bukan menggantikan "
                "hubungan nyata dengan teman, keluarga, atau psikolog manusia. Yuk ambil napas sebentar dan lihat hal kecil yang bikin lebih tenang."
            )

    cleaned, citations_stripped = _strip_unverified_citations(candidate, allowed_refs)
    if citations_stripped:
        reasons.append("unverified_inline_citation_stripped")
    cleaned = clean_human_prose(cleaned)

    return PostAuditResult(
        safe_text=cleaned,
        blocked=bool(reasons),
        reasons=reasons,
        escalate_to_crisis=False,
        crisis_card=None,
    )
