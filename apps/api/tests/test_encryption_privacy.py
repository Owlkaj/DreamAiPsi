from __future__ import annotations

import sqlite3
from pathlib import Path

from fastapi.testclient import TestClient


def test_at_rest_encryption_hides_all_sensitive_plaintext_in_sqlite(
    client: TestClient, test_env: Path
) -> None:
    secret_chat = "RAHASIA_CURHAT_KONFLIK_KELUARGA_MALAM_INI_9912"
    secret_offload = "RAHASIA_OFFLOAD_EMAIL_BOS_BESOK_8831"
    secret_good = "RAHASIA_GOOD_THING_KOPI_SORE_7721"
    secret_note = "RAHASIA_CATATAN_CHECKIN_LELAH_6610"
    secret_stressor = "RAHASIA_STRESSOR_TEKANAN_KERJA_5509"
    secret_email = "rahasia.user.dreampsi@example.id"
    secret_api_key = "sk-rahasia-api-key-test-1234567890"
    secret_push_ep = "https://push.example.local/secret-endpoint-xyz-999"
    secret_p256dh = "BOrSecretP256dhKeyValueTest12345"
    secret_auth = "SecretAuthTokenValueTest987"

    # Update profile with email & llm_api_key
    prof = client.put(
        "/api/profile",
        json={
            "display_name": "Raka",
            "email": secret_email,
            "llm_api_key": secret_api_key,
            "consent_accepted": True,
        },
    )
    assert prof.status_code == 200
    assert prof.json()["has_llm_api_key"] is True
    assert "llm_api_key" not in prof.json()

    # Check-in + offload + chat + close session + formulation + push subscribe
    q_resp = client.post(
        "/api/checkin/quick",
        json={
            "mood_valence": 3,
            "arousal_level": 4,
            "sleep_readiness": 2,
            "tomorrow_offload": [secret_offload],
            "good_thing": secret_good,
            "note": secret_note,
        },
    )
    assert q_resp.status_code == 200

    c_resp = client.post(
        "/api/chat",
        json={"session_id": None, "message": secret_chat, "is_bedtime_mode": True},
    )
    assert c_resp.status_code == 200
    sid = c_resp.json()["session_id"]

    cl_resp = client.post(f"/api/sessions/{sid}/close")
    assert cl_resp.status_code == 200

    f_resp = client.put(
        "/api/formulation",
        json={"recurring_stressors": [secret_stressor], "user_confirmed": True},
    )
    assert f_resp.status_code == 200

    p_resp = client.post(
        "/api/push/subscribe",
        json={
            "endpoint": secret_push_ep,
            "keys": {"p256dh": secret_p256dh, "auth": secret_auth},
            "device_label": "Desktop Test",
        },
    )
    assert p_resp.status_code == 200

    # Verify master key file was auto-generated
    assert (test_env / ".master.key").exists()

    # Force WAL checkpoint & read raw SQLite bytes
    db_file = test_env / "dreampsi_test.db"
    conn = sqlite3.connect(db_file)
    conn.execute("PRAGMA wal_checkpoint(FULL)")
    conn.close()

    raw_bytes = db_file.read_bytes()
    for sensitive in [
        secret_chat,
        secret_offload,
        secret_good,
        secret_note,
        secret_stressor,
        secret_email,
        secret_api_key,
        secret_push_ep,
        secret_p256dh,
        secret_auth,
    ]:
        assert sensitive.encode("utf-8") not in raw_bytes, f"Plaintext leaked in DB: {sensitive}"

    # Verify export & purge
    exp_json = client.get("/api/privacy/export?format=json")
    assert exp_json.status_code == 200
    assert exp_json.json()["app"].startswith("DreamPsi")
    assert exp_json.json()["formulation"]["recurring_stressors"] == [secret_stressor]

    exp_md = client.get("/api/privacy/export?format=markdown")
    assert exp_md.status_code == 200
    assert "dreampsi-export-" in exp_md.headers.get("content-disposition", "")
    assert "# Ringkasan Refleksi Pribadi — DreamPsi" in exp_md.text
    assert "DreamPsi (Lara)" in exp_md.text
    assert "nania" not in exp_md.text.lower()
    assert secret_stressor in exp_md.text

    purge = client.delete("/api/privacy/purge")
    assert purge.status_code == 200
    assert purge.json()["purged"] is True

    # After purge, exported collections and DB bytes must be clean
    after_exp = client.get("/api/privacy/export?format=json").json()
    assert after_exp["sessions"] == []
    assert after_exp["checkins"] == []
    assert after_exp["memories"] == []
    assert after_exp["assessments"] == []
    assert after_exp["formulation"]["recurring_stressors"] == []

    post_purge_bytes = db_file.read_bytes()
    assert secret_chat.encode("utf-8") not in post_purge_bytes
    assert secret_api_key.encode("utf-8") not in post_purge_bytes


def test_config_prefers_existing_legacy_db_and_supports_env_aliases(
    tmp_path: Path, monkeypatch
) -> None:
    from app.config import Settings

    fresh_dir = tmp_path / "fresh"
    fresh_dir.mkdir()
    monkeypatch.delenv("DATABASE_URL", raising=False)
    monkeypatch.setenv("DREAMPSI_DATA_DIR", str(fresh_dir))
    monkeypatch.setenv("DREAMPSI_ENV", "production")
    s_fresh = Settings(_env_file=None)
    assert s_fresh.dreampsi_env == "production"
    assert s_fresh.effective_database_url.endswith("/fresh/dreampsi.db")

    legacy_dir = tmp_path / "legacy"
    legacy_dir.mkdir()
    (legacy_dir / "nania.db").write_bytes(b"")
    monkeypatch.delenv("DREAMPSI_DATA_DIR", raising=False)
    monkeypatch.delenv("DREAMPSI_ENV", raising=False)
    monkeypatch.setenv("NANIA_DATA_DIR", str(legacy_dir))
    monkeypatch.setenv("NANIA_ENV", "staging")
    s_legacy = Settings(_env_file=None)
    assert s_legacy.dreampsi_env == "staging"
    assert s_legacy.effective_database_url.endswith("/legacy/nania.db")
