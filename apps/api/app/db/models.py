from __future__ import annotations

import datetime as dt
import uuid

from sqlalchemy import (
    Boolean,
    Date,
    DateTime,
    Float,
    ForeignKey,
    Integer,
    String,
    Text,
    UniqueConstraint,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.database import Base


def _uuid() -> str:
    return str(uuid.uuid4())


def _utcnow() -> dt.datetime:
    return dt.datetime.now(dt.timezone.utc)


class User(Base):
    __tablename__ = "users"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    email_hash: Mapped[str | None] = mapped_column(String(128), nullable=True)
    display_name: Mapped[str] = mapped_column(String(120), default="Sahabat")
    created_at: Mapped[dt.datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)
    deleted_at: Mapped[dt.datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)


class UserPreference(Base):
    __tablename__ = "user_preferences"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    user_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("users.id", ondelete="CASCADE"), unique=True
    )
    timezone: Mapped[str] = mapped_column(String(64), default="Asia/Jakarta")
    bedtime_checkin_time: Mapped[str] = mapped_column(String(10), default="22:00")
    tone_preset: Mapped[str] = mapped_column(String(32), default="hangat_santai")
    persona_mode: Mapped[str] = mapped_column(String(32), default="friend")
    push_enabled: Mapped[bool] = mapped_column(Boolean, default=False)
    email_reminder_enabled: Mapped[bool] = mapped_column(Boolean, default=False)
    email_enc: Mapped[str | None] = mapped_column(Text, nullable=True)
    consent_accepted: Mapped[bool] = mapped_column(Boolean, default=False)
    consent_version: Mapped[str] = mapped_column(String(16), default="1.0")
    consent_at: Mapped[dt.datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    llm_mode: Mapped[str] = mapped_column(String(32), default="antigravity")
    llm_base_url: Mapped[str] = mapped_column(String(512), default="")
    llm_model: Mapped[str] = mapped_column(String(128), default="")
    llm_api_key_enc: Mapped[str | None] = mapped_column(Text, nullable=True)
    updated_at: Mapped[dt.datetime] = mapped_column(
        DateTime(timezone=True), default=_utcnow, onupdate=_utcnow
    )


class PushSubscription(Base):
    __tablename__ = "push_subscriptions"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    user_id: Mapped[str] = mapped_column(String(36), ForeignKey("users.id", ondelete="CASCADE"))
    endpoint_enc: Mapped[str] = mapped_column(Text)
    p256dh_enc: Mapped[str] = mapped_column(Text)
    auth_enc: Mapped[str] = mapped_column(Text)
    device_label: Mapped[str] = mapped_column(String(120), default="Browser Lokal")
    active: Mapped[bool] = mapped_column(Boolean, default=True)
    created_at: Mapped[dt.datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)


class CaseFormulation(Base):
    __tablename__ = "case_formulations"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    user_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("users.id", ondelete="CASCADE"), unique=True
    )
    version: Mapped[int] = mapped_column(Integer, default=1)
    recurring_stressors_enc: Mapped[str] = mapped_column(Text)
    thought_patterns_enc: Mapped[str] = mapped_column(Text)
    protective_factors_enc: Mapped[str] = mapped_column(Text)
    act_values_enc: Mapped[str] = mapped_column(Text)
    user_confirmed: Mapped[bool] = mapped_column(Boolean, default=False)
    updated_at: Mapped[dt.datetime] = mapped_column(
        DateTime(timezone=True), default=_utcnow, onupdate=_utcnow
    )


class DailyCheckin(Base):
    __tablename__ = "daily_checkins"
    __table_args__ = (UniqueConstraint("user_id", "checkin_date", name="uq_user_checkin_date"),)

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    user_id: Mapped[str] = mapped_column(String(36), ForeignKey("users.id", ondelete="CASCADE"))
    checkin_date: Mapped[dt.date] = mapped_column(Date)
    mode: Mapped[str] = mapped_column(String(24), default="quick")
    mood_valence: Mapped[int] = mapped_column(Integer)
    arousal_level: Mapped[int] = mapped_column(Integer)
    sleep_readiness: Mapped[int] = mapped_column(Integer)
    tomorrow_offload_enc: Mapped[str] = mapped_column(Text)
    good_thing_enc: Mapped[str | None] = mapped_column(Text, nullable=True)
    note_enc: Mapped[str | None] = mapped_column(Text, nullable=True)
    ai_closing_note_enc: Mapped[str] = mapped_column(Text)
    risk_level: Mapped[int] = mapped_column(Integer, default=0)
    created_at: Mapped[dt.datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)


class OffloadItem(Base):
    __tablename__ = "offload_items"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    user_id: Mapped[str] = mapped_column(String(36), ForeignKey("users.id", ondelete="CASCADE"))
    checkin_date: Mapped[dt.date] = mapped_column(Date)
    text_enc: Mapped[str] = mapped_column(Text)
    done: Mapped[bool] = mapped_column(Boolean, default=False)
    created_at: Mapped[dt.datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)


class ConversationSession(Base):
    __tablename__ = "conversation_sessions"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    user_id: Mapped[str] = mapped_column(String(36), ForeignKey("users.id", ondelete="CASCADE"))
    title_enc: Mapped[str] = mapped_column(Text)
    mode: Mapped[str] = mapped_column(String(32), default="bedtime_chat")
    started_at: Mapped[dt.datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)
    ended_at: Mapped[dt.datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    risk_level_max: Mapped[int] = mapped_column(Integer, default=0)

    messages: Mapped[list["Message"]] = relationship(
        back_populates="session", cascade="all, delete-orphan", order_by="Message.created_at"
    )


class Message(Base):
    __tablename__ = "messages"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    session_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("conversation_sessions.id", ondelete="CASCADE")
    )
    role: Mapped[str] = mapped_column(String(16))
    content_enc: Mapped[str] = mapped_column(Text)
    modality_tag: Mapped[str | None] = mapped_column(String(64), nullable=True)
    cited_ref_ids_json: Mapped[str] = mapped_column(Text, default="[]")
    risk_level: Mapped[int] = mapped_column(Integer, default=0)
    crisis_card_displayed: Mapped[bool] = mapped_column(Boolean, default=False)
    sleep_guard_triggered: Mapped[bool] = mapped_column(Boolean, default=False)
    suggested_actions_json: Mapped[str] = mapped_column(Text, default="[]")
    created_at: Mapped[dt.datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)

    session: Mapped[ConversationSession] = relationship(back_populates="messages")


class EpisodicMemory(Base):
    __tablename__ = "episodic_memories"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    user_id: Mapped[str] = mapped_column(String(36), ForeignKey("users.id", ondelete="CASCADE"))
    summary_enc: Mapped[str] = mapped_column(Text)
    category: Mapped[str] = mapped_column(String(32), default="context")
    salience: Mapped[float] = mapped_column(Float, default=0.6)
    source_session_id: Mapped[str | None] = mapped_column(String(36), nullable=True)
    expires_at: Mapped[dt.datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    user_pinned: Mapped[bool] = mapped_column(Boolean, default=False)
    created_at: Mapped[dt.datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)


class ProgressAssessment(Base):
    __tablename__ = "progress_assessments"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    user_id: Mapped[str] = mapped_column(String(36), ForeignKey("users.id", ondelete="CASCADE"))
    instrument: Mapped[str] = mapped_column(String(16))
    item_scores_enc: Mapped[str] = mapped_column(Text)
    total_score: Mapped[int] = mapped_column(Integer)
    severity_band: Mapped[str] = mapped_column(String(32))
    item9_flagged: Mapped[bool] = mapped_column(Boolean, default=False)
    administered_at: Mapped[dt.datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)


class WeeklyReview(Base):
    __tablename__ = "weekly_reviews"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    user_id: Mapped[str] = mapped_column(String(36), ForeignKey("users.id", ondelete="CASCADE"))
    week_start: Mapped[dt.date] = mapped_column(Date)
    week_end: Mapped[dt.date] = mapped_column(Date)
    pattern_summary_enc: Mapped[str] = mapped_column(Text)
    sleep_mood_insight_enc: Mapped[str] = mapped_column(Text)
    next_week_focus_enc: Mapped[str] = mapped_column(Text)
    recommend_human_care: Mapped[bool] = mapped_column(Boolean, default=False)
    generated_at: Mapped[dt.datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)


class SafetyEvent(Base):
    __tablename__ = "safety_events"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    user_id: Mapped[str] = mapped_column(String(36), ForeignKey("users.id", ondelete="CASCADE"))
    session_id: Mapped[str | None] = mapped_column(String(36), nullable=True)
    risk_level: Mapped[int] = mapped_column(Integer)
    detector_type: Mapped[str] = mapped_column(String(64))
    escalation_action: Mapped[str] = mapped_column(String(64))
    hotline_displayed: Mapped[bool] = mapped_column(Boolean, default=False)
    created_at: Mapped[dt.datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)


class NotificationLog(Base):
    __tablename__ = "notification_logs"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    user_id: Mapped[str] = mapped_column(String(36), ForeignKey("users.id", ondelete="CASCADE"))
    kind: Mapped[str] = mapped_column(String(32), default="prewarm")
    scheduled_for: Mapped[dt.datetime] = mapped_column(DateTime(timezone=True))
    sent_at: Mapped[dt.datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    opened_at: Mapped[dt.datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    consecutive_misses: Mapped[int] = mapped_column(Integer, default=0)
    backoff_until: Mapped[dt.datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    prewarmed_greeting_enc: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[dt.datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)
