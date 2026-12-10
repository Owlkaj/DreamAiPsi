from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.db.bootstrap import ensure_local_user_state
from app.db.database import get_db
from app.db.models import EpisodicMemory
from app.schemas import (
    FormulationResponse,
    FormulationUpdateRequest,
    MemoriesListResponse,
    MemorySchema,
)
from crypto.cipher import FieldCipher, get_cipher

router = APIRouter(prefix="/api", tags=["formulation"])


def _serialize_formulation(formulation, cipher: FieldCipher) -> FormulationResponse:
    return FormulationResponse(
        version=formulation.version,
        recurring_stressors=cipher.decrypt_json(
            formulation.recurring_stressors_enc,
            aad="case_formulations.stressors",
            default=[],
        ),
        thought_patterns=cipher.decrypt_json(
            formulation.thought_patterns_enc,
            aad="case_formulations.patterns",
            default=[],
        ),
        protective_factors=cipher.decrypt_json(
            formulation.protective_factors_enc,
            aad="case_formulations.protective",
            default=[],
        ),
        act_values=cipher.decrypt_json(
            formulation.act_values_enc,
            aad="case_formulations.values",
            default=[],
        ),
        user_confirmed=formulation.user_confirmed,
        updated_at=formulation.updated_at.isoformat(),
    )


@router.get("/formulation", response_model=FormulationResponse)
def get_formulation(db: Session = Depends(get_db)) -> FormulationResponse:
    cipher = get_cipher()
    _, _, formulation = ensure_local_user_state(db, cipher)
    return _serialize_formulation(formulation, cipher)


@router.put("/formulation", response_model=FormulationResponse)
def update_formulation(
    payload: FormulationUpdateRequest, db: Session = Depends(get_db)
) -> FormulationResponse:
    cipher = get_cipher()
    _, _, formulation = ensure_local_user_state(db, cipher)

    if payload.recurring_stressors is not None:
        cleaned = [x.strip() for x in payload.recurring_stressors if x.strip()]
        formulation.recurring_stressors_enc = cipher.encrypt_json(
            cleaned, aad="case_formulations.stressors"
        )
    if payload.thought_patterns is not None:
        cleaned = [x.strip() for x in payload.thought_patterns if x.strip()]
        formulation.thought_patterns_enc = cipher.encrypt_json(
            cleaned, aad="case_formulations.patterns"
        )
    if payload.protective_factors is not None:
        cleaned = [x.strip() for x in payload.protective_factors if x.strip()]
        formulation.protective_factors_enc = cipher.encrypt_json(
            cleaned, aad="case_formulations.protective"
        )
    if payload.act_values is not None:
        cleaned = [x.strip() for x in payload.act_values if x.strip()]
        formulation.act_values_enc = cipher.encrypt_json(
            cleaned, aad="case_formulations.values"
        )

    formulation.user_confirmed = payload.user_confirmed
    formulation.version += 1

    db.commit()
    db.refresh(formulation)
    return _serialize_formulation(formulation, cipher)


@router.get("/memories", response_model=MemoriesListResponse)
def list_memories(db: Session = Depends(get_db)) -> MemoriesListResponse:
    cipher = get_cipher()
    user, _, _ = ensure_local_user_state(db, cipher)
    rows = (
        db.query(EpisodicMemory)
        .filter(EpisodicMemory.user_id == user.id)
        .order_by(EpisodicMemory.user_pinned.desc(), EpisodicMemory.created_at.desc())
        .all()
    )
    items = [
        MemorySchema(
            id=row.id,
            summary=cipher.decrypt_str(row.summary_enc, aad="episodic_memories.summary") or "",
            category=row.category,
            user_pinned=row.user_pinned,
            created_at=row.created_at.isoformat(),
        )
        for row in rows
    ]
    return MemoriesListResponse(memories=items)


@router.delete("/memories/{memory_id}")
def delete_memory(memory_id: str, db: Session = Depends(get_db)) -> dict[str, bool]:
    cipher = get_cipher()
    user, _, _ = ensure_local_user_state(db, cipher)
    row = (
        db.query(EpisodicMemory)
        .filter(EpisodicMemory.id == memory_id, EpisodicMemory.user_id == user.id)
        .one_or_none()
    )
    if row is None:
        raise HTTPException(status_code=404, detail="Memori tidak ditemukan.")
    db.delete(row)
    db.commit()
    return {"deleted": True}
