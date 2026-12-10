import type {
  AssessmentInstrument,
  AssessmentRecord,
  CaseFormulation,
  ChatResponse,
  CloseSessionResponse,
  ConversationSession,
  CreateSessionResponse,
  EpisodicMemory,
  HealthResponse,
  OffloadItem,
  PersonaMode,
  ProfileUpdatePayload,
  PushTestResponse,
  QuickCheckinPayload,
  QuickCheckinResponse,
  SessionMessagesResponse,
  SessionMode,
  TonightCheckinResponse,
  UserProfile,
  VapidKeyResponse,
  VerifiedReference,
  WeeklyInsightsResponse,
  WeeklyReview,
} from "@/types/dreampsi";

export const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000"
).replace(/\/+$/, "");

export class ApiError extends Error {
  status: number;
  isNetworkError: boolean;
  detail?: string;

  constructor(
    message: string,
    options: { status?: number; isNetworkError?: boolean; detail?: string } = {}
  ) {
    super(message);
    this.name = "ApiError";
    this.status = options.status ?? 0;
    this.isNetworkError = options.isNetworkError ?? false;
    this.detail = options.detail;
  }
}

async function requestJson<T>(
  path: string,
  init?: RequestInit
): Promise<T> {
  const url = `${API_BASE_URL}${path.startsWith("/") ? path : `/${path}`}`;
  const headers = new Headers(init?.headers);
  if (init?.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  let response: Response;
  try {
    response = await fetch(url, {
      ...init,
      headers,
      cache: "no-store",
    });
  } catch (err) {
    throw new ApiError(
      "Belum dapat terhubung ke server DreamPsi. Pastikan backend berjalan di " +
        API_BASE_URL,
      {
        status: 0,
        isNetworkError: true,
        detail: err instanceof Error ? err.message : String(err),
      }
    );
  }

  if (!response.ok) {
    let detail = response.statusText;
    try {
      const errorBody = (await response.json()) as {
        detail?: string;
        message?: string;
      };
      detail = errorBody.detail || errorBody.message || detail;
    } catch {
      // Ignore non-JSON error payload
    }
    throw new ApiError(detail || `Permintaan gagal (${response.status})`, {
      status: response.status,
      isNetworkError: false,
      detail,
    });
  }

  return (await response.json()) as T;
}

export async function getHealth(): Promise<HealthResponse> {
  return requestJson<HealthResponse>("/api/health");
}

export async function getProfile(): Promise<UserProfile> {
  return requestJson<UserProfile>("/api/profile");
}

export async function updateProfile(
  payload: ProfileUpdatePayload
): Promise<UserProfile> {
  return requestJson<UserProfile>("/api/profile", {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

export async function getTonightCheckin(): Promise<TonightCheckinResponse> {
  return requestJson<TonightCheckinResponse>("/api/checkin/tonight");
}

export async function submitQuickCheckin(
  payload: QuickCheckinPayload
): Promise<QuickCheckinResponse> {
  return requestJson<QuickCheckinResponse>("/api/checkin/quick", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function addOffloadItem(text: string): Promise<OffloadItem> {
  return requestJson<OffloadItem>("/api/checkin/offload", {
    method: "POST",
    body: JSON.stringify({ text }),
  });
}

export async function updateOffloadItem(
  itemId: string,
  payload: { done?: boolean; text?: string }
): Promise<OffloadItem> {
  return requestJson<OffloadItem>(
    `/api/checkin/offload/${encodeURIComponent(itemId)}`,
    {
      method: "PATCH",
      body: JSON.stringify(payload),
    }
  );
}

export async function deleteOffloadItem(
  itemId: string
): Promise<{ deleted: boolean }> {
  return requestJson<{ deleted: boolean }>(
    `/api/checkin/offload/${encodeURIComponent(itemId)}`,
    {
      method: "DELETE",
    }
  );
}

export async function listSessions(): Promise<ConversationSession[]> {
  const data = await requestJson<
    { sessions?: ConversationSession[] } | ConversationSession[]
  >("/api/sessions");
  return Array.isArray(data) ? data : data.sessions ?? [];
}

export async function createSession(
  mode: SessionMode = "bedtime_chat"
): Promise<CreateSessionResponse> {
  return requestJson<CreateSessionResponse>("/api/sessions", {
    method: "POST",
    body: JSON.stringify({ mode }),
  });
}

export async function getSessionMessages(
  sessionId: string
): Promise<SessionMessagesResponse> {
  return requestJson<SessionMessagesResponse>(
    `/api/sessions/${encodeURIComponent(sessionId)}/messages`
  );
}

export async function sendChatMessage(payload: {
  session_id: string | null;
  message: string;
  is_bedtime_mode: boolean;
  persona_mode?: PersonaMode;
}): Promise<ChatResponse> {
  return requestJson<ChatResponse>("/api/chat", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function closeSession(
  sessionId: string
): Promise<CloseSessionResponse> {
  return requestJson<CloseSessionResponse>(
    `/api/sessions/${encodeURIComponent(sessionId)}/close`,
    {
      method: "POST",
    }
  );
}

export async function getFormulation(): Promise<CaseFormulation> {
  return requestJson<CaseFormulation>("/api/formulation");
}

export async function updateFormulation(payload: {
  recurring_stressors: string[];
  thought_patterns: string[];
  protective_factors: string[];
  act_values: string[];
  user_confirmed: boolean;
}): Promise<CaseFormulation> {
  return requestJson<CaseFormulation>("/api/formulation", {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

export async function listMemories(): Promise<EpisodicMemory[]> {
  const data = await requestJson<
    { memories?: EpisodicMemory[] } | EpisodicMemory[]
  >("/api/memories");
  return Array.isArray(data) ? data : data.memories ?? [];
}

export async function deleteMemory(
  memoryId: string
): Promise<{ deleted: boolean }> {
  return requestJson<{ deleted: boolean }>(
    `/api/memories/${encodeURIComponent(memoryId)}`,
    {
      method: "DELETE",
    }
  );
}

export async function getWeeklyInsights(): Promise<WeeklyInsightsResponse> {
  return requestJson<WeeklyInsightsResponse>("/api/insights/weekly");
}

export async function generateWeeklyReview(): Promise<WeeklyReview> {
  const data = await requestJson<
    WeeklyReview | { latest_review: WeeklyReview }
  >("/api/insights/weekly/generate", {
    method: "POST",
  });
  if (
    data &&
    typeof data === "object" &&
    "latest_review" in data &&
    data.latest_review
  ) {
    return data.latest_review;
  }
  return data as WeeklyReview;
}

export async function listAssessments(): Promise<AssessmentRecord[]> {
  const data = await requestJson<
    { assessments?: AssessmentRecord[] } | AssessmentRecord[]
  >("/api/assessments");
  return Array.isArray(data) ? data : data.assessments ?? [];
}

export async function submitAssessment(payload: {
  instrument: AssessmentInstrument;
  item_scores: number[];
}): Promise<AssessmentRecord> {
  return requestJson<AssessmentRecord>("/api/assessments", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function listReferences(): Promise<VerifiedReference[]> {
  const data = await requestJson<
    | VerifiedReference[]
    | { references?: VerifiedReference[]; items?: VerifiedReference[] }
  >("/api/references");
  if (Array.isArray(data)) return data;
  return data.references ?? data.items ?? [];
}

export async function searchReferences(
  query: string
): Promise<VerifiedReference[]> {
  const data = await requestJson<
    | VerifiedReference[]
    | {
        references?: VerifiedReference[];
        results?: VerifiedReference[];
        items?: VerifiedReference[];
      }
  >(`/api/references/search?q=${encodeURIComponent(query)}`);
  if (Array.isArray(data)) return data;
  return data.references ?? data.results ?? data.items ?? [];
}

export async function getVapidPublicKey(): Promise<VapidKeyResponse> {
  return requestJson<VapidKeyResponse>("/api/push/vapid-public-key");
}

export async function subscribePush(payload: {
  endpoint: string;
  keys: { p256dh: string; auth: string };
  device_label: string;
}): Promise<{ subscribed?: boolean; active?: boolean }> {
  return requestJson<{ subscribed?: boolean; active?: boolean }>(
    "/api/push/subscribe",
    {
      method: "POST",
      body: JSON.stringify(payload),
    }
  );
}

export async function testPush(): Promise<PushTestResponse> {
  return requestJson<PushTestResponse>("/api/push/test", {
    method: "POST",
  });
}

export async function exportPrivacyData(
  format: "json" | "markdown"
): Promise<{ content: string; filename: string; mimeType: string }> {
  const url = `${API_BASE_URL}/api/privacy/export?format=${format}`;
  let response: Response;
  try {
    response = await fetch(url, { cache: "no-store" });
  } catch (err) {
    throw new ApiError(
      "Gagal mengunduh ekspor data karena backend belum terhubung.",
      {
        status: 0,
        isNetworkError: true,
        detail: err instanceof Error ? err.message : String(err),
      }
    );
  }

  if (!response.ok) {
    throw new ApiError(`Gagal mengekspor data (${response.status})`, {
      status: response.status,
    });
  }

  const contentType = response.headers.get("content-type") || "";
  const dateStamp = new Date().toISOString().slice(0, 10);

  if (format === "markdown") {
    if (contentType.includes("application/json")) {
      const json = (await response.json()) as {
        markdown?: string;
        content?: string;
      };
      const text =
        typeof json === "string"
          ? json
          : json.markdown ?? json.content ?? JSON.stringify(json, null, 2);
      return {
        content: text,
        filename: `dreampsi-ringkasan-psikolog-${dateStamp}.md`,
        mimeType: "text/markdown;charset=utf-8",
      };
    }
    const text = await response.text();
    return {
      content: text,
      filename: `dreampsi-ringkasan-psikolog-${dateStamp}.md`,
      mimeType: "text/markdown;charset=utf-8",
    };
  }

  const rawText = await response.text();
  let formatted = rawText;
  try {
    formatted = JSON.stringify(JSON.parse(rawText), null, 2);
  } catch {
    // keep rawText
  }
  return {
    content: formatted,
    filename: `dreampsi-data-pribadi-${dateStamp}.json`,
    mimeType: "application/json;charset=utf-8",
  };
}

export async function purgeAllData(): Promise<{
  purged?: boolean;
  deleted?: boolean;
}> {
  return requestJson<{ purged?: boolean; deleted?: boolean }>(
    "/api/privacy/purge",
    {
      method: "DELETE",
    }
  );
}
