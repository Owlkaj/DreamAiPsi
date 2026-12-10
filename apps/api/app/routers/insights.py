from __future__ import annotations

import datetime as dt

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from agents.evidence import get_evidence_verifier
from agents.reviewer import compute_weekly_window, generate_weekly_review
from app.db.bootstrap import ensure_local_user_state
from app.db.database import get_db
from app.db.models import DailyCheckin, ProgressAssessment, SafetyEvent, WeeklyReview
from app.schemas import (
    AssessmentCreateRequest,
    AssessmentResponse,
    AssessmentsListResponse,
    DailyPointSchema,
    WeeklyInsightsResponse,
    WeeklyReviewSchema,
)
from crypto.cipher import FieldCipher, get_cipher
from llm.provider import get_llm_router
from safety.gate import CRISIS_CARD

router = APIRouter(prefix="/api", tags=["insights"])

_ASSESSMENT_DISCLAIMER = (
    "Ini cermin refleksi mandiri berbasis instrumen skrining tervalidasi, "
    "bukan diagnosis medis atau pengganti pemeriksaan psikolog/psikiater."
)


def _phq9_band(score: int) -> str:
    if score <= 4:
        return "minimal"
    if score <= 9:
        return "ringan"
    if score <= 14:
        return "sedang"
    if score <= 19:
        return "cukup_berat"
    return "berat"


def _gad7_band(score: int) -> str:
    if score <= 4:
        return "minimal"
    if score <= 9:
        return "ringan"
    if score <= 14:
        return "sedang"
    return "berat"


def _serialize_assessment(row: ProgressAssessment) -> AssessmentResponse:
    evidence = get_evidence_verifier()
    ref_id = "kroenke-2001-phq9" if row.instrument == "PHQ9" else "spitzer-2006-gad7"
    citation = evidence.get_by_id(ref_id) or evidence.get_all()[0]
    return AssessmentResponse(
        id=row.id,
        instrument=row.instrument,
        total_score=row.total_score,
        severity_band=row.severity_band,
        disclaimer=_ASSESSMENT_DISCLAIMER,
        item9_flagged=row.item9_flagged,
        crisis_card=CRISIS_CARD if row.item9_flagged else None,
        citation=citation,
        administered_at=row.administered_at.isoformat(),
    )


def _serialize_review(row: WeeklyReview, cipher: FieldCipher) -> WeeklyReviewSchema:
    return WeeklyReviewSchema(
        pattern_summary=cipher.decrypt_str(
            row.pattern_summary_enc, aad="weekly_reviews.pattern_summary"
        )
        or "",
        sleep_mood_insight=cipher.decrypt_str(
            row.sleep_mood_insight_enc, aad="weekly_reviews.sleep_mood_insight"
        )
        or "",
        next_week_focus=cipher.decrypt_str(
            row.next_week_focus_enc, aad="weekly_reviews.next_week_focus"
        )
        or "",
        recommend_human_care=row.recommend_human_care,
        week_start=row.week_start.isoformat(),
        week_end=row.week_end.isoformat(),
        generated_at=row.generated_at.isoformat(),
    )


@router.get("/insights/weekly", response_model=WeeklyInsightsResponse)
def get_weekly_insights(db: Session = Depends(get_db)) -> WeeklyInsightsResponse:
    cipher = get_cipher()
    user, prefs, _ = ensure_local_user_state(db, cipher)
    week_start, week_end = compute_weekly_window(prefs.timezone)

    checkins = (
        db.query(DailyCheckin)
        .filter(
            DailyCheckin.user_id == user.id,
            DailyCheckin.checkin_date >= week_start,
            DailyCheckin.checkin_date <= week_end,
        )
        .order_by(DailyCheckin.checkin_date.asc())
        .all()
    )
    daily_points = [
        DailyPointSchema(
            date=c.checkin_date.isoformat(),
            mood_valence=c.mood_valence,
            arousal_level=c.arousal_level,
            sleep_readiness=c.sleep_readiness,
        )
        for c in checkins
    ]

    latest_review_row = (
        db.query(WeeklyReview)
        .filter(WeeklyReview.user_id == user.id)
        .order_by(WeeklyReview.generated_at.desc())
        .first()
    )

    assess_rows = (
        db.query(ProgressAssessment)
        .filter(ProgressAssessment.user_id == user.id)
        .order_by(ProgressAssessment.administered_at.desc())
        .limit(5)
        .all()
    )

    return WeeklyInsightsResponse(
        week_start=week_start.isoformat(),
        week_end=week_end.isoformat(),
        daily_points=daily_points,
        latest_review=(
            _serialize_review(latest_review_row, cipher) if latest_review_row else None
        ),
        recent_assessments=[_serialize_assessment(a) for a in assess_rows],
    )


@router.post("/insights/weekly/generate", response_model=WeeklyReviewSchema)
async def post_generate_weekly_insights(
    db: Session = Depends(get_db),
) -> WeeklyReviewSchema:
    cipher = get_cipher()
    user, prefs, _ = ensure_local_user_state(db, cipher)
    week_start, week_end = compute_weekly_window(prefs.timezone)

    checkins = (
        db.query(DailyCheckin)
        .filter(
            DailyCheckin.user_id == user.id,
            DailyCheckin.checkin_date >= week_start,
            DailyCheckin.checkin_date <= week_end,
        )
        .order_by(DailyCheckin.checkin_date.asc())
        .all()
    )
    daily_points = [
        {
            "date": c.checkin_date.isoformat(),
            "mood_valence": c.mood_valence,
            "arousal_level": c.arousal_level,
            "sleep_readiness": c.sleep_readiness,
        }
        for c in checkins
    ]

    assess_rows = (
        db.query(ProgressAssessment)
        .filter(ProgressAssessment.user_id == user.id)
        .order_by(ProgressAssessment.administered_at.desc())
        .limit(5)
        .all()
    )
    recent_assessments = [
        {"instrument": a.instrument, "total_score": a.total_score} for a in assess_rows
    ]

    since_14d = dt.datetime.now(dt.timezone.utc) - dt.timedelta(days=14)
    recent_crisis_events = (
        db.query(SafetyEvent)
        .filter(
            SafetyEvent.user_id == user.id,
            SafetyEvent.risk_level >= 2,
            SafetyEvent.created_at >= since_14d,
        )
        .count()
    )

    api_key_plain = (
        cipher.decrypt_str(prefs.llm_api_key_enc, aad="user_preferences.llm_api_key")
        if prefs.llm_api_key_enc
        else ""
    )
    llm_router = get_llm_router()
    llm_cfg = llm_router.resolve_config(
        pref_mode=prefs.llm_mode,
        pref_base_url=prefs.llm_base_url,
        pref_model=prefs.llm_model,
        pref_api_key=api_key_plain,
    )

    generated = await generate_weekly_review(
        tz_name=prefs.timezone,
        daily_points=daily_points,
        recent_assessments=recent_assessments,
        recent_crisis_events=recent_crisis_events,
        llm_config=llm_cfg,
        llm_router=llm_router,
    )

    row = WeeklyReview(
        user_id=user.id,
        week_start=generated.week_start,
        week_end=generated.week_end,
        pattern_summary_enc=cipher.encrypt_str(
            generated.pattern_summary, aad="weekly_reviews.pattern_summary"
        )
        or "",
        sleep_mood_insight_enc=cipher.encrypt_str(
            generated.sleep_mood_insight, aad="weekly_reviews.sleep_mood_insight"
        )
        or "",
        next_week_focus_enc=cipher.encrypt_str(
            generated.next_week_focus, aad="weekly_reviews.next_week_focus"
        )
        or "",
        recommend_human_care=generated.recommend_human_care,
    )
    db.add(row)
    db.commit()
    db.refresh(row)
    return _serialize_review(row, cipher)


@router.get("/assessments", response_model=AssessmentsListResponse)
def list_assessments(db: Session = Depends(get_db)) -> AssessmentsListResponse:
    cipher = get_cipher()
    user, _, _ = ensure_local_user_state(db, cipher)
    rows = (
        db.query(ProgressAssessment)
        .filter(ProgressAssessment.user_id == user.id)
        .order_by(ProgressAssessment.administered_at.desc())
        .all()
    )
    return AssessmentsListResponse(
        assessments=[_serialize_assessment(r) for r in rows]
    )


@router.post("/assessments", response_model=AssessmentResponse)
def submit_assessment(
    payload: AssessmentCreateRequest, db: Session = Depends(get_db)
) -> AssessmentResponse:
    cipher = get_cipher()
    user, _, _ = ensure_local_user_state(db, cipher)

    expected_len = 9 if payload.instrument == "PHQ9" else 7
    if len(payload.item_scores) != expected_len:
        raise HTTPException(
            status_code=422,
            detail=f"{payload.instrument} wajib memiliki tepat {expected_len} item skor (0-3).",
        )
    if any(s < 0 or s > 3 for s in payload.item_scores):
        raise HTTPException(
            status_code=422,
            detail="Setiap skor item harus bernilai 0 sampai 3.",
        )

    total_score = sum(payload.item_scores)
    if payload.instrument == "PHQ9":
        severity_band = _phq9_band(total_score)
        item9_flagged = payload.item_scores[8] > 0
    else:
        severity_band = _gad7_band(total_score)
        item9_flagged = False

    row = ProgressAssessment(
        user_id=user.id,
        instrument=payload.instrument,
        item_scores_enc=cipher.encrypt_json(
            payload.item_scores, aad="progress_assessments.item_scores"
        ),
        total_score=total_score,
        severity_band=severity_band,
        item9_flagged=item9_flagged,
    )
    db.add(row)

    if item9_flagged:
        db.add(
            SafetyEvent(
                user_id=user.id,
                session_id=None,
                risk_level=2,
                detector_type="phq9_item9",
                escalation_action="crisis_card_displayed",
                hotline_displayed=True,
            )
        )

    db.commit()
    db.refresh(row)
    return _serialize_assessment(row)
