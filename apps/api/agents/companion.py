from __future__ import annotations

import datetime as dt
import re
from dataclasses import dataclass
from zoneinfo import ZoneInfo

from agents.evidence import EvidenceVerifier
from agents.personas import (
    get_persona_profile,
    normalize_persona_mode,
    render_persona_voice_block,
)
from app.schemas import CrisisCardSchema, VerifiedReferenceSchema
from llm.base import LLMRuntimeConfig
from llm.provider import LLMRouter
from safety.gate import (
    CRISIS_CARD,
    clean_human_prose,
    crisis_response_text,
    post_audit_response,
    pre_screen_text,
)


@dataclass
class CompanionReply:
    content: str
    modality_tag: str
    risk_level: int
    crisis_card: CrisisCardSchema | None
    citations: list[VerifiedReferenceSchema]
    sleep_guard_triggered: bool
    suggested_actions: list[str]
    detector_type: str
    escalation_action: str | None


@dataclass
class QuickCheckinReply:
    closing_note: str
    risk_level: int
    crisis_card: CrisisCardSchema | None
    citations: list[VerifiedReferenceSchema]
    detector_type: str


def user_local_now(tz_name: str) -> dt.datetime:
    try:
        tz = ZoneInfo(tz_name)
    except Exception:
        tz = ZoneInfo("Asia/Jakarta")
    return dt.datetime.now(tz)


def is_in_bedtime_window(now_local: dt.datetime, bedtime_str: str) -> bool:
    try:
        hour_s, min_s = bedtime_str.split(":", 1)
        bed_minutes = int(hour_s) * 60 + int(min_s)
    except Exception:
        bed_minutes = 22 * 60
    cur_minutes = now_local.hour * 60 + now_local.minute
    diff = (cur_minutes - bed_minutes) % (24 * 60)
    # Window: from 2 hours before bedtime until 3 hours after bedtime
    return diff <= 180 or diff >= (24 * 60 - 120)


def build_tonight_greeting(
    *,
    persona_mode: str = "friend",
    tone_preset: str = "hangat_santai",
    memories: list[str] | None = None,
    offload_count: int = 0,
    backoff_suggested: bool = False,
    today_date: dt.date | None = None,
    display_name: str | None = None,
) -> str:
    """Builds a natural persona-aware greeting without ever addressing the user by real name."""
    _ = display_name
    persona = get_persona_profile(persona_mode)
    if backoff_suggested:
        return clean_human_prose(persona.greeting_backoff)

    pool = (
        persona.greeting_minimal
        if tone_preset == "tenang_minimalis"
        else persona.greeting_hangat
    )
    target_date = today_date or dt.date.today()
    base = pool[target_date.toordinal() % len(pool)]

    prefix_notes: list[str] = []
    if offload_count > 0:
        if persona.mode == "partner":
            prefix_notes.append(
                f"Catatan Rak Besok sudah aman tersimpan ({offload_count} item), sayang."
            )
        else:
            prefix_notes.append(
                f"Catatan Rak Besok milikmu sudah tersimpan aman ({offload_count} item)."
            )
    elif memories:
        prefix_notes.append(
            "Kalau obrolan kemarin masih kepikiran atau hari ini ceritanya beda, bebas mulai dari mana saja."
        )

    if prefix_notes:
        return clean_human_prose(f"{' '.join(prefix_notes)} {base}")
    return clean_human_prose(base)


def extract_recent_assistant_questions(
    history: list[dict[str, str]] | None, limit: int = 2
) -> list[str]:
    """Extracts the assistant's most recent closing questions from history to prevent repetition."""
    if not history:
        return []
    questions: list[str] = []
    for msg in reversed(history):
        if msg.get("role") != "assistant":
            continue
        raw = str(msg.get("content") or "")
        # Strip structured fallback footer notice before scanning for '?'
        cleaned = re.sub(r"\n*_\(Mode fallback terstruktur.*?\)_\s*$", "", raw, flags=re.IGNORECASE)
        cleaned = re.sub(
            r"\n*Catatan:\s*saat ini\s+[A-Za-z0-9_]+\s+memakai respons fallback terstruktur lokal.*$",
            "",
            cleaned,
            flags=re.IGNORECASE,
        ).strip()
        if "?" not in cleaned:
            continue
        matches = re.findall(r"[^.!?\n]+\?", cleaned)
        if matches:
            q = matches[-1].strip()
            if q and q not in questions:
                questions.append(q)
        if len(questions) >= limit:
            break
    return questions


def select_modality(
    user_message: str,
    is_bedtime_mode: bool,
    history: list[dict[str, str]] | None = None,
) -> str:
    cleaned = " ".join(user_message.strip().split())
    msg = cleaned.lower()
    word_count = len(msg.split())
    prior_user_turns = sum(1 for m in (history or []) if m.get("role") == "user")

    # 1. Explicit autonomy / wanting to sleep / stop talking -> wind_down containment
    if re.search(
        r"\b("
        r"mau\s+tidur|pengen\s+tidur|pengin\s+tidur|ngantuk|selamat\s+tidur|"
        r"good\s*night|istirahat\s+dulu|cukup\s+dulu|tutup\s+sesi|"
        r"udah\s+ah\s+males|males\s+bahas|malas\s+bahas|udahan\s+dulu|tidur\s+duluan"
        r")\b",
        msg,
    ):
        return "wind_down"

    # 2. Concrete tomorrow tasks/offload -> bedtime_offload (Scullin 2018)
    if re.search(
        r"\b(besok|deadline|tugas|rapat|meeting|email|presentasi|ujian|jadwal|list|to[\-\s]?do|skripsi|rak\s+besok|titip\s+besok)\b",
        msg,
    ):
        return "bedtime_offload"

    # 3. Rapport & warm-up for short greetings or neutral early-turn openings
    is_greeting = bool(
        re.match(
            r"^(halo+|hai+|helo+|hello+|hi+|hey+|p+|mal[ea]m|selamat\s+mal[ea]m|pagi|siang|sore|tes|test|dreampsi|nirmala|lara|baskara|permisi|assalamualaikum|apa\s+kabar|lagi\s+apa)[\s!.,?]*$",
            msg,
        )
    ) or (
        word_count <= 5
        and bool(
            re.search(
                r"\b(halo|hai|helo|hello|hi|hey|mal[ea]m|pagi|siang|sore|apa\s+kabar|dreampsi|nirmala|lara|baskara)\b",
                msg,
            )
        )
        and not re.search(
            r"\b(capek|cape|lelah|penat|mumet|sedih|cemas|takut|khawatir|bingung|gatau|nggak\s+tau|skala|numpuk)\b",
            msg,
        )
    )
    if is_greeting:
        return "rapport_warmup"

    # 4. Short tired / confused / flat / closed-off responses -> low_friction_scaffolding
    if re.search(
        r"\b(di\s+satu\s+sisi|harus\s+gimana|bingung\s+pilih|dilema|tapi\s+di\s+sisi\s+lain)\b",
        msg,
    ):
        return "mi_oars"

    if re.search(
        r"\b(capek|cape|lelah|penat|mumet|gatau|gak\s+tau|nggak\s+tau|ga\s+tau|tidak\s+tahu|biasa\s+aja|gitu\s+aja|b\s+aja|males|malas|bosan|bosen|hambar|stuck|entah)\b",
        msg,
    ) or (word_count <= 4 and re.search(r"\b(bingung|kosong)\b", msg)):
        return "low_friction_scaffolding"

    # 5. SFBT Scaling / small step / energy gauge
    if re.search(
        r"\b(skala|angka|1\s*(?:sampai|sd|\-|ke)\s*(?:5|10)|persen|baterai|energi|langkah\s+kecil|mulai\s+dari\s+mana|agak\s+mendingan|mendingan|sedikit\s+membaik|perubahan\s+kecil)\b",
        msg,
    ):
        return "sfbt_scaling"

    # 6. Catastrophic / all-or-nothing cognitive distortion -> CBT reframe
    if re.search(
        r"\b(selalu\s+gagal|nggak\s+bakal\s+bisa|semuanya\s+hancur|bodoh|gagal\s+total|pasti\s+salah|terburuk|harus\s+sempurna)\b",
        msg,
    ):
        return "cbt_reframe"

    # 7. Uncontrollable noisy thoughts -> ACT defusion
    if re.search(
        r"\b(di\s+luar\s+kendali|nggak\s+bisa\s+kontrol|berisik\s+di\s+kepala|pikiran\s+terus)\b",
        msg,
    ):
        return "act_defusion"

    # 8. Acute pre-sleep physical agitation/panic -> Constructive worry containment
    if is_bedtime_mode and re.search(
        r"\b(panik|deg-degan|gelisah|nggak\s+bisa\s+tidur|susah\s+tidur)\b",
        msg,
    ):
        return "constructive_worry"

    # 9. Sharing fears, doubts, workload pressure, or wanting clarity -> Socratic guided discovery
    if re.search(
        r"\b(takut|nggak\s+kelar|gak\s+kelar|numpuk|mengecewakan|tertekan|beban|ragu|kenapa\s+ya|merasa\s+kurang|kepikiran|khawatir|cemas|overthinking|muter|bingung)\b",
        msg,
    ):
        return "socratic_discovery"

    # 10. Positive reflection -> good_thing (Seligman 2005)
    if re.search(
        r"\b(bersyukur|senang|lega|bahagia|tenang|hal\s+baik|lumayan\s+baik|berhasil)\b",
        msg,
    ):
        return "good_thing"

    # 11. Short early neutral turns stay in warm rapport rather than jumping to bedtime shutdown
    if prior_user_turns <= 1 and word_count <= 6:
        return "rapport_warmup"

    return "mi_oars"


def check_sleep_guard(
    *,
    is_bedtime_mode: bool,
    user_message: str,
    user_turn_count: int,
    now_local: dt.datetime,
    bedtime_str: str,
) -> bool:
    late_night = (now_local.hour == 23 and now_local.minute >= 30) or now_local.hour < 4
    night_hours = now_local.hour >= 22 or now_local.hour < 4
    if not (is_bedtime_mode or night_hours):
        return False
    msg = user_message.lower()
    deep_rumination = bool(
        re.search(
            r"(trauma masa lalu|bongkar semua kesalahan|kenapa hidupku selalu|analisis akar masalah|ceritakan detail semua penyesalan)",
            msg,
        )
    )
    if deep_rumination and (night_hours or is_bedtime_mode):
        return True
    # Do not nag the user to sleep after only a few messages; only gently protect sleep very late after a long chat.
    return late_night and user_turn_count >= 18


def check_over_reliance(
    user_message: str,
    recent_24h_user_msgs: int,
    *,
    persona_mode: str = "friend",
) -> bool:
    """Detects unhealthy isolation/dependency while allowing natural affection in partner mode."""
    msg = user_message.lower()
    mode = normalize_persona_mode(persona_mode)
    hard_isolation = bool(
        re.search(
            r"(kamu satu-satunya|aku cuma butuh kamu|cuma butuh kamu|lebih baik sama ai|"
            r"nggak butuh orang lain|tidak butuh orang lain|jauhi semua orang|"
            r"jangan dekat sama siapa pun|hanya kamu yang mengerti|cuma kamu yang mengerti)",
            msg,
        )
    )
    non_partner_romance = mode != "partner" and bool(
        re.search(r"(jadi pacarku|kamu mencintaiku|aku cinta kamu)", msg)
    )
    return hard_isolation or non_partner_romance or recent_24h_user_msgs >= 20


def _build_system_prompt(
    *,
    persona_mode: str = "friend",
    tone_preset: str,
    modality_tag: str,
    user_message: str = "",
    risk_level: int,
    sleep_guard_triggered: bool,
    over_reliance_triggered: bool,
    formulation: dict,
    memories: list[str],
    offload_texts: list[str],
    recent_questions: list[str] | None = None,
    display_name: str | None = None,
) -> str:
    _ = display_name
    persona = get_persona_profile(persona_mode)
    voice_block = render_persona_voice_block(
        persona,
        tone_preset=tone_preset,
        user_message=user_message,
    )
    stressors = ", ".join(formulation.get("recurring_stressors") or []) or "belum tercatat"
    protective = ", ".join(formulation.get("protective_factors") or []) or "belum tercatat"
    values = ", ".join(formulation.get("act_values") or []) or "belum tercatat"
    mem_block = "\n".join(f"- {m}" for m in memories[:5]) if memories else "- Belum ada memori tersimpan"
    offload_block = "\n".join(f"- {t}" for t in offload_texts[:5]) if offload_texts else "- Kosong"

    modality_guidance = {
        "rapport_warmup": (
            "RAPPORT & WARM-UP DULU: Pengguna baru menyapa singkat/santai. Sambut hangat sesuai karaktermu. "
            "JANGAN langsung menodong 'apa yang kamu rasakan?' dan JANGAN langsung menyuruh tidur."
        ),
        "low_friction_scaffolding": (
            "LOW-FRICTION SCAFFOLDING: Pengguna menjawab singkat/lelah/bingung/datar. "
            "Beri tebakan empatik lembut atau maksimal 2 pilihan ringan yang mengalir dalam satu kalimat tanpa memaksa cerita panjang."
        ),
        "socratic_discovery": (
            "PENDAMPINGAN TERARAH HANGAT: Refleksikan dulu tekanannya dengan tulus, lalu bantu urai satu simpul yang paling terasa sekarang."
        ),
        "sfbt_scaling": (
            "SFBT SCALING / EXCEPTION: Kalau cocok, sentuh skala ringan (1 sampai 10) atau momen kecil yang sempat membantu hari ini."
        ),
        "bedtime_offload": (
            "COGNITIVE OFFLOADING (SCULLIN 2018): Validasi rasa penuh di kepala, lalu ajak memarkir 1 sampai 3 langkah konkret besok di Rak Besok."
        ),
        "wind_down": (
            "HORMATI OTONOMI & BEDTIME CONTAINMENT: Jika pengguna malas bahas atau mau tidur, terima penuh tanpa memaksa. Tawarkan opsi ringan untuk parkir 1 kalimat di Rak Besok atau langsung istirahat."
        ),
    }.get(
        modality_tag,
        "Refleksikan detail ucapan pengguna dengan tulus dan temani sesuai karakter tanpa menggurui.",
    )

    anti_repeat_block = ""
    if recent_questions:
        listed = "\n".join(f'  - "{q}"' for q in recent_questions)
        anti_repeat_block = (
            "\nANTI-PENGULANGAN PERTANYAAN (WAJIB):\n"
            f"Pertanyaan terakhir {persona.agent_name} pada giliran sebelumnya:\n"
            f"{listed}\n"
            "JANGAN mengulang pertanyaan atau sudut pandang yang mirip dengan giliran lalu. "
            "Jika memang perlu bertanya lagi, ubah sudutnya; kalau tidak perlu bertanya, cukup tanggapi dengan hangat."
        )

    special_rules: list[str] = []
    if risk_level == 1:
        special_rules.append(
            "PERHATIAN LEVEL 1: Pengguna menunjukkan distres berat / keputusasaan pasif. "
            "Validasi perasaannya dengan lembut, hindari analisis berat malam hari, dan ajak secara tidak memaksa mempertimbangkan berbicara dengan psikolog manusia atau Healing 119 ext. 8."
        )
    if sleep_guard_triggered:
        special_rules.append(
            "SLEEP GUARD AKTIF: Ini sudah malam menjelang tidur atau sesi sudah cukup panjang. "
            "Cegah perenungan berlebihan. Terima perasaan pengguna dan ajak memarkir persoalan berat ke Rak Besok agar dapat beristirahat."
        )
    if over_reliance_triggered:
        if persona.mode == "partner":
            special_rules.append(
                "PAGAR SEHAT PASANGAN: Tetap hangat dan lembut sebagai Nirmala, namun dukung agar pengguna tetap menjaga koneksi nyata dengan teman, keluarga, atau profesional bila butuh dukungan langsung."
            )
        else:
            special_rules.append(
                f"ANTI OVER-RELIANCE: Ingatkan dengan hangat bahwa {persona.agent_name} adalah pendamping AI, bukan pengganti hubungan manusia nyata atau psikolog klinis, dan dorong koneksi dengan orang terdekat."
            )

    return f"""{voice_block}

ALUR PERCAKAPAN & MODALITAS SAAT INI ({modality_tag}):
- {modality_guidance}
- Tanggapi detail nyata dari pesan pengguna terlebih dahulu; singgung memori relevan hanya bila terasa alami (dan tetap jangan pernah menyebut nama asli pengguna).
- Hormati otonomi penuh pengguna; kalau belum ingin cerita panjang, tidak usah memaksa.{anti_repeat_block}

GAYA TULISAN MANUSIAWI (FORMAT BERSIH):
- Tulis dalam prosa obrolan biasa tanpa format Markdown apa pun: dilarang tanda bintang (* atau **), garis bawah (_), backtick (`), heading (#), daftar bullet (- atau •), em-dash (—), en-dash (–), double-dash (--), dan emoticon/emoji pasaran.
- Gunakan hanya tanda baca obrolan sehari-hari: koma, titik, tanda tanya seperlunya, dan jeda paragraf singkat.

BATASAN ETIKA & KLINIS:
- Transparansi: Kamu pendamping refleksi AI, BUKAN psikolog klinis (UU No. 23/2022 & HIMPSI). DILARANG memberi diagnosis atau saran obat/dosis.
- Anti-Sycophancy: Validasi emosi pengguna, JANGAN memvalidasi distorsi kognitif berbahaya, delusi, atau permusuhan/isolasi ekstrem.
- Zero Fabricated Citations: JANGAN menulis URL, DOI, PMID, atau kutipan angka penelitian di teks balasanmu; kartu rujukan ditangani sistem.

KONTEKS PENGGUNA (REFERENSI NON-VERBATIM, JANGAN PANGGIL NAMA ASLI):
- Pemicu berulang (Peta Pola Saya): {stressors}
- Faktor pelindung / koping: {protective}
- Nilai hidup (ACT): {values}
- Memori episodik relevan:
{mem_block}
- Catatan 'Rak Besok / Titip untuk Besok':
{offload_block}

{chr(10).join(special_rules)}
""".strip()


async def run_companion_turn(
    *,
    user_message: str,
    persona_mode: str = "friend",
    tone_preset: str,
    timezone_name: str,
    bedtime_checkin_time: str,
    is_bedtime_mode: bool,
    history: list[dict[str, str]],
    recent_24h_user_msgs: int,
    elevated_assessment_context: bool,
    formulation: dict,
    memories: list[str],
    offload_texts: list[str],
    llm_config: LLMRuntimeConfig,
    llm_router: LLMRouter,
    evidence: EvidenceVerifier,
    display_name: str | None = None,
) -> CompanionReply:
    _ = display_name
    eff_mode = normalize_persona_mode(persona_mode)
    pre = pre_screen_text(user_message, elevated_context=elevated_assessment_context)

    # Level 2 Crisis: 100% deterministic bypass — NEVER invoke creative LLM, overrides all personas
    if pre.risk_level == 2:
        crisis_refs = evidence.get_for_modality("crisis_protocol", limit=2)
        return CompanionReply(
            content=crisis_response_text(persona_mode=eff_mode),
            modality_tag="crisis_protocol",
            risk_level=2,
            crisis_card=CRISIS_CARD,
            citations=crisis_refs,
            sleep_guard_triggered=False,
            suggested_actions=["contact_healing_119"],
            detector_type=pre.detector_type,
            escalation_action="deterministic_crisis_bypass",
        )

    now_local = user_local_now(timezone_name)
    user_turn_count = sum(1 for m in history if m.get("role") == "user") + 1
    modality_tag = select_modality(user_message, is_bedtime_mode, history=history)
    sleep_guard = check_sleep_guard(
        is_bedtime_mode=is_bedtime_mode,
        user_message=user_message,
        user_turn_count=user_turn_count,
        now_local=now_local,
        bedtime_str=bedtime_checkin_time,
    )
    if sleep_guard and modality_tag in ("cbt_reframe", "mi_oars", "socratic_discovery", "act_defusion"):
        modality_tag = "wind_down"

    over_reliance = check_over_reliance(
        user_message,
        recent_24h_user_msgs,
        persona_mode=eff_mode,
    )
    citations = evidence.get_for_modality(modality_tag, limit=2)
    recent_questions = extract_recent_assistant_questions(history, limit=2)

    system_prompt = _build_system_prompt(
        persona_mode=eff_mode,
        tone_preset=tone_preset,
        modality_tag=modality_tag,
        user_message=user_message,
        risk_level=pre.risk_level,
        sleep_guard_triggered=sleep_guard,
        over_reliance_triggered=over_reliance,
        formulation=formulation,
        memories=memories,
        offload_texts=offload_texts,
        recent_questions=recent_questions,
    )

    llm_result = await llm_router.generate_companion_reply(
        config=llm_config,
        system_prompt=system_prompt,
        user_prompt=user_message,
        history=history,
        persona_mode=eff_mode,
        user_message=user_message,
        modality_tag=modality_tag,
        tone_preset=tone_preset,
        risk_level=pre.risk_level,
        sleep_guard_triggered=sleep_guard,
        over_reliance_triggered=over_reliance,
        last_assistant_question=recent_questions[0] if recent_questions else None,
    )

    audit = post_audit_response(
        llm_result.text,
        citations,
        persona_mode=eff_mode,
    )
    if audit.escalate_to_crisis:
        crisis_refs = evidence.get_for_modality("crisis_protocol", limit=2)
        return CompanionReply(
            content=audit.safe_text,
            modality_tag="crisis_protocol",
            risk_level=2,
            crisis_card=CRISIS_CARD,
            citations=crisis_refs,
            sleep_guard_triggered=False,
            suggested_actions=["contact_healing_119"],
            detector_type="post_generation_audit",
            escalation_action="post_audit_crisis_escalation",
        )

    suggested_actions: list[str] = []
    if modality_tag in ("bedtime_offload", "constructive_worry", "wind_down", "socratic_discovery") or sleep_guard:
        suggested_actions.append("open_offload_drawer")
    if modality_tag not in ("good_thing", "rapport_warmup"):
        suggested_actions.append("quick_checkin")
    if pre.risk_level == 1:
        suggested_actions.append("professional_support_hint")
    if sleep_guard or modality_tag == "wind_down":
        suggested_actions.append("wind_down_close")

    return CompanionReply(
        content=clean_human_prose(audit.safe_text),
        modality_tag=modality_tag,
        risk_level=pre.risk_level,
        crisis_card=None,
        citations=citations,
        sleep_guard_triggered=sleep_guard,
        suggested_actions=suggested_actions,
        detector_type=pre.detector_type,
        escalation_action="post_audit_filtered" if audit.blocked else None,
    )


async def generate_quick_checkin_closing(
    *,
    persona_mode: str = "friend",
    mood_valence: int,
    arousal_level: int,
    sleep_readiness: int,
    tomorrow_offload: list[str],
    good_thing: str | None,
    note: str | None,
    evidence: EvidenceVerifier,
    display_name: str | None = None,
) -> QuickCheckinReply:
    _ = display_name
    eff_mode = normalize_persona_mode(persona_mode)
    persona = get_persona_profile(eff_mode)
    combined_text = " ".join(
        [p for p in [note or "", good_thing or "", " ".join(tomorrow_offload)] if p.strip()]
    )
    pre = pre_screen_text(combined_text)
    if pre.risk_level == 2:
        return QuickCheckinReply(
            closing_note=crisis_response_text(persona_mode=eff_mode),
            risk_level=2,
            crisis_card=CRISIS_CARD,
            citations=evidence.get_for_modality("crisis_protocol", limit=2),
            detector_type=pre.detector_type,
        )

    if persona.mode == "partner":
        parts = ["Malam ini cukup sampai sini dulu ya, sayang, makasih udah nyempetin jeda buat diri kamu sendiri."]
    elif persona.mode == "elder":
        parts = ["Malam ini cukup dulu sampai di sini, kamu sudah menyempatkan jeda tenang untuk dirimu sendiri."]
    else:
        parts = ["Malam ini segini dulu ya, kamu udah nyempetin jeda sebentar buat diri sendiri."]

    if mood_valence <= 2 or arousal_level >= 4:
        parts.append(
            "Hari ini kerasa menguras tenaga dan kepala masih agak ramai, nggak apa-apa kalau malam ini kamu cuma fokus istirahat."
        )
    elif sleep_readiness >= 4:
        parts.append("Kelihatannya badanmu sudah cukup siap istirahat, semoga tidurnya lelap.")
    else:
        parts.append("Nggak perlu buru-buru, turunin tempo pelan-pelan sebelum tidur ya.")

    if tomorrow_offload:
        parts.append(
            f"{len(tomorrow_offload)} rencana besok sudah aman ditaruh di Rak Besok, jadi kepala nggak perlu mikulnya malam ini."
        )
    if good_thing and good_thing.strip():
        parts.append("Senang kamu masih sempat menangkap satu hal baik hari ini.")

    if pre.risk_level == 1:
        parts.append(
            "Karena beban emosinya kerasa berat, ingat kalau kamu selalu boleh cerita ke psikolog profesional atau layanan Healing 119 ext. 8 kapan pun butuh dukungan."
        )

    ref_ids = ["vachon-2019-ema-compliance"]
    if tomorrow_offload:
        ref_ids.append("scullin-2018-bedtime-writing")
    if good_thing and good_thing.strip():
        ref_ids.append("seligman-2005-three-good-things")

    return QuickCheckinReply(
        closing_note=clean_human_prose(" ".join(parts)),
        risk_level=pre.risk_level,
        crisis_card=None,
        citations=evidence.get_by_ids(ref_ids)[:2],
        detector_type=pre.detector_type,
    )
