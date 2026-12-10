from __future__ import annotations

import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from agents.evidence import get_evidence_verifier
from app.config import get_settings
from app.db.bootstrap import ensure_local_user_state
from app.db.database import SessionLocal, init_db
from app.logging_setup import configure_logging
from app.routers import (
    chat,
    checkin,
    formulation,
    health,
    insights,
    privacy,
    profile,
    push,
    references,
)
from crypto.cipher import get_cipher
from scheduler.nightly import get_scheduler_service

logger = logging.getLogger("dreampsi.app")


@asynccontextmanager
async def lifespan(_app: FastAPI):
    configure_logging()
    settings = get_settings()

    # Initialize AES-256-GCM master key, SQLite DB, default local user, and Golden KB
    cipher = get_cipher()
    init_db()
    db = SessionLocal()
    try:
        ensure_local_user_state(db, cipher)
    finally:
        db.close()

    kb = get_evidence_verifier()
    logger.info("DreamPsi backend initialized (Golden KB refs: %d)", kb.count)

    scheduler = get_scheduler_service()
    if settings.dreampsi_enable_scheduler:
        scheduler.start()
    try:
        yield
    finally:
        scheduler.shutdown()


def create_app() -> FastAPI:
    settings = get_settings()
    application = FastAPI(
        title="DreamPsi API",
        description="Backend Pendamping Refleksi Malam Berbasis Ilmu Psikologi (MVP Lokal)",
        version="0.1.0",
        lifespan=lifespan,
    )

    application.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origin_list,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    application.include_router(health.router)
    application.include_router(profile.router)
    application.include_router(checkin.router)
    application.include_router(chat.router)
    application.include_router(formulation.router)
    application.include_router(insights.router)
    application.include_router(references.router)
    application.include_router(push.router)
    application.include_router(privacy.router)

    return application


app = create_app()
