from __future__ import annotations

import datetime as dt

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from agents.companion import (
    build_tonight_greeting,
    generate_quick_checkin_closing,
    is_in_bedtime_window,
    user_local_now,
)
from agents.evidence import get_evidence_verifier
from agents.personas import get_persona_profile, normalize_persona_mode
from app.db.bootstrap import ensure_local_user_state
from app.db.database import get_db
from app.db.models import (
    ConversationSession,
    DailyCheckin,
    EpisodicMemory,
    NotificationLog,
    OffloadItem,
    SafetyEvent,
)
from app.schemas import (
    CheckinRecordSchema,
    CheckinTonightResponse,
    OffloadCreateRequest,
    OffloadCreateResponse,
    OffloadItemSchema,
    OffloadPatchRequest,
    QuickCheckinRequest,
    QuickCheckinResponse,
)
from crypto.cipher import FieldCipher, get_cipher
from safety.gate import clean_human_prose, pre_screen_text
from scheduler.nightly import compute_consecutive_misses

router = APIRouter(prefix="/api/checkin", tags=["checkin"])


def _serialize_checkin(row: DailyCheckin, cipher: FieldCipher) -> CheckinRecordSchema:
    return CheckinRecordSchema(
        id=row.id,
        date=row.checkin_date.isoformat(),
        mode=row.mode,
        mood_valence=row.mood_valence,
        arousal_level=row.arousal_level,
        sleep_readiness=row.sleep_readiness,
        tomorrow_offload=cipher.decrypt_json(
            row.tomorrow_offload_enc, aad="daily_checkins.tomorrow_offload", default=[]
        ),
        good_thing=(
            cipher.decrypt_str(row.good_thing_enc, aad="daily_checkins.good_thing")
            if row.good_thing_enc
            else None
        ),
        note=(
            cipher.decrypt_str(row.note_enc, aad="daily_checkins.note")
            if row.note_enc
            else None
        ),
        ai_closing_note=cipher.decrypt_str(
            row.ai_closing_note_enc, aad="daily_checkins.ai_closing_note"
        )
        or "",
        created_at=row.created_at.isoformat(),
    )


def _serialize_offload(item: OffloadItem, cipher: FieldCipher) -> OffloadItemSchema:
    return OffloadItemSchema(
        id=item.id,
        text=cipher.decrypt_str(item.text_enc, aad="offload_items.text") or "",
        done=item.done,
        created_at=item.created_at.isoformat(),
    )


def _prewarm_matches_persona(
    prewarm_text: str,
    *,
    persona_mode: str,
    tone_preset: str,
    backoff_suggested: bool,
) -> bool:
    """Ensures a cached prewarm greeting matches the active persona, tone, and backoff state."""
    persona = get_persona_profile(persona_mode)
    if backoff_suggested:
        expected_greetings = (persona.greeting_backoff,)
    elif tone_preset == "tenang_minimalis":
        expected_greetings = persona.greeting_minimal
    else:
        expected_greetings = persona.greeting_hangat

    normalized = clean_human_prose(prewarm_text)
    return any(
        normalized.endswith(clean_human_prose(candidate))
        for candidate in expected_greetings
    )


@router.get("/tonight", response_model=CheckinTonightResponse)
def get_checkin_tonight(db: Session = Depends(get_db)) -> CheckinTonightResponse:
    cipher = get_cipher()
    user, prefs, _ = ensure_local_user_state(db, cipher)
    now_local = user_local_now(prefs.timezone)
    today_local = now_local.date()

    today_row = (
        db.query(DailyCheckin)
        .filter(
            DailyCheckin.user_id == user.id,
            DailyCheckin.checkin_date == today_local,
        )
        .one_or_none()
    )

    offload_rows = (
        db.query(OffloadItem)
        .filter(
            OffloadItem.user_id == user.id,
            (OffloadItem.checkin_date == today_local) | (OffloadItem.done.is_(False)),
        )
        .order_by(OffloadItem.created_at.asc())
        .all()
    )
    offload_items = [_serialize_offload(item, cipher) for item in offload_rows]

    misses = compute_consecutive_misses(db, user.id, today_local)
    backoff_suggested = misses >= 3

    eff_persona = normalize_persona_mode(getattr(prefs, "persona_mode", None))

    # Check if scheduler already prewarmed today's greeting
    start_of_day_utc = (
        now_local.replace(hour=0, minute=0, second=0, microsecond=0)
        .astimezone(dt.timezone.utc)
    )
    prewarm = (
        db.query(NotificationLog)
        .filter(
            NotificationLog.user_id == user.id,
            NotificationLog.created_at >= start_of_day_utc,
            NotificationLog.prewarmed_greeting_enc.is_not(None),
        )
        .order_by(NotificationLog.created_at.desc())
        .first()
    )
    prewarm_text = (
        (
            cipher.decrypt_str(
                prewarm.prewarmed_greeting_enc, aad="notification.prewarmed_greeting"
            )
            or ""
        )
        if prewarm and prewarm.prewarmed_greeting_enc
        else ""
    )
    # Regenerate greeting if prewarm is stale, uses 'Sahabat'/real name, or mismatches persona/tone.
    prewarm_usable = bool(
        prewarm_text
        and "sahabat" not in prewarm_text.lower()
        and (
            user.display_name.strip().lower() in ("", "sahabat")
            or user.display_name.strip().lower() not in prewarm_text.lower()
        )
        and (
            (eff_persona == "partner" and "sayang" in prewarm_text.lower())
            or (eff_persona != "partner" and "sayang" not in prewarm_text.lower())
        )
        and _prewarm_matches_persona(
            prewarm_text,
            persona_mode=eff_persona,
            tone_preset=prefs.tone_preset,
            backoff_suggested=backoff_suggested,
        )
    )
    if prewarm_usable:
        greeting = prewarm_text
    else:
        mem_rows = (
            db.query(EpisodicMemory)
            .filter(EpisodicMemory.user_id == user.id)
            .order_by(EpisodicMemory.created_at.desc())
            .limit(3)
            .all()
        )
        memories = [
            cipher.decrypt_str(m.summary_enc, aad="episodic_memories.summary") or ""
            for m in mem_rows
        ]
        greeting = build_tonight_greeting(
            persona_mode=eff_persona,
            tone_preset=prefs.tone_preset,
            memories=[m for m in memories if m],
            offload_count=sum(1 for x in offload_items if not x.done),
            backoff_suggested=backoff_suggested,
            today_date=today_local,
        )

    active_session = (
        db.query(ConversationSession)
        .filter(
            ConversationSession.user_id == user.id,
            ConversationSession.ended_at.is_(None),
            ConversationSession.started_at >= start_of_day_utc,
        )
        .order_by(ConversationSession.started_at.desc())
        .first()
    )

    return CheckinTonightResponse(
        date=today_local.isoformat(),
        scheduled_time=prefs.bedtime_checkin_time,
        in_bedtime_window=is_in_bedtime_window(now_local, prefs.bedtime_checkin_time),
        completed_today=today_row is not None,
        greeting=greeting,
        consecutive_misses=misses,
        backoff_suggested=backoff_suggested,
        today_checkin=_serialize_checkin(today_row, cipher) if today_row else None,
        offload_items=offload_items,
        active_session_id=active_session.id if active_session else None,
    )


@router.post("/quick", response_model=QuickCheckinResponse)
async def post_quick_checkin(
    payload: QuickCheckinRequest, db: Session = Depends(get_db)
) -> QuickCheckinResponse:
    cipher = get_cipher()
    user, prefs, _ = ensure_local_user_state(db, cipher)
    now_local = user_local_now(prefs.timezone)
    today_local = now_local.date()
    evidence = get_evidence_verifier()

    cleaned_offload = [t.strip() for t in payload.tomorrow_offload if t.strip()]
    closing = await generate_quick_checkin_closing(
        persona_mode=normalize_persona_mode(getattr(prefs, "persona_mode", None)),
        mood_valence=payload.mood_valence,
        arousal_level=payload.arousal_level,
        sleep_readiness=payload.sleep_readiness,
        tomorrow_offload=cleaned_offload,
        good_thing=payload.good_thing,
        note=payload.note,
        evidence=evidence,
    )

    existing = (
        db.query(DailyCheckin)
        .filter(
            DailyCheckin.user_id == user.id,
            DailyCheckin.checkin_date == today_local,
        )
        .one_or_none()
    )

    offload_enc = cipher.encrypt_json(cleaned_offload, aad="daily_checkins.tomorrow_offload")
    good_enc = (
        cipher.encrypt_str(payload.good_thing.strip(), aad="daily_checkins.good_thing")
        if payload.good_thing and payload.good_thing.strip()
        else None
    )
    note_enc = (
        cipher.encrypt_str(payload.note.strip(), aad="daily_checkins.note")
        if payload.note and payload.note.strip()
        else None
    )
    closing_enc = cipher.encrypt_str(closing.closing_note, aad="daily_checkins.ai_closing_note")
    assert closing_enc is not None

    if existing is None:
        existing = DailyCheckin(
            user_id=user.id,
            checkin_date=today_local,
            mode="quick",
            mood_valence=payload.mood_valence,
            arousal_level=payload.arousal_level,
            sleep_readiness=payload.sleep_readiness,
            tomorrow_offload_enc=offload_enc,
            good_thing_enc=good_enc,
            note_enc=note_enc,
            ai_closing_note_enc=closing_enc,
            risk_level=closing.risk_level,
        )
        db.add(existing)
    else:
        existing.mood_valence = payload.mood_valence
        existing.arousal_level = payload.arousal_level
        existing.sleep_readiness = payload.sleep_readiness
        existing.tomorrow_offload_enc = offload_enc
        existing.good_thing_enc = good_enc
        existing.note_enc = note_enc
        existing.ai_closing_note_enc = closing_enc
        existing.risk_level = max(existing.risk_level, closing.risk_level)

    # Sync non-duplicate offload items to OffloadItem drawer
    existing_items = (
        db.query(OffloadItem)
        .filter(
            OffloadItem.user_id == user.id,
            OffloadItem.checkin_date == today_local,
        )
        .all()
    )
    existing_texts = {
        (cipher.decrypt_str(it.text_enc, aad="offload_items.text") or "").strip().lower()
        for it in existing_items
    }
    for text in cleaned_offload:
        if text.lower() not in existing_texts:
            db.add(
                OffloadItem(
                    user_id=user.id,
                    checkin_date=today_local,
                    text_enc=cipher.encrypt_str(text, aad="offload_items.text") or "",
                    done=False,
                )
            )
            existing_texts.add(text.lower())

    if closing.risk_level >= 1:
        db.add(
            SafetyEvent(
                user_id=user.id,
                session_id=None,
                risk_level=closing.risk_level,
                detector_type=closing.detector_type,
                escalation_action=(
                    "deterministic_crisis_bypass" if closing.risk_level == 2 else "distress_notice"
                ),
                hotline_displayed=closing.crisis_card is not None,
            )
        )

    db.commit()
    db.refresh(existing)

    return QuickCheckinResponse(
        checkin=_serialize_checkin(existing, cipher),
        closing_note=closing.closing_note,
        risk_level=closing.risk_level,
        crisis_card=closing.crisis_card,
        citations=closing.citations,
    )


@router.post("/offload", response_model=OffloadCreateResponse, status_code=201)
def create_offload_item(
    payload: OffloadCreateRequest, db: Session = Depends(get_db)
) -> OffloadCreateResponse:
    cipher = get_cipher()
    user, prefs, _ = ensure_local_user_state(db, cipher)
    today_local = user_local_now(prefs.timezone).date()
    cleaned = payload.text.strip()
    if not cleaned:
        raise HTTPException(status_code=422, detail="Teks offload tidak boleh kosong.")

    pre = pre_screen_text(cleaned)
    item = OffloadItem(
        user_id=user.id,
        checkin_date=today_local,
        text_enc=cipher.encrypt_str(cleaned, aad="offload_items.text") or "",
        done=False,
    )
    db.add(item)
    if pre.risk_level >= 1:
        db.add(
            SafetyEvent(
                user_id=user.id,
                session_id=None,
                risk_level=pre.risk_level,
                detector_type=pre.detector_type,
                escalation_action=(
                    "deterministic_crisis_bypass" if pre.risk_level == 2 else "distress_notice"
                ),
                hotline_displayed=pre.crisis_card is not None,
            )
        )
    db.commit()
    db.refresh(item)

    evidence = get_evidence_verifier()
    scullin = evidence.get_by_id("scullin-2018-bedtime-writing") or evidence.get_for_modality(
        "bedtime_offload", limit=1
    )[0]
    return OffloadCreateResponse(
        id=item.id,
        text=cleaned,
        done=item.done,
        created_at=item.created_at.isoformat(),
        citation=scullin,
        risk_level=pre.risk_level,
        crisis_card=pre.crisis_card,
    )


@router.patch("/offload/{item_id}", response_model=OffloadItemSchema)
def patch_offload_item(
    item_id: str, payload: OffloadPatchRequest, db: Session = Depends(get_db)
) -> OffloadItemSchema:
    cipher = get_cipher()
    user, _, _ = ensure_local_user_state(db, cipher)
    item = (
        db.query(OffloadItem)
        .filter(OffloadItem.id == item_id, OffloadItem.user_id == user.id)
        .one_or_none()
    )
    if item is None:
        raise HTTPException(status_code=404, detail="Item offload tidak ditemukan.")

    if payload.done is not None:
        item.done = payload.done
    if payload.text is not None:
        cleaned = payload.text.strip()
        if not cleaned:
            raise HTTPException(status_code=422, detail="Teks offload tidak boleh kosong.")
        item.text_enc = cipher.encrypt_str(cleaned, aad="offload_items.text") or ""

    db.commit()
    db.refresh(item)
    return _serialize_offload(item, cipher)


@router.delete("/offload/{item_id}")
def delete_offload_item(item_id: str, db: Session = Depends(get_db)) -> dict[str, bool]:
    cipher = get_cipher()
    user, _, _ = ensure_local_user_state(db, cipher)
    item = (
        db.query(OffloadItem)
        .filter(OffloadItem.id == item_id, OffloadItem.user_id == user.id)
        .one_or_none()
    )
    if item is None:
        raise HTTPException(status_code=404, detail="Item offload tidak ditemukan.")
    db.delete(item)
    db.commit()
    return {"deleted": True}
