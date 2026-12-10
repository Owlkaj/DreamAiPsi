from __future__ import annotations

from fastapi.testclient import TestClient


def test_phq9_item9_triggers_crisis_card(client: TestClient) -> None:
    resp = client.post(
        "/api/assessments",
        json={"instrument": "PHQ9", "item_scores": [1, 1, 1, 1, 0, 0, 0, 0, 1]},
    )
    assert resp.status_code == 200
    data = resp.json()
    assert data["instrument"] == "PHQ9"
    assert data["total_score"] == 5
    assert data["severity_band"] == "ringan"
    assert data["item9_flagged"] is True
    assert data["crisis_card"] is not None
    assert data["crisis_card"]["hotlines"][0]["phone"] == "119 ext. 8"
    assert "healing119.id" in data["crisis_card"]["hotlines"][0]["url"]
    assert data["citation"]["id"] == "kroenke-2001-phq9"


def test_phq9_item9_zero_has_no_crisis_card(client: TestClient) -> None:
    resp = client.post(
        "/api/assessments",
        json={"instrument": "PHQ9", "item_scores": [1, 1, 0, 1, 0, 0, 0, 0, 0]},
    )
    assert resp.status_code == 200
    data = resp.json()
    assert data["total_score"] == 3
    assert data["severity_band"] == "minimal"
    assert data["item9_flagged"] is False
    assert data["crisis_card"] is None


def test_gad7_and_validation_errors(client: TestClient) -> None:
    ok = client.post(
        "/api/assessments",
        json={"instrument": "GAD7", "item_scores": [2, 2, 1, 2, 1, 1, 1]},
    )
    assert ok.status_code == 200
    d = ok.json()
    assert d["total_score"] == 10
    assert d["severity_band"] == "sedang"
    assert d["item9_flagged"] is False
    assert d["citation"]["id"] == "spitzer-2006-gad7"

    bad_len = client.post(
        "/api/assessments",
        json={"instrument": "PHQ9", "item_scores": [1, 2]},
    )
    assert bad_len.status_code == 422

    bad_val = client.post(
        "/api/assessments",
        json={"instrument": "GAD7", "item_scores": [0, 0, 0, 0, 0, 0, 5]},
    )
    assert bad_val.status_code == 422
