from __future__ import annotations

from fastapi import APIRouter, Query

from agents.evidence import get_evidence_verifier
from app.schemas import ReferencesListResponse, ReferencesSearchResponse

router = APIRouter(prefix="/api/references", tags=["references"])


@router.get("", response_model=ReferencesListResponse)
def list_references() -> ReferencesListResponse:
    verifier = get_evidence_verifier()
    refs = verifier.get_all()
    return ReferencesListResponse(references=refs, count=len(refs))


@router.get("/search", response_model=ReferencesSearchResponse)
async def search_references(
    q: str = Query(default="", max_length=200),
    live: bool = Query(default=True),
) -> ReferencesSearchResponse:
    verifier = get_evidence_verifier()
    results, golden_count, pubmed_count, live_ok = await verifier.search(
        q, include_live_pubmed=live
    )
    return ReferencesSearchResponse(
        query=q,
        results=results,
        golden_count=golden_count,
        pubmed_count=pubmed_count,
        live_verified=live_ok,
    )
