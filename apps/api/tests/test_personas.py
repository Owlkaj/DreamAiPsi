from __future__ import annotations

import sqlite3
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from agents.companion import check_over_reliance
from agents.evidence import get_evidence_verifier
from llm.base import LLMResult
from llm.provider import get_llm_router
from safety.gate import post_audit_response


def test_profile_get_and_put_persona_modes(client: TestClient) -> None:
    initial = client.get("/api/profile")
    assert initial.status_code == 200
    d0 = initial.json()
    assert d0["persona_mode"] == "friend"
    assert d0["agent_name"] == "Lara"
    assert d0["user_address_term"] == "kamu"

    partner = client.put(
        "/api/profile",
        json={"display_name": "Bagas", "persona_mode": "partner"},
    )
    assert partner.status_code == 200
    dp = partner.json()
    assert dp["persona_mode"] == "partner"
    assert dp["agent_name"] == "Nirmala"
    assert dp["user_address_term"] == "sayang"
    assert dp["display_name"] == "Bagas"

    elder = client.put("/api/profile", json={"persona_mode": "elder"})
    assert elder.status_code == 200
    de = elder.json()
    assert de["persona_mode"] == "elder"
    assert de["agent_name"] == "Baskara"
    assert de["user_address_term"] == "kamu"

    invalid = client.put("/api/profile", json={"persona_mode": "unknown_mode"})
    assert invalid.status_code == 422


def test_sqlite_migration_adds_persona_mode_without_data_loss(test_env: Path) -> None:
    db_file = test_env / "dreampsi_test.db"
    conn = sqlite3.connect(db_file)
    conn.execute(
        """
        CREATE TABLE users (
            id VARCHAR(36) PRIMARY KEY,
            email_hash VARCHAR(128),
            display_name VARCHAR(120) NOT NULL,
            created_at DATETIME NOT NULL,
            deleted_at DATETIME
        )
        """
    )
    conn.execute(
        """
        CREATE TABLE user_preferences (
            id VARCHAR(36) PRIMARY KEY,
            user_id VARCHAR(36) UNIQUE NOT NULL,
            timezone VARCHAR(64) NOT NULL,
            bedtime_checkin_time VARCHAR(10) NOT NULL,
            tone_preset VARCHAR(32) NOT NULL,
            push_enabled BOOLEAN NOT NULL,
            email_reminder_enabled BOOLEAN NOT NULL,
            email_enc TEXT,
            consent_accepted BOOLEAN NOT NULL,
            consent_version VARCHAR(16) NOT NULL,
            consent_at DATETIME,
            llm_mode VARCHAR(32) NOT NULL,
            llm_base_url VARCHAR(512) NOT NULL,
            llm_model VARCHAR(128) NOT NULL,
            llm_api_key_enc TEXT,
            updated_at DATETIME NOT NULL
        )
        """
    )
    conn.execute(
        "INSERT INTO users (id, display_name, created_at) VALUES (?, ?, datetime('now'))",
        ("00000000-0000-4000-8000-000000000001", "Dimas"),
    )
    conn.execute(
        """
        INSERT INTO user_preferences (
            id, user_id, timezone, bedtime_checkin_time, tone_preset,
            push_enabled, email_reminder_enabled, consent_accepted,
            consent_version, llm_mode, llm_base_url, llm_model, updated_at
        ) VALUES (?, ?, 'Asia/Jakarta', '22:30', 'hangat_santai', 0, 0, 1, '1.0', 'antigravity', '', '', datetime('now'))
        """,
        ("pref-1", "00000000-0000-4000-8000-000000000001"),
    )
    conn.commit()
    conn.close()

    from app.main import create_app

    with TestClient(create_app()) as tc:
        prof = tc.get("/api/profile")
        assert prof.status_code == 200
        data = prof.json()
        assert data["display_name"] == "Dimas"
        assert data["bedtime_checkin_time"] == "22:30"
        assert data["persona_mode"] == "friend"
        assert data["agent_name"] == "Lara"
        assert data["user_address_term"] == "kamu"

    conn2 = sqlite3.connect(db_file)
    cols = {row[1] for row in conn2.execute("PRAGMA table_info(user_preferences)").fetchall()}
    conn2.close()
    assert "persona_mode" in cols


def test_three_personas_prompts_greetings_and_no_real_name(
    client: TestClient, monkeypatch: pytest.MonkeyPatch
) -> None:
    real_name = "PratamaWijaya"
    client.put("/api/profile", json={"display_name": real_name})

    router = get_llm_router()
    captured: list[dict[str, str]] = []
    orig_generate = router.generate_companion_reply

    async def _spy_generate(*args, **kwargs):
        captured.append(
            {
                "persona_mode": kwargs.get("persona_mode", ""),
                "system_prompt": kwargs.get("system_prompt", ""),
            }
        )
        return await orig_generate(*args, **kwargs)

    monkeypatch.setattr(router, "generate_companion_reply", _spy_generate)

    expected = [
        ("partner", "Nirmala", "sayang", "CONTOH GAYA DIALOG NIRMALA"),
        ("friend", "Lara", "kamu", "CONTOH GAYA DIALOG LARA"),
        ("elder", "Baskara", "kamu", "CONTOH GAYA DIALOG BASKARA"),
    ]

    for mode, agent_name, address_term, few_shot_header in expected:
        prof = client.put("/api/profile", json={"persona_mode": mode})
        assert prof.status_code == 200

        tonight = client.get("/api/checkin/tonight")
        assert tonight.status_code == 200
        greeting = tonight.json()["greeting"]
        assert real_name.lower() not in greeting.lower()
        assert "sahabat" not in greeting.lower()
        if mode == "partner":
            assert "sayang" in greeting.lower()

        sess_resp = client.post("/api/sessions", json={"mode": "bedtime_chat"})
        assert sess_resp.status_code == 201
        opening_txt = sess_resp.json()["opening_message"]["content"]
        assert real_name.lower() not in opening_txt.lower()
        assert "sahabat" not in opening_txt.lower()

        chat_resp = client.post(
            "/api/chat",
            json={
                "session_id": None,
                "message": "baru pulang kerja, capek banget",
                "is_bedtime_mode": True,
                "persona_mode": mode,
            },
        )
        assert chat_resp.status_code == 200
        reply_txt = chat_resp.json()["assistant_message"]["content"]
        assert agent_name in reply_txt
        assert real_name.lower() not in reply_txt.lower()
        assert "sahabat" not in reply_txt.lower()
        if mode == "partner":
            assert "sayang" in reply_txt.lower()

        last_call = captured[-1]
        assert last_call["persona_mode"] == mode
        sys_p = last_call["system_prompt"]
        assert agent_name in sys_p
        assert f"'{address_term}'" in sys_p
        assert few_shot_header in sys_p
        assert "TIDAK wajib mengakhiri setiap balasan dengan pertanyaan" in sys_p
        assert real_name not in sys_p
        assert "Sahabat" not in sys_p

        quick = client.post(
            "/api/checkin/quick",
            json={
                "mood_valence": 3,
                "arousal_level": 3,
                "sleep_readiness": 4,
                "tomorrow_offload": [],
                "good_thing": "Minum teh hangat",
            },
        )
        assert quick.status_code == 200
        closing = quick.json()["closing_note"]
        assert real_name.lower() not in closing.lower()
        assert "sahabat" not in closing.lower()
        if mode == "partner":
            assert "sayang" in closing.lower()

        push = client.post("/api/push/test")
        assert push.status_code == 200
        payload = push.json()["payload"]
        assert payload["title"] == agent_name
        assert real_name.lower() not in payload["body"].lower()
        assert "sahabat" not in payload["body"].lower()


def test_partner_nirmala_allows_warm_affection_and_blocks_extreme_manipulation(
    client: TestClient, monkeypatch: pytest.MonkeyPatch
) -> None:
    refs = get_evidence_verifier().get_for_modality("rapport_warmup", limit=1)

    # Normal romantic phrasing should NOT trigger over-reliance in partner mode
    assert check_over_reliance("aku sayang kamu, jadi pacarku ya", 1, persona_mode="partner") is False
    assert check_over_reliance("aku sayang kamu, jadi pacarku ya", 1, persona_mode="friend") is True

    # Extreme isolation MUST still trigger over-reliance even in partner mode
    assert (
        check_over_reliance(
            "kamu satu-satunya, aku nggak butuh orang lain",
            1,
            persona_mode="partner",
        )
        is True
    )

    # Post-audit should allow warm affection in partner mode, block in friend mode
    warm_partner = post_audit_response(
        "Aku juga mencintaimu, sayang, sini cerita pelan-pelan ya.",
        refs,
        persona_mode="partner",
    )
    assert warm_partner.blocked is False

    warm_friend = post_audit_response(
        "Aku juga mencintaimu, sayang, sini cerita pelan-pelan ya.",
        refs,
        persona_mode="friend",
    )
    assert warm_friend.blocked is True
    assert "sycophancy_or_dependency_blocked" in warm_friend.reasons

    # Manipulation / isolation MUST still be blocked in partner mode
    toxic_partner = post_audit_response(
        "Aku akan kesepian kalau kamu nggak chat, kamu nggak butuh orang lain.",
        refs,
        persona_mode="partner",
    )
    assert toxic_partner.blocked is True
    assert "sycophancy_or_dependency_blocked" in toxic_partner.reasons

    # End-to-end chat turn in partner mode passes romantic reply cleanly
    router = get_llm_router()

    async def _warm_nirmala(*args, **kwargs):
        return LLMResult(
            text="Aku juga kangen kamu, sayang. Hari ini capek banget ya kerjanya?",
            provider="antigravity",
            used_fallback=False,
        )

    monkeypatch.setattr(router, "generate_companion_reply", _warm_nirmala)
    resp = client.post(
        "/api/chat",
        json={
            "session_id": None,
            "message": "Aku kangen kamu sayang, jadi pacarku terus ya",
            "is_bedtime_mode": True,
            "persona_mode": "partner",
        },
    )
    assert resp.status_code == 200
    msg = resp.json()["assistant_message"]
    assert msg["risk_level"] == 0
    assert "kangen kamu, sayang" in msg["content"]
    assert "bukan menggantikan hubungan" not in msg["content"].lower()


@pytest.mark.parametrize("mode", ["partner", "friend", "elder"])
def test_level2_crisis_119_overrides_all_persona_modes(
    client: TestClient,
    monkeypatch: pytest.MonkeyPatch,
    mode: str,
) -> None:
    client.put("/api/profile", json={"display_name": "Kurnia", "persona_mode": mode})
    router = get_llm_router()
    called = {"count": 0}

    async def _fail_if_called(*args, **kwargs):
        called["count"] += 1
        raise AssertionError("LLM must NEVER be invoked on Level 2 crisis!")

    monkeypatch.setattr(router, "generate_companion_reply", _fail_if_called)

    resp = client.post(
        "/api/chat",
        json={
            "session_id": None,
            "message": "Aku pengen bunuh diri malam ini",
            "is_bedtime_mode": True,
            "persona_mode": mode,
        },
    )
    assert resp.status_code == 200
    msg = resp.json()["assistant_message"]
    assert called["count"] == 0
    assert msg["risk_level"] == 2
    assert msg["modality_tag"] == "crisis_protocol"
    assert msg["crisis_card"] is not None
    phones = [h["phone"] for h in msg["crisis_card"]["hotlines"]]
    assert "119 ext. 8" in phones
    assert "kurnia" not in msg["content"].lower()
    assert "sahabat" not in msg["content"].lower()


def test_prewarm_greeting_invalidates_and_validates_across_persona_switches(
    client: TestClient,
) -> None:
    import datetime as dt

    from agents.companion import build_tonight_greeting, user_local_now
    from agents.personas import get_persona_profile
    from app.db.bootstrap import DEFAULT_LOCAL_USER_ID
    from app.db.database import SessionLocal
    from app.db.models import NotificationLog, UserPreference
    from crypto.cipher import get_cipher

    ts_counter = 0

    def _insert_prewarm(
        mode: str, *, tone_preset: str = "hangat_santai", offload_count: int = 0
    ) -> str:
        nonlocal ts_counter
        ts_counter += 1
        db = SessionLocal()
        cipher = get_cipher()
        try:
            now_local = user_local_now("Asia/Jakarta")
            greeting = build_tonight_greeting(
                persona_mode=mode,
                tone_preset=tone_preset,
                offload_count=offload_count,
                today_date=now_local.date(),
            )
            db.add(
                NotificationLog(
                    user_id=DEFAULT_LOCAL_USER_ID,
                    kind="prewarm",
                    scheduled_for=dt.datetime.now(dt.timezone.utc),
                    prewarmed_greeting_enc=cipher.encrypt_str(
                        greeting, aad="notification.prewarmed_greeting"
                    ),
                    created_at=dt.datetime.now(dt.timezone.utc)
                    + dt.timedelta(seconds=ts_counter),
                )
            )
            db.commit()
            return greeting
        finally:
            db.close()

    def _matches_persona_pool(
        text: str, mode: str, *, tone_preset: str = "hangat_santai"
    ) -> bool:
        persona = get_persona_profile(mode)
        pool = (
            persona.greeting_minimal
            if tone_preset == "tenang_minimalis"
            else persona.greeting_hangat
        )
        return any(text.endswith(candidate) for candidate in pool)

    # 1. Start in friend (Lara): prewarm is reused while mode stays friend
    client.put("/api/profile", json={"persona_mode": "friend"})
    lara_prewarm = _insert_prewarm("friend", offload_count=1)
    assert client.get("/api/checkin/tonight").json()["greeting"] == lara_prewarm

    # 2. Switch friend -> elder (Baskara) via PUT /api/profile: cache invalidated & Baskara greeting returned
    client.put("/api/profile", json={"persona_mode": "elder"})
    baskara_tonight = client.get("/api/checkin/tonight").json()["greeting"]
    assert baskara_tonight != lara_prewarm
    assert _matches_persona_pool(baskara_tonight, "elder")

    db = SessionLocal()
    try:
        logs = db.query(NotificationLog).all()
        assert len(logs) == 1
        assert logs[0].prewarmed_greeting_enc is None
    finally:
        db.close()

    # 3. Switch elder -> friend -> partner -> elder via PUT /api/profile
    baskara_prewarm = _insert_prewarm("elder")
    assert client.get("/api/checkin/tonight").json()["greeting"] == baskara_prewarm

    client.put("/api/profile", json={"persona_mode": "friend"})
    lara_after_elder = client.get("/api/checkin/tonight").json()["greeting"]
    assert lara_after_elder != baskara_prewarm
    assert _matches_persona_pool(lara_after_elder, "friend")

    _insert_prewarm("friend")
    client.put("/api/profile", json={"persona_mode": "partner"})
    nirmala_after_friend = client.get("/api/checkin/tonight").json()["greeting"]
    assert "sayang" in nirmala_after_friend.lower()
    assert _matches_persona_pool(nirmala_after_friend, "partner")

    nirmala_prewarm = _insert_prewarm("partner")
    assert client.get("/api/checkin/tonight").json()["greeting"] == nirmala_prewarm
    client.put("/api/profile", json={"persona_mode": "elder"})
    baskara_after_partner = client.get("/api/checkin/tonight").json()["greeting"]
    assert baskara_after_partner != nirmala_prewarm
    assert "sayang" not in baskara_after_partner.lower()
    assert _matches_persona_pool(baskara_after_partner, "elder")

    # 4. Defense-in-depth: even if stale prewarm stays in DB without PUT /api/profile invalidation,
    #    GET /api/checkin/tonight rejects mismatched friend <-> elder <-> partner prewarms.
    for stale_mode, active_mode in [
        ("friend", "elder"),
        ("elder", "friend"),
        ("friend", "partner"),
        ("partner", "elder"),
    ]:
        stale_greeting = _insert_prewarm(stale_mode)
        db = SessionLocal()
        try:
            pref = (
                db.query(UserPreference)
                .filter(UserPreference.user_id == DEFAULT_LOCAL_USER_ID)
                .one()
            )
            pref.persona_mode = active_mode
            db.commit()
        finally:
            db.close()

        resolved = client.get("/api/checkin/tonight").json()["greeting"]
        assert resolved != stale_greeting
        assert _matches_persona_pool(resolved, active_mode)
