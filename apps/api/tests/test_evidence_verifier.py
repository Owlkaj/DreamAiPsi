from __future__ import annotations

import asyncio

import httpx
import pytest
from fastapi.testclient import TestClient

from agents.evidence import get_evidence_verifier


def test_golden_kb_has_38_verified_references(client: TestClient) -> None:
    resp = client.get("/api/references")
    assert resp.status_code == 200
    data = resp.json()
    assert data["count"] == 38
    assert len(data["references"]) == 38
    ids = {r["id"] for r in data["references"]}
    assert "scullin-2018-bedtime-writing" in ids
    assert "posner-2011-cssrs" in ids
    assert "kroenke-2001-phq9" in ids
    assert "cachia-2026-proactive-ai-rct" in ids
    assert "held-2025-socrates2" in ids
    assert "zak-pekala-2025-sfbt-umbrella" in ids
    assert "brown-2023-mi-generative-reflections" in ids


def test_references_search_golden_and_mocked_pubmed_zero_fabrication(
    client: TestClient, monkeypatch: pytest.MonkeyPatch
) -> None:
    verifier = get_evidence_verifier()

    async def _mock_pubmed(query: str, limit: int = 5, timeout_seconds: float = 6.0):
        from app.schemas import VerifiedReferenceSchema

        return [
            VerifiedReferenceSchema(
                id="pubmed-39999999",
                citation_key="Doe et al., 2024",
                title="Evening cognitive offloading and sleep latency",
                authors="Doe, J., Smith, A.",
                journal="Sleep Medicine",
                year=2024,
                pmid="39999999",
                doi="10.1016/j.sleep.2024.01.001",
                canonical_url="https://pubmed.ncbi.nlm.nih.gov/39999999/",
                technique_tags=["pubmed_live"],
                plain_summary_id="Artikel terindeks PubMed.",
                limitations_id="Verifikasi langsung NCBI.",
                verification_source="pubmed_live",
            )
        ], True

    monkeypatch.setattr(verifier, "search_pubmed_live", _mock_pubmed)

    resp = client.get("/api/references/search?q=bedtime")
    assert resp.status_code == 200
    data = resp.json()
    assert data["golden_count"] >= 1
    assert data["pubmed_count"] == 1
    assert data["live_verified"] is True
    for ref in data["results"]:
        assert ref["verification_source"] in ("golden_kb", "pubmed_live")
        assert ref["canonical_url"].startswith("https://")


def test_pubmed_live_network_failure_does_not_fabricate(
    client: TestClient, monkeypatch: pytest.MonkeyPatch
) -> None:
    verifier = get_evidence_verifier()

    async def _failing_get(*args, **kwargs):
        raise httpx.ConnectError("simulated offline")

    monkeypatch.setattr(httpx.AsyncClient, "get", _failing_get)
    results, ok = asyncio.run(verifier.search_pubmed_live("insomnia"))
    assert results == []
    assert ok is False

    resp = client.get("/api/references/search?q=insomnia")
    assert resp.status_code == 200
    data = resp.json()
    assert data["live_verified"] is False
    assert data["pubmed_count"] == 0
    assert data["golden_count"] >= 1
    assert all(r["verification_source"] == "golden_kb" for r in data["results"])
