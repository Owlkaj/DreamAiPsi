from __future__ import annotations

import datetime as dt
import json

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from agents.companion import build_tonight_greeting, run_companion_turn, user_local_now
from agents.evidence import get_evidence_verifier
from agents.personas import normalize_persona_mode
from agents.summarizer import merge_unique_items, summarize_session_to_memory_and_formulation
from app.db.bootstrap import ensure_local_user_state
from app.db.database import get_db
from app.db.models import (
    CaseFormulation,
    ConversationSession,
    EpisodicMemory,
    Message,
    OffloadItem,
    ProgressAssessment,
    SafetyEvent,
)
from app.schemas import (
    ChatMessageSchema,
    ChatRequest,
    ChatResponse,
    SessionCloseResponse,
    SessionCreateRequest,
    SessionCreateResponse,
    SessionMessagesResponse,
    SessionsListResponse,
    SessionSummarySchema,
)
from crypto.cipher import FieldCipher, get_cipher
from llm.provider import get_llm_router
from safety.gate import CRISIS_CARD

router = APIRouter(prefix="/api", tags=["chat"])

_MONTHS_ID = [
    "",
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "Mei",
    "Jun",
    "Jul",
    "Agu",
    "Sep",
    "Okt",
    "Nov",
    "Des",
]


def _format_session_title(now_local: dt.datetime, mode: str) -> str:
    prefix = "Check-in" if mode == "bedtime_chat" else "Refleksi"
    return f"{prefix} {now_local.day} {_MONTHS_ID[now_local.month]}"


def _serialize_session(
    sess: ConversationSession, cipher: FieldCipher, msg_count: int | None = None
) -> SessionSummarySchema:
    title = cipher.decrypt_str(sess.title_enc, aad="conversation_sessions.title") or "Sesi Refleksi"
    count = msg_count if msg_count is not None else len(sess.messages)
    return SessionSummarySchema(
        id=sess.id,
        title=title,
        mode=sess.mode,
        started_at=sess.started_at.isoformat(),
        ended_at=sess.ended_at.isoformat() if sess.ended_at else None,
        risk_level_max=sess.risk_level_max,
        message_count=count,
    )


def _serialize_message(msg: Message, cipher: FieldCipher) -> ChatMessageSchema:
    evidence = get_evidence_verifier()
    content = cipher.decrypt_str(msg.content_enc, aad="messages.content") or ""
    try:
        ref_ids = json.loads(msg.cited_ref_ids_json or "[]")
    except Exception:
        ref_ids = []
    try:
        actions = json.loads(msg.suggested_actions_json or "[]")
    except Exception:
        actions = []

    return ChatMessageSchema(
        id=msg.id,
        role="assistant" if msg.role == "assistant" else "user",
        content=content,
        modality_tag=msg.modality_tag,
        risk_level=msg.risk_level,
        crisis_card=CRISIS_CARD if msg.crisis_card_displayed else None,
        citations=evidence.get_by_ids(ref_ids) if ref_ids else [],
        sleep_guard_triggered=msg.sleep_guard_triggered,
        suggested_actions=actions,
        created_at=msg.created_at.isoformat(),
    )


def _create_session_with_opening(
    db: Session,
    cipher: FieldCipher,
    user,
    prefs,
    mode: str,
    persona_mode: str | None = None,
) -> tuple[ConversationSession, Message]:
    eff_persona = normalize_persona_mode(persona_mode or getattr(prefs, "persona_mode", None))
    now_local = user_local_now(prefs.timezone)
    title = _format_session_title(now_local, mode)
    sess = ConversationSession(
        user_id=user.id,
        title_enc=cipher.encrypt_str(title, aad="conversation_sessions.title") or "",
        mode=mode,
    )
    db.add(sess)
    db.flush()

    offload_count = (
        db.query(OffloadItem)
        .filter(
            OffloadItem.user_id == user.id,
            OffloadItem.checkin_date == now_local.date(),
            OffloadItem.done.is_(False),
        )
        .count()
    )
    greeting = build_tonight_greeting(
        persona_mode=eff_persona,
        tone_preset=prefs.tone_preset,
        memories=[],
        offload_count=offload_count,
        backoff_suggested=False,
        today_date=now_local.date(),
    )
    evidence = get_evidence_verifier()
    opening_modality = "rapport_warmup" if mode in ("bedtime_chat", "general") else "daily_checkin"
    opening_refs = evidence.get_for_modality(opening_modality, limit=2)
    opening_msg = Message(
        session_id=sess.id,
        role="assistant",
        content_enc=cipher.encrypt_str(greeting, aad="messages.content") or "",
        modality_tag=opening_modality,
        cited_ref_ids_json=json.dumps([r.id for r in opening_refs]),
        risk_level=0,
        crisis_card_displayed=False,
        sleep_guard_triggered=False,
        suggested_actions_json=json.dumps(["quick_checkin", "open_offload_drawer"]),
    )
    db.add(opening_msg)
    db.commit()
    db.refresh(sess)
    db.refresh(opening_msg)
    return sess, opening_msg


@router.get("/sessions", response_model=SessionsListResponse)
def list_sessions(db: Session = Depends(get_db)) -> SessionsListResponse:
    cipher = get_cipher()
    user, _, _ = ensure_local_user_state(db, cipher)
    rows = (
        db.query(ConversationSession)
        .filter(ConversationSession.user_id == user.id)
        .order_by(ConversationSession.started_at.desc())
        .all()
    )
    return SessionsListResponse(
        sessions=[_serialize_session(s, cipher) for s in rows]
    )


@router.post("/sessions", response_model=SessionCreateResponse, status_code=201)
def create_session(
    payload: SessionCreateRequest, db: Session = Depends(get_db)
) -> SessionCreateResponse:
    cipher = get_cipher()
    user, prefs, _ = ensure_local_user_state(db, cipher)
    sess, opening = _create_session_with_opening(db, cipher, user, prefs, payload.mode)
    return SessionCreateResponse(
        session=_serialize_session(sess, cipher, msg_count=1),
        opening_message=_serialize_message(opening, cipher),
    )


@router.get("/sessions/{session_id}/messages", response_model=SessionMessagesResponse)
def get_session_messages(
    session_id: str, db: Session = Depends(get_db)
) -> SessionMessagesResponse:
    cipher = get_cipher()
    user, _, _ = ensure_local_user_state(db, cipher)
    sess = (
        db.query(ConversationSession)
        .filter(
            ConversationSession.id == session_id,
            ConversationSession.user_id == user.id,
        )
        .one_or_none()
    )
    if sess is None:
        raise HTTPException(status_code=404, detail="Sesi percakapan tidak ditemukan.")
    return SessionMessagesResponse(
        session=_serialize_session(sess, cipher),
        messages=[_serialize_message(m, cipher) for m in sess.messages],
    )


@router.post("/chat", response_model=ChatResponse)
async def post_chat(
    payload: ChatRequest, db: Session = Depends(get_db)
) -> ChatResponse:
    cipher = get_cipher()
    user, prefs, formulation = ensure_local_user_state(db, cipher)
    cleaned_msg = payload.message.strip()
    if not cleaned_msg:
        raise HTTPException(status_code=422, detail="Pesan tidak boleh kosong.")

    eff_persona = normalize_persona_mode(
        payload.persona_mode or getattr(prefs, "persona_mode", None)
    )

    if payload.session_id:
        sess = (
            db.query(ConversationSession)
            .filter(
                ConversationSession.id == payload.session_id,
                ConversationSession.user_id == user.id,
            )
            .one_or_none()
        )
        if sess is None:
            raise HTTPException(status_code=404, detail="Sesi percakapan tidak ditemukan.")
    else:
        sess, _ = _create_session_with_opening(
            db,
            cipher,
            user,
            prefs,
            "bedtime_chat" if payload.is_bedtime_mode else "general",
            persona_mode=eff_persona,
        )

    history = [
        {
            "role": m.role,
            "content": cipher.decrypt_str(m.content_enc, aad="messages.content") or "",
        }
        for m in sess.messages
    ]

    user_msg = Message(
        session_id=sess.id,
        role="user",
        content_enc=cipher.encrypt_str(cleaned_msg, aad="messages.content") or "",
        modality_tag=None,
        cited_ref_ids_json="[]",
        risk_level=0,
    )
    db.add(user_msg)
    db.flush()

    since_24h = dt.datetime.now(dt.timezone.utc) - dt.timedelta(hours=24)
    recent_24h_msgs = (
        db.query(Message)
        .join(ConversationSession, Message.session_id == ConversationSession.id)
        .filter(
            ConversationSession.user_id == user.id,
            Message.role == "user",
            Message.created_at >= since_24h,
        )
        .count()
    )

    latest_assess = (
        db.query(ProgressAssessment)
        .filter(ProgressAssessment.user_id == user.id)
        .order_by(ProgressAssessment.administered_at.desc())
        .first()
    )
    elevated_ctx = bool(latest_assess and latest_assess.total_score >= 15)

    form_dict = {
        "recurring_stressors": cipher.decrypt_json(
            formulation.recurring_stressors_enc, aad="case_formulations.stressors", default=[]
        ),
        "protective_factors": cipher.decrypt_json(
            formulation.protective_factors_enc, aad="case_formulations.protective", default=[]
        ),
        "act_values": cipher.decrypt_json(
            formulation.act_values_enc, aad="case_formulations.values", default=[]
        ),
    }

    mem_rows = (
        db.query(EpisodicMemory)
        .filter(EpisodicMemory.user_id == user.id)
        .order_by(EpisodicMemory.user_pinned.desc(), EpisodicMemory.created_at.desc())
        .limit(5)
        .all()
    )
    memories = [
        cipher.decrypt_str(m.summary_enc, aad="episodic_memories.summary") or ""
        for m in mem_rows
    ]

    today_local = user_local_now(prefs.timezone).date()
    offload_rows = (
        db.query(OffloadItem)
        .filter(
            OffloadItem.user_id == user.id,
            OffloadItem.checkin_date == today_local,
            OffloadItem.done.is_(False),
        )
        .all()
    )
    offload_texts = [
        cipher.decrypt_str(o.text_enc, aad="offload_items.text") or "" for o in offload_rows
    ]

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

    reply = await run_companion_turn(
        user_message=cleaned_msg,
        persona_mode=eff_persona,
        tone_preset=prefs.tone_preset,
        timezone_name=prefs.timezone,
        bedtime_checkin_time=prefs.bedtime_checkin_time,
        is_bedtime_mode=payload.is_bedtime_mode,
        history=history,
        recent_24h_user_msgs=recent_24h_msgs,
        elevated_assessment_context=elevated_ctx,
        formulation=form_dict,
        memories=[m for m in memories if m],
        offload_texts=[o for o in offload_texts if o],
        llm_config=llm_cfg,
        llm_router=llm_router,
        evidence=get_evidence_verifier(),
    )

    user_msg.risk_level = reply.risk_level
    sess.risk_level_max = max(sess.risk_level_max, reply.risk_level)

    if reply.risk_level >= 1 or reply.escalation_action:
        db.add(
            SafetyEvent(
                user_id=user.id,
                session_id=sess.id,
                risk_level=reply.risk_level,
                detector_type=reply.detector_type,
                escalation_action=reply.escalation_action or "distress_notice",
                hotline_displayed=reply.crisis_card is not None,
            )
        )

    assistant_msg = Message(
        session_id=sess.id,
        role="assistant",
        content_enc=cipher.encrypt_str(reply.content, aad="messages.content") or "",
        modality_tag=reply.modality_tag,
        cited_ref_ids_json=json.dumps([r.id for r in reply.citations]),
        risk_level=reply.risk_level,
        crisis_card_displayed=reply.crisis_card is not None,
        sleep_guard_triggered=reply.sleep_guard_triggered,
        suggested_actions_json=json.dumps(reply.suggested_actions),
    )
    db.add(assistant_msg)
    db.commit()
    db.refresh(user_msg)
    db.refresh(assistant_msg)

    return ChatResponse(
        session_id=sess.id,
        user_message_id=user_msg.id,
        assistant_message=_serialize_message(assistant_msg, cipher),
    )


@router.post("/sessions/{session_id}/close", response_model=SessionCloseResponse)
async def close_session(
    session_id: str, db: Session = Depends(get_db)
) -> SessionCloseResponse:
    cipher = get_cipher()
    user, prefs, formulation = ensure_local_user_state(db, cipher)
    sess = (
        db.query(ConversationSession)
        .filter(
            ConversationSession.id == session_id,
            ConversationSession.user_id == user.id,
        )
        .one_or_none()
    )
    if sess is None:
        raise HTTPException(status_code=404, detail="Sesi percakapan tidak ditemukan.")

    if sess.ended_at is None:
        sess.ended_at = dt.datetime.now(dt.timezone.utc)

    user_msgs = [
        cipher.decrypt_str(m.content_enc, aad="messages.content") or ""
        for m in sess.messages
        if m.role == "user"
    ]
    user_msgs = [m for m in user_msgs if m.strip()]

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

    extraction = await summarize_session_to_memory_and_formulation(
        user_messages=user_msgs,
        llm_config=llm_cfg,
        llm_router=llm_router,
    )

    existing_mem_rows = (
        db.query(EpisodicMemory)
        .filter(EpisodicMemory.user_id == user.id)
        .all()
    )
    existing_mem_texts = {
        (cipher.decrypt_str(r.summary_enc, aad="episodic_memories.summary") or "").strip().lower()
        for r in existing_mem_rows
    }

    new_memories_count = 0
    for mem in extraction.memories:
        summary_text = mem["summary"].strip()
        if summary_text and summary_text.lower() not in existing_mem_texts:
            db.add(
                EpisodicMemory(
                    user_id=user.id,
                    summary_enc=cipher.encrypt_str(summary_text, aad="episodic_memories.summary") or "",
                    category=mem["category"],
                    salience=0.7,
                    source_session_id=sess.id,
                )
            )
            existing_mem_texts.add(summary_text.lower())
            new_memories_count += 1

    cur_stressors = cipher.decrypt_json(
        formulation.recurring_stressors_enc, aad="case_formulations.stressors", default=[]
    )
    cur_patterns = cipher.decrypt_json(
        formulation.thought_patterns_enc, aad="case_formulations.patterns", default=[]
    )
    cur_protective = cipher.decrypt_json(
        formulation.protective_factors_enc, aad="case_formulations.protective", default=[]
    )
    cur_values = cipher.decrypt_json(
        formulation.act_values_enc, aad="case_formulations.values", default=[]
    )

    new_stressors, ch1 = merge_unique_items(cur_stressors, extraction.stressors)
    new_patterns, ch2 = merge_unique_items(cur_patterns, extraction.thought_patterns)
    new_protective, ch3 = merge_unique_items(cur_protective, extraction.protective_factors)
    new_values, ch4 = merge_unique_items(cur_values, extraction.act_values)

    formulation_updated = any([ch1, ch2, ch3, ch4])
    if formulation_updated:
        formulation.recurring_stressors_enc = cipher.encrypt_json(
            new_stressors, aad="case_formulations.stressors"
        )
        formulation.thought_patterns_enc = cipher.encrypt_json(
            new_patterns, aad="case_formulations.patterns"
        )
        formulation.protective_factors_enc = cipher.encrypt_json(
            new_protective, aad="case_formulations.protective"
        )
        formulation.act_values_enc = cipher.encrypt_json(
            new_values, aad="case_formulations.values"
        )
        formulation.version += 1

    db.commit()
    return SessionCloseResponse(
        closed=True,
        new_memories_count=new_memories_count,
        formulation_updated=formulation_updated,
    )
