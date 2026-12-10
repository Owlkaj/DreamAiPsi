from __future__ import annotations

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.db.bootstrap import ensure_local_user_state
from app.db.database import get_db
from app.db.models import PushSubscription
from app.schemas import (
    PushSubscribeRequest,
    PushSubscribeResponse,
    PushTestResponse,
    VapidPublicKeyResponse,
)
from crypto.cipher import get_cipher
from scheduler.nightly import dispatch_web_push, load_or_create_vapid_keys

router = APIRouter(prefix="/api/push", tags=["push"])


@router.get("/vapid-public-key", response_model=VapidPublicKeyResponse)
def get_vapid_public_key() -> VapidPublicKeyResponse:
    cipher = get_cipher()
    pub_key, _ = load_or_create_vapid_keys(cipher)
    return VapidPublicKeyResponse(public_key=pub_key, configured=bool(pub_key))


@router.post("/subscribe", response_model=PushSubscribeResponse)
def subscribe_push(
    payload: PushSubscribeRequest, db: Session = Depends(get_db)
) -> PushSubscribeResponse:
    cipher = get_cipher()
    user, prefs, _ = ensure_local_user_state(db, cipher)

    endpoint_clean = payload.endpoint.strip()
    existing_subs = (
        db.query(PushSubscription)
        .filter(PushSubscription.user_id == user.id)
        .all()
    )
    matched = None
    for sub in existing_subs:
        try:
            ep = cipher.decrypt_str(sub.endpoint_enc, aad="push.endpoint")
            if ep == endpoint_clean:
                matched = sub
                break
        except Exception:
            continue

    if matched is None:
        matched = PushSubscription(
            user_id=user.id,
            endpoint_enc=cipher.encrypt_str(endpoint_clean, aad="push.endpoint") or "",
            p256dh_enc=cipher.encrypt_str(payload.keys.p256dh, aad="push.p256dh") or "",
            auth_enc=cipher.encrypt_str(payload.keys.auth, aad="push.auth") or "",
            device_label=payload.device_label.strip() or "Browser Lokal",
            active=True,
        )
        db.add(matched)
    else:
        matched.p256dh_enc = cipher.encrypt_str(payload.keys.p256dh, aad="push.p256dh") or ""
        matched.auth_enc = cipher.encrypt_str(payload.keys.auth, aad="push.auth") or ""
        matched.device_label = payload.device_label.strip() or matched.device_label
        matched.active = True

    prefs.push_enabled = True
    db.commit()
    db.refresh(matched)
    return PushSubscribeResponse(
        subscribed=True,
        id=matched.id,
        device_label=matched.device_label,
    )


@router.post("/test", response_model=PushTestResponse)
def test_push(db: Session = Depends(get_db)) -> PushTestResponse:
    cipher = get_cipher()
    user, prefs, _ = ensure_local_user_state(db, cipher)
    attempted, delivered, payload, note = dispatch_web_push(
        db,
        cipher,
        user.id,
        persona_mode=getattr(prefs, "persona_mode", "friend"),
    )
    return PushTestResponse(
        sent=delivered > 0,
        attempted=attempted,
        delivered=delivered,
        payload=payload,
        note=note,
    )
