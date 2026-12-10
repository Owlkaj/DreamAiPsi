"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ExternalLink, Lock, Plus, X } from "lucide-react";
import {
  ApiError,
  closeSession,
  createSession,
  getSessionMessages,
  getTonightCheckin,
  listSessions,
  sendChatMessage,
} from "@/lib/api";
import {
  MODALITY_LABELS,
  PERSONA_MODE_ORDER,
  PERSONA_PROFILES,
} from "@/lib/constants";
import {
  formatDisplayProse,
  formatIndonesianDate,
  formatTimeOnly,
} from "@/lib/format";
import type {
  ChatMessage,
  ConversationSession,
  OffloadItem,
  PersonaMode,
  QuickCheckinResponse,
  TonightCheckinResponse,
  VerifiedReference,
} from "@/types/dreampsi";
import { useAtmosphere } from "./AtmosphereProvider";
import { BackendOfflineCard } from "./BackendOfflineCard";
import {
  BotanicalDivider,
  BotanicalTurnMark,
  QuadrantEmblem,
  type EmotionQuadrantId,
} from "./BotanicalOrnaments";
import { CrisisCard } from "./CrisisCard";
import {
  BotanicalScrollGlyph,
  CompassBloomGlyph,
  JournalSessionsGlyph,
  LanternCrestGlyph,
  QuillLeafGlyph,
  SunArchGlyph,
  WaxSealGlyph,
} from "./DreamPsiGlyphs";
import { useDreamPsi } from "./DreamPsiProvider";
import { OffloadPanelContent, OffloadSheet } from "./OffloadSheet";
import {
  ComposerOrnateFrame,
  PortraitOrnateFrame,
  SendSealButton,
  type PortraitActivityState,
} from "./OrnateFrames";
import { TactileEmotionPad } from "./TactileEmotionPad";

const WHISPER_PROMPTS = [
  "Kepalaku masih ramai mikirin urusan besok...",
  "Hari ini lumayan melelahkan, pengin cerita sebentar",
  "Aku lagi merasa cemas dan butuh sudut pandang yang tenang",
];

const MINI_QUADRANTS: {
  id: EmotionQuadrantId;
  title: string;
  radiusClass: string;
  accentVar: string;
}[] = [
  {
    id: "full_restless",
    title: "Penuh & Gelisah",
    radiusClass: "rounded-[14px_6px_14px_8px]",
    accentVar: "var(--accent-warm)",
  },
  {
    id: "relieved_warm",
    title: "Lega & Hangat",
    radiusClass: "rounded-[10px_18px_10px_16px]",
    accentVar: "color-mix(in srgb, var(--accent-warm) 55%, var(--accent-calm))",
  },
  {
    id: "tired_heavy",
    title: "Lelah & Berat",
    radiusClass: "rounded-[8px_14px_18px_10px]",
    accentVar: "var(--accent-dusk)",
  },
  {
    id: "tired_calm",
    title: "Lelah & Tenang",
    radiusClass: "rounded-[16px_12px_16px_12px]",
    accentVar: "var(--accent-calm)",
  },
];

const PERSONA_RING_MAP: Record<PersonaMode, string> = {
  partner: "ring-[var(--accent-warm)]",
  friend: "ring-[var(--accent-calm)]",
  elder: "ring-[var(--accent-dusk)]",
};

const PERSONA_DOT_MAP: Record<PersonaMode, string> = {
  partner: "bg-[var(--accent-warm)]",
  friend: "bg-[var(--accent-calm)]",
  elder: "bg-[var(--accent-dusk)]",
};

function PersonaModeSwitcher({
  activeMode,
  busy,
  compact = false,
  onSelect,
}: {
  activeMode: PersonaMode;
  busy: boolean;
  compact?: boolean;
  onSelect: (mode: PersonaMode) => void;
}) {
  return (
    <div
      role="group"
      aria-label="Pilih mode pendamping obrolan"
      className={
        compact
          ? "grid w-full grid-cols-3 gap-1 rounded-full bg-[var(--canvas)]/60 p-0.5 ring-1 ring-inset ring-[var(--hairline)]"
          : "grid grid-cols-3 gap-1.5 rounded-xl bg-[var(--canvas)]/55 p-1 ring-1 ring-inset ring-[var(--hairline)]"
      }
    >
      {PERSONA_MODE_ORDER.map((mode) => {
        const meta = PERSONA_PROFILES[mode];
        const selected = activeMode === mode;
        return (
          <button
            key={mode}
            type="button"
            disabled={busy}
            aria-pressed={selected}
            onClick={() => onSelect(mode)}
            className={`relative flex items-center justify-center transition-all duration-200 disabled:cursor-wait ${
              compact
                ? "min-h-[44px] flex-col rounded-full px-2 py-1 text-[11px] leading-tight sm:flex-row sm:gap-1"
                : "flex-col rounded-lg px-2 py-1.5 text-center"
            } ${
              selected
                ? `bg-[var(--surface-raised)] font-medium text-[var(--ink)] ring-1 ring-inset ${PERSONA_RING_MAP[mode]}`
                : "text-[var(--ink-secondary)] hover:bg-[var(--surface-raised)]/50 hover:text-[var(--ink)]"
            }`}
          >
            <span className="inline-flex items-center gap-1">
              {selected && (
                <span
                  aria-hidden="true"
                  className={`h-1.5 w-1.5 shrink-0 rounded-full ${PERSONA_DOT_MAP[mode]}`}
                />
              )}
              <span>{meta.name}</span>
            </span>
            {compact && (
              <span
                aria-hidden="true"
                className="hidden text-[10px] opacity-55 sm:inline"
              >
                ·
              </span>
            )}
            <span
              className={
                compact
                  ? "text-[9.5px] font-normal text-[var(--ink-secondary)] sm:text-[10.5px]"
                  : "mt-0.5 text-[10px] font-normal text-[var(--ink-secondary)]"
              }
            >
              {meta.role}
            </span>
          </button>
        );
      })}
    </div>
  );
}

export function BedtimeSanctuary() {
  const {
    profile,
    personaMode,
    activePersona,
    switchingPersona,
    backendOnline,
    refreshProfile,
    refreshHealth,
    switchPersonaMode,
    openCitation,
    openEmergencyModal,
  } = useDreamPsi();
  const { resolvedAtmosphere } = useAtmosphere();

  const [tonight, setTonight] = useState<TonightCheckinResponse | null>(null);
  const [offloadItems, setOffloadItems] = useState<OffloadItem[]>([]);
  const [sessions, setSessions] = useState<ConversationSession[]>([]);
  const [activeSession, setActiveSession] =
    useState<ConversationSession | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);

  const [loadingInitial, setLoadingInitial] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [offlineError, setOfflineError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const [composerText, setComposerText] = useState("");
  const [isUserTyping, setIsUserTyping] = useState(false);
  const [isBedtimeMode, setIsBedtimeMode] = useState(false);
  const [sending, setSending] = useState(false);
  const [portraitReplied, setPortraitReplied] = useState(false);
  const [replyPulseKey, setReplyPulseKey] = useState(0);
  const [freshReplyIds, setFreshReplyIds] = useState<Set<string>>(
    () => new Set()
  );
  const [freshDividerAfterIds, setFreshDividerAfterIds] = useState<Set<string>>(
    () => new Set()
  );
  const [closingSession, setClosingSession] = useState(false);
  const [closeSummaryNotice, setCloseSummaryNotice] = useState<string | null>(
    null
  );

  const [emotionPadOpen, setEmotionPadOpen] = useState(false);
  const [emotionPadPreset, setEmotionPadPreset] =
    useState<EmotionQuadrantId | null>(null);
  const [offloadOpen, setOffloadOpen] = useState(false);
  const [sessionsSheetOpen, setSessionsSheetOpen] = useState(false);
  const [latestCheckinResult, setLatestCheckinResult] =
    useState<QuickCheckinResponse | null>(null);

  const chatEndRef = useRef<HTMLDivElement | null>(null);
  const tempCounterRef = useRef(0);
  const prevConsentRef = useRef<boolean | undefined>(undefined);
  const typingTimerRef = useRef<number | null>(null);
  const replyTimerRef = useRef<number | null>(null);

  const loadSessionThread = useCallback(async (sessionId: string) => {
    setLoadingMessages(true);
    setActionError(null);
    setFreshReplyIds(new Set());
    setFreshDividerAfterIds(new Set());
    try {
      const data = await getSessionMessages(sessionId);
      setActiveSession(data.session);
      setMessages(data.messages);
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Gagal memuat riwayat obrolan."
      );
    } finally {
      setLoadingMessages(false);
    }
  }, []);

  const fetchWorkspaceData = useCallback(async () => {
    try {
      const [tonightData, sessionList] = await Promise.all([
        getTonightCheckin(),
        listSessions(),
      ]);
      setTonight(tonightData);
      setOffloadItems(tonightData.offload_items || []);
      setSessions(sessionList);
      setOfflineError(null);

      const targetSessionId =
        tonightData.active_session_id ||
        (sessionList.length > 0 ? sessionList[0].id : null);

      if (targetSessionId) {
        const msgData = await getSessionMessages(targetSessionId);
        setActiveSession(msgData.session);
        setMessages(msgData.messages);
      } else {
        setActiveSession(null);
        setMessages([]);
      }
    } catch (err) {
      if (err instanceof ApiError && err.isNetworkError) {
        setOfflineError(err.message);
      } else if (err instanceof Error) {
        setActionError(err.message);
      }
    } finally {
      setLoadingInitial(false);
    }
  }, []);

  const loadWorkspace = useCallback(async () => {
    setLoadingInitial(true);
    setOfflineError(null);
    await fetchWorkspaceData();
  }, [fetchWorkspaceData]);

  useEffect(() => {
    let cancelled = false;
    async function init() {
      try {
        const [tonightData, sessionList] = await Promise.all([
          getTonightCheckin(),
          listSessions(),
        ]);
        if (cancelled) return;
        setTonight(tonightData);
        setOffloadItems(tonightData.offload_items || []);
        setSessions(sessionList);
        setOfflineError(null);

        const targetSessionId =
          tonightData.active_session_id ||
          (sessionList.length > 0 ? sessionList[0].id : null);

        if (targetSessionId) {
          const msgData = await getSessionMessages(targetSessionId);
          if (cancelled) return;
          setActiveSession(msgData.session);
          setMessages(msgData.messages);
        } else {
          setActiveSession(null);
          setMessages([]);
        }
      } catch (err) {
        if (cancelled) return;
        if (err instanceof ApiError && err.isNetworkError) {
          setOfflineError(err.message);
        } else if (err instanceof Error) {
          setActionError(err.message);
        }
      } finally {
        if (!cancelled) setLoadingInitial(false);
      }
    }
    void init();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (prevConsentRef.current === false && profile?.consent_accepted === true) {
      Promise.resolve().then(() => {
        void fetchWorkspaceData();
      });
    }
    prevConsentRef.current = profile?.consent_accepted;
  }, [profile?.consent_accepted, fetchWorkspaceData]);

  useEffect(() => {
    if (messages.length > 0) {
      chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages.length, sending]);

  useEffect(() => {
    if (!sessionsSheetOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSessionsSheetOpen(false);
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [sessionsSheetOpen]);

  useEffect(() => {
    const root = document.documentElement;
    if (isBedtimeMode) {
      root.setAttribute("data-calm-mode", "true");
    } else {
      root.removeAttribute("data-calm-mode");
    }
    return () => {
      root.removeAttribute("data-calm-mode");
    };
  }, [isBedtimeMode]);

  useEffect(() => {
    return () => {
      if (typingTimerRef.current !== null) {
        window.clearTimeout(typingTimerRef.current);
      }
      if (replyTimerRef.current !== null) {
        window.clearTimeout(replyTimerRef.current);
      }
    };
  }, []);

  const sessionCitations = useMemo(() => {
    const map = new Map<string, VerifiedReference>();
    for (const msg of messages) {
      for (const ref of msg.citations || []) {
        if (!map.has(ref.id)) map.set(ref.id, ref);
      }
    }
    for (const ref of latestCheckinResult?.citations || []) {
      if (!map.has(ref.id)) map.set(ref.id, ref);
    }
    for (const item of offloadItems) {
      if (item.citation && !map.has(item.citation.id)) {
        map.set(item.citation.id, item.citation);
      }
    }
    return Array.from(map.values());
  }, [messages, latestCheckinResult, offloadItems]);

  async function handleRetryConnection() {
    await Promise.all([refreshProfile(), refreshHealth(), loadWorkspace()]);
  }

  function openEmotionPadWith(preset: EmotionQuadrantId | null) {
    setEmotionPadPreset(preset);
    setEmotionPadOpen(true);
  }

  async function handleSwitchPersona(mode: PersonaMode) {
    if (mode === personaMode || switchingPersona) return;
    const prevTonight = tonight;
    setActionError(null);
    setTonight((prev) => (prev ? { ...prev, greeting: "" } : prev));
    try {
      await switchPersonaMode(mode);
      const freshTonight = await getTonightCheckin();
      setTonight(freshTonight);
      setOffloadItems(freshTonight.offload_items || []);
    } catch (err) {
      setTonight(prevTonight);
      setActionError(
        err instanceof Error
          ? err.message
          : "Gagal mengganti mode pendamping. Coba lagi sebentar ya."
      );
    }
  }

  async function handleStartNewSession() {
    setActionError(null);
    setCloseSummaryNotice(null);
    setSessionsSheetOpen(false);
    setFreshReplyIds(new Set());
    setFreshDividerAfterIds(new Set());
    try {
      const created = await createSession("bedtime_chat");
      setActiveSession(created.session);
      setMessages(created.opening_message ? [created.opening_message] : []);
      if (created.opening_message) {
        setFreshReplyIds(new Set([created.opening_message.id]));
      }
      setSessions((prev) => [
        created.session,
        ...prev.filter((s) => s.id !== created.session.id),
      ]);
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Gagal memulai sesi obrolan baru."
      );
    }
  }

  function handleComposerChange(nextValue: string) {
    setComposerText(nextValue);
    if (typingTimerRef.current !== null) {
      window.clearTimeout(typingTimerRef.current);
      typingTimerRef.current = null;
    }
    if (!nextValue.trim()) {
      setIsUserTyping(false);
      return;
    }
    setIsUserTyping(true);
    typingTimerRef.current = window.setTimeout(() => {
      setIsUserTyping(false);
      typingTimerRef.current = null;
    }, 1200);
  }

  function handleComposerBlur() {
    if (typingTimerRef.current !== null) {
      window.clearTimeout(typingTimerRef.current);
      typingTimerRef.current = null;
    }
    setIsUserTyping(false);
  }

  async function handleSendMessage(overrideText?: string) {
    const content = (overrideText ?? composerText).trim();
    if (!content || sending) return;

    if (typingTimerRef.current !== null) {
      window.clearTimeout(typingTimerRef.current);
      typingTimerRef.current = null;
    }
    setIsUserTyping(false);
    setPortraitReplied(false);
    setSending(true);
    setActionError(null);
    setCloseSummaryNotice(null);
    if (!overrideText) {
      setComposerText("");
    }

    const prevLastMessage = messages[messages.length - 1];
    const prevDividerTargetId =
      prevLastMessage && prevLastMessage.role === "assistant"
        ? prevLastMessage.id
        : null;

    if (prevDividerTargetId) {
      setFreshDividerAfterIds((prev) => {
        const next = new Set(prev);
        next.add(prevDividerTargetId);
        return next;
      });
    }

    tempCounterRef.current += 1;
    const tempId = `temp-${tempCounterRef.current}`;
    const optimisticUserMsg: ChatMessage = {
      id: tempId,
      role: "user",
      content,
      created_at: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, optimisticUserMsg]);

    try {
      const sessionIdToUse =
        activeSession && !activeSession.ended_at ? activeSession.id : null;
      const res = await sendChatMessage({
        session_id: sessionIdToUse,
        message: content,
        is_bedtime_mode: isBedtimeMode,
        persona_mode: personaMode,
      });

      setFreshReplyIds((prev) => {
        const next = new Set(prev);
        next.add(res.assistant_message.id);
        return next;
      });

      setMessages((prev) => [
        ...prev.map((m) =>
          m.id === tempId ? { ...m, id: res.user_message_id || m.id } : m
        ),
        res.assistant_message,
      ]);

      setPortraitReplied(true);
      setReplyPulseKey((k) => k + 1);
      if (replyTimerRef.current !== null) {
        window.clearTimeout(replyTimerRef.current);
      }
      replyTimerRef.current = window.setTimeout(() => {
        setPortraitReplied(false);
        replyTimerRef.current = null;
      }, 1150);

      if (!sessionIdToUse || sessionIdToUse !== res.session_id) {
        const refreshedSessions = await listSessions();
        setSessions(refreshedSessions);
        const matched = refreshedSessions.find((s) => s.id === res.session_id);
        if (matched) {
          setActiveSession(matched);
        } else {
          setActiveSession({
            id: res.session_id,
            title: "Refleksi Malam",
            started_at: new Date().toISOString(),
            ended_at: null,
            risk_level_max: res.assistant_message.risk_level ?? 0,
          });
        }
      }
    } catch (err) {
      setMessages((prev) => prev.filter((m) => m.id !== tempId));
      if (prevDividerTargetId) {
        setFreshDividerAfterIds((prev) => {
          const next = new Set(prev);
          next.delete(prevDividerTargetId);
          return next;
        });
      }
      if (!overrideText) setComposerText(content);
      setActionError(
        err instanceof Error
          ? err.message
          : "Pesan belum berhasil terkirim. Coba lagi sebentar ya."
      );
    } finally {
      setSending(false);
    }
  }

  async function handleCloseCurrentSession() {
    if (!activeSession || activeSession.ended_at || closingSession) return;
    setClosingSession(true);
    setActionError(null);
    try {
      const res = await closeSession(activeSession.id);
      const closedAt = new Date().toISOString();
      setActiveSession({ ...activeSession, ended_at: closedAt });
      setSessions((prev) =>
        prev.map((s) =>
          s.id === activeSession.id ? { ...s, ended_at: closedAt } : s
        )
      );
      setCloseSummaryNotice(
        `Sesi ditutup dengan tenang. ${res.new_memories_count} ringkasan memori disimpan${
          res.formulation_updated
            ? " dan Peta Pola Saya ikut diperbarui."
            : "."
        }`
      );
      setSessionsSheetOpen(false);
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : "Gagal menutup sesi & menyimpan ringkasan."
      );
    } finally {
      setClosingSession(false);
    }
  }

  function handleEmotionPadCompleted(res: QuickCheckinResponse) {
    setLatestCheckinResult(res);
    void fetchWorkspaceData();
  }

  if (loadingInitial) {
    return (
      <div className="grid gap-5 lg:grid-cols-[296px_minmax(0,1fr)_336px] xl:gap-6">
        <div className="hidden h-[560px] animate-pulse rounded-2xl bg-[var(--surface)] lg:block" />
        <div className="h-[560px] animate-pulse rounded-2xl bg-[var(--surface)]" />
        <div className="hidden h-[560px] animate-pulse rounded-2xl bg-[var(--surface)] lg:block" />
      </div>
    );
  }

  if (offlineError || !backendOnline) {
    return (
      <div className="py-10">
        <BackendOfflineCard
          message={offlineError}
          onRetry={handleRetryConnection}
        />
      </div>
    );
  }

  const pendingOffloadCount = offloadItems.filter((item) => !item.done).length;
  const hasConversation = messages.length > 0;
  const defaultGreeting =
    resolvedAtmosphere === "day"
      ? activePersona.greetingDay
      : activePersona.greetingNight;

  const greetingText = formatDisplayProse(tonight?.greeting || defaultGreeting);
  const vignetteSrc =
    resolvedAtmosphere === "day"
      ? "/art/dreampsi-vignette-day.jpg"
      : "/art/dreampsi-vignette-night.jpg";

  const portraitActivityState: PortraitActivityState = sending
    ? "thinking"
    : portraitReplied
      ? "replied"
      : isUserTyping
        ? "typing"
        : "idle";

  return (
    <div
      data-calm-mode={isBedtimeMode ? "true" : undefined}
      className="grid items-start gap-5 lg:grid-cols-[296px_minmax(0,1fr)_336px] xl:gap-6"
    >
      {/* LEFT WING: Ornate Portrait + Exclusive Persona Mode Switcher + Mini 4-Quadrant Compass + Session History */}
      <aside className="hidden lg:sticky lg:top-[76px] lg:flex lg:h-[calc(100vh-148px)] lg:flex-col lg:gap-4">
        {/* 1. Dynamic Sanctuary Portrait & Persona Mode Switcher (Home ONLY) */}
        <section className="rounded-2xl bg-[var(--surface)]/72 p-4 text-center ring-1 ring-inset ring-[var(--hairline)] backdrop-blur-xs">
          <div className="flex justify-center pt-1">
            <PortraitOrnateFrame
              src={vignetteSrc}
              alt={`Potret suasana ${activePersona.name}`}
              atmosphere={resolvedAtmosphere}
              size="md"
              activityState={portraitActivityState}
              replyPulseKey={replyPulseKey}
            />
          </div>
          <h2 className="font-display mt-3 text-lg font-normal text-[var(--ink)] transition-opacity duration-200">
            {resolvedAtmosphere === "day"
              ? `Ruang Pagi · ${activePersona.name}`
              : `Ruang Malam · ${activePersona.name}`}
          </h2>
          <p className="tabular-nums mt-1 text-xs text-[var(--ink-secondary)]">
            {tonight?.date
              ? formatIndonesianDate(tonight.date)
              : resolvedAtmosphere === "day"
                ? "Hari Ini"
                : "Malam Ini"}
            {tonight?.scheduled_time ? ` · ${tonight.scheduled_time}` : ""}
          </p>
          <p
            className={`mt-1 text-xs font-medium ${
              tonight?.completed_today
                ? "text-[var(--accent-calm)]"
                : "text-[var(--accent-warm)]"
            }`}
          >
            {tonight?.completed_today
              ? "Check-in hari ini sudah tercatat"
              : activePersona.portraitSubtitle}
          </p>

          <div className="mt-3 space-y-1.5 text-left">
            <PersonaModeSwitcher
              activeMode={personaMode}
              busy={switchingPersona}
              onSelect={(mode) => void handleSwitchPersona(mode)}
            />
            <p className="text-center text-[11px] text-[var(--ink-muted)]">
              {switchingPersona
                ? `Menghubungkan mode ${activePersona.name}...`
                : activePersona.description}
            </p>
          </div>
        </section>

        {/* 2. Mini Interactive 4-Quadrant Emotion Compass */}
        <section className="rounded-2xl bg-[var(--surface)]/72 p-3.5 ring-1 ring-inset ring-[var(--hairline)] backdrop-blur-xs">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs font-medium text-[var(--ink)]">
              <CompassBloomGlyph className="h-3.5 w-3.5 text-[var(--accent-warm)]" />
              <span>Kompas Emosi</span>
            </div>
            <button
              type="button"
              onClick={() => openEmotionPadWith(null)}
              className="text-[11px] font-medium text-[var(--accent-calm)] hover:underline"
            >
              Buka penuh
            </button>
          </div>
          <div className="mt-2.5 grid grid-cols-2 gap-2">
            {MINI_QUADRANTS.map((q) => {
              const isSelected = emotionPadOpen && emotionPadPreset === q.id;
              return (
                <button
                  key={q.id}
                  type="button"
                  data-selected={isSelected ? "true" : undefined}
                  onClick={() => openEmotionPadWith(q.id)}
                  className={`dreampsi-quadrant-trigger ${q.radiusClass} flex items-center gap-2 p-2.5 text-left transition-transform duration-150 hover:-translate-y-0.5`}
                  style={{
                    backgroundColor: `color-mix(in srgb, ${q.accentVar} 14%, var(--surface-raised))`,
                    boxShadow: "inset 0 0 0 1px var(--hairline)",
                  }}
                >
                  <span style={{ color: q.accentVar }}>
                    <QuadrantEmblem id={q.id} className="h-4.5 w-4.5" />
                  </span>
                  <span className="text-[11px] font-medium leading-tight text-[var(--ink)]">
                    {q.title}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* 3. Direct Session List & Journal History */}
        <section className="flex min-h-0 flex-1 flex-col rounded-2xl bg-[var(--surface)]/72 p-3.5 ring-1 ring-inset ring-[var(--hairline)] backdrop-blur-xs">
          <div className="flex items-center justify-between gap-2 pb-2.5">
            <div className="flex items-center gap-1.5 text-xs font-medium text-[var(--ink)]">
              <JournalSessionsGlyph className="h-3.5 w-3.5 text-[var(--accent-calm)]" />
              <span>Sesi Jurnal</span>
            </div>
            <button
              type="button"
              onClick={handleStartNewSession}
              className="inline-flex items-center gap-1 rounded-full bg-[var(--surface-raised)] px-2.5 py-1 text-[11px] font-medium text-[var(--ink)] transition-opacity hover:opacity-85"
            >
              <Plus className="h-3 w-3" strokeWidth={1.5} />
              <span>Baru</span>
            </button>
          </div>

          <div className="flex-1 overflow-y-auto pr-0.5">
            {sessions.length === 0 ? (
              <p className="border-t border-[var(--hairline)] pt-3 text-xs leading-relaxed text-[var(--ink-muted)]">
                Obrolan pertamamu akan tersimpan rapi di sini.
              </p>
            ) : (
              <ul className="divide-y divide-[var(--hairline)] border-t border-[var(--hairline)]">
                {sessions.map((s) => {
                  const isCurrent = activeSession?.id === s.id;
                  return (
                    <li key={s.id}>
                      <button
                        type="button"
                        onClick={() => void loadSessionThread(s.id)}
                        className="flex w-full items-start justify-between gap-2 py-2.5 text-left transition-opacity hover:opacity-80"
                      >
                        <div className="min-w-0">
                          <p
                            className={`truncate text-xs ${
                              isCurrent
                                ? "font-medium text-[var(--accent-calm)]"
                                : "text-[var(--ink)]"
                            }`}
                          >
                            {s.title}
                          </p>
                          <p className="tabular-nums mt-0.5 text-[11px] text-[var(--ink-muted)]">
                            {formatIndonesianDate(s.started_at)}
                            {s.ended_at ? " · Diringkas" : ""}
                          </p>
                        </div>
                        {typeof s.message_count === "number" && (
                          <span className="tabular-nums shrink-0 text-[11px] text-[var(--ink-muted)]">
                            {s.message_count}
                          </span>
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </section>
      </aside>

      {/* CENTER STAGE: Spacious Dialogue Canvas + Ornate Composer Frame */}
      <section className="flex h-[calc(100dvh-146px)] min-h-[300px] min-w-0 flex-col rounded-2xl bg-[var(--surface)]/48 ring-1 ring-inset ring-[var(--hairline)] backdrop-blur-[2px] sm:min-h-[440px] lg:h-[calc(100vh-148px)]">
        {/* Stage Header Bar */}
        <div className="border-b border-[var(--hairline)] px-4 py-3 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="relative h-9 w-9 shrink-0 overflow-hidden rounded-full ring-1 ring-[var(--frame-rim-mid)] lg:hidden">
                <Image
                  src={vignetteSrc}
                  alt=""
                  fill
                  unoptimized
                  sizes="36px"
                  className="object-cover"
                />
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-[var(--ink)]">
                  {activeSession?.title ||
                    (resolvedAtmosphere === "day"
                      ? `Ruang Pagi · ${activePersona.name}`
                      : `Ruang Malam · ${activePersona.name}`)}
                </p>
                <p className="tabular-nums text-[11px] text-[var(--ink-secondary)] lg:hidden">
                  {activePersona.name} ({activePersona.role}) ·{" "}
                  {tonight?.date
                    ? formatIndonesianDate(tonight.date)
                    : "Hari Ini"}
                  {tonight?.scheduled_time ? ` · ${tonight.scheduled_time}` : ""}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {/* Mobile / Tablet Quick Triggers (< lg, >= 44px height) */}
              <button
                type="button"
                onClick={() => openEmotionPadWith(null)}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-[var(--surface-raised)]/90 px-3.5 py-2 text-xs font-medium text-[var(--ink)] ring-1 ring-inset ring-[var(--hairline)] lg:hidden"
              >
                <CompassBloomGlyph className="h-3.5 w-3.5 text-[var(--accent-warm)]" />
                <span>Emosi</span>
              </button>
              <button
                type="button"
                onClick={() => setOffloadOpen(true)}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-[var(--surface-raised)]/90 px-3.5 py-2 text-xs font-medium text-[var(--ink)] ring-1 ring-inset ring-[var(--hairline)] lg:hidden"
              >
                <WaxSealGlyph className="h-3.5 w-3.5 text-[var(--accent-calm)]" />
                <span>
                  Rak Besok
                  {pendingOffloadCount > 0 ? ` (${pendingOffloadCount})` : ""}
                </span>
              </button>
              <button
                type="button"
                onClick={() => setSessionsSheetOpen(true)}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-[var(--surface-raised)]/90 px-3.5 py-2 text-xs font-medium text-[var(--ink)] ring-1 ring-inset ring-[var(--hairline)] lg:hidden"
              >
                <JournalSessionsGlyph className="h-3.5 w-3.5 text-[var(--accent-calm)]" />
                <span>Sesi</span>
              </button>

              {/* Desktop Session Status / Quick Close */}
              {activeSession && !activeSession.ended_at && hasConversation ? (
                <button
                  type="button"
                  onClick={handleCloseCurrentSession}
                  disabled={closingSession}
                  className="hidden items-center gap-1.5 rounded-full bg-[var(--surface-raised)] px-3.5 py-1.5 text-xs font-medium text-[var(--accent-calm)] ring-1 ring-inset ring-[var(--hairline)] transition-opacity hover:opacity-85 disabled:opacity-45 lg:inline-flex"
                >
                  <Lock className="h-3.5 w-3.5" strokeWidth={1.5} />
                  <span>
                    {closingSession ? "Menyimpan..." : "Tutup & Ringkas Sesi"}
                  </span>
                </button>
              ) : (
                <span className="hidden items-center gap-1.5 text-xs text-[var(--ink-secondary)] lg:inline-flex">
                  {isBedtimeMode ? (
                    <LanternCrestGlyph className="h-3.5 w-3.5 text-[var(--accent-warm)]" />
                  ) : (
                    <SunArchGlyph className="h-3.5 w-3.5 text-[var(--accent-warm)]" />
                  )}
                  <span>
                    {isBedtimeMode
                      ? "Mode tenang malam aktif"
                      : `${activePersona.name} · ${activePersona.role}`}
                  </span>
                </span>
              )}
            </div>
          </div>

          {/* Mobile / Tablet Quick Persona Switcher (< lg, Home ONLY) */}
          <div className="mt-2.5 flex items-center gap-2 border-t border-[var(--hairline)]/70 pt-2.5 lg:hidden">
            <PersonaModeSwitcher
              activeMode={personaMode}
              busy={switchingPersona}
              compact
              onSelect={(mode) => void handleSwitchPersona(mode)}
            />
          </div>
        </div>

        {/* Scrollable Sanctuary Reading / Dialogue Stream */}
        <div className="flex-1 overflow-y-auto px-5 py-6 sm:px-8">
          {closeSummaryNotice && (
            <div className="mb-5 flex items-center justify-between gap-3 border-y border-[var(--hairline)] py-3 text-xs text-[var(--accent-calm)]">
              <span>{closeSummaryNotice}</span>
              <button
                type="button"
                onClick={() => setCloseSummaryNotice(null)}
                aria-label="Tutup pemberitahuan"
                className="flex h-9 w-9 items-center justify-center rounded-lg hover:bg-[var(--surface)]"
              >
                <X className="h-4 w-4" strokeWidth={1.5} />
              </button>
            </div>
          )}

          {actionError && (
            <div
              role="alert"
              className="mb-5 flex items-center justify-between gap-3 border-y border-[var(--hairline)] py-3 text-xs text-[var(--crisis)]"
            >
              <span>{actionError}</span>
              <button
                type="button"
                onClick={() => setActionError(null)}
                aria-label="Tutup pesan kesalahan"
                className="flex h-9 w-9 items-center justify-center rounded-lg hover:bg-[var(--surface)]"
              >
                <X className="h-4 w-4" strokeWidth={1.5} />
              </button>
            </div>
          )}

          {latestCheckinResult?.crisis_card && (
            <div className="mb-6">
              <CrisisCard card={latestCheckinResult.crisis_card} />
            </div>
          )}

          {!hasConversation && !loadingMessages ? (
            /* Greeting-First Stage inside the Full-Height Sanctuary */
            <div className="mx-auto flex max-w-[65ch] flex-col justify-center py-4 sm:py-8">
              <div className="mb-5 flex flex-col items-start gap-4 lg:hidden">
                <PortraitOrnateFrame
                  src={vignetteSrc}
                  alt={`Ilustrasi suasana tenang ${activePersona.name}`}
                  atmosphere={resolvedAtmosphere}
                  size="md"
                  activityState={portraitActivityState}
                  replyPulseKey={replyPulseKey}
                />
              </div>

              <BotanicalDivider
                atmosphere={resolvedAtmosphere}
                className="mb-6 w-48"
              />

              <h1 className="font-display text-2xl font-normal leading-[1.26] text-[var(--ink)] sm:text-[2.15rem]">
                {greetingText}
              </h1>

              {tonight?.backoff_suggested && (
                <p className="mt-4 text-sm leading-relaxed text-[var(--ink-secondary)]">
                  Tidak apa-apa jika beberapa hari ini terasa padat atau kamu
                  butuh jeda dari layar. {activePersona.name} tidak pernah
                  menghitung streak — cukup sentuh{" "}
                  <button
                    type="button"
                    onClick={() => openEmotionPadWith(null)}
                    className="font-medium text-[var(--accent-calm)] underline decoration-[var(--hairline)] underline-offset-4"
                  >
                    Kompas Emosi
                  </button>{" "}
                  atau{" "}
                  <Link
                    href="/settings"
                    className="font-medium text-[var(--ink)] underline decoration-[var(--hairline)] underline-offset-4"
                  >
                    sesuaikan jadwal pengingat
                  </Link>
                  .
                </p>
              )}

              <div className="mt-8 border-t border-[var(--hairline)] pt-5">
                <p className="text-xs text-[var(--ink-muted)]">
                  Atau mulai obrolan dari kalimat singkat:
                </p>
                <div className="mt-3 flex flex-col items-start gap-2">
                  {WHISPER_PROMPTS.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => void handleSendMessage(prompt)}
                      className="dreampsi-whisper-trigger inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[var(--surface)]/75 px-4 py-2 text-left text-sm text-[var(--ink-secondary)] ring-1 ring-inset ring-[var(--hairline)] transition-colors hover:text-[var(--ink)]"
                    >
                      <BotanicalTurnMark atmosphere={resolvedAtmosphere} />
                      <span>&ldquo;{prompt}&rdquo;</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            /* Editorial Journal Thread */
            <div className="mx-auto max-w-[68ch] space-y-7">
              {tonight?.backoff_suggested && (
                <p className="border-b border-[var(--hairline)] pb-4 text-xs leading-relaxed text-[var(--ink-secondary)]">
                  Senang melihatmu mampir kembali dengan tenang. Tidak ada
                  tekanan untuk menulis panjang hari ini.
                </p>
              )}

              {loadingMessages ? (
                <div className="space-y-5">
                  <div className="h-16 w-3/4 animate-pulse rounded-2xl bg-[var(--surface)]" />
                  <div className="ml-auto h-12 w-2/3 animate-pulse rounded-2xl bg-[var(--surface)]" />
                </div>
              ) : (
                messages.map((msg, msgIndex) => {
                  const isUser = msg.role === "user";
                  const isLatestMessage = msgIndex === messages.length - 1;
                  const isFreshReply = freshReplyIds.has(msg.id);
                  const shouldAnimateDivider = freshDividerAfterIds.has(msg.id);
                  const modality = msg.modality_tag
                    ? MODALITY_LABELS[msg.modality_tag]
                    : null;

                  if (isUser) {
                    return (
                      <div
                        key={msg.id}
                        className="animate-message-enter flex justify-end"
                      >
                        <div className="max-w-[82%] rounded-2xl bg-[var(--surface-raised)]/90 px-4.5 py-3.5 text-[15px] leading-relaxed text-[var(--ink)]">
                          <p className="whitespace-pre-wrap">{msg.content}</p>
                          <p className="tabular-nums mt-1.5 text-right text-[11px] text-[var(--ink-muted)]">
                            {formatTimeOnly(msg.created_at) || "baru saja"}
                          </p>
                        </div>
                      </div>
                    );
                  }

                  return (
                    <div
                      key={msg.id}
                      className="animate-message-enter space-y-6"
                    >
                      <article className="space-y-2.5">
                        <div className="tabular-nums flex flex-wrap items-center gap-2 text-xs text-[var(--ink-muted)]">
                          <span className="inline-flex items-center gap-1.5 font-medium text-[var(--accent-warm)]">
                            <BotanicalTurnMark
                              atmosphere={resolvedAtmosphere}
                              animateEnter={isFreshReply}
                            />
                            <span>{activePersona.name}</span>
                          </span>
                          {modality && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-[var(--ink-secondary)]">
                                {modality.label}
                              </span>
                            </>
                          )}
                          <span aria-hidden="true">·</span>
                          <span>
                            {formatTimeOnly(msg.created_at) || "baru saja"}
                          </span>
                        </div>

                        <p className="whitespace-pre-wrap text-[15.5px] leading-[1.7] text-[var(--ink)]">
                          {formatDisplayProse(msg.content)}
                        </p>

                        {msg.sleep_guard_triggered && (
                          <p className="text-xs italic text-[var(--accent-warm)]">
                            Menjelang jam tidur, {activePersona.name} menjaga
                            obrolan tetap ringan agar tidak memicu pikiran
                            berputar semalaman.
                          </p>
                        )}

                        {msg.citations && msg.citations.length > 0 && (
                          <div className="flex flex-wrap gap-x-4 gap-y-1.5 pt-1">
                            {msg.citations.map((ref) => (
                              <button
                                key={ref.id}
                                type="button"
                                onClick={() => openCitation(ref)}
                                className={`dreampsi-scroll-trigger ${
                                  isFreshReply ? "dreampsi-citation-shimmer" : ""
                                } -mx-1 inline-flex min-h-[36px] items-center gap-1.5 px-1 text-xs font-medium text-[var(--accent-calm)] underline decoration-[var(--hairline)] underline-offset-4 transition-opacity hover:opacity-80`}
                              >
                                <BotanicalScrollGlyph className="h-3.5 w-3.5" />
                                <span>
                                  Mengapa ini membantu · {ref.citation_key}
                                </span>
                              </button>
                            ))}
                          </div>
                        )}

                        {isLatestMessage &&
                          msg.suggested_actions &&
                          msg.suggested_actions.length > 0 && (
                            <div className="flex flex-wrap gap-2 pt-1">
                              {msg.suggested_actions.includes(
                                "open_offload_drawer"
                              ) && (
                                <button
                                  type="button"
                                  onClick={() => setOffloadOpen(true)}
                                  className="inline-flex min-h-[44px] min-w-[44px] items-center gap-1.5 rounded-full bg-[var(--surface-raised)] px-3.5 py-2 text-xs font-medium text-[var(--ink)] ring-1 ring-inset ring-[var(--hairline)] transition-opacity hover:opacity-85"
                                >
                                  <WaxSealGlyph className="h-3.5 w-3.5 text-[var(--accent-calm)]" />
                                  <span>Buka Rak Besok</span>
                                </button>
                              )}
                              {msg.suggested_actions.includes(
                                "quick_checkin"
                              ) && (
                                <button
                                  type="button"
                                  onClick={() => openEmotionPadWith(null)}
                                  className="inline-flex min-h-[44px] min-w-[44px] items-center gap-1.5 rounded-full bg-[var(--surface-raised)] px-3.5 py-2 text-xs font-medium text-[var(--ink)] ring-1 ring-inset ring-[var(--hairline)] transition-opacity hover:opacity-85"
                                >
                                  <CompassBloomGlyph className="h-3.5 w-3.5 text-[var(--accent-warm)]" />
                                  <span>Rasakan Emosiku</span>
                                </button>
                              )}
                            </div>
                          )}

                        {msg.risk_level === 1 && (
                          <p className="pt-1 text-xs leading-relaxed text-[var(--ink-secondary)]">
                            Jika beban ini terasa berat dan terus berlanjut,
                            bicara dengan psikolog profesional bisa membantu.{" "}
                            <button
                              type="button"
                              onClick={openEmergencyModal}
                              className="font-medium text-[var(--accent-warm)] underline decoration-[var(--hairline)] underline-offset-4"
                            >
                              Lihat layanan dukungan &amp; Healing 119
                            </button>
                          </p>
                        )}

                        {msg.risk_level === 2 && msg.crisis_card && (
                          <div className="pt-2">
                            <CrisisCard card={msg.crisis_card} />
                          </div>
                        )}
                      </article>

                      {!isLatestMessage && (
                        <BotanicalDivider
                          atmosphere={resolvedAtmosphere}
                          animate={shouldAnimateDivider}
                          className="w-36 opacity-75"
                        />
                      )}
                    </div>
                  );
                })
              )}

              {sending && (
                <div
                  role="status"
                  aria-live="polite"
                  className="animate-message-enter flex items-center gap-3 py-1 text-xs text-[var(--accent-warm)]"
                >
                  <LanternCrestGlyph className="dreampsi-lantern-sway h-4 w-4 shrink-0" />
                  <div className="relative flex flex-col items-start">
                    <QuillLeafGlyph className="dreampsi-quill-write h-3.5 w-3.5 text-[var(--accent-calm)]" />
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 38 6"
                      fill="none"
                      className="-mt-0.5 h-1.5 w-9 text-[var(--accent-calm)]"
                    >
                      <path
                        d="M2 4C10 2.1 19 4.7 36 2.8"
                        pathLength={1}
                        stroke="currentColor"
                        strokeWidth="1.2"
                        strokeLinecap="round"
                        strokeDasharray="1"
                        className="dreampsi-ink-trace"
                      />
                    </svg>
                  </div>
                  <span className="text-[var(--ink-secondary)]">
                    {activePersona.name} sedang merangkai kata...
                  </span>
                </div>
              )}

              <div ref={chatEndRef} />
            </div>
          )}
        </div>

        {/* Bottom Anchored Ornate Composer Frame */}
        <div className="px-3 pb-3 pt-2 sm:px-5 sm:pb-4">
          {activeSession?.ended_at && (
            <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 px-1 text-xs text-[var(--ink-secondary)]">
              <span>
                Sesi ini sudah diringkas. Menulis pesan baru otomatis membuka
                sesi baru.
              </span>
              <button
                type="button"
                onClick={handleStartNewSession}
                className="font-medium text-[var(--accent-warm)] underline underline-offset-4"
              >
                Mulai sesi baru
              </button>
            </div>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void handleSendMessage();
            }}
          >
            <ComposerOrnateFrame
              atmosphere={resolvedAtmosphere}
              isTyping={isUserTyping}
            >
              <textarea
                rows={hasConversation ? 2 : 3}
                value={composerText}
                onChange={(e) => handleComposerChange(e.target.value)}
                onBlur={handleComposerBlur}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    void handleSendMessage();
                  }
                }}
                aria-label={`Tulis pesan ke ${activePersona.name}`}
                placeholder={
                  hasConversation
                    ? `Lanjutkan ceritamu ke ${activePersona.name}...`
                    : activePersona.composerPlaceholderNew
                }
                className="w-full resize-none bg-transparent text-[15px] leading-relaxed text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:outline-none"
              />

              <div className="mt-2.5 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--hairline)] pt-2.5">
                <div className="flex flex-wrap items-center gap-4 text-xs text-[var(--ink-secondary)]">
                  <button
                    type="button"
                    onClick={() => setIsBedtimeMode((v) => !v)}
                    aria-pressed={isBedtimeMode}
                    className="inline-flex min-h-[44px] min-w-[44px] items-center gap-1.5 transition-colors hover:text-[var(--ink)]"
                  >
                    {isBedtimeMode ? (
                      <LanternCrestGlyph className="h-3.5 w-3.5 text-[var(--accent-warm)]" />
                    ) : (
                      <SunArchGlyph className="h-3.5 w-3.5" />
                    )}
                    <span>
                      {isBedtimeMode
                        ? "Mode tenang malam"
                        : "Mode obrolan umum"}
                    </span>
                  </button>

                  <span className="hidden text-[11px] text-[var(--ink-muted)] sm:inline">
                    Enter kirim · Shift+Enter baris baru
                  </span>
                </div>

                <SendSealButton
                  type="submit"
                  disabled={!composerText.trim()}
                  sending={sending}
                  agentName={activePersona.name}
                />
              </div>
            </ComposerOrnateFrame>
          </form>
        </div>
      </section>

      {/* RIGHT WING: Live "Taruh di Rak Besok" + Active Session Verified Science Panel */}
      <aside className="hidden lg:sticky lg:top-[76px] lg:flex lg:h-[calc(100vh-148px)] lg:flex-col lg:gap-4">
        {/* 1. Live Rak Besok Keepsake Tray */}
        <section className="min-h-0 flex-1 overflow-hidden rounded-2xl bg-[var(--surface-raised)]/84 ring-1 ring-inset ring-[var(--hairline)] backdrop-blur-xs">
          <OffloadPanelContent
            compactBanner
            items={offloadItems}
            onItemsChange={setOffloadItems}
            onOpenCitation={openCitation}
          />
        </section>

        {/* 2. Verified Science References for Current Session */}
        <section className="flex max-h-[38%] flex-col rounded-2xl bg-[var(--surface)]/78 p-4 ring-1 ring-inset ring-[var(--hairline)] backdrop-blur-xs">
          <div className="flex items-center justify-between gap-2 pb-2.5">
            <div className="flex items-center gap-1.5 text-xs font-medium text-[var(--ink)]">
              <BotanicalScrollGlyph className="h-4 w-4 text-[var(--accent-calm)]" />
              <span>Dasar Ilmiah Sesi Ini</span>
            </div>
            <Link
              href="/science"
              className="text-[11px] text-[var(--ink-secondary)] underline decoration-[var(--hairline)] underline-offset-4 hover:text-[var(--ink)]"
            >
              Semua pustaka
            </Link>
          </div>

          <div className="flex-1 overflow-y-auto pr-0.5">
            {sessionCitations.length === 0 ? (
              <p className="border-t border-[var(--hairline)] pt-3 text-xs leading-relaxed text-[var(--ink-muted)]">
                Setiap teknik psikologi yang {activePersona.name} pakai akan
                memunculkan rujukan PubMed atau DOI terverifikasi di panel ini.
              </p>
            ) : (
              <ul className="divide-y divide-[var(--hairline)] border-t border-[var(--hairline)]">
                {sessionCitations.map((ref) => (
                  <li key={ref.id} className="space-y-1.5 py-3">
                    <p className="text-xs font-medium text-[var(--accent-calm)]">
                      {ref.citation_key}
                    </p>
                    <p className="line-clamp-3 text-xs leading-relaxed text-[var(--ink-secondary)]">
                      {ref.plain_summary_id}
                    </p>
                    <div className="flex flex-wrap items-center gap-3 pt-0.5 text-[11px]">
                      <button
                        type="button"
                        onClick={() => openCitation(ref)}
                        className="font-medium text-[var(--ink)] underline decoration-[var(--hairline)] underline-offset-4 hover:opacity-80"
                      >
                        Baca ringkasan
                      </button>
                      {ref.canonical_url && (
                        <a
                          href={ref.canonical_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="tabular-nums inline-flex items-center gap-1 text-[var(--accent-warm)] underline decoration-[var(--hairline)] underline-offset-4 hover:opacity-80"
                        >
                          <span>
                            {ref.pmid ? `PubMed ${ref.pmid}` : "Publikasi"}
                          </span>
                          <ExternalLink
                            className="h-3 w-3"
                            strokeWidth={1.5}
                          />
                        </a>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </aside>

      {/* Mobile / Tablet Session History Sheet */}
      {sessionsSheetOpen && (
        <div
          className="dreampsi-backdrop-enter fixed inset-0 z-50 flex items-end justify-center bg-black/55 backdrop-blur-xs sm:items-stretch sm:justify-end lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-labelledby="sessions-sheet-title"
          onClick={() => setSessionsSheetOpen(false)}
        >
          <div
            className="dreampsi-sheet-enter flex max-h-[86dvh] w-full max-w-md flex-col rounded-t-3xl border-t border-[var(--hairline)] bg-[var(--surface-raised)] sm:h-full sm:max-h-none sm:max-w-sm sm:rounded-none sm:border-l sm:border-t-0"
            style={{ boxShadow: "var(--shadow-overlay)" }}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              aria-hidden="true"
              className="mx-auto mt-2.5 h-1 w-10 shrink-0 rounded-full bg-[var(--chip-border)] sm:hidden"
            />
            <div className="flex items-start justify-between gap-4 border-b border-[var(--hairline)] px-6 py-5">
              <div>
                <h2
                  id="sessions-sheet-title"
                  className="font-display text-2xl font-normal text-[var(--ink)]"
                >
                  Sesi &amp; Ringkasan
                </h2>
                <p className="mt-1 text-xs text-[var(--ink-secondary)]">
                  Buka kembali percakapan sebelumnya atau tutup sesi hari ini.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSessionsSheetOpen(false)}
                aria-label="Tutup daftar sesi"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--surface)] text-[var(--ink)] ring-1 ring-inset ring-[var(--hairline)] hover:opacity-85"
              >
                <X className="h-5 w-5" strokeWidth={1.5} />
              </button>
            </div>

            <div className="space-y-2 border-b border-[var(--hairline)] px-6 py-4">
              <button
                type="button"
                onClick={handleStartNewSession}
                className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full bg-[var(--accent-calm)] px-4 py-2 text-xs font-medium text-[var(--ink-on-accent)] transition-opacity hover:opacity-90"
              >
                <Plus className="h-3.5 w-3.5" strokeWidth={1.5} />
                <span>Mulai Sesi Baru</span>
              </button>

              {activeSession && !activeSession.ended_at && (
                <button
                  type="button"
                  onClick={handleCloseCurrentSession}
                  disabled={closingSession || messages.length === 0}
                  className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full bg-[var(--surface)] px-4 py-2 text-xs font-medium text-[var(--ink)] ring-1 ring-inset ring-[var(--hairline)] transition-opacity hover:opacity-85 disabled:opacity-40"
                >
                  <Lock className="h-3.5 w-3.5" strokeWidth={1.5} />
                  <span>
                    {closingSession
                      ? "Menyimpan ringkasan..."
                      : "Tutup Sesi & Simpan Ringkasan"}
                  </span>
                </button>
              )}
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-4">
              {sessions.length === 0 ? (
                <p className="text-xs leading-relaxed text-[var(--ink-muted)]">
                  Belum ada riwayat sesi. Obrolan pertamamu akan muncul di
                  sini.
                </p>
              ) : (
                <ul className="divide-y divide-[var(--hairline)]">
                  {sessions.map((s) => {
                    const isCurrent = activeSession?.id === s.id;
                    return (
                      <li key={s.id}>
                        <button
                          type="button"
                          onClick={() => {
                            setSessionsSheetOpen(false);
                            void loadSessionThread(s.id);
                          }}
                          className="flex min-h-[44px] w-full items-start justify-between gap-3 py-3 text-left transition-colors hover:opacity-80"
                        >
                          <div className="min-w-0">
                            <p
                              className={`truncate text-sm ${
                                isCurrent
                                  ? "font-medium text-[var(--accent-calm)]"
                                  : "text-[var(--ink)]"
                              }`}
                            >
                              {s.title}
                            </p>
                            <p className="tabular-nums mt-0.5 text-xs text-[var(--ink-muted)]">
                              {formatIndonesianDate(s.started_at)}
                              {s.ended_at ? " · Diringkas" : " · Berlangsung"}
                            </p>
                          </div>
                          {typeof s.message_count === "number" && (
                            <span className="tabular-nums shrink-0 text-xs text-[var(--ink-muted)]">
                              {s.message_count} pesan
                            </span>
                          )}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}

      <TactileEmotionPad
        key={`${emotionPadOpen}-${emotionPadPreset ?? "none"}`}
        open={emotionPadOpen}
        initialQuadrantId={emotionPadPreset}
        onClose={() => {
          setEmotionPadOpen(false);
          setEmotionPadPreset(null);
        }}
        onCompleted={handleEmotionPadCompleted}
        onOpenCitation={openCitation}
      />

      <OffloadSheet
        open={offloadOpen}
        onClose={() => setOffloadOpen(false)}
        items={offloadItems}
        onItemsChange={setOffloadItems}
        onOpenCitation={openCitation}
      />
    </div>
  );
}
