from __future__ import annotations

from sqlalchemy.orm import Session

from app.config import get_settings
from app.db.models import CaseFormulation, User, UserPreference
from crypto.cipher import FieldCipher

DEFAULT_LOCAL_USER_ID = "00000000-0000-4000-8000-000000000001"


def ensure_local_user_state(
    db: Session, cipher: FieldCipher
) -> tuple[User, UserPreference, CaseFormulation]:
    """Ensures the default local user, preference, and collaborative formulation exist."""
    settings = get_settings()
    user = db.get(User, DEFAULT_LOCAL_USER_ID)
    if user is None:
        user = User(id=DEFAULT_LOCAL_USER_ID, display_name="Sahabat")
        db.add(user)
        db.flush()

    prefs = (
        db.query(UserPreference)
        .filter(UserPreference.user_id == user.id)
        .one_or_none()
    )
    if prefs is None:
        prefs = UserPreference(
            user_id=user.id,
            timezone=settings.dreampsi_timezone,
            bedtime_checkin_time="22:00",
            tone_preset="hangat_santai",
            persona_mode="friend",
            llm_mode=settings.llm_mode,
            llm_base_url=settings.llm_base_url,
            llm_model=settings.llm_model,
        )
        db.add(prefs)
        db.flush()

    formulation = (
        db.query(CaseFormulation)
        .filter(CaseFormulation.user_id == user.id)
        .one_or_none()
    )
    if formulation is None:
        formulation = CaseFormulation(
            user_id=user.id,
            version=1,
            recurring_stressors_enc=cipher.encrypt_json([], aad="case_formulations.stressors"),
            thought_patterns_enc=cipher.encrypt_json([], aad="case_formulations.patterns"),
            protective_factors_enc=cipher.encrypt_json([], aad="case_formulations.protective"),
            act_values_enc=cipher.encrypt_json([], aad="case_formulations.values"),
            user_confirmed=False,
        )
        db.add(formulation)
        db.flush()

    db.commit()
    db.refresh(user)
    db.refresh(prefs)
    db.refresh(formulation)
    return user, prefs, formulation
