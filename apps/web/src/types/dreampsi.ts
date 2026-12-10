export type TonePreset = "hangat_santai" | "tenang_minimalis";
export type PersonaMode = "partner" | "friend" | "elder";
export type LlmMode = "antigravity" | "openai_compatible";
export type SessionMode = "bedtime_chat" | "quick_reflection" | "general";
export type AssessmentInstrument = "PHQ9" | "GAD7";

export interface VerifiedReference {
  id: string;
  citation_key: string;
  title: string;
  authors: string;
  journal: string;
  year: number;
  pmid?: string | null;
  pmc?: string | null;
  doi?: string | null;
  canonical_url: string;
  technique_tags: string[];
  plain_summary_id: string;
  limitations_id?: string | null;
  verification_source: string;
  last_verified_at?: string | null;
}

export interface CrisisHotline {
  name: string;
  phone?: string | null;
  url?: string | null;
  note?: string | null;
}

export interface CrisisCard {
  title: string;
  message: string;
  hotlines: CrisisHotline[];
}

export interface HealthResponse {
  status: string;
  app: string;
  llm_mode: LlmMode | string;
  llm_ready: boolean;
  llm_detail?: string | null;
  database?: string;
  golden_kb_count?: number;
  scheduler_running?: boolean;
}

export interface UserProfile {
  display_name: string;
  timezone: string;
  bedtime_checkin_time: string;
  tone_preset: TonePreset;
  persona_mode?: PersonaMode;
  agent_name?: string;
  user_address_term?: string;
  push_enabled: boolean;
  email_reminder_enabled: boolean;
  email: string | null;
  consent_accepted: boolean;
  consent_version: string;
  consent_at: string | null;
  llm_mode: LlmMode;
  llm_base_url: string;
  llm_model: string;
  has_llm_api_key?: boolean;
}

export interface ProfileUpdatePayload {
  display_name?: string;
  timezone?: string;
  bedtime_checkin_time?: string;
  tone_preset?: TonePreset;
  persona_mode?: PersonaMode;
  push_enabled?: boolean;
  email_reminder_enabled?: boolean;
  email?: string | null;
  consent_accepted?: boolean;
  consent_version?: string;
  consent_at?: string | null;
  llm_mode?: LlmMode;
  llm_base_url?: string;
  llm_model?: string;
  llm_api_key?: string;
}

export interface OffloadItem {
  id: string;
  text: string;
  done: boolean;
  created_at: string;
  citation?: VerifiedReference | null;
}

export interface DailyCheckinRecord {
  id?: string;
  date?: string;
  checkin_date?: string;
  mode?: string;
  mood_valence: number;
  arousal_level: number;
  sleep_readiness: number;
  tomorrow_offload?: string[];
  good_thing?: string | null;
  note?: string | null;
  ai_closing_note?: string | null;
  created_at?: string;
}

export interface TonightCheckinResponse {
  date: string;
  scheduled_time: string;
  in_bedtime_window: boolean;
  completed_today: boolean;
  greeting: string;
  consecutive_misses: number;
  backoff_suggested: boolean;
  today_checkin: DailyCheckinRecord | null;
  offload_items: OffloadItem[];
  active_session_id: string | null;
}

export interface QuickCheckinPayload {
  mood_valence: number;
  arousal_level: number;
  sleep_readiness: number;
  tomorrow_offload?: string[];
  good_thing?: string;
  note?: string;
}

export interface QuickCheckinResponse {
  checkin: DailyCheckinRecord;
  closing_note: string;
  risk_level: number;
  crisis_card: CrisisCard | null;
  citations: VerifiedReference[];
}

export interface ConversationSession {
  id: string;
  title: string;
  started_at: string;
  ended_at: string | null;
  risk_level_max: number;
  message_count?: number;
}

export interface ChatMessage {
  id: string;
  role: "assistant" | "user";
  content: string;
  modality_tag?: string | null;
  risk_level?: number;
  crisis_card?: CrisisCard | null;
  citations?: VerifiedReference[];
  sleep_guard_triggered?: boolean;
  suggested_actions?: string[];
  created_at: string;
}

export interface CreateSessionResponse {
  session: ConversationSession;
  opening_message: ChatMessage;
}

export interface SessionMessagesResponse {
  session: ConversationSession;
  messages: ChatMessage[];
}

export interface ChatResponse {
  session_id: string;
  user_message_id: string;
  assistant_message: ChatMessage;
}

export interface CloseSessionResponse {
  closed: boolean;
  new_memories_count: number;
  formulation_updated: boolean;
}

export interface CaseFormulation {
  version: number;
  recurring_stressors: string[];
  thought_patterns: string[];
  protective_factors: string[];
  act_values: string[];
  user_confirmed: boolean;
  updated_at: string | null;
}

export interface EpisodicMemory {
  id: string;
  summary: string;
  category: "stressor" | "strength" | "preference" | "context" | string;
  user_pinned: boolean;
  created_at: string;
}

export interface DailyTrendPoint {
  date: string;
  mood_valence: number;
  arousal_level: number;
  sleep_readiness: number;
}

export interface WeeklyReview {
  pattern_summary: string;
  sleep_mood_insight: string;
  next_week_focus: string;
  recommend_human_care: boolean;
}

export interface AssessmentRecord {
  id: string;
  instrument: AssessmentInstrument;
  total_score: number;
  severity_band: string;
  disclaimer?: string;
  item9_flagged?: boolean;
  crisis_card?: CrisisCard | null;
  citation?: VerifiedReference | null;
  administered_at?: string;
  created_at?: string;
}

export interface WeeklyInsightsResponse {
  week_start: string;
  week_end: string;
  daily_points: DailyTrendPoint[];
  latest_review: WeeklyReview | null;
  recent_assessments: AssessmentRecord[];
}

export interface VapidKeyResponse {
  public_key: string;
  configured: boolean;
}

export interface PushTestResponse {
  sent?: boolean;
  success?: boolean;
  attempted?: number;
  delivered?: number;
  payload?: Record<string, string>;
  note?: string;
  message?: string;
  detail?: string;
}
