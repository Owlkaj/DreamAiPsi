"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import {
  AlertTriangle,
  Check,
  Download,
  RefreshCw,
  Save,
  Trash2,
  X,
} from "lucide-react";
import {
  ApiError,
  deleteMemory,
  exportPrivacyData,
  getVapidPublicKey,
  listMemories,
  purgeAllData,
  subscribePush,
  testPush,
  updateProfile,
} from "@/lib/api";
import { INDONESIAN_TIMEZONES } from "@/lib/constants";
import {
  arrayBufferToBase64Url,
  downloadTextFile,
  formatIndonesianDate,
  urlBase64ToUint8Array,
} from "@/lib/format";
import type {
  EpisodicMemory,
  HealthResponse,
  LlmMode,
  TonePreset,
  UserProfile,
} from "@/types/dreampsi";
import {
  useAtmosphere,
  type AtmosphereMode,
} from "@/components/AtmosphereProvider";
import { BackendOfflineCard } from "@/components/BackendOfflineCard";
import { useDreamPsi } from "@/components/DreamPsiProvider";

function subscribeNotificationPermission(callback: () => void) {
  window.addEventListener("dreampsi-notification-perm-change", callback);
  return () => {
    window.removeEventListener("dreampsi-notification-perm-change", callback);
  };
}

function getNotificationPermissionSnapshot(): string {
  if (typeof window === "undefined" || !("Notification" in window)) {
    return "unsupported";
  }
  return Notification.permission;
}

function ProfileRoutineForm({
  profile,
  notice,
  onNoticeChange,
  onSaved,
}: {
  profile: UserProfile | null;
  notice: string | null;
  onNoticeChange: (message: string | null) => void;
  onSaved: (updated: UserProfile) => void;
}) {
  const [displayName, setDisplayName] = useState(profile?.display_name || "");
  const [bedtimeTime, setBedtimeTime] = useState(
    profile?.bedtime_checkin_time || "22:00"
  );
  const [timezone, setTimezone] = useState(
    profile?.timezone || "Asia/Jakarta"
  );
  const [tonePreset, setTonePreset] = useState<TonePreset>(
    profile?.tone_preset || "hangat_santai"
  );
  const [emailReminderEnabled, setEmailReminderEnabled] = useState(
    Boolean(profile?.email_reminder_enabled)
  );
  const [email, setEmail] = useState(profile?.email || "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const timezoneOptions = INDONESIAN_TIMEZONES.some(
    (tz) => tz.value === timezone
  )
    ? INDONESIAN_TIMEZONES
    : [...INDONESIAN_TIMEZONES, { value: timezone, label: timezone }];

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    onNoticeChange(null);
    setError(null);
    try {
      const updated = await updateProfile({
        display_name: displayName.trim() || "Sahabat",
        bedtime_checkin_time: bedtimeTime || "22:00",
        timezone: timezone || "Asia/Jakarta",
        tone_preset: tonePreset,
        email_reminder_enabled: emailReminderEnabled,
        email: email.trim() || null,
      });
      onSaved(updated);
      onNoticeChange("Preferensi malam berhasil disimpan.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal menyimpan preferensi."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="space-y-5">
      <div>
        <h2 className="font-display text-2xl font-normal text-[var(--ink)]">
          Ritme &amp; Pengingat Pribadi
        </h2>
        <p className="mt-1 text-xs leading-relaxed text-[var(--ink-secondary)]">
          Nama panggilan dipakai untuk label dokumen ekspor psikolog — obrolan
          mengikuti mode pendamping aktif di Layar Utama.
        </p>
      </div>

      <form onSubmit={handleSave} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label
              htmlFor="set-name"
              className="block text-xs font-medium text-[var(--ink)]"
            >
              Nama panggilan (ekspor)
            </label>
            <input
              id="set-name"
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="mt-1.5 min-h-[42px] w-full rounded-xl border border-[var(--hairline)] bg-[var(--surface-raised)] px-3.5 py-2 text-sm text-[var(--ink)]"
            />
          </div>

          <div>
            <label
              htmlFor="set-time"
              className="block text-xs font-medium text-[var(--ink)]"
            >
              Jam check-in malam
            </label>
            <input
              id="set-time"
              type="time"
              value={bedtimeTime}
              onChange={(e) => setBedtimeTime(e.target.value)}
              className="tabular-nums mt-1.5 min-h-[42px] w-full rounded-xl border border-[var(--hairline)] bg-[var(--surface-raised)] px-3.5 py-2 text-sm text-[var(--ink)]"
            />
          </div>

          <div>
            <label
              htmlFor="set-tz"
              className="block text-xs font-medium text-[var(--ink)]"
            >
              Zona waktu
            </label>
            <select
              id="set-tz"
              value={timezone}
              onChange={(e) => setTimezone(e.target.value)}
              className="mt-1.5 min-h-[42px] w-full rounded-xl border border-[var(--hairline)] bg-[var(--surface-raised)] px-3.5 py-2 text-sm text-[var(--ink)]"
            >
              {timezoneOptions.map((tz) => (
                <option key={tz.value} value={tz.value}>
                  {tz.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="space-y-4">
          <div>
            <span className="block text-xs font-medium text-[var(--ink)]">
              Gaya nada dasar
            </span>
            <div className="mt-1.5 grid grid-cols-2 gap-2.5">
              <button
                type="button"
                aria-pressed={tonePreset === "hangat_santai"}
                onClick={() => setTonePreset("hangat_santai")}
                className={`min-h-[44px] rounded-xl px-3.5 py-2.5 text-xs transition-colors ${
                  tonePreset === "hangat_santai"
                    ? "bg-[var(--surface-raised)] font-medium text-[var(--ink)] ring-1 ring-[var(--accent-warm)]"
                    : "bg-[var(--surface)]/70 text-[var(--ink-secondary)] ring-1 ring-inset ring-[var(--hairline)] hover:text-[var(--ink)]"
                }`}
              >
                Hangat &amp; Santai
              </button>
              <button
                type="button"
                aria-pressed={tonePreset === "tenang_minimalis"}
                onClick={() => setTonePreset("tenang_minimalis")}
                className={`min-h-[44px] rounded-xl px-3.5 py-2.5 text-xs transition-colors ${
                  tonePreset === "tenang_minimalis"
                    ? "bg-[var(--surface-raised)] font-medium text-[var(--ink)] ring-1 ring-[var(--accent-calm)]"
                    : "bg-[var(--surface)]/70 text-[var(--ink-secondary)] ring-1 ring-inset ring-[var(--hairline)] hover:text-[var(--ink)]"
                }`}
              >
                Tenang &amp; Minimalis
              </button>
            </div>
          </div>

          <div className="space-y-2.5">
            <span className="block text-xs font-medium text-[var(--ink)]">
              Pengingat email opsional
            </span>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                aria-pressed={!emailReminderEnabled}
                onClick={() => setEmailReminderEnabled(false)}
                className={`min-h-[44px] rounded-xl p-3 text-left transition-colors ${
                  !emailReminderEnabled
                    ? "bg-[var(--surface-raised)] ring-1 ring-[var(--accent-calm)]"
                    : "bg-[var(--surface)]/70 ring-1 ring-inset ring-[var(--hairline)] hover:bg-[var(--surface)]"
                }`}
              >
                <p className="text-xs font-medium text-[var(--ink)]">
                  Tidak aktif
                </p>
                <p className="mt-0.5 text-[11px] text-[var(--ink-secondary)]">
                  Hanya check-in di aplikasi
                </p>
              </button>
              <button
                type="button"
                aria-pressed={emailReminderEnabled}
                onClick={() => setEmailReminderEnabled(true)}
                className={`min-h-[44px] rounded-xl p-3 text-left transition-colors ${
                  emailReminderEnabled
                    ? "bg-[var(--surface-raised)] ring-1 ring-[var(--accent-calm)]"
                    : "bg-[var(--surface)]/70 ring-1 ring-inset ring-[var(--hairline)] hover:bg-[var(--surface)]"
                }`}
              >
                <p className="text-xs font-medium text-[var(--ink)]">
                  Aktifkan email
                </p>
                <p className="mt-0.5 text-[11px] text-[var(--ink-secondary)]">
                  Kirim pengingat malam ringkas
                </p>
              </button>
            </div>

            {emailReminderEnabled && (
              <div>
                <label
                  htmlFor="set-email"
                  className="block text-xs font-medium text-[var(--ink)]"
                >
                  Alamat email pengingat
                </label>
                <input
                  id="set-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nama@email.com"
                  className="mt-1.5 min-h-[42px] w-full rounded-xl border border-[var(--hairline)] bg-[var(--surface-raised)] px-3.5 py-2 text-sm text-[var(--ink)] placeholder:text-[var(--ink-muted)]"
                />
              </div>
            )}
          </div>
        </div>

        {notice && <p className="text-xs text-[var(--accent-calm)]">{notice}</p>}
        {error && (
          <p className="text-xs text-[var(--crisis)]" role="alert">
            {error}
          </p>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[var(--accent-calm)] px-5 py-2 text-xs font-medium text-[var(--ink-on-accent)] transition-opacity hover:opacity-90 disabled:opacity-50"
          >
            <Save className="h-3.5 w-3.5" strokeWidth={1.5} />
            <span>{saving ? "Menyimpan..." : "Simpan preferensi"}</span>
          </button>
        </div>
      </form>
    </section>
  );
}

function AiModeSection({
  profile,
  health,
  notice,
  onNoticeChange,
  onSaved,
  onRefreshHealth,
}: {
  profile: UserProfile | null;
  health: HealthResponse | null;
  notice: string | null;
  onNoticeChange: (message: string | null) => void;
  onSaved: (updated: UserProfile) => void;
  onRefreshHealth: () => Promise<void>;
}) {
  const [llmMode, setLlmMode] = useState<LlmMode>(
    profile?.llm_mode || "antigravity"
  );
  const [llmBaseUrl, setLlmBaseUrl] = useState(profile?.llm_base_url || "");
  const [llmModel, setLlmModel] = useState(profile?.llm_model || "");
  const [llmApiKey, setLlmApiKey] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSaveAiConfig(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    onNoticeChange(null);
    setError(null);
    try {
      const payload: Parameters<typeof updateProfile>[0] = {
        llm_mode: llmMode,
        llm_base_url: llmBaseUrl.trim(),
        llm_model: llmModel.trim(),
      };
      if (llmApiKey.trim()) {
        payload.llm_api_key = llmApiKey.trim();
      }
      const updated = await updateProfile(payload);
      await onRefreshHealth();
      onSaved(updated);
      setLlmApiKey("");
      onNoticeChange("Pengaturan mesin AI berhasil disimpan.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal menyimpan pengaturan AI."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="space-y-5 border-t border-[var(--hairline)] pt-8">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-normal text-[var(--ink)]">
            Koneksi &amp; Mode AI
          </h2>
          <p className="mt-1 text-xs text-[var(--ink-secondary)]">
            Pilih Antigravity SDK lokal atau endpoint OpenAI-compatible.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {health && (
            <span
              className={`rounded-full bg-[var(--surface)] px-3 py-1.5 text-xs ring-1 ring-inset ring-[var(--hairline)] ${
                health.llm_ready
                  ? "text-[var(--accent-calm)]"
                  : "text-[var(--accent-warm)]"
              }`}
            >
              {health.llm_ready ? "AI siap" : "Fallback terstruktur"} ·{" "}
              {health.llm_mode}
            </span>
          )}
          <button
            type="button"
            onClick={() => void onRefreshHealth()}
            aria-label="Segarkan status koneksi"
            className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--surface)] text-[var(--ink-secondary)] ring-1 ring-inset ring-[var(--hairline)] hover:text-[var(--ink)]"
          >
            <RefreshCw className="h-3.5 w-3.5" strokeWidth={1.5} />
          </button>
        </div>
      </div>

      {health && (
        <div className="tabular-nums flex flex-wrap gap-x-5 gap-y-1 text-xs text-[var(--ink-secondary)]">
          <span>
            Status:{" "}
            <strong className="font-medium text-[var(--ink)]">
              {health.status}
            </strong>
          </span>
          {health.llm_detail && <span>{health.llm_detail}</span>}
          {typeof health.golden_kb_count === "number" && (
            <span>{health.golden_kb_count} rujukan Golden KB</span>
          )}
          {typeof health.scheduler_running === "boolean" && (
            <span>
              Scheduler:{" "}
              {health.scheduler_running ? "berjalan" : "tidak aktif"}
            </span>
          )}
        </div>
      )}

      <form onSubmit={handleSaveAiConfig} className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <button
            type="button"
            aria-pressed={llmMode === "antigravity"}
            onClick={() => setLlmMode("antigravity")}
            className={`rounded-xl p-4 text-left transition-colors ${
              llmMode === "antigravity"
                ? "bg-[var(--surface-raised)] ring-1 ring-[var(--accent-warm)]"
                : "bg-[var(--surface)]/70 ring-1 ring-inset ring-[var(--hairline)] hover:bg-[var(--surface)]"
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-[var(--ink)]">
                Google Antigravity SDK
              </span>
              {llmMode === "antigravity" && (
                <Check
                  className="h-4 w-4 text-[var(--accent-warm)]"
                  strokeWidth={1.5}
                />
              )}
            </div>
            <p className="mt-1 text-xs text-[var(--ink-secondary)]">
              Mode utama lokal menggunakan Google Antigravity SDK.
            </p>
          </button>

          <button
            type="button"
            aria-pressed={llmMode === "openai_compatible"}
            onClick={() => setLlmMode("openai_compatible")}
            className={`rounded-xl p-4 text-left transition-colors ${
              llmMode === "openai_compatible"
                ? "bg-[var(--surface-raised)] ring-1 ring-[var(--accent-calm)]"
                : "bg-[var(--surface)]/70 ring-1 ring-inset ring-[var(--hairline)] hover:bg-[var(--surface)]"
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-[var(--ink)]">
                OpenAI-Compatible Endpoint
              </span>
              {llmMode === "openai_compatible" && (
                <Check
                  className="h-4 w-4 text-[var(--accent-calm)]"
                  strokeWidth={1.5}
                />
              )}
            </div>
            <p className="mt-1 text-xs text-[var(--ink-secondary)]">
              Endpoint kustom (Ollama, OpenRouter, AI Studio, atau gateway
              lokal).
            </p>
          </button>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          {llmMode === "openai_compatible" && (
            <>
              <div>
                <label
                  htmlFor="ai-base-url"
                  className="block text-xs font-medium text-[var(--ink)]"
                >
                  Base URL
                </label>
                <input
                  id="ai-base-url"
                  type="url"
                  value={llmBaseUrl}
                  onChange={(e) => setLlmBaseUrl(e.target.value)}
                  placeholder="https://api.openai.com/v1"
                  className="mt-1.5 min-h-[40px] w-full rounded-xl border border-[var(--hairline)] bg-[var(--surface-raised)] px-3.5 py-2 text-xs text-[var(--ink)] placeholder:text-[var(--ink-muted)]"
                />
              </div>
              <div>
                <label
                  htmlFor="ai-model"
                  className="block text-xs font-medium text-[var(--ink)]"
                >
                  Nama model
                </label>
                <input
                  id="ai-model"
                  type="text"
                  value={llmModel}
                  onChange={(e) => setLlmModel(e.target.value)}
                  placeholder="mis. gpt-4o-mini / qwen2.5"
                  className="mt-1.5 min-h-[40px] w-full rounded-xl border border-[var(--hairline)] bg-[var(--surface-raised)] px-3.5 py-2 text-xs text-[var(--ink)] placeholder:text-[var(--ink-muted)]"
                />
              </div>
            </>
          )}

          <div
            className={
              llmMode === "antigravity" ? "sm:col-span-3" : undefined
            }
          >
            <label
              htmlFor="ai-key"
              className="block text-xs font-medium text-[var(--ink)]"
            >
              {llmMode === "antigravity"
                ? "Gemini API Key (opsional, untuk Antigravity SDK)"
                : "API Key"}{" "}
              {profile?.has_llm_api_key && (
                <span className="text-[var(--accent-calm)]">
                  (Sudah tersimpan)
                </span>
              )}
            </label>
            <input
              id="ai-key"
              type="password"
              value={llmApiKey}
              onChange={(e) => setLlmApiKey(e.target.value)}
              placeholder={
                profile?.has_llm_api_key
                  ? "Kosongkan jika tetap memakai key tersimpan"
                  : "Masukkan API key..."
              }
              className="mt-1.5 min-h-[40px] w-full rounded-xl border border-[var(--hairline)] bg-[var(--surface-raised)] px-3.5 py-2 text-xs text-[var(--ink)] placeholder:text-[var(--ink-muted)]"
            />
          </div>
        </div>

        {notice && <p className="text-xs text-[var(--accent-calm)]">{notice}</p>}
        {error && (
          <p className="text-xs text-[var(--crisis)]" role="alert">
            {error}
          </p>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[var(--surface-raised)] px-5 py-2 text-xs font-medium text-[var(--ink)] ring-1 ring-inset ring-[var(--hairline)] transition-opacity hover:opacity-85 disabled:opacity-50"
          >
            <Save className="h-3.5 w-3.5" strokeWidth={1.5} />
            <span>{saving ? "Menyimpan..." : "Simpan pengaturan AI"}</span>
          </button>
        </div>
      </form>
    </section>
  );
}

export default function SettingsPage() {
  const {
    profile,
    profileLoading,
    backendOnline,
    backendError,
    health,
    swRegistered,
    refreshProfile,
    refreshHealth,
    setProfileState,
  } = useDreamPsi();

  const { atmosphereMode, resolvedAtmosphere, setAtmosphereMode } =
    useAtmosphere();

  const permissionState = useSyncExternalStore(
    subscribeNotificationPermission,
    getNotificationPermissionSnapshot,
    () => "default"
  );

  // Form notices lifted above keyed form remounts
  const [profileNotice, setProfileNotice] = useState<string | null>(null);
  const [aiNotice, setAiNotice] = useState<string | null>(null);

  // Web Push state
  const [pushBusy, setPushBusy] = useState(false);
  const [pushTestBusy, setPushTestBusy] = useState(false);
  const [pushNotice, setPushNotice] = useState<string | null>(null);
  const [pushError, setPushError] = useState<string | null>(null);

  // Memories state
  const [memories, setMemories] = useState<EpisodicMemory[]>([]);
  const [loadingMemories, setLoadingMemories] = useState(true);
  const [deletingMemoryId, setDeletingMemoryId] = useState<string | null>(null);
  const [memoryError, setMemoryError] = useState<string | null>(null);

  // Export & Purge state
  const [exportBusy, setExportBusy] = useState<"json" | "markdown" | null>(null);
  const [privacyError, setPrivacyError] = useState<string | null>(null);
  const [purgeModalOpen, setPurgeModalOpen] = useState(false);
  const [purgeAckChecked, setPurgeAckChecked] = useState(false);
  const [purgeConfirmInput, setPurgeConfirmInput] = useState("");
  const [purging, setPurging] = useState(false);

  const fetchMemoriesList = useCallback(async () => {
    setLoadingMemories(true);
    try {
      const list = await listMemories();
      setMemories(list);
      setMemoryError(null);
    } catch (err) {
      if (!(err instanceof ApiError && err.isNetworkError)) {
        setMemoryError(
          err instanceof Error ? err.message : "Gagal memuat memori DreamPsi."
        );
      }
    } finally {
      setLoadingMemories(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function init() {
      try {
        const list = await listMemories();
        if (!cancelled) {
          setMemories(list);
          setMemoryError(null);
        }
      } catch (err) {
        if (!cancelled && !(err instanceof ApiError && err.isNetworkError)) {
          setMemoryError(
            err instanceof Error
              ? err.message
              : "Gagal memuat memori DreamPsi."
          );
        }
      } finally {
        if (!cancelled) setLoadingMemories(false);
      }
    }
    void init();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!purgeModalOpen || purging) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setPurgeModalOpen(false);
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [purgeModalOpen, purging]);

  async function handleEnablePush() {
    setPushBusy(true);
    setPushNotice(null);
    setPushError(null);

    try {
      if (typeof window === "undefined" || !("Notification" in window)) {
        throw new Error("Browser ini belum mendukung notifikasi Web Push.");
      }
      if (!("serviceWorker" in navigator) || !("PushManager" in window)) {
        throw new Error("Service Worker atau PushManager tidak tersedia.");
      }

      const permission = await Notification.requestPermission();
      window.dispatchEvent(new Event("dreampsi-notification-perm-change"));
      if (permission !== "granted") {
        throw new Error(
          "Izin notifikasi ditolak di browser. Aktifkan lewat ikon gembok di address bar browser."
        );
      }

      const vapid = await getVapidPublicKey();
      if (!vapid.configured || !vapid.public_key) {
        throw new Error(
          "VAPID key belum dikonfigurasi di server lokal. Cek konfigurasi backend atau gunakan pengingat email."
        );
      }

      const registration = await navigator.serviceWorker.ready;
      let subscription = await registration.pushManager.getSubscription();
      if (!subscription) {
        subscription = await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(vapid.public_key),
        });
      }

      const p256dh = arrayBufferToBase64Url(subscription.getKey("p256dh"));
      const auth = arrayBufferToBase64Url(subscription.getKey("auth"));

      await subscribePush({
        endpoint: subscription.endpoint,
        keys: { p256dh, auth },
        device_label: navigator.userAgent.slice(0, 60) || "Browser Lokal",
      });

      await refreshProfile();
      setPushNotice(
        "Notifikasi malam Web Push aktif! Klik 'Uji Notifikasi Malam' untuk memastikan tampilannya."
      );
    } catch (err) {
      setPushError(
        err instanceof Error
          ? err.message
          : "Gagal mengaktifkan notifikasi Web Push."
      );
    } finally {
      setPushBusy(false);
    }
  }

  async function handleTestPush() {
    setPushTestBusy(true);
    setPushNotice(null);
    setPushError(null);
    try {
      const res = await testPush();
      const responseText =
        res.note ||
        res.message ||
        res.detail ||
        "Permintaan uji notifikasi malam sudah dikirim ke server.";
      if (res.sent === false) {
        setPushError(responseText);
      } else {
        setPushNotice(responseText);
      }
    } catch (err) {
      setPushError(
        err instanceof Error
          ? err.message
          : "Gagal mengirim uji notifikasi malam."
      );
    } finally {
      setPushTestBusy(false);
    }
  }

  async function handleDeleteMemory(memoryId: string) {
    if (deletingMemoryId) return;
    setDeletingMemoryId(memoryId);
    setMemoryError(null);
    try {
      await deleteMemory(memoryId);
      setMemories((prev) => prev.filter((m) => m.id !== memoryId));
    } catch (err) {
      setMemoryError(
        err instanceof Error ? err.message : "Gagal menghapus memori."
      );
    } finally {
      setDeletingMemoryId(null);
    }
  }

  async function handleExport(format: "json" | "markdown") {
    if (exportBusy) return;
    setExportBusy(format);
    setPrivacyError(null);
    try {
      const file = await exportPrivacyData(format);
      downloadTextFile(file.content, file.filename, file.mimeType);
    } catch (err) {
      setPrivacyError(
        err instanceof Error ? err.message : "Gagal mengekspor data pribadi."
      );
    } finally {
      setExportBusy(null);
    }
  }

  async function handlePurgeConfirm() {
    if (!purgeAckChecked || purgeConfirmInput.trim().toUpperCase() !== "HAPUS") {
      return;
    }
    setPurging(true);
    setPrivacyError(null);
    try {
      await purgeAllData();
      setPurgeModalOpen(false);
      setPurgeAckChecked(false);
      setPurgeConfirmInput("");
      setProfileNotice(null);
      setAiNotice(null);
      setPushNotice(null);
      setPushError(null);
      setMemories([]);
      await refreshProfile();
    } catch (err) {
      setPrivacyError(
        err instanceof Error ? err.message : "Gagal menghapus data permanen."
      );
    } finally {
      setPurging(false);
    }
  }

  if (profileLoading && !profile) {
    return (
      <div className="mx-auto max-w-[1440px] space-y-6 py-4">
        <div className="h-12 w-1/2 animate-pulse rounded-2xl bg-[var(--surface)]" />
        <div className="grid gap-8 lg:grid-cols-2">
          <div className="h-56 animate-pulse rounded-2xl bg-[var(--surface)]" />
          <div className="h-56 animate-pulse rounded-2xl bg-[var(--surface)]" />
        </div>
      </div>
    );
  }

  if (!backendOnline) {
    return (
      <div className="py-10">
        <BackendOfflineCard
          message={backendError}
          onRetry={() => {
            void refreshProfile();
            void refreshHealth();
            void fetchMemoriesList();
          }}
        />
      </div>
    );
  }

  const profileFormKey = profile
    ? `${profile.display_name}|${profile.bedtime_checkin_time}|${profile.timezone}|${profile.tone_preset}|${profile.email_reminder_enabled ? "1" : "0"}|${profile.email ?? ""}|${profile.consent_at ?? ""}`
    : "empty";

  const aiFormKey = profile
    ? `${profile.llm_mode}|${profile.llm_base_url}|${profile.llm_model}|${profile.has_llm_api_key ? "1" : "0"}`
    : "empty";

  const atmosphereChoices: {
    value: AtmosphereMode;
    title: string;
    desc: string;
  }[] = [
    {
      value: "auto",
      title: "Otomatis",
      desc: "06:00–17:59 Siang / 18:00–05:59 Malam.",
    },
    {
      value: "day",
      title: "Nuansa Siang",
      desc: "Meja tulis pagi yang hangat.",
    },
    {
      value: "night",
      title: "Nuansa Malam",
      desc: "Ruang baca senja teduh.",
    },
  ];

  return (
    <div className="mx-auto max-w-[1440px] space-y-8">
      <header className="border-b border-[var(--hairline)] pb-6">
        <h1 className="font-display text-3xl font-normal text-[var(--ink)] sm:text-4xl">
          Pengaturan &amp; Privasi DreamPsi
        </h1>
        <p className="mt-1.5 text-sm text-[var(--ink-secondary)]">
          Atur jadwal malam, atmosfer tampilan, koneksi AI, memori DreamPsi,
          serta hak data pribadimu (UU PDP No. 27/2022). Teman bicara tetap
          dipilih langsung di Layar Utama.
        </p>
      </header>

      <div className="grid items-start gap-8 lg:grid-cols-2 lg:gap-10">
        {/* Left Column: Routine, Atmosphere, Web Push */}
        <div className="space-y-8">
          <ProfileRoutineForm
            key={profileFormKey}
            profile={profile}
            notice={profileNotice}
            onNoticeChange={setProfileNotice}
            onSaved={setProfileState}
          />

          {/* Atmosphere Settings */}
          <section className="space-y-4 border-t border-[var(--hairline)] pt-8">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="font-display text-2xl font-normal text-[var(--ink)]">
                Atmosfer Tampilan
              </h2>
              <span className="text-xs text-[var(--ink-secondary)]">
                Aktif sekarang:{" "}
                <strong className="font-medium text-[var(--ink)]">
                  {resolvedAtmosphere === "day" ? "Siang" : "Malam"}
                </strong>
              </span>
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              {atmosphereChoices.map((choice) => {
                const active = atmosphereMode === choice.value;
                return (
                  <button
                    key={choice.value}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setAtmosphereMode(choice.value)}
                    className={`min-h-[44px] rounded-xl p-3.5 text-left transition-colors ${
                      active
                        ? "bg-[var(--surface-raised)] ring-1 ring-[var(--accent-calm)]"
                        : "bg-[var(--surface)]/70 ring-1 ring-inset ring-[var(--hairline)] hover:bg-[var(--surface)]"
                    }`}
                  >
                    <p className="text-xs font-medium text-[var(--ink)]">
                      {choice.title}
                      {active ? " (Aktif)" : ""}
                    </p>
                    <p className="mt-1 text-[11px] leading-relaxed text-[var(--ink-secondary)]">
                      {choice.desc}
                    </p>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Web Push PWA Notifications */}
          <section className="space-y-4 border-t border-[var(--hairline)] pt-8">
            <div>
              <h2 className="font-display text-2xl font-normal text-[var(--ink)]">
                Notifikasi Malam (Web Push PWA)
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-[var(--ink-secondary)]">
                Pengingat 1x sehari di jam malam pilihanmu dengan teks netral
                privasi, tidak pernah menampilkan detail curhatan di layar
                kunci.
              </p>
            </div>

            <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-[var(--ink-secondary)]">
              <span>
                Izin browser:{" "}
                <strong className="font-medium text-[var(--ink)]">
                  {permissionState}
                </strong>
              </span>
              <span>
                Service Worker:{" "}
                <strong className="font-medium text-[var(--ink)]">
                  {swRegistered ? "aktif" : "belum terdaftar"}
                </strong>
              </span>
              <span>
                Status push:{" "}
                <strong
                  className={`font-medium ${
                    profile?.push_enabled
                      ? "text-[var(--accent-calm)]"
                      : "text-[var(--ink)]"
                  }`}
                >
                  {profile?.push_enabled ? "terhubung" : "nonaktif"}
                </strong>
              </span>
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={handleEnablePush}
                disabled={pushBusy}
                className="min-h-[44px] rounded-full bg-[var(--accent-calm)] px-5 py-2 text-xs font-medium text-[var(--ink-on-accent)] transition-opacity hover:opacity-90 disabled:opacity-50"
              >
                {pushBusy ? "Mengaktifkan..." : "Aktifkan Notifikasi Malam"}
              </button>
              <button
                type="button"
                onClick={handleTestPush}
                disabled={pushTestBusy}
                className="min-h-[44px] rounded-full bg-[var(--surface-raised)] px-5 py-2 text-xs font-medium text-[var(--ink)] ring-1 ring-inset ring-[var(--hairline)] transition-opacity hover:opacity-85 disabled:opacity-50"
              >
                {pushTestBusy ? "Mengirim..." : "Uji Notifikasi Malam"}
              </button>
            </div>

            {pushNotice && (
              <p className="text-xs text-[var(--accent-calm)]">{pushNotice}</p>
            )}
            {pushError && (
              <p className="text-xs text-[var(--crisis)]" role="alert">
                {pushError}
              </p>
            )}
          </section>
        </div>

        {/* Right Column: AI Mode, Memory Manager, UU PDP Data Rights */}
        <div className="space-y-8">
          <div className="lg:[&>section]:border-t-0 lg:[&>section]:pt-0">
            <AiModeSection
              key={aiFormKey}
              profile={profile}
              health={health}
              notice={aiNotice}
              onNoticeChange={setAiNotice}
              onSaved={setProfileState}
              onRefreshHealth={refreshHealth}
            />
          </div>

          {/* Memory Manager */}
          <section className="space-y-4 border-t border-[var(--hairline)] pt-8">
            <div>
              <h2 className="font-display text-2xl font-normal text-[var(--ink)]">
                Memori yang Disimpan DreamPsi
              </h2>
              <p className="mt-1 text-xs text-[var(--ink-secondary)]">
                Ringkasan konteks yang diekstrak setelah sesi ditutup. Kamu
                bebas menghapus ingatan tertentu kapan saja.
              </p>
            </div>

            {memoryError && (
              <p className="text-xs text-[var(--crisis)]" role="alert">
                {memoryError}
              </p>
            )}

            {loadingMemories ? (
              <div className="h-20 animate-pulse rounded-2xl bg-[var(--surface)]" />
            ) : memories.length === 0 ? (
              <p className="border-y border-[var(--hairline)] py-5 text-xs text-[var(--ink-muted)]">
                Belum ada memori tersimpan. Memori akan muncul setelah kamu
                menutup sesi percakapan dengan tombol &ldquo;Tutup &amp; Ringkas
                Sesi&rdquo;.
              </p>
            ) : (
              <ul className="divide-y divide-[var(--hairline)] border-t border-[var(--hairline)]">
                {memories.map((mem) => (
                  <li
                    key={mem.id}
                    className="flex items-center justify-between gap-4 py-4"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="tabular-nums flex flex-wrap items-center gap-2 text-xs">
                        <span className="capitalize font-medium text-[var(--accent-warm)]">
                          {mem.category}
                        </span>
                        {mem.user_pinned && (
                          <span className="text-[var(--accent-calm)]">
                            · Disematkan
                          </span>
                        )}
                        <span className="text-[var(--ink-muted)]">
                          · {formatIndonesianDate(mem.created_at)}
                        </span>
                      </div>
                      <p className="mt-1.5 text-sm leading-relaxed text-[var(--ink)]">
                        {mem.summary}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleDeleteMemory(mem.id)}
                      disabled={deletingMemoryId === mem.id}
                      aria-label="Hapus memori ini"
                      className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-medium text-[var(--crisis)] transition-colors hover:bg-[var(--crisis-bg)] disabled:opacity-40"
                    >
                      <Trash2 className="h-3.5 w-3.5" strokeWidth={1.5} />
                      <span>Hapus</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* UU PDP Privacy & Data Rights */}
          <section className="space-y-4 border-t border-[var(--hairline)] pt-8">
            <div>
              <h2 className="font-display text-2xl font-normal text-[var(--ink)]">
                Hak Data Pribadi (UU PDP No. 27/2022)
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-[var(--ink-secondary)]">
                Unduh seluruh riwayat refleksimu dalam format JSON atau Markdown
                rapi (siap dibawa ke konsultasi psikolog), atau hapus seluruh
                data lokal secara permanen.
              </p>
            </div>

            {privacyError && (
              <p className="text-xs text-[var(--crisis)]" role="alert">
                {privacyError}
              </p>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="flex flex-wrap gap-2.5">
                <button
                  type="button"
                  onClick={() => void handleExport("json")}
                  disabled={exportBusy !== null}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[var(--surface-raised)] px-4 py-2 text-xs font-medium text-[var(--ink)] ring-1 ring-inset ring-[var(--hairline)] transition-opacity hover:opacity-85 disabled:opacity-50"
                >
                  <Download className="h-3.5 w-3.5" strokeWidth={1.5} />
                  <span>
                    {exportBusy === "json"
                      ? "Mengunduh..."
                      : "Unduh Data (JSON)"}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => void handleExport("markdown")}
                  disabled={exportBusy !== null}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[var(--accent-calm)] px-4 py-2 text-xs font-medium text-[var(--ink-on-accent)] transition-opacity hover:opacity-90 disabled:opacity-50"
                >
                  <Download className="h-3.5 w-3.5" strokeWidth={1.5} />
                  <span>
                    {exportBusy === "markdown"
                      ? "Mengunduh..."
                      : "Unduh Ringkasan Psikolog (.md)"}
                  </span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  setPurgeAckChecked(false);
                  setPurgeConfirmInput("");
                  setPurgeModalOpen(true);
                }}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-[var(--crisis)]/50 px-4 py-2 text-xs font-medium text-[var(--crisis)] transition-colors hover:bg-[var(--crisis-bg)]"
              >
                <Trash2 className="h-3.5 w-3.5" strokeWidth={1.5} />
                <span>Hapus Semua Data Permanen</span>
              </button>
            </div>
          </section>
        </div>
      </div>

      {/* Double-Confirmation Purge Modal */}
      {purgeModalOpen && (
        <div
          className="dreampsi-backdrop-enter fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="purge-modal-title"
          onClick={() => !purging && setPurgeModalOpen(false)}
        >
          <div
            className="dreampsi-modal-enter w-full max-w-md rounded-2xl border border-[var(--hairline)] bg-[var(--surface-raised)] p-6"
            style={{ boxShadow: "var(--shadow-overlay)" }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2 text-[var(--crisis)]">
                <AlertTriangle className="h-5 w-5" strokeWidth={1.5} />
                <h3
                  id="purge-modal-title"
                  className="font-display text-xl font-normal text-[var(--ink)]"
                >
                  Konfirmasi Penghapusan Permanen
                </h3>
              </div>
              <button
                type="button"
                disabled={purging}
                onClick={() => setPurgeModalOpen(false)}
                aria-label="Tutup modal konfirmasi hapus data"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--surface)] text-[var(--ink)] hover:opacity-85"
              >
                <X className="h-5 w-5" strokeWidth={1.5} />
              </button>
            </div>

            <p className="mt-3 text-xs leading-relaxed text-[var(--ink-secondary)]">
              Tindakan ini akan menghapus{" "}
              <strong className="font-medium text-[var(--ink)]">
                seluruh data secara permanen
              </strong>{" "}
              dari penyimpanan lokal: percakapan, check-in, item Rak Besok,
              memori DreamPsi, Peta Pola, serta hasil asesmen PHQ-9 / GAD-7.
              Data yang sudah dihapus tidak dapat dipulihkan.
            </p>

            <div className="mt-4 space-y-3 border-t border-[var(--hairline)] pt-4">
              <label className="flex min-h-[44px] cursor-pointer items-start gap-2.5 py-1 text-xs text-[var(--ink)]">
                <input
                  type="checkbox"
                  checked={purgeAckChecked}
                  onChange={(e) => setPurgeAckChecked(e.target.checked)}
                  className="mt-0.5 h-4 w-4 shrink-0 accent-[var(--crisis)]"
                />
                <span>
                  Saya mengerti penghapusan ini permanen dan saya sudah
                  mengekspor data yang masih dibutuhkan.
                </span>
              </label>

              <div>
                <label
                  htmlFor="purge-confirm-word"
                  className="block text-xs text-[var(--ink-secondary)]"
                >
                  Ketik{" "}
                  <strong className="font-medium text-[var(--crisis)]">
                    HAPUS
                  </strong>{" "}
                  untuk mengaktifkan tombol:
                </label>
                <input
                  id="purge-confirm-word"
                  type="text"
                  value={purgeConfirmInput}
                  onChange={(e) => setPurgeConfirmInput(e.target.value)}
                  placeholder="HAPUS"
                  className="mt-1.5 min-h-[40px] w-full rounded-xl border border-[var(--hairline)] bg-[var(--surface)] px-3.5 py-2 text-xs text-[var(--ink)]"
                />
              </div>
            </div>

            <div className="mt-5 flex justify-end gap-3">
              <button
                type="button"
                disabled={purging}
                onClick={() => setPurgeModalOpen(false)}
                className="min-h-[44px] rounded-full px-4 py-2 text-xs text-[var(--ink-secondary)] hover:text-[var(--ink)]"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={
                  purging ||
                  !purgeAckChecked ||
                  purgeConfirmInput.trim().toUpperCase() !== "HAPUS"
                }
                onClick={() => void handlePurgeConfirm()}
                className="min-h-[44px] rounded-full bg-[var(--crisis)] px-4 py-2 text-xs font-medium text-[var(--ink-on-accent)] transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
              >
                {purging ? "Menghapus..." : "Hapus Permanen Sekarang"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
