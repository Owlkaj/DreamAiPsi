from __future__ import annotations

import datetime as dt
import re

import pytest
from fastapi.testclient import TestClient

from agents.companion import (
    _build_system_prompt,
    build_tonight_greeting,
    extract_recent_assistant_questions,
    select_modality,
)
from agents.evidence import get_evidence_verifier
from llm.base import LLMResult
from llm.fallback import fallback_companion_reply
from llm.provider import get_llm_router
from safety.gate import clean_human_prose, crisis_response_text


def _strip_fallback_notice(text: str) -> str:
    stripped = re.sub(r"\n*_\(Mode fallback terstruktur.*?\)_\s*$", "", text, flags=re.IGNORECASE)
    stripped = re.sub(
        r"\n*Catatan:\s*saat ini\s+[A-Za-z0-9_]+\s+memakai respons fallback terstruktur lokal.*$",
        "",
        stripped,
        flags=re.IGNORECASE,
    )
    return stripped.strip()


def _assert_no_markdown_or_dashes(text: str) -> None:
    assert "*" not in text, f"Unexpected '*' in: {text!r}"
    assert "_" not in text, f"Unexpected '_' in: {text!r}"
    assert "`" not in text, f"Unexpected '`' in: {text!r}"
    assert "—" not in text, f"Unexpected em-dash '—' in: {text!r}"
    assert "–" not in text, f"Unexpected en-dash '–' in: {text!r}"
    assert "--" not in text, f"Unexpected double-dash '--' in: {text!r}"
    assert "•" not in text, f"Unexpected bullet '•' in: {text!r}"
    assert not re.search(r"(?m)^\s*[-*•+]\s+", text), f"Unexpected bullet prefix in: {text!r}"
    assert not re.search(r"(?m)^\s*#{1,6}\s+", text), f"Unexpected heading in: {text!r}"


def test_clean_human_prose_removes_markdown_bullets_and_dashes_preserves_urls() -> None:
    raw = (
        "## Malam Raka\n"
        "Aku dengar **beban pikiranmu** *berat sekali* _malam ini_ — pelan-pelan ya.\n"
        "- Pilihan pertama: badan pegal\n"
        "* Pilihan kedua: kepala ramai\n"
        "• Pilihan ketiga: capek sosial -- tinggal pilih `satu` saja.\n"
        "Skala 1–10 atau 1—5 ya. Info resmi: https://www.healing119.id/ dan https://example.org/a_b--c/1-2"
    )
    cleaned = clean_human_prose(raw)
    _assert_no_markdown_or_dashes(
        re.sub(r"https?://\S+", "", cleaned)
    )
    assert "beban pikiranmu" in cleaned
    assert "berat sekali" in cleaned
    assert "malam ini" in cleaned
    assert "pelan-pelan" in cleaned
    assert "1 sampai 10" in cleaned
    assert "1 sampai 5" in cleaned
    assert "https://www.healing119.id/" in cleaned
    assert "https://example.org/a_b--c/1-2" in cleaned


def test_greetings_fallback_and_crisis_prose_have_no_markdown_or_em_dashes() -> None:
    for mode in ("partner", "friend", "elder"):
        for offset in range(4):
            day = dt.date(2026, 12, 1) + dt.timedelta(days=offset)
            for tone in ("hangat_santai", "tenang_minimalis"):
                for backoff in (False, True):
                    g = build_tonight_greeting(
                        persona_mode=mode,
                        display_name="Raka",
                        tone_preset=tone,
                        memories=["Sempat lelah setelah rapat."],
                        offload_count=1 if offset % 2 == 0 else 0,
                        backoff_suggested=backoff,
                        today_date=day,
                    )
                    _assert_no_markdown_or_dashes(g)
                    assert "raka" not in g.lower()
                    assert "sahabat" not in g.lower()

        crisis_txt = crisis_response_text(mode, display_name="Raka")
        _assert_no_markdown_or_dashes(re.sub(r"https?://\S+", "", crisis_txt))
        assert "https://www.healing119.id/" in crisis_txt
        assert "119" in crisis_txt
        assert "raka" not in crisis_txt.lower()
        assert "sahabat" not in crisis_txt.lower()

    modalities = [
        ("rapport_warmup", "halo"),
        ("low_friction_scaffolding", "capek banget"),
        ("low_friction_scaffolding", "gatau mau ngomong apa"),
        ("socratic_discovery", "kerjaan numpuk takut nggak kelar"),
        ("sfbt_scaling", "energi di skala 4"),
        ("bedtime_offload", "besok ada deadline presentasi"),
        ("constructive_worry", "gelisah nggak bisa tidur"),
        ("cbt_reframe", "semuanya selalu gagal"),
        ("act_defusion", "berisik di kepala terus"),
        ("mi_oars", "bingung pilih antara dua pilihan"),
        ("good_thing", "bersyukur tadi sore sempat jalan santai"),
        ("wind_down", "udah ah males bahas pengen tidur"),
    ]
    prev_qs = [None, "aktivitas rutinitas badan pegal cuaca mulai skala angka"]
    for mode in ("partner", "friend", "elder"):
        for tone in ("hangat_santai", "tenang_minimalis"):
            for prev_q in prev_qs:
                for mod, msg in modalities:
                    res = fallback_companion_reply(
                        persona_mode=mode,
                        display_name="Raka",
                        user_message=msg,
                        modality_tag=mod,
                        tone_preset=tone,
                        risk_level=0,
                        sleep_guard_triggered=False,
                        over_reliance_triggered=False,
                        last_assistant_question=prev_q,
                    )
                    _assert_no_markdown_or_dashes(res.text)
                    assert "raka" not in res.text.lower()
                    assert "sahabat" not in res.text.lower()

        for flag_kwargs in (
            {"risk_level": 1, "sleep_guard_triggered": False, "over_reliance_triggered": False},
            {"risk_level": 0, "sleep_guard_triggered": True, "over_reliance_triggered": False},
            {"risk_level": 0, "sleep_guard_triggered": False, "over_reliance_triggered": True},
        ):
            res = fallback_companion_reply(
                persona_mode=mode,
                display_name="Raka",
                user_message="hampa dan berat",
                modality_tag="mi_oars",
                tone_preset="hangat_santai",
                **flag_kwargs,
            )
            _assert_no_markdown_or_dashes(res.text)
            assert "raka" not in res.text.lower()
            assert "sahabat" not in res.text.lower()


def test_chat_endpoint_sanitizes_markdown_from_llm_output(
    client: TestClient, monkeypatch: pytest.MonkeyPatch
) -> None:
    router = get_llm_router()

    async def _dirty_llm(*args, **kwargs):
        return LLMResult(
            text=(
                "Malam Raka, kedengarannya **kepalamu penuh** *banget* — pelan-pelan aja ya.\n"
                "- Fokus satu langkah kecil\n"
                "- Sisanya titip ke Rak Besok\n"
                "Mana yang paling pengin kamu taruh duluan?"
            ),
            provider="antigravity",
            used_fallback=False,
        )

    monkeypatch.setattr(router, "generate_companion_reply", _dirty_llm)

    resp = client.post(
        "/api/chat",
        json={"session_id": None, "message": "kepalaku penuh soal deadline besok", "is_bedtime_mode": True},
    )
    assert resp.status_code == 200
    content = resp.json()["assistant_message"]["content"]
    _assert_no_markdown_or_dashes(content)
    assert "pelan-pelan" in content
    assert "kepalamu penuh" in content


def test_rapport_warmup_for_halo_even_in_bedtime_mode(client: TestClient) -> None:
    resp = client.post(
        "/api/chat",
        json={"session_id": None, "message": "halo", "is_bedtime_mode": True},
    )
    assert resp.status_code == 200
    msg = resp.json()["assistant_message"]
    assert msg["modality_tag"] == "rapport_warmup"
    assert "terima kasih sudah berbagi" not in msg["content"].lower()
    _assert_no_markdown_or_dashes(msg["content"])

    clean_body = _strip_fallback_notice(msg["content"])
    assert clean_body.count("?") == 1

    citation_ids = {c["id"] for c in msg["citations"]}
    assert "cachia-2026-proactive-ai-rct" in citation_ids
    assert "sommers-flanagan-2024-relational-trust" in citation_ids


def test_low_friction_scaffolding_for_capek_banget_and_gatau(client: TestClient) -> None:
    resp1 = client.post(
        "/api/chat",
        json={"session_id": None, "message": "capek banget", "is_bedtime_mode": True},
    )
    assert resp1.status_code == 200
    m1 = resp1.json()["assistant_message"]
    assert m1["modality_tag"] == "low_friction_scaffolding"
    _assert_no_markdown_or_dashes(m1["content"])
    assert _strip_fallback_notice(m1["content"]).count("?") == 1
    assert "badan" in m1["content"].lower() or "kepala" in m1["content"].lower()

    citation_ids = {c["id"] for c in m1["citations"]}
    assert "brown-2023-mi-generative-reflections" in citation_ids
    assert "guo-2026-hopebot-conversational" in citation_ids

    resp2 = client.post(
        "/api/chat",
        json={"session_id": None, "message": "gatau mau ngomong apa", "is_bedtime_mode": True},
    )
    assert resp2.status_code == 200
    m2 = resp2.json()["assistant_message"]
    assert m2["modality_tag"] == "low_friction_scaffolding"
    _assert_no_markdown_or_dashes(m2["content"])
    assert _strip_fallback_notice(m2["content"]).count("?") == 1


def test_socratic_discovery_and_sfbt_scaling_and_autonomy_wind_down(client: TestClient) -> None:
    soc = client.post(
        "/api/chat",
        json={
            "session_id": None,
            "message": "kerjaan numpuk, takut nggak kelar",
            "is_bedtime_mode": True,
        },
    )
    assert soc.status_code == 200
    soc_msg = soc.json()["assistant_message"]
    assert soc_msg["modality_tag"] == "socratic_discovery"
    _assert_no_markdown_or_dashes(soc_msg["content"])
    assert _strip_fallback_notice(soc_msg["content"]).count("?") == 1
    soc_refs = {c["id"] for c in soc_msg["citations"]}
    assert "held-2025-socrates2" in soc_refs
    assert "overholser-beale-2023-socratic" in soc_refs

    sfbt = client.post(
        "/api/chat",
        json={
            "session_id": None,
            "message": "energi malam ini di skala 4 dari 10, pengen langkah kecil aja",
            "is_bedtime_mode": True,
        },
    )
    assert sfbt.status_code == 200
    sfbt_msg = sfbt.json()["assistant_message"]
    assert sfbt_msg["modality_tag"] == "sfbt_scaling"
    _assert_no_markdown_or_dashes(sfbt_msg["content"])
    assert _strip_fallback_notice(sfbt_msg["content"]).count("?") == 1
    sfbt_refs = {c["id"] for c in sfbt_msg["citations"]}
    assert "zak-pekala-2025-sfbt-umbrella" in sfbt_refs
    assert "kumar-2024-mi-complex-reflections" in sfbt_refs

    wd = client.post(
        "/api/chat",
        json={
            "session_id": None,
            "message": "udah ah males bahas, pengen tidur",
            "is_bedtime_mode": True,
        },
    )
    assert wd.status_code == 200
    wd_msg = wd.json()["assistant_message"]
    assert wd_msg["modality_tag"] == "wind_down"
    _assert_no_markdown_or_dashes(wd_msg["content"])
    assert "rak besok" in wd_msg["content"].lower()


def test_anti_repetition_context_injected_into_system_prompt(
    client: TestClient, monkeypatch: pytest.MonkeyPatch
) -> None:
    history = [
        {"role": "assistant", "content": "Malam, Sahabat! Hari ini lebih banyak habis di rutinitas, atau sempat ada momen napas dikit?"},
        {"role": "user", "content": "capek banget"},
        {"role": "assistant", "content": "Capeknya lebih kerasa di badan yang pegal atau kepala yang rame mikir?\n\nCatatan: saat ini Lara memakai respons fallback terstruktur lokal karena layanan AI utama belum tersambung."},
    ]
    extracted = extract_recent_assistant_questions(history, limit=2)
    assert len(extracted) == 2
    assert "Capeknya lebih kerasa di badan yang pegal" in extracted[0]

    prompt = _build_system_prompt(
        persona_mode="friend",
        display_name="Raka",
        tone_preset="hangat_santai",
        modality_tag="low_friction_scaffolding",
        user_message="capek banget",
        risk_level=0,
        sleep_guard_triggered=False,
        over_reliance_triggered=False,
        formulation={},
        memories=["Pengguna sering kelelahan setelah rapat sore."],
        offload_texts=[],
        recent_questions=extracted,
    )
    assert "ANTI-PENGULANGAN PERTANYAAN" in prompt
    assert extracted[0] in prompt
    assert "ATURAN SAPAAN & GAYA BAHASA ANTI-KAKU" in prompt
    assert "TIDAK wajib mengakhiri setiap balasan dengan pertanyaan" in prompt
    assert "CONTOH GAYA DIALOG LARA" in prompt
    assert "GAYA TULISAN MANUSIAWI" in prompt
    assert "Raka" not in prompt

    captured_prompts: list[str] = []
    router = get_llm_router()
    orig_generate = router.generate_companion_reply

    async def _spy_generate(*args, **kwargs):
        captured_prompts.append(kwargs.get("system_prompt", ""))
        return await orig_generate(*args, **kwargs)

    monkeypatch.setattr(router, "generate_companion_reply", _spy_generate)

    s_resp = client.post("/api/sessions", json={"mode": "bedtime_chat"}).json()
    sid = s_resp["session"]["id"]

    t1 = client.post(
        "/api/chat",
        json={"session_id": sid, "message": "capek banget", "is_bedtime_mode": True},
    )
    assert t1.status_code == 200
    q1 = _strip_fallback_notice(t1.json()["assistant_message"]["content"])

    t2 = client.post(
        "/api/chat",
        json={"session_id": sid, "message": "masih capek banget nih", "is_bedtime_mode": True},
    )
    assert t2.status_code == 200
    q2 = _strip_fallback_notice(t2.json()["assistant_message"]["content"])

    assert len(captured_prompts) == 2
    assert "ANTI-PENGULANGAN PERTANYAAN" in captured_prompts[1]
    assert q1 != q2


def test_select_modality_and_2023_2026_evidence_coverage() -> None:
    assert select_modality("hai DreamPsi", True) == "rapport_warmup"
    assert select_modality("hai Nirmala", True) == "rapport_warmup"
    assert select_modality("hai Lara", True) == "rapport_warmup"
    assert select_modality("malam Baskara", True) == "rapport_warmup"
    assert select_modality("biasa aja", True) == "low_friction_scaffolding"
    assert select_modality("kerjaan numpuk takut gagal", True) == "socratic_discovery"
    assert select_modality("baterai energi aku di angka 3", True) == "sfbt_scaling"
    assert select_modality("mau tidur dulu ya", True) == "wind_down"

    verifier = get_evidence_verifier()
    for mod in ("rapport_warmup", "low_friction_scaffolding", "socratic_discovery", "sfbt_scaling"):
        refs = verifier.get_for_modality(mod, limit=2)
        assert len(refs) == 2
        assert any(r.year >= 2023 for r in refs)
