from __future__ import annotations

import httpx
import pytest
from fastapi.testclient import TestClient

from llm.provider import get_llm_router


def test_full_checkin_offload_chat_formulation_insights_push_flow(
    client: TestClient,
) -> None:
    # 1. Health check (Antigravity SDK status honest even without GEMINI_API_KEY)
    health = client.get("/api/health")
    assert health.status_code == 200
    h = health.json()
    assert h["status"] == "ok"
    assert h["app"] == "DreamPsi"
    assert h["llm_mode"] == "antigravity"
    assert h["llm_ready"] is False
    assert "google-antigravity SDK" in h["llm_detail"]
    assert h["database"] == "sqlite_encrypted"
    assert h["golden_kb_count"] == 38

    # 2. Tonight check-in
    tonight = client.get("/api/checkin/tonight")
    assert tonight.status_code == 200
    assert tonight.json()["completed_today"] is False

    # 3. Offload CRUD
    off_create = client.post(
        "/api/checkin/offload",
        json={"text": "Siapkan materi presentasi besok pagi"},
    )
    assert off_create.status_code == 201
    off_id = off_create.json()["id"]
    assert off_create.json()["citation"]["id"] == "scullin-2018-bedtime-writing"

    off_patch = client.patch(f"/api/checkin/offload/{off_id}", json={"done": True})
    assert off_patch.status_code == 200
    assert off_patch.json()["done"] is True

    # 4. Quick check-in
    quick = client.post(
        "/api/checkin/quick",
        json={
            "mood_valence": 3,
            "arousal_level": 4,
            "sleep_readiness": 2,
            "tomorrow_offload": ["Balas email dosen jam 9 pagi"],
            "good_thing": "Sempat jalan santai sore 15 menit",
            "note": "Sedikit tegang tapi lega",
        },
    )
    assert quick.status_code == 200
    assert quick.json()["risk_level"] == 0
    assert len(quick.json()["citations"]) >= 1

    # 5. Session create, chat, list, messages, close (summarizer)
    sess_resp = client.post("/api/sessions", json={"mode": "bedtime_chat"})
    assert sess_resp.status_code == 201
    sid = sess_resp.json()["session"]["id"]

    chat_resp = client.post(
        "/api/chat",
        json={
            "session_id": sid,
            "message": "Malam Lara, kepalaku masih muter soal deadline tugas kantor besok nih.",
            "is_bedtime_mode": True,
        },
    )
    assert chat_resp.status_code == 200
    assert chat_resp.json()["assistant_message"]["modality_tag"] == "bedtime_offload"
    assert "fallback" in chat_resp.json()["assistant_message"]["content"].lower()

    msgs = client.get(f"/api/sessions/{sid}/messages")
    assert msgs.status_code == 200
    assert len(msgs.json()["messages"]) == 3  # opening + user + assistant

    close_resp = client.post(f"/api/sessions/{sid}/close")
    assert close_resp.status_code == 200
    assert close_resp.json()["closed"] is True
    assert close_resp.json()["new_memories_count"] >= 1
    assert close_resp.json()["formulation_updated"] is True

    # Memories & Formulation check + delete memory + delete offload
    mems = client.get("/api/memories").json()["memories"]
    assert len(mems) >= 1
    mem_del = client.delete(f"/api/memories/{mems[0]['id']}")
    assert mem_del.status_code == 200

    off_del = client.delete(f"/api/checkin/offload/{off_id}")
    assert off_del.status_code == 200

    # 6. Weekly insights generate + read
    gen_insight = client.post("/api/insights/weekly/generate")
    assert gen_insight.status_code == 200
    assert "check-in" in gen_insight.json()["pattern_summary"].lower()

    insights = client.get("/api/insights/weekly")
    assert insights.status_code == 200
    assert len(insights.json()["daily_points"]) == 1
    assert insights.json()["latest_review"] is not None

    # 7. VAPID Web Push & strict lockscreen privacy payload
    vapid = client.get("/api/push/vapid-public-key")
    assert vapid.status_code == 200
    assert vapid.json()["configured"] is True
    assert len(vapid.json()["public_key"]) >= 80

    sub = client.post(
        "/api/push/subscribe",
        json={
            "endpoint": "https://fcm.googleapis.com/fcm/send/fake-local-test",
            "keys": {"p256dh": "test-p256dh", "auth": "test-auth"},
            "device_label": "Chrome Lokal",
        },
    )
    assert sub.status_code == 200
    assert sub.json()["subscribed"] is True

    push_test = client.post("/api/push/test")
    assert push_test.status_code == 200
    payload = push_test.json()["payload"]
    assert payload["title"] == "Lara"
    assert payload["url"] == "/checkin/tonight"
    assert "sahabat" not in payload["body"].lower()
    assert "deadline" not in payload["body"].lower()
    assert "tegang" not in payload["body"].lower()


def test_openai_compatible_adapter_with_mocked_http(
    client: TestClient, monkeypatch: pytest.MonkeyPatch
) -> None:
    prof = client.put(
        "/api/profile",
        json={
            "llm_mode": "openai_compatible",
            "llm_base_url": "http://localhost:11434/v1",
            "llm_model": "gemma3:4b",
            "llm_api_key": "local-key",
        },
    )
    assert prof.status_code == 200

    health = client.get("/api/health").json()
    assert health["llm_mode"] == "openai_compatible"
    assert health["llm_ready"] is True

    class _MockResponse:
        def raise_for_status(self):
            return None

        def json(self):
            return {
                "choices": [
                    {
                        "message": {
                            "content": "Malam Sahabat, wajar kok kalau pikiran masih ramai. Yuk parkir langkah kecil buat besok."
                        }
                    }
                ]
            }

    async def _mock_post(self, url, **kwargs):
        assert url == "http://localhost:11434/v1/chat/completions"
        return _MockResponse()

    monkeypatch.setattr(httpx.AsyncClient, "post", _mock_post)

    chat_resp = client.post(
        "/api/chat",
        json={"session_id": None, "message": "Besok ada rapat penting", "is_bedtime_mode": True},
    )
    assert chat_resp.status_code == 200
    assert "parkir langkah kecil buat besok" in chat_resp.json()["assistant_message"]["content"]
    assert get_llm_router() is not None


def test_antigravity_runtime_failure_falls_back_cleanly(
    client: TestClient, monkeypatch: pytest.MonkeyPatch
) -> None:
    client.put(
        "/api/profile",
        json={"llm_mode": "antigravity", "llm_api_key": "dummy-invalid-key"},
    )
    health = client.get("/api/health").json()
    assert health["llm_mode"] == "antigravity"
    assert health["llm_ready"] is True

    async def _raise_runtime(*args, **kwargs):
        raise RuntimeError("simulated runtime auth failure")

    monkeypatch.setattr("llm.provider.generate_with_antigravity", _raise_runtime)

    resp = client.post(
        "/api/chat",
        json={"session_id": None, "message": "Aku cemas soal presentasi besok", "is_bedtime_mode": True},
    )
    assert resp.status_code == 200
    content = resp.json()["assistant_message"]["content"]
    assert "fallback" in content.lower()


def test_scheduler_backoff_after_three_missed_days(client: TestClient) -> None:
    import datetime as dt
    from app.db.bootstrap import DEFAULT_LOCAL_USER_ID
    from app.db.database import SessionLocal
    from app.db.models import DailyCheckin
    from crypto.cipher import get_cipher
    from scheduler.nightly import compute_consecutive_misses

    db = SessionLocal()
    cipher = get_cipher()
    try:
        old_date = dt.date.today() - dt.timedelta(days=4)
        db.add(
            DailyCheckin(
                user_id=DEFAULT_LOCAL_USER_ID,
                checkin_date=old_date,
                mode="quick",
                mood_valence=3,
                arousal_level=3,
                sleep_readiness=3,
                tomorrow_offload_enc=cipher.encrypt_json([], aad="daily_checkins.tomorrow_offload"),
                ai_closing_note_enc=cipher.encrypt_str("ok", aad="daily_checkins.ai_closing_note") or "",
                risk_level=0,
            )
        )
        db.commit()
        misses = compute_consecutive_misses(db, DEFAULT_LOCAL_USER_ID, dt.date.today())
        assert misses >= 3
    finally:
        db.close()

    tonight = client.get("/api/checkin/tonight")
    assert tonight.status_code == 200
    assert tonight.json()["consecutive_misses"] >= 3
    assert tonight.json()["backoff_suggested"] is True
