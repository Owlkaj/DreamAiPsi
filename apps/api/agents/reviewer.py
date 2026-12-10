from __future__ import annotations

import datetime as dt
import json
from dataclasses import dataclass

from agents.companion import user_local_now
from agents.summarizer import _extract_json_block
from llm.base import LLMRuntimeConfig
from llm.provider import LLMRouter


@dataclass
class WeeklyReviewOutput:
    week_start: dt.date
    week_end: dt.date
    pattern_summary: str
    sleep_mood_insight: str
    next_week_focus: str
    recommend_human_care: bool


def compute_weekly_window(tz_name: str) -> tuple[dt.date, dt.date]:
    today = user_local_now(tz_name).date()
    return today - dt.timedelta(days=6), today


async def generate_weekly_review(
    *,
    tz_name: str,
    daily_points: list[dict],
    recent_assessments: list[dict],
    recent_crisis_events: int,
    llm_config: LLMRuntimeConfig,
    llm_router: LLMRouter,
) -> WeeklyReviewOutput:
    week_start, week_end = compute_weekly_window(tz_name)
    count = len(daily_points)

    low_mood_days = sum(1 for p in daily_points if p["mood_valence"] <= 2)
    high_phq_or_gad = any(
        a.get("total_score", 0) >= 15 for a in recent_assessments[:3]
    )
    sustained_moderate = (
        sum(1 for a in recent_assessments[:4] if a.get("total_score", 0) >= 10) >= 2
    )
    recommend_human_care = bool(
        high_phq_or_gad
        or sustained_moderate
        or low_mood_days >= 4
        or recent_crisis_events > 0
    )

    if count == 0:
        return WeeklyReviewOutput(
            week_start=week_start,
            week_end=week_end,
            pattern_summary="Belum ada catatan check-in malam selama 7 hari terakhir untuk dirangkum.",
            sleep_mood_insight=(
                "Mulai dengan 2–3 kali check-in singkat malam ini akan membantu kita melihat keterkaitan suasana hati dan kesiapan tidurmu."
            ),
            next_week_focus=(
                "Coba mode cepat 30 detik menjelang tidur di jam yang paling nyaman, tanpa beban harus menulis panjang."
            ),
            recommend_human_care=recommend_human_care,
        )

    avg_mood = round(sum(p["mood_valence"] for p in daily_points) / count, 2)
    avg_arousal = round(sum(p["arousal_level"] for p in daily_points) / count, 2)
    avg_sleep = round(sum(p["sleep_readiness"] for p in daily_points) / count, 2)

    low_sleep_moods = [p["mood_valence"] for p in daily_points if p["sleep_readiness"] <= 2]
    good_sleep_moods = [p["mood_valence"] for p in daily_points if p["sleep_readiness"] >= 4]

    stats_summary = (
        f"Jumlah check-in: {count} dari 7 hari ({week_start} s.d. {week_end}). "
        f"Rata-rata suasana hati: {avg_mood}/5, ketegangan pikiran: {avg_arousal}/5, "
        f"kesiapan tidur: {avg_sleep}/5. Hari dengan suasana hati rendah (<=2): {low_mood_days}."
    )

    system_prompt = (
        "Kamu adalah Weekly Pattern Reviewer DreamPsi (Measurement-Based Care, Fortney et al. 2017). "
        "Buat laporan refleksi mingguan hangat, suportif, non-diagnostik dalam JSON valid bahasa Indonesia "
        'berisi tepat 3 field string: {"pattern_summary":"...","sleep_mood_insight":"...","next_week_focus":"..."}. '
        "Gunakan HANYA angka statistik yang diberikan, jangan mengarang angka atau kutipan baru."
    )
    raw = await llm_router.generate_text_or_none(
        config=llm_config,
        system_prompt=system_prompt,
        user_prompt=f"Data objektif 7 hari terakhir:\n{stats_summary}\nrecommend_human_care={recommend_human_care}",
    )
    if raw:
        parsed = _extract_json_block(raw)
        if parsed and all(k in parsed for k in ("pattern_summary", "sleep_mood_insight", "next_week_focus")):
            return WeeklyReviewOutput(
                week_start=week_start,
                week_end=week_end,
                pattern_summary=str(parsed["pattern_summary"]).strip(),
                sleep_mood_insight=str(parsed["sleep_mood_insight"]).strip(),
                next_week_focus=str(parsed["next_week_focus"]).strip(),
                recommend_human_care=recommend_human_care,
            )

    pattern_summary = (
        f"Selama 7 hari terakhir ({week_start.isoformat()} hingga {week_end.isoformat()}), "
        f"kamu mencatat {count} check-in malam dengan rata-rata suasana hati {avg_mood}/5 dan ketegangan pikiran {avg_arousal}/5."
    )
    if low_sleep_moods and good_sleep_moods:
        avg_low_s = round(sum(low_sleep_moods) / len(low_sleep_moods), 2)
        avg_good_s = round(sum(good_sleep_moods) / len(good_sleep_moods), 2)
        sleep_mood_insight = (
            f"Saat kesiapan tidur rendah (<=2), rata-rata suasana hatimu tercatat {avg_low_s}/5, "
            f"sedangkan saat lebih siap tidur (>=4) rata-rata suasana hatimu {avg_good_s}/5."
        )
    elif avg_arousal >= 3.5 and avg_sleep <= 2.5:
        sleep_mood_insight = (
            f"Ketegangan pikiran malam cenderung cukup tinggi ({avg_arousal}/5) bersamaan dengan kesiapan tidur yang rendah ({avg_sleep}/5)."
        )
    else:
        sleep_mood_insight = (
            f"Rata-rata kesiapan tidurmu minggu ini berada di {avg_sleep}/5 dengan pola suasana hati {avg_mood}/5."
        )

    if recommend_human_care:
        next_week_focus = (
            "Terlihat ada beban emosional yang cukup konsisten berat belakangan ini. Selain menjaga rutinitas wind-down ringan dan 'Titip untuk Besok', "
            "sangat dianjurkan mempertimbangkan sesi konsultasi dengan psikolog berlisensi (HIMPSI) atau konseling Kemenkes Healing 119 ext. 8."
        )
    elif avg_arousal >= 3.5:
        next_week_focus = (
            "Minggu depan, coba prioritaskan fitur 'Titip untuk Besok' 15 menit sebelum jam tidur untuk menurunkan ketegangan pikiran sebelum beristirahat."
        )
    else:
        next_week_focus = (
            "Pertahankan ritme malam yang sudah berjalan nyaman, dan tangkap 1 hal kecil yang patut dihargai setiap malam."
        )

    return WeeklyReviewOutput(
        week_start=week_start,
        week_end=week_end,
        pattern_summary=pattern_summary,
        sleep_mood_insight=sleep_mood_insight,
        next_week_focus=next_week_focus,
        recommend_human_care=recommend_human_care,
    )
