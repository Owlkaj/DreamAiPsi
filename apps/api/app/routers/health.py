from __future__ import annotations

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from agents.evidence import get_evidence_verifier
from app.db.bootstrap import ensure_local_user_state
from app.db.database import get_db
from app.schemas import HealthResponse
from crypto.cipher import get_cipher
from llm.provider import get_llm_router
from scheduler.nightly import get_scheduler_service

router = APIRouter(prefix="/api", tags=["health"])


@router.get("/health", response_model=HealthResponse)
def get_health(db: Session = Depends(get_db)) -> HealthResponse:
    cipher = get_cipher()
    _, prefs, _ = ensure_local_user_state(db, cipher)

    api_key_plain = (
        cipher.decrypt_str(prefs.llm_api_key_enc, aad="user_preferences.llm_api_key")
        if prefs.llm_api_key_enc
        else ""
    )
    llm_router = get_llm_router()
    llm_cfg = llm_router.resolve_config(
        pref_mode=prefs.llm_mode,
        pref_base_url=prefs.llm_base_url,
        pref_model=prefs.llm_model,
        pref_api_key=api_key_plain,
    )
    llm_status = llm_router.check_health(llm_cfg)
    evidence = get_evidence_verifier()
    scheduler = get_scheduler_service()

    return HealthResponse(
        status="ok",
        app="DreamPsi",
        llm_mode=llm_status.mode,
        llm_ready=llm_status.ready,
        llm_detail=llm_status.detail,
        database="sqlite_encrypted",
        golden_kb_count=evidence.count,
        scheduler_running=scheduler.running,
    )
