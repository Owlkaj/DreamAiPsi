from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, Field

from agents.personas import PersonaMode


class VerifiedReferenceSchema(BaseModel):
    id: str
    citation_key: str
    title: str
    authors: str
    journal: str
    year: int
    pmid: str | None = None
    doi: str | None = None
    canonical_url: str
    technique_tags: list[str] = Field(default_factory=list)
    plain_summary_id: str
    limitations_id: str
    verification_source: str


class CrisisHotlineSchema(BaseModel):
    name: str
    phone: str
    url: str | None = None
    note: str


class CrisisCardSchema(BaseModel):
    title: str
    message: str
    hotlines: list[CrisisHotlineSchema]


class HealthResponse(BaseModel):
    status: str
    app: str
    llm_mode: str
    llm_ready: bool
    llm_detail: str
    database: str
    golden_kb_count: int
    scheduler_running: bool


class ProfileResponse(BaseModel):
    display_name: str
    timezone: str
    bedtime_checkin_time: str
    tone_preset: str
    persona_mode: PersonaMode = "friend"
    agent_name: str
    user_address_term: str
    push_enabled: bool
    email_reminder_enabled: bool
    email: str | None = None
    consent_accepted: bool
    consent_version: str
    consent_at: str | None = None
    llm_mode: str
    llm_base_url: str
    llm_model: str
    has_llm_api_key: bool = False


class ProfileUpdateRequest(BaseModel):
    display_name: str | None = Field(default=None, min_length=1, max_length=120)
    timezone: str | None = Field(default=None, min_length=1, max_length=64)
    bedtime_checkin_time: str | None = Field(default=None, pattern=r"^\d{2}:\d{2}$")
    tone_preset: Literal["hangat_santai", "tenang_minimalis"] | None = None
    persona_mode: PersonaMode | None = None
    push_enabled: bool | None = None
    email_reminder_enabled: bool | None = None
    email: str | None = None
    consent_accepted: bool | None = None
    consent_version: str | None = Field(default=None, max_length=16)
    llm_mode: Literal["antigravity", "openai_compatible"] | None = None
    llm_base_url: str | None = Field(default=None, max_length=512)
    llm_model: str | None = Field(default=None, max_length=128)
    llm_api_key: str | None = None


class OffloadItemSchema(BaseModel):
    id: str
    text: str
    done: bool
    created_at: str


class OffloadCreateRequest(BaseModel):
    text: str = Field(..., min_length=1, max_length=500)


class OffloadCreateResponse(OffloadItemSchema):
    citation: VerifiedReferenceSchema
    risk_level: int = 0
    crisis_card: CrisisCardSchema | None = None


class OffloadPatchRequest(BaseModel):
    done: bool | None = None
    text: str | None = Field(default=None, min_length=1, max_length=500)


class CheckinRecordSchema(BaseModel):
    id: str
    date: str
    mode: str
    mood_valence: int
    arousal_level: int
    sleep_readiness: int
    tomorrow_offload: list[str]
    good_thing: str | None = None
    note: str | None = None
    ai_closing_note: str
    created_at: str


class CheckinTonightResponse(BaseModel):
    date: str
    scheduled_time: str
    in_bedtime_window: bool
    completed_today: bool
    greeting: str
    consecutive_misses: int
    backoff_suggested: bool
    today_checkin: CheckinRecordSchema | None = None
    offload_items: list[OffloadItemSchema]
    active_session_id: str | None = None


class QuickCheckinRequest(BaseModel):
    mood_valence: int = Field(..., ge=1, le=5)
    arousal_level: int = Field(..., ge=1, le=5)
    sleep_readiness: int = Field(..., ge=1, le=5)
    tomorrow_offload: list[str] = Field(default_factory=list)
    good_thing: str | None = Field(default=None, max_length=500)
    note: str | None = Field(default=None, max_length=2000)


class QuickCheckinResponse(BaseModel):
    checkin: CheckinRecordSchema
    closing_note: str
    risk_level: int
    crisis_card: CrisisCardSchema | None = None
    citations: list[VerifiedReferenceSchema]


class SessionSummarySchema(BaseModel):
    id: str
    title: str
    mode: str
    started_at: str
    ended_at: str | None = None
    risk_level_max: int
    message_count: int


class SessionCreateRequest(BaseModel):
    mode: Literal["bedtime_chat", "quick_reflection", "general"] = "bedtime_chat"


class ChatMessageSchema(BaseModel):
    id: str
    role: Literal["assistant", "user"]
    content: str
    modality_tag: str | None = None
    risk_level: int = 0
    crisis_card: CrisisCardSchema | None = None
    citations: list[VerifiedReferenceSchema] = Field(default_factory=list)
    sleep_guard_triggered: bool = False
    suggested_actions: list[str] = Field(default_factory=list)
    created_at: str


class SessionCreateResponse(BaseModel):
    session: SessionSummarySchema
    opening_message: ChatMessageSchema


class SessionMessagesResponse(BaseModel):
    session: SessionSummarySchema
    messages: list[ChatMessageSchema]


class SessionsListResponse(BaseModel):
    sessions: list[SessionSummarySchema]


class ChatRequest(BaseModel):
    session_id: str | None = None
    message: str = Field(..., min_length=1, max_length=4000)
    is_bedtime_mode: bool = True
    persona_mode: PersonaMode | None = None


class ChatResponse(BaseModel):
    session_id: str
    user_message_id: str
    assistant_message: ChatMessageSchema


class SessionCloseResponse(BaseModel):
    closed: bool
    new_memories_count: int
    formulation_updated: bool


class FormulationResponse(BaseModel):
    version: int
    recurring_stressors: list[str]
    thought_patterns: list[str]
    protective_factors: list[str]
    act_values: list[str]
    user_confirmed: bool
    updated_at: str


class FormulationUpdateRequest(BaseModel):
    recurring_stressors: list[str] | None = None
    thought_patterns: list[str] | None = None
    protective_factors: list[str] | None = None
    act_values: list[str] | None = None
    user_confirmed: bool = True


class MemorySchema(BaseModel):
    id: str
    summary: str
    category: str
    user_pinned: bool
    created_at: str


class MemoriesListResponse(BaseModel):
    memories: list[MemorySchema]


class DailyPointSchema(BaseModel):
    date: str
    mood_valence: int
    arousal_level: int
    sleep_readiness: int


class WeeklyReviewSchema(BaseModel):
    pattern_summary: str
    sleep_mood_insight: str
    next_week_focus: str
    recommend_human_care: bool
    week_start: str | None = None
    week_end: str | None = None
    generated_at: str | None = None


class AssessmentCreateRequest(BaseModel):
    instrument: Literal["PHQ9", "GAD7"]
    item_scores: list[int]


class AssessmentResponse(BaseModel):
    id: str
    instrument: str
    total_score: int
    severity_band: str
    disclaimer: str
    item9_flagged: bool
    crisis_card: CrisisCardSchema | None = None
    citation: VerifiedReferenceSchema
    administered_at: str


class AssessmentsListResponse(BaseModel):
    assessments: list[AssessmentResponse]


class WeeklyInsightsResponse(BaseModel):
    week_start: str
    week_end: str
    daily_points: list[DailyPointSchema]
    latest_review: WeeklyReviewSchema | None = None
    recent_assessments: list[AssessmentResponse]


class ReferencesListResponse(BaseModel):
    references: list[VerifiedReferenceSchema]
    count: int


class ReferencesSearchResponse(BaseModel):
    query: str
    results: list[VerifiedReferenceSchema]
    golden_count: int
    pubmed_count: int
    live_verified: bool


class VapidPublicKeyResponse(BaseModel):
    public_key: str
    configured: bool


class PushKeysSchema(BaseModel):
    p256dh: str
    auth: str


class PushSubscribeRequest(BaseModel):
    endpoint: str = Field(..., min_length=8)
    keys: PushKeysSchema
    device_label: str = Field(default="Browser Lokal", max_length=120)


class PushSubscribeResponse(BaseModel):
    subscribed: bool
    id: str
    device_label: str


class PushTestResponse(BaseModel):
    sent: bool
    attempted: int
    delivered: int
    payload: dict[str, str]
    note: str
