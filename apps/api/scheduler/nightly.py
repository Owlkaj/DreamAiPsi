from __future__ import annotations

import base64
import datetime as dt
import json
import logging
from functools import lru_cache
from pathlib import Path
from typing import Any

from apscheduler.schedulers.asyncio import AsyncIOScheduler
from cryptography.hazmat.primitives import serialization
from py_vapid import Vapid
from pywebpush import WebPushException, webpush
from sqlalchemy.orm import Session

from agents.companion import build_tonight_greeting, user_local_now
from agents.personas import get_persona_profile, normalize_persona_mode
from app.config import get_settings
from app.db.bootstrap import ensure_local_user_state
from app.db.database import SessionLocal
from app.db.models import DailyCheckin, NotificationLog, OffloadItem, PushSubscription
from crypto.cipher import FieldCipher, get_cipher

logger = logging.getLogger("dreampsi.scheduler")


def _vapid_public_b64(vapid: Vapid) -> str:
    raw_pub = vapid.public_key.public_bytes(
        serialization.Encoding.X962,
        serialization.PublicFormat.UncompressedPoint,
    )
    return base64.urlsafe_b64encode(raw_pub).rstrip(b"=").decode("ascii")


def load_or_create_vapid_keys(cipher: FieldCipher) -> tuple[str, str]:
    """Returns (public_key_b64, private_pem_str), generating local P-256 keys if missing."""
    settings = get_settings()
    if settings.vapid_public_key.strip() and settings.vapid_private_key.strip():
        return settings.vapid_public_key.strip(), settings.vapid_private_key.strip()

    key_file: Path = settings.vapid_keys_path
    if key_file.exists():
        try:
            data = json.loads(key_file.read_text(encoding="utf-8"))
            pub = str(data["public_key"])
            priv_pem = cipher.decrypt_str(data["private_pem_enc"], aad="vapid.private_pem")
            if pub and priv_pem:
                return pub, priv_pem
        except Exception:
            logger.warning("Regenerating unreadable local VAPID keys")

    vapid = Vapid()
    vapid.generate_keys()
    pub_b64 = _vapid_public_b64(vapid)
    priv_pem = vapid.private_pem().decode("utf-8")

    key_file.parent.mkdir(parents=True, exist_ok=True)
    key_file.write_text(
        json.dumps(
            {
                "public_key": pub_b64,
                "private_pem_enc": cipher.encrypt_str(priv_pem, aad="vapid.private_pem"),
            },
            indent=2,
        ),
        encoding="utf-8",
    )
    return pub_b64, priv_pem


def compute_consecutive_misses(db: Session, user_id: str, today_local: dt.date) -> int:
    rows = (
        db.query(DailyCheckin.checkin_date)
        .filter(DailyCheckin.user_id == user_id)
        .order_by(DailyCheckin.checkin_date.desc())
        .limit(14)
        .all()
    )
    dates = {r[0] for r in rows}
    if not dates:
        # First-day user shouldn't be flagged as missing 3 days immediately
        return 0
    if today_local in dates:
        return 0
    misses = 0
    cursor = today_local - dt.timedelta(days=1)
    for _ in range(14):
        if cursor in dates:
            break
        misses += 1
        cursor -= dt.timedelta(days=1)
    return misses


def build_lockscreen_neutral_payload(
    persona_mode: str = "friend",
    *,
    display_name: str | None = None,
) -> dict[str, str]:
    """Strict privacy payload: zero clinical words, zero curhatan details, zero real name."""
    _ = display_name
    persona = get_persona_profile(persona_mode)
    return {
        "title": persona.agent_name,
        "body": persona.lockscreen_push_body,
        "url": "/checkin/tonight",
    }


def dispatch_web_push(
    db: Session,
    cipher: FieldCipher,
    user_id: str,
    display_name: str | None = None,
    *,
    persona_mode: str = "friend",
) -> tuple[int, int, dict[str, str], str]:
    _ = display_name
    payload = build_lockscreen_neutral_payload(persona_mode=persona_mode)
    subs = (
        db.query(PushSubscription)
        .filter(PushSubscription.user_id == user_id, PushSubscription.active.is_(True))
        .all()
    )
    if not subs:
        return 0, 0, payload, "Belum ada perangkat PWA yang berlangganan Web Push."

    _, priv_pem = load_or_create_vapid_keys(cipher)
    settings = get_settings()
    delivered = 0
    attempted = len(subs)
    last_note = "Notifikasi malam terkirim."

    for sub in subs:
        endpoint = cipher.decrypt_str(sub.endpoint_enc, aad="push.endpoint") or ""
        p256dh = cipher.decrypt_str(sub.p256dh_enc, aad="push.p256dh") or ""
        auth = cipher.decrypt_str(sub.auth_enc, aad="push.auth") or ""
        sub_info = {
            "endpoint": endpoint,
            "keys": {"p256dh": p256dh, "auth": auth},
        }
        try:
            webpush(
                subscription_info=sub_info,
                data=json.dumps(payload, ensure_ascii=False),
                vapid_private_key=priv_pem,
                vapid_claims={"sub": settings.vapid_claims_sub},
                ttl=3600,
                timeout=8,
            )
            delivered += 1
        except WebPushException as exc:
            status_code = getattr(getattr(exc, "response", None), "status_code", None)
            if status_code in (404, 410):
                sub.active = False
            last_note = f"Push endpoint tidak merespons (HTTP {status_code or 'error'})."
        except Exception as exc:
            last_note = f"Pengiriman push tidak tercapai di lingkungan lokal ({type(exc).__name__})."

    db.commit()
    return attempted, delivered, payload, last_note


class NightlySchedulerService:
    """APScheduler background orchestrator for pre-warmed greetings, anti-fatigue backoff, and weekly checks."""

    def __init__(self) -> None:
        self._scheduler = AsyncIOScheduler()
        self._running = False

    @property
    def running(self) -> bool:
        return self._running and self._scheduler.running

    def start(self) -> None:
        if self._running:
            return
        self._scheduler.add_job(
            self.run_nightly_tick,
            "interval",
            minutes=15,
            id="dreampsi_nightly_tick",
            replace_existing=True,
            max_instances=1,
        )
        self._scheduler.start()
        self._running = True
        logger.info("Nightly scheduler started (15m interval)")

    def shutdown(self) -> None:
        if self._running:
            self._scheduler.shutdown(wait=False)
            self._running = False
            logger.info("Nightly scheduler stopped")

    async def run_nightly_tick(self) -> dict[str, Any]:
        cipher = get_cipher()
        db = SessionLocal()
        try:
            user, prefs, _ = ensure_local_user_state(db, cipher)
            now_local = user_local_now(prefs.timezone)
            today_local = now_local.date()

            misses = compute_consecutive_misses(db, user.id, today_local)
            backoff_active = misses >= 3

            try:
                hh, mm = prefs.bedtime_checkin_time.split(":", 1)
                bed_dt = now_local.replace(
                    hour=int(hh), minute=int(mm), second=0, microsecond=0
                )
            except Exception:
                bed_dt = now_local.replace(hour=22, minute=0, second=0, microsecond=0)

            minutes_until_bed = (bed_dt - now_local).total_seconds() / 60.0
            in_prewarm_window = -120 <= minutes_until_bed <= 15

            start_of_day_utc = (
                now_local.replace(hour=0, minute=0, second=0, microsecond=0)
                .astimezone(dt.timezone.utc)
            )
            already_logged = (
                db.query(NotificationLog)
                .filter(
                    NotificationLog.user_id == user.id,
                    NotificationLog.created_at >= start_of_day_utc,
                    NotificationLog.kind.in_(["prewarm", "push"]),
                )
                .first()
                is not None
            )

            prewarmed_created = False
            push_delivered = 0

            if in_prewarm_window and not already_logged:
                offload_count = (
                    db.query(OffloadItem)
                    .filter(
                        OffloadItem.user_id == user.id,
                        OffloadItem.checkin_date == today_local,
                        OffloadItem.done.is_(False),
                    )
                    .count()
                )
                eff_persona = normalize_persona_mode(getattr(prefs, "persona_mode", None))
                greeting = build_tonight_greeting(
                    persona_mode=eff_persona,
                    tone_preset=prefs.tone_preset,
                    memories=[],
                    offload_count=offload_count,
                    backoff_suggested=backoff_active,
                    today_date=today_local,
                )
                log_entry = NotificationLog(
                    user_id=user.id,
                    kind="prewarm",
                    scheduled_for=bed_dt.astimezone(dt.timezone.utc),
                    consecutive_misses=misses,
                    backoff_until=(
                        (now_local + dt.timedelta(days=7)).astimezone(dt.timezone.utc)
                        if backoff_active
                        else None
                    ),
                    prewarmed_greeting_enc=cipher.encrypt_str(
                        greeting, aad="notification.prewarmed_greeting"
                    ),
                )
                db.add(log_entry)
                db.commit()
                prewarmed_created = True

                # Send Web Push only when enabled, close to bedtime, and not in 3-day miss backoff
                if prefs.push_enabled and not backoff_active and -30 <= minutes_until_bed <= 5:
                    _, push_delivered, _, _ = dispatch_web_push(
                        db, cipher, user.id, persona_mode=eff_persona
                    )
                    log_entry.kind = "push"
                    log_entry.sent_at = dt.datetime.now(dt.timezone.utc)
                    db.commit()

            return {
                "date": today_local.isoformat(),
                "consecutive_misses": misses,
                "backoff_active": backoff_active,
                "prewarmed_created": prewarmed_created,
                "push_delivered": push_delivered,
            }
        finally:
            db.close()


@lru_cache(maxsize=1)
def get_scheduler_service() -> NightlySchedulerService:
    return NightlySchedulerService()
