from __future__ import annotations

import datetime as dt
from zoneinfo import ZoneInfo

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from agents.companion import user_local_now
from agents.personas import get_persona_profile, normalize_persona_mode
from app.db.bootstrap import ensure_local_user_state
from app.db.database import get_db
from app.db.models import NotificationLog
from app.schemas import ProfileResponse, ProfileUpdateRequest
from crypto.cipher import FieldCipher, get_cipher

router = APIRouter(prefix="/api", tags=["profile"])


def _serialize_profile(user, prefs, cipher: FieldCipher) -> ProfileResponse:
    email_plain = (
        cipher.decrypt_str(prefs.email_enc, aad="user_preferences.email")
        if prefs.email_enc
        else None
    )
    persona = get_persona_profile(getattr(prefs, "persona_mode", None))
    return ProfileResponse(
        display_name=user.display_name,
        timezone=prefs.timezone,
        bedtime_checkin_time=prefs.bedtime_checkin_time,
        tone_preset=prefs.tone_preset,
        persona_mode=persona.mode,
        agent_name=persona.agent_name,
        user_address_term=persona.user_address_term,
        push_enabled=prefs.push_enabled,
        email_reminder_enabled=prefs.email_reminder_enabled,
        email=email_plain,
        consent_accepted=prefs.consent_accepted,
        consent_version=prefs.consent_version,
        consent_at=prefs.consent_at.isoformat() if prefs.consent_at else None,
        llm_mode=prefs.llm_mode,
        llm_base_url=prefs.llm_base_url,
        llm_model=prefs.llm_model,
        has_llm_api_key=bool(prefs.llm_api_key_enc),
    )


@router.get("/profile", response_model=ProfileResponse)
def get_profile(db: Session = Depends(get_db)) -> ProfileResponse:
    cipher = get_cipher()
    user, prefs, _ = ensure_local_user_state(db, cipher)
    return _serialize_profile(user, prefs, cipher)


@router.put("/profile", response_model=ProfileResponse)
def update_profile(
    payload: ProfileUpdateRequest, db: Session = Depends(get_db)
) -> ProfileResponse:
    cipher = get_cipher()
    user, prefs, _ = ensure_local_user_state(db, cipher)
    old_persona = normalize_persona_mode(getattr(prefs, "persona_mode", None))
    old_tone = prefs.tone_preset

    if payload.display_name is not None:
        user.display_name = payload.display_name.strip()

    if payload.timezone is not None:
        try:
            ZoneInfo(payload.timezone)
        except Exception as exc:
            raise HTTPException(status_code=422, detail="Timezone tidak valid.") from exc
        prefs.timezone = payload.timezone

    if payload.bedtime_checkin_time is not None:
        hh, mm = payload.bedtime_checkin_time.split(":")
        if not (0 <= int(hh) <= 23 and 0 <= int(mm) <= 59):
            raise HTTPException(status_code=422, detail="Format jam malam harus HH:MM (00:00-23:59).")
        prefs.bedtime_checkin_time = payload.bedtime_checkin_time

    if payload.tone_preset is not None:
        prefs.tone_preset = payload.tone_preset
    if payload.persona_mode is not None:
        prefs.persona_mode = normalize_persona_mode(payload.persona_mode)
    if payload.push_enabled is not None:
        prefs.push_enabled = payload.push_enabled
    if payload.email_reminder_enabled is not None:
        prefs.email_reminder_enabled = payload.email_reminder_enabled

    if payload.email is not None:
        cleaned_email = payload.email.strip()
        if cleaned_email:
            prefs.email_enc = cipher.encrypt_str(cleaned_email, aad="user_preferences.email")
            user.email_hash = cipher.hash_identifier(cleaned_email)
        else:
            prefs.email_enc = None
            user.email_hash = None

    if payload.consent_version is not None:
        prefs.consent_version = payload.consent_version
    if payload.consent_accepted is not None:
        prefs.consent_accepted = payload.consent_accepted
        if payload.consent_accepted and prefs.consent_at is None:
            prefs.consent_at = dt.datetime.now(dt.timezone.utc)
        elif not payload.consent_accepted:
            prefs.consent_at = None

    if payload.llm_mode is not None:
        prefs.llm_mode = payload.llm_mode
    if payload.llm_base_url is not None:
        prefs.llm_base_url = payload.llm_base_url.strip()
    if payload.llm_model is not None:
        prefs.llm_model = payload.llm_model.strip()
    if payload.llm_api_key is not None:
        key_clean = payload.llm_api_key.strip()
        prefs.llm_api_key_enc = (
            cipher.encrypt_str(key_clean, aad="user_preferences.llm_api_key")
            if key_clean
            else None
        )

    new_persona = normalize_persona_mode(getattr(prefs, "persona_mode", None))
    if new_persona != old_persona or prefs.tone_preset != old_tone:
        now_local = user_local_now(prefs.timezone)
        start_of_day_utc = (
            now_local.replace(hour=0, minute=0, second=0, microsecond=0)
            .astimezone(dt.timezone.utc)
        )
        (
            db.query(NotificationLog)
            .filter(
                NotificationLog.user_id == user.id,
                NotificationLog.created_at >= start_of_day_utc,
                NotificationLog.prewarmed_greeting_enc.is_not(None),
            )
            .update(
                {NotificationLog.prewarmed_greeting_enc: None},
                synchronize_session=False,
            )
        )

    db.commit()
    db.refresh(user)
    db.refresh(prefs)
    return _serialize_profile(user, prefs, cipher)
