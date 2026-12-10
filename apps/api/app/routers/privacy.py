from __future__ import annotations

import datetime as dt
import json
from typing import Any, Literal

from fastapi import APIRouter, Depends, Query
from fastapi.responses import JSONResponse, PlainTextResponse
from sqlalchemy import text
from sqlalchemy.orm import Session

from agents.personas import get_persona_profile, normalize_persona_mode
from app.db.bootstrap import ensure_local_user_state
from app.db.database import get_db
from app.db.models import (
    CaseFormulation,
    ConversationSession,
    DailyCheckin,
    EpisodicMemory,
    Message,
    NotificationLog,
    OffloadItem,
    ProgressAssessment,
    PushSubscription,
    SafetyEvent,
    WeeklyReview,
)
from crypto.cipher import FieldCipher, get_cipher

router = APIRouter(prefix="/api/privacy", tags=["privacy"])


def _gather_export_data(db: Session, cipher: FieldCipher) -> dict[str, Any]:
    user, prefs, formulation = ensure_local_user_state(db, cipher)
    now_iso = dt.datetime.now(dt.timezone.utc).isoformat()

    email_plain = (
        cipher.decrypt_str(prefs.email_enc, aad="user_preferences.email")
        if prefs.email_enc
        else None
    )

    form_data = {
        "version": formulation.version,
        "user_confirmed": formulation.user_confirmed,
        "recurring_stressors": cipher.decrypt_json(
            formulation.recurring_stressors_enc, aad="case_formulations.stressors", default=[]
        ),
        "thought_patterns": cipher.decrypt_json(
            formulation.thought_patterns_enc, aad="case_formulations.patterns", default=[]
        ),
        "protective_factors": cipher.decrypt_json(
            formulation.protective_factors_enc, aad="case_formulations.protective", default=[]
        ),
        "act_values": cipher.decrypt_json(
            formulation.act_values_enc, aad="case_formulations.values", default=[]
        ),
        "updated_at": formulation.updated_at.isoformat(),
    }

    checkin_rows = (
        db.query(DailyCheckin)
        .filter(DailyCheckin.user_id == user.id)
        .order_by(DailyCheckin.checkin_date.desc())
        .all()
    )
    checkins = [
        {
            "id": c.id,
            "date": c.checkin_date.isoformat(),
            "mode": c.mode,
            "mood_valence": c.mood_valence,
            "arousal_level": c.arousal_level,
            "sleep_readiness": c.sleep_readiness,
            "tomorrow_offload": cipher.decrypt_json(
                c.tomorrow_offload_enc, aad="daily_checkins.tomorrow_offload", default=[]
            ),
            "good_thing": (
                cipher.decrypt_str(c.good_thing_enc, aad="daily_checkins.good_thing")
                if c.good_thing_enc
                else None
            ),
            "note": (
                cipher.decrypt_str(c.note_enc, aad="daily_checkins.note")
                if c.note_enc
                else None
            ),
            "ai_closing_note": cipher.decrypt_str(
                c.ai_closing_note_enc, aad="daily_checkins.ai_closing_note"
            )
            or "",
            "risk_level": c.risk_level,
        }
        for c in checkin_rows
    ]

    offload_rows = (
        db.query(OffloadItem)
        .filter(OffloadItem.user_id == user.id)
        .order_by(OffloadItem.created_at.desc())
        .all()
    )
    offload_items = [
        {
            "id": o.id,
            "date": o.checkin_date.isoformat(),
            "text": cipher.decrypt_str(o.text_enc, aad="offload_items.text") or "",
            "done": o.done,
        }
        for o in offload_rows
    ]

    mem_rows = (
        db.query(EpisodicMemory)
        .filter(EpisodicMemory.user_id == user.id)
        .order_by(EpisodicMemory.created_at.desc())
        .all()
    )
    memories = [
        {
            "id": m.id,
            "summary": cipher.decrypt_str(m.summary_enc, aad="episodic_memories.summary") or "",
            "category": m.category,
            "user_pinned": m.user_pinned,
            "created_at": m.created_at.isoformat(),
        }
        for m in mem_rows
    ]

    sess_rows = (
        db.query(ConversationSession)
        .filter(ConversationSession.user_id == user.id)
        .order_by(ConversationSession.started_at.desc())
        .all()
    )
    sessions = [
        {
            "id": s.id,
            "title": cipher.decrypt_str(s.title_enc, aad="conversation_sessions.title") or "",
            "mode": s.mode,
            "started_at": s.started_at.isoformat(),
            "ended_at": s.ended_at.isoformat() if s.ended_at else None,
            "risk_level_max": s.risk_level_max,
            "messages": [
                {
                    "id": msg.id,
                    "role": msg.role,
                    "content": cipher.decrypt_str(msg.content_enc, aad="messages.content") or "",
                    "modality_tag": msg.modality_tag,
                    "cited_ref_ids": json.loads(msg.cited_ref_ids_json or "[]"),
                    "risk_level": msg.risk_level,
                    "created_at": msg.created_at.isoformat(),
                }
                for msg in s.messages
            ],
        }
        for s in sess_rows
    ]

    assess_rows = (
        db.query(ProgressAssessment)
        .filter(ProgressAssessment.user_id == user.id)
        .order_by(ProgressAssessment.administered_at.desc())
        .all()
    )
    assessments = [
        {
            "id": a.id,
            "instrument": a.instrument,
            "item_scores": cipher.decrypt_json(
                a.item_scores_enc, aad="progress_assessments.item_scores", default=[]
            ),
            "total_score": a.total_score,
            "severity_band": a.severity_band,
            "item9_flagged": a.item9_flagged,
            "administered_at": a.administered_at.isoformat(),
        }
        for a in assess_rows
    ]

    review_rows = (
        db.query(WeeklyReview)
        .filter(WeeklyReview.user_id == user.id)
        .order_by(WeeklyReview.generated_at.desc())
        .all()
    )
    weekly_reviews = [
        {
            "id": w.id,
            "week_start": w.week_start.isoformat(),
            "week_end": w.week_end.isoformat(),
            "pattern_summary": cipher.decrypt_str(
                w.pattern_summary_enc, aad="weekly_reviews.pattern_summary"
            )
            or "",
            "sleep_mood_insight": cipher.decrypt_str(
                w.sleep_mood_insight_enc, aad="weekly_reviews.sleep_mood_insight"
            )
            or "",
            "next_week_focus": cipher.decrypt_str(
                w.next_week_focus_enc, aad="weekly_reviews.next_week_focus"
            )
            or "",
            "recommend_human_care": w.recommend_human_care,
            "generated_at": w.generated_at.isoformat(),
        }
        for w in review_rows
    ]

    return {
        "exported_at": now_iso,
        "app": "DreamPsi (Pendamping Refleksi Malam Berbasis Ilmu Psikologi)",
        "privacy_regulation": "UU RI No. 27 Tahun 2022 (UU PDP)",
        "clinical_disclaimer": (
            "Dokumen ini merupakan ringkasan refleksi pribadi dan skrining mandiri, "
            "bukan rekam medis resmi atau diagnosis klinis (UU No. 23 Tahun 2022)."
        ),
        "profile": {
            "display_name": user.display_name,
            "timezone": prefs.timezone,
            "bedtime_checkin_time": prefs.bedtime_checkin_time,
            "tone_preset": prefs.tone_preset,
            "persona_mode": normalize_persona_mode(getattr(prefs, "persona_mode", None)),
            "email": email_plain,
            "consent_accepted": prefs.consent_accepted,
            "consent_version": prefs.consent_version,
            "consent_at": prefs.consent_at.isoformat() if prefs.consent_at else None,
        },
        "formulation": form_data,
        "checkins": checkins,
        "offload_items": offload_items,
        "memories": memories,
        "sessions": sessions,
        "assessments": assessments,
        "weekly_reviews": weekly_reviews,
    }


def _render_markdown(data: dict[str, Any]) -> str:
    prof = data["profile"]
    form = data["formulation"]
    persona = get_persona_profile(prof.get("persona_mode"))
    speaker_ai = f"DreamPsi ({persona.agent_name})"
    lines: list[str] = [
        "# Ringkasan Refleksi Pribadi — DreamPsi",
        "",
        f"- **Nama Panggilan:** {prof['display_name']}",
        f"- **Tanggal Ekspor:** {data['exported_at']}",
        f"- **Zona Waktu & Jam Malam:** {prof['timezone']} ({prof['bedtime_checkin_time']})",
        "",
        "> **Catatan Etik (UU No. 23 Tahun 2022 & UU PDP No. 27 Tahun 2022):** "
        + data["clinical_disclaimer"],
        "",
        "---",
        "",
        "## 1. Peta Pola Kolaboratif (Working Case Formulation)",
        f"- **Status Konfirmasi Pengguna:** {'Sudah dikonfirmasi/diedit' if form['user_confirmed'] else 'Draf hipotesis AI'} (versi {form['version']})",
        "- **Pemicu Berulang:** " + (", ".join(form["recurring_stressors"]) or "-"),
        "- **Pola Pikir yang Sering Muncul:** " + (", ".join(form["thought_patterns"]) or "-"),
        "- **Faktor Pelindung / Koping:** " + (", ".join(form["protective_factors"]) or "-"),
        "- **Nilai Hidup (ACT):** " + (", ".join(form["act_values"]) or "-"),
        "",
        "## 2. Riwayat Check-in Malam",
    ]

    if not data["checkins"]:
        lines.append("- Belum ada check-in malam tercatat.")
    else:
        lines.extend(
            [
                "| Tanggal | Mood (1-5) | Ketegangan (1-5) | Siap Tidur (1-5) | 1 Hal Baik | Catatan |",
                "| :--- | :---: | :---: | :---: | :--- | :--- |",
            ]
        )
        for c in data["checkins"][:30]:
            good = (c["good_thing"] or "-").replace("|", "/")
            note = (c["note"] or "-").replace("|", "/")
            lines.append(
                f"| {c['date']} | {c['mood_valence']} | {c['arousal_level']} | {c['sleep_readiness']} | {good} | {note} |"
            )

    lines.extend(["", "## 3. Evaluasi Mandiri Berkala (PHQ-9 / GAD-7)"])
    if not data["assessments"]:
        lines.append("- Belum ada pengisian asesmen mandiri.")
    else:
        for a in data["assessments"]:
            flag = " — **[PERHATIAN: Butir 9 terdeteksi > 0]**" if a["item9_flagged"] else ""
            lines.append(
                f"- **{a['instrument']}** ({a['administered_at'][:10]}): Skor **{a['total_score']}** (kategori: *{a['severity_band']}*){flag}"
            )

    lines.extend(["", "## 4. Ringkasan Pola Mingguan"])
    if not data["weekly_reviews"]:
        lines.append("- Belum ada laporan mingguan.")
    else:
        for w in data["weekly_reviews"][:4]:
            care = "Disarankan berkonsultasi dengan psikolog profesional." if w["recommend_human_care"] else "Lanjutkan pemantauan mandiri."
            lines.extend(
                [
                    f"### Periode {w['week_start']} s.d. {w['week_end']}",
                    f"- **Pola Utama:** {w['pattern_summary']}",
                    f"- **Keterkaitan Tidur & Mood:** {w['sleep_mood_insight']}",
                    f"- **Fokus Minggu Berikutnya:** {w['next_week_focus']}",
                    f"- **Catatan Dukungan Profesional:** {care}",
                    "",
                ]
            )

    lines.extend(["## 5. Memori Episodik Tersimpan"])
    if not data["memories"]:
        lines.append("- Belum ada memori episodik.")
    else:
        for m in data["memories"]:
            lines.append(f"- [{m['category']}] {m['summary']}")

    lines.extend(["", "## 6. Ringkasan Sesi Percakapan"])
    if not data["sessions"]:
        lines.append("- Belum ada sesi percakapan.")
    else:
        for s in data["sessions"][:10]:
            lines.append(f"### {s['title']} ({s['started_at'][:10]})")
            for msg in s["messages"]:
                speaker = "Pengguna" if msg["role"] == "user" else speaker_ai
                lines.append(f"- **{speaker}:** {msg['content']}")
            lines.append("")

    return "\n".join(lines).strip() + "\n"


@router.get("/export")
def export_privacy_data(
    format: Literal["json", "markdown"] = Query(default="json"),
    db: Session = Depends(get_db),
):
    cipher = get_cipher()
    data = _gather_export_data(db, cipher)
    today_str = dt.datetime.now(dt.timezone.utc).date().isoformat()
    if format == "markdown":
        md = _render_markdown(data)
        return PlainTextResponse(
            content=md,
            media_type="text/markdown; charset=utf-8",
            headers={
                "Content-Disposition": f'attachment; filename="dreampsi-export-{today_str}.md"'
            },
        )
    return JSONResponse(content=data)


@router.delete("/purge")
def purge_privacy_data(db: Session = Depends(get_db)) -> dict[str, Any]:
    cipher = get_cipher()
    user, prefs, formulation = ensure_local_user_state(db, cipher)

    deleted_counts: dict[str, int] = {}
    session_ids = [
        r[0]
        for r in db.query(ConversationSession.id)
        .filter(ConversationSession.user_id == user.id)
        .all()
    ]
    deleted_counts["messages"] = (
        db.query(Message)
        .filter(Message.session_id.in_(session_ids))
        .delete(synchronize_session=False)
        if session_ids
        else 0
    )
    deleted_counts["sessions"] = (
        db.query(ConversationSession)
        .filter(ConversationSession.user_id == user.id)
        .delete(synchronize_session=False)
    )
    deleted_counts["checkins"] = (
        db.query(DailyCheckin)
        .filter(DailyCheckin.user_id == user.id)
        .delete(synchronize_session=False)
    )
    deleted_counts["offload_items"] = (
        db.query(OffloadItem)
        .filter(OffloadItem.user_id == user.id)
        .delete(synchronize_session=False)
    )
    deleted_counts["memories"] = (
        db.query(EpisodicMemory)
        .filter(EpisodicMemory.user_id == user.id)
        .delete(synchronize_session=False)
    )
    deleted_counts["assessments"] = (
        db.query(ProgressAssessment)
        .filter(ProgressAssessment.user_id == user.id)
        .delete(synchronize_session=False)
    )
    deleted_counts["weekly_reviews"] = (
        db.query(WeeklyReview)
        .filter(WeeklyReview.user_id == user.id)
        .delete(synchronize_session=False)
    )
    deleted_counts["safety_events"] = (
        db.query(SafetyEvent)
        .filter(SafetyEvent.user_id == user.id)
        .delete(synchronize_session=False)
    )
    deleted_counts["notification_logs"] = (
        db.query(NotificationLog)
        .filter(NotificationLog.user_id == user.id)
        .delete(synchronize_session=False)
    )
    deleted_counts["push_subscriptions"] = (
        db.query(PushSubscription)
        .filter(PushSubscription.user_id == user.id)
        .delete(synchronize_session=False)
    )

    # Reset formulation & sensitive user preference fields
    formulation.version = 1
    formulation.user_confirmed = False
    formulation.recurring_stressors_enc = cipher.encrypt_json(
        [], aad="case_formulations.stressors"
    )
    formulation.thought_patterns_enc = cipher.encrypt_json(
        [], aad="case_formulations.patterns"
    )
    formulation.protective_factors_enc = cipher.encrypt_json(
        [], aad="case_formulations.protective"
    )
    formulation.act_values_enc = cipher.encrypt_json(
        [], aad="case_formulations.values"
    )

    user.email_hash = None
    user.display_name = "Sahabat"
    prefs.email_enc = None
    prefs.llm_api_key_enc = None
    prefs.push_enabled = False
    prefs.email_reminder_enabled = False
    prefs.consent_accepted = False
    prefs.consent_at = None

    db.commit()

    # Physical space reclamation on SQLite (cryptographic/physical erasure)
    if db.bind is not None and db.bind.dialect.name == "sqlite":
        db.execute(text("VACUUM"))

    return {"purged": True, "deleted_counts": deleted_counts}
