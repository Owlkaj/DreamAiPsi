"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
} from "lucide-react";
import {
  formatTopicTagLabel,
  formatVerificationSourceLabel,
} from "@/lib/constants";
import type { VerifiedReference } from "@/types/dreampsi";
import { BotanicalScrollGlyph } from "./DreamPsiGlyphs";

interface ScienceBookReaderProps {
  references: VerifiedReference[];
  activeQuery?: string;
  selectedTag?: string;
  onSelectTag?: (tag: string) => void;
  onOpenDetail: (ref: VerifiedReference) => void;
  onResetFilters?: () => void;
}

interface FlipSession {
  fromIndex: number;
  toIndex: number;
  direction: "next" | "prev";
  isDesktop: boolean;
  progress: number;
  phase: "dragging" | "settling";
  durationMs: number;
  commitOnEnd: boolean;
}

interface DragTracker {
  pointerId: number;
  startX: number;
  startY: number;
  lastX: number;
  lastTime: number;
  velocityX: number;
  activeDirection: "next" | "prev" | null;
  progress: number;
}

function getMotionScale(el: HTMLElement | null): number {
  if (typeof window === "undefined" || !el) return 1;
  const raw = window.getComputedStyle(el).getPropertyValue("--motion-scale");
  const parsed = Number.parseFloat(raw);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 1;
}

function prefersReducedMotion(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function isDesktopViewport(): boolean {
  if (typeof window === "undefined") return true;
  return window.matchMedia("(min-width: 768px)").matches;
}

function StudyLeftPage({
  reference,
  pageIndex,
  totalCount,
  canGoPrev,
  selectedTag,
  onSelectTag,
  onPrev,
  interactive = true,
}: {
  reference: VerifiedReference;
  pageIndex: number;
  totalCount: number;
  canGoPrev: boolean;
  selectedTag?: string;
  onSelectTag?: (tag: string) => void;
  onPrev?: () => void;
  interactive?: boolean;
}) {
  const tags = reference.technique_tags || [];
  const sourceLabel = formatVerificationSourceLabel(
    reference.verification_source
  );
  const formattedIndex = String(pageIndex + 1).padStart(2, "0");
  const formattedTotal = String(totalCount).padStart(2, "0");

  return (
    <div className="dreampsi-book-page dreampsi-book-page--left relative flex h-full min-h-[430px] flex-col justify-between px-7 py-6 sm:px-9 sm:py-7">
      <div className="space-y-4">
        <div className="tabular-nums flex flex-wrap items-center justify-between gap-2 border-b border-[var(--hairline)] pb-3 text-xs">
          <span className="font-medium text-[var(--accent-calm)]">
            {reference.citation_key}
          </span>
          <span className="text-[var(--ink-muted)]">
            {reference.year} · {sourceLabel}
          </span>
        </div>

        <div className="space-y-2.5 pt-1">
          <p className="tabular-nums text-xs text-[var(--ink-muted)]">
            Rujukan {formattedIndex} dari {formattedTotal}
          </p>
          <h2 className="font-display text-xl font-normal leading-snug text-[var(--ink)] lg:text-[1.45rem]">
            {reference.title}
          </h2>
          <p className="text-xs leading-relaxed text-[var(--ink-secondary)]">
            {reference.authors}
            {reference.journal ? (
              <>
                , <span className="italic">{reference.journal}</span>
              </>
            ) : null}
          </p>
        </div>

        {tags.length > 0 && (
          <div className="space-y-1.5 pt-2">
            <p className="text-[11px] font-medium text-[var(--ink-muted)]">
              Topik terkait
            </p>
            <div className="flex flex-wrap gap-1.5">
              {tags.slice(0, 6).map((tag) => {
                const isActive = selectedTag === tag;
                const label = formatTopicTagLabel(tag);
                return interactive && onSelectTag ? (
                  <button
                    key={tag}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => onSelectTag(tag)}
                    className={`rounded-full px-2.5 py-1 text-[11px] transition-colors ${
                      isActive
                        ? "bg-[var(--accent-calm)] font-medium text-[var(--ink-on-accent)]"
                        : "bg-[var(--surface)] text-[var(--ink-secondary)] ring-1 ring-inset ring-[var(--hairline)] hover:text-[var(--ink)]"
                    }`}
                  >
                    {label}
                  </button>
                ) : (
                  <span
                    key={tag}
                    className="rounded-full bg-[var(--surface)] px-2.5 py-1 text-[11px] text-[var(--ink-secondary)] ring-1 ring-inset ring-[var(--hairline)]"
                  >
                    {label}
                  </span>
                );
              })}
            </div>
          </div>
        )}
      </div>

      <div className="mt-6 space-y-4">
        {reference.canonical_url && (
          <div className="border-t border-[var(--hairline)] pt-4">
            {interactive ? (
              <a
                href={reference.canonical_url}
                target="_blank"
                rel="noopener noreferrer"
                className="tabular-nums inline-flex items-center gap-1.5 text-xs font-medium text-[var(--accent-warm)] underline decoration-[var(--hairline)] underline-offset-4 transition-opacity hover:opacity-80"
              >
                <span>
                  {reference.pmid
                    ? `Buka di PubMed (${reference.pmid})`
                    : reference.doi
                      ? `DOI ${reference.doi}`
                      : "Buka publikasi asli"}
                </span>
                <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.5} />
              </a>
            ) : (
              <span className="tabular-nums inline-flex items-center gap-1.5 text-xs font-medium text-[var(--accent-warm)] underline decoration-[var(--hairline)] underline-offset-4">
                <span>
                  {reference.pmid
                    ? `Buka di PubMed (${reference.pmid})`
                    : reference.doi
                      ? `DOI ${reference.doi}`
                      : "Buka publikasi asli"}
                </span>
                <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.5} />
              </span>
            )}
          </div>
        )}

        <div className="tabular-nums flex items-center justify-between text-xs text-[var(--ink-muted)]">
          {interactive && canGoPrev && onPrev ? (
            <button
              type="button"
              onClick={onPrev}
              aria-label="Halaman sebelumnya"
              className="dreampsi-book-corner-btn group inline-flex items-center gap-1 rounded-full py-1 pr-2 font-medium text-[var(--ink-secondary)] transition-colors hover:text-[var(--ink)]"
            >
              <ChevronLeft
                className="dreampsi-book-corner-curl h-3.5 w-3.5 text-[var(--accent-warm)]"
                strokeWidth={1.75}
              />
              <span>Sebelumnya</span>
            </button>
          ) : (
            <span className="text-xs text-[var(--ink-muted)]">
              {canGoPrev ? "← Sebelumnya" : "Sampul depan"}
            </span>
          )}
          <span>Lembar {pageIndex * 2 + 1}</span>
        </div>
      </div>
    </div>
  );
}

function StudyRightPage({
  reference,
  pageIndex,
  canGoNext,
  onOpenDetail,
  onNext,
  interactive = true,
}: {
  reference: VerifiedReference;
  pageIndex: number;
  canGoNext: boolean;
  onOpenDetail?: (ref: VerifiedReference) => void;
  onNext?: () => void;
  interactive?: boolean;
}) {
  return (
    <div className="dreampsi-book-page dreampsi-book-page--right relative flex h-full min-h-[430px] flex-col justify-between px-7 py-6 sm:px-9 sm:py-7">
      <div className="space-y-5">
        <div className="flex items-center justify-between gap-2 border-b border-[var(--hairline)] pb-3">
          <div className="flex items-center gap-2 text-xs font-medium text-[var(--accent-calm)]">
            <BotanicalScrollGlyph className="h-3.5 w-3.5" />
            <span>Mengapa ini membantu?</span>
          </div>
          {reference.pmid && (
            <span className="tabular-nums text-xs text-[var(--ink-muted)]">
              PMID {reference.pmid}
            </span>
          )}
        </div>

        <p className="text-[15px] leading-[1.78] text-[var(--ink)]">
          {reference.plain_summary_id}
        </p>

        <div className="space-y-1.5 border-t border-[var(--hairline)] pt-4">
          <p className="text-xs font-medium text-[var(--accent-warm)]">
            Batasan studi yang jujur
          </p>
          <p className="text-xs leading-relaxed text-[var(--ink-secondary)]">
            {reference.limitations_id ||
              "Rujukan penelitian terverifikasi ini dipakai sebagai pijakan edukasi reflektif non-klinis."}
          </p>
        </div>
      </div>

      <div className="mt-6 space-y-4">
        <div className="pt-1">
          {interactive && onOpenDetail ? (
            <button
              type="button"
              onClick={() => onOpenDetail(reference)}
              className="dreampsi-scroll-trigger inline-flex min-h-[40px] items-center gap-2 rounded-full bg-[var(--surface)] px-4 py-2 text-xs font-medium text-[var(--ink)] ring-1 ring-inset ring-[var(--hairline)] transition-opacity hover:opacity-85"
            >
              <BotanicalScrollGlyph className="h-3.5 w-3.5 text-[var(--accent-calm)]" />
              <span>Baca detail penuh</span>
            </button>
          ) : (
            <span className="inline-flex min-h-[40px] items-center gap-2 rounded-full bg-[var(--surface)] px-4 py-2 text-xs font-medium text-[var(--ink)] ring-1 ring-inset ring-[var(--hairline)]">
              <BotanicalScrollGlyph className="h-3.5 w-3.5 text-[var(--accent-calm)]" />
              <span>Baca detail penuh</span>
            </span>
          )}
        </div>

        {/* Keep Berikutnya > comfortably spaced left of bottom-right page curl */}
        <div className="tabular-nums flex items-center justify-between pr-8 text-xs text-[var(--ink-muted)]">
          <span>Lembar {pageIndex * 2 + 2}</span>
          {interactive && canGoNext && onNext ? (
            <button
              type="button"
              onClick={onNext}
              aria-label="Halaman berikutnya"
              className="dreampsi-book-corner-btn group inline-flex items-center gap-1 rounded-full py-1 pl-2 pr-1 font-medium text-[var(--ink-secondary)] transition-colors hover:text-[var(--ink)]"
            >
              <span>Berikutnya</span>
              <ChevronRight
                className="dreampsi-book-corner-curl h-3.5 w-3.5 text-[var(--accent-warm)]"
                strokeWidth={1.75}
              />
            </button>
          ) : (
            <span className="text-xs text-[var(--ink-muted)]">
              {canGoNext ? "Berikutnya →" : "Halaman terakhir"}
            </span>
          )}
        </div>
      </div>

      {/* Subtle tactile folded bottom-right corner on active desktop spread */}
      {interactive && canGoNext && onNext && (
        <button
          type="button"
          onClick={onNext}
          aria-label="Lipat ke halaman berikutnya"
          className="dreampsi-book-corner-btn group absolute bottom-0 right-0 hidden h-10 w-10 items-end justify-end overflow-hidden rounded-br-[12px] md:flex"
        >
          <span
            aria-hidden="true"
            className="dreampsi-book-corner-curl block h-7 w-7 origin-bottom-right rounded-tl-[10px] border-l border-t border-[var(--hairline)] bg-[var(--surface)]/85 shadow-[-2px_-2px_6px_rgba(0,0,0,0.08)]"
          />
        </button>
      )}
    </div>
  );
}

function MobileSinglePage({
  reference,
  pageIndex,
  totalCount,
  canGoNext,
  selectedTag,
  onSelectTag,
  onOpenDetail,
  onNext,
  interactive = true,
}: {
  reference: VerifiedReference;
  pageIndex: number;
  totalCount: number;
  canGoNext: boolean;
  selectedTag?: string;
  onSelectTag?: (tag: string) => void;
  onOpenDetail?: (ref: VerifiedReference) => void;
  onNext?: () => void;
  interactive?: boolean;
}) {
  const tags = reference.technique_tags || [];
  const sourceLabel = formatVerificationSourceLabel(
    reference.verification_source
  );
  const formattedIndex = String(pageIndex + 1).padStart(2, "0");
  const formattedTotal = String(totalCount).padStart(2, "0");

  return (
    <div className="dreampsi-book-page dreampsi-book-page--mobile relative flex min-h-[440px] flex-col justify-between rounded-xl px-5 py-5 sm:px-6 sm:py-6">
      <div className="space-y-4">
        <div className="tabular-nums flex flex-wrap items-center justify-between gap-2 border-b border-[var(--hairline)] pb-2.5 text-xs">
          <span className="font-medium text-[var(--accent-calm)]">
            {reference.citation_key}
          </span>
          <span className="text-[var(--ink-muted)]">
            {reference.year} · {sourceLabel}
          </span>
        </div>

        <div className="space-y-2">
          <p className="tabular-nums text-xs text-[var(--ink-muted)]">
            Rujukan {formattedIndex} dari {formattedTotal}
          </p>
          <h2 className="font-display text-xl font-normal leading-snug text-[var(--ink)]">
            {reference.title}
          </h2>
          <p className="text-xs leading-relaxed text-[var(--ink-secondary)]">
            {reference.authors}
            {reference.journal ? (
              <>
                , <span className="italic">{reference.journal}</span>
              </>
            ) : null}
          </p>
        </div>

        <div className="space-y-1.5 border-t border-[var(--hairline)] pt-3.5">
          <p className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--accent-calm)]">
            <BotanicalScrollGlyph className="h-3.5 w-3.5" />
            <span>Mengapa ini membantu?</span>
          </p>
          <p className="text-sm leading-relaxed text-[var(--ink)]">
            {reference.plain_summary_id}
          </p>
        </div>

        <div className="space-y-1 border-t border-[var(--hairline)] pt-3">
          <p className="text-xs font-medium text-[var(--accent-warm)]">
            Batasan studi yang jujur
          </p>
          <p className="text-xs leading-relaxed text-[var(--ink-secondary)]">
            {reference.limitations_id ||
              "Rujukan terverifikasi untuk dukungan refleksi non-klinis."}
          </p>
        </div>

        {tags.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {tags.slice(0, 4).map((tag) => {
              const isActive = selectedTag === tag;
              const label = formatTopicTagLabel(tag);
              return interactive && onSelectTag ? (
                <button
                  key={tag}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => onSelectTag(tag)}
                  className={`rounded-full px-2.5 py-1 text-[11px] transition-colors ${
                    isActive
                      ? "bg-[var(--accent-calm)] font-medium text-[var(--ink-on-accent)]"
                      : "bg-[var(--surface)] text-[var(--ink-secondary)] ring-1 ring-inset ring-[var(--hairline)]"
                  }`}
                >
                  {label}
                </button>
              ) : (
                <span
                  key={tag}
                  className="rounded-full bg-[var(--surface)] px-2.5 py-1 text-[11px] text-[var(--ink-secondary)] ring-1 ring-inset ring-[var(--hairline)]"
                >
                  {label}
                </span>
              );
            })}
          </div>
        )}
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--hairline)] pt-3.5">
        <div className="flex flex-wrap items-center gap-3">
          {interactive && onOpenDetail ? (
            <button
              type="button"
              onClick={() => onOpenDetail(reference)}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-[var(--surface)] px-4 py-2 text-xs font-medium text-[var(--ink)] ring-1 ring-inset ring-[var(--hairline)]"
            >
              <BotanicalScrollGlyph className="h-3.5 w-3.5 text-[var(--accent-calm)]" />
              <span>Baca detail penuh</span>
            </button>
          ) : (
            <span className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-[var(--surface)] px-4 py-2 text-xs font-medium text-[var(--ink)] ring-1 ring-inset ring-[var(--hairline)]">
              <BotanicalScrollGlyph className="h-3.5 w-3.5 text-[var(--accent-calm)]" />
              <span>Baca detail penuh</span>
            </span>
          )}

          {reference.canonical_url &&
            (interactive ? (
              <a
                href={reference.canonical_url}
                target="_blank"
                rel="noopener noreferrer"
                className="tabular-nums inline-flex min-h-[44px] items-center gap-1 text-xs font-medium text-[var(--accent-warm)] underline decoration-[var(--hairline)] underline-offset-4"
              >
                <span>
                  {reference.pmid ? `PubMed ${reference.pmid}` : "Publikasi"}
                </span>
                <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.5} />
              </a>
            ) : (
              <span className="tabular-nums inline-flex min-h-[44px] items-center gap-1 text-xs font-medium text-[var(--accent-warm)] underline decoration-[var(--hairline)] underline-offset-4">
                <span>
                  {reference.pmid ? `PubMed ${reference.pmid}` : "Publikasi"}
                </span>
                <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.5} />
              </span>
            ))}
        </div>

        {interactive && canGoNext && onNext && (
          <button
            type="button"
            onClick={onNext}
            aria-label="Lipat ke halaman berikutnya"
            className="dreampsi-book-corner-btn inline-flex min-h-[44px] items-center gap-1 px-2 text-xs font-medium text-[var(--ink-secondary)]"
          >
            <span>Berikutnya</span>
            <ChevronRight
              className="dreampsi-book-corner-curl h-3.5 w-3.5 text-[var(--accent-warm)]"
              strokeWidth={1.75}
            />
          </button>
        )}
      </div>
    </div>
  );
}

export function ScienceBookReader({
  references,
  activeQuery = "",
  selectedTag = "all",
  onSelectTag,
  onOpenDetail,
  onResetFilters,
}: ScienceBookReaderProps) {
  const total = references.length;
  const [pageIndex, setPageIndex] = useState(0);
  const [flipSession, setFlipSession] = useState<FlipSession | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<DragTracker | null>(null);
  const flipTimerRef = useRef<number | null>(null);
  const rafOneRef = useRef<number | null>(null);
  const rafTwoRef = useRef<number | null>(null);

  const safeIndex = total > 0 ? Math.min(pageIndex, total - 1) : 0;

  const clearScheduledFlip = useCallback(() => {
    if (flipTimerRef.current !== null) {
      window.clearTimeout(flipTimerRef.current);
      flipTimerRef.current = null;
    }
    if (rafOneRef.current !== null) {
      window.cancelAnimationFrame(rafOneRef.current);
      rafOneRef.current = null;
    }
    if (rafTwoRef.current !== null) {
      window.cancelAnimationFrame(rafTwoRef.current);
      rafTwoRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      clearScheduledFlip();
    };
  }, [clearScheduledFlip]);

  const scheduleSettleCompletion = useCallback(
    (targetIndex: number, commit: boolean, durationMs: number) => {
      if (flipTimerRef.current !== null) {
        window.clearTimeout(flipTimerRef.current);
      }
      flipTimerRef.current = window.setTimeout(() => {
        if (commit) {
          setPageIndex(targetIndex);
        }
        setFlipSession(null);
        flipTimerRef.current = null;
      }, durationMs + 28);
    },
    []
  );

  const triggerFlip = useCallback(
    (direction: "next" | "prev") => {
      if (total <= 1) return;

      const baseIndex =
        flipSession && flipSession.commitOnEnd
          ? flipSession.toIndex
          : safeIndex;

      const targetIndex =
        direction === "next" ? baseIndex + 1 : baseIndex - 1;
      if (targetIndex < 0 || targetIndex >= total) return;

      clearScheduledFlip();

      if (prefersReducedMotion()) {
        setFlipSession(null);
        setPageIndex(targetIndex);
        return;
      }

      const motionScale = getMotionScale(stageRef.current);
      const durationMs = Math.round(560 * motionScale);
      const desktop = isDesktopViewport();

      if (baseIndex !== safeIndex) {
        setPageIndex(baseIndex);
      }

      setFlipSession({
        fromIndex: baseIndex,
        toIndex: targetIndex,
        direction,
        isDesktop: desktop,
        progress: 0,
        phase: "settling",
        durationMs,
        commitOnEnd: true,
      });

      rafOneRef.current = window.requestAnimationFrame(() => {
        rafTwoRef.current = window.requestAnimationFrame(() => {
          setFlipSession((prev) =>
            prev ? { ...prev, progress: 1 } : prev
          );
        });
      });

      scheduleSettleCompletion(targetIndex, true, durationMs);
    },
    [
      clearScheduledFlip,
      flipSession,
      safeIndex,
      scheduleSettleCompletion,
      total,
    ]
  );

  const jumpToPage = useCallback(
    (nextIdx: number) => {
      if (total === 0) return;
      const clamped = Math.max(0, Math.min(total - 1, nextIdx));
      if (clamped === safeIndex && !flipSession) return;
      clearScheduledFlip();
      if (Math.abs(clamped - safeIndex) === 1 && !prefersReducedMotion()) {
        triggerFlip(clamped > safeIndex ? "next" : "prev");
        return;
      }
      setFlipSession(null);
      setPageIndex(clamped);
    },
    [clearScheduledFlip, flipSession, safeIndex, total, triggerFlip]
  );

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.key === "ArrowRight") {
        e.preventDefault();
        triggerFlip("next");
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        triggerFlip("prev");
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [triggerFlip]);

  function handlePointerDown(e: ReactPointerEvent<HTMLDivElement>) {
    if (total <= 1) return;
    if (e.pointerType === "mouse" && e.button !== 0) return;
    const target = e.target as HTMLElement | null;
    if (target?.closest("a, button, input, textarea, select")) return;

    const now = performance.now();
    dragRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      lastX: e.clientX,
      lastTime: now,
      velocityX: 0,
      activeDirection: null,
      progress: 0,
    };
  }

  function handlePointerMove(e: ReactPointerEvent<HTMLDivElement>) {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;

    const dx = e.clientX - drag.startX;
    const dy = e.clientY - drag.startY;
    const now = performance.now();
    const dt = Math.max(1, now - drag.lastTime);
    drag.velocityX = (e.clientX - drag.lastX) / dt;
    drag.lastX = e.clientX;
    drag.lastTime = now;

    if (drag.activeDirection === null) {
      if (Math.abs(dx) < 12 && Math.abs(dy) < 12) return;
      if (Math.abs(dy) > Math.abs(dx) * 1.1) {
        dragRef.current = null;
        return;
      }

      const direction: "next" | "prev" = dx < 0 ? "next" : "prev";
      const targetIndex =
        direction === "next" ? safeIndex + 1 : safeIndex - 1;
      if (targetIndex < 0 || targetIndex >= total) {
        dragRef.current = null;
        return;
      }

      drag.activeDirection = direction;
      if (prefersReducedMotion()) {
        return;
      }

      clearScheduledFlip();
      setIsDragging(true);
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // Pointer capture unavailable on synthetic events
      }

      const desktop = isDesktopViewport();
      const width = stageRef.current?.clientWidth || 680;
      const range = desktop
        ? Math.max(200, Math.min(420, width * 0.42))
        : Math.max(160, Math.min(320, width * 0.7));
      const initialProgress = Math.max(
        0,
        Math.min(1, (direction === "next" ? -dx : dx) / range)
      );
      drag.progress = initialProgress;

      setFlipSession({
        fromIndex: safeIndex,
        toIndex: targetIndex,
        direction,
        isDesktop: desktop,
        progress: initialProgress,
        phase: "dragging",
        durationMs: 420,
        commitOnEnd: false,
      });
      return;
    }

    if (prefersReducedMotion()) return;

    const width = stageRef.current?.clientWidth || 680;
    const desktop = isDesktopViewport();
    const range = desktop
      ? Math.max(200, Math.min(420, width * 0.42))
      : Math.max(160, Math.min(320, width * 0.7));
    const rawProgress =
      drag.activeDirection === "next" ? -dx / range : dx / range;
    const progress = Math.max(0, Math.min(1, rawProgress));
    drag.progress = progress;

    setFlipSession((prev) =>
      prev ? { ...prev, progress, phase: "dragging" } : prev
    );
  }

  function finishPointerDrag(e: ReactPointerEvent<HTMLDivElement>) {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    dragRef.current = null;
    setIsDragging(false);

    if (drag.activeDirection === null) return;

    const dx = e.clientX - drag.startX;
    const targetIndex =
      drag.activeDirection === "next" ? safeIndex + 1 : safeIndex - 1;

    if (prefersReducedMotion()) {
      if (
        Math.abs(dx) > 54 &&
        targetIndex >= 0 &&
        targetIndex < total
      ) {
        setPageIndex(targetIndex);
      }
      return;
    }

    const directionalVelocity =
      drag.activeDirection === "next" ? -drag.velocityX : drag.velocityX;
    const shouldCommit =
      drag.progress >= 0.24 || directionalVelocity >= 0.34;
    const motionScale = getMotionScale(stageRef.current);
    const remaining = shouldCommit ? 1 - drag.progress : drag.progress;
    const durationMs = Math.max(
      210,
      Math.round((240 + remaining * 320) * motionScale)
    );

    setFlipSession((prev) =>
      prev
        ? {
            ...prev,
            phase: "settling",
            progress: shouldCommit ? 1 : 0,
            durationMs,
            commitOnEnd: shouldCommit,
          }
        : prev
    );

    scheduleSettleCompletion(targetIndex, shouldCommit, durationMs);
  }

  if (total === 0) {
    return (
      <div className="dreampsi-book-cover rounded-[22px] p-3 sm:p-4">
        <div className="dreampsi-book-page flex min-h-[300px] flex-col items-center justify-center rounded-2xl px-6 py-10 text-center">
          <BookOpen
            className="h-7 w-7 text-[var(--accent-warm)] opacity-80"
            strokeWidth={1.35}
          />
          <h2 className="font-display mt-3 text-xl font-normal text-[var(--ink)]">
            Belum ada halaman yang cocok
          </h2>
          <p className="mt-1.5 max-w-[46ch] text-xs leading-relaxed text-[var(--ink-secondary)]">
            {activeQuery
              ? `Tidak ditemukan rujukan untuk "${activeQuery}"${
                  selectedTag !== "all"
                    ? ` pada topik ${formatTopicTagLabel(selectedTag)}`
                    : ""
                }. Coba istilah bahasa Inggris singkat atau tampilkan kembali seluruh katalog.`
              : "Tidak ada rujukan pada filter topik ini."}
          </p>
          {onResetFilters && (
            <button
              type="button"
              onClick={onResetFilters}
              className="mt-5 min-h-[44px] rounded-full bg-[var(--accent-calm)] px-5 py-2 text-xs font-medium text-[var(--ink-on-accent)] transition-opacity hover:opacity-90"
            >
              Buka seluruh katalog
            </button>
          )}
        </div>
      </div>
    );
  }

  const displayIndex =
    flipSession && flipSession.commitOnEnd && flipSession.phase === "settling"
      ? flipSession.toIndex
      : safeIndex;

  const canGoPrev = displayIndex > 0;
  const canGoNext = displayIndex < total - 1;

  // Determine which static pages sit underneath during a desktop 2-page flip
  const desktopLeftRef =
    flipSession?.isDesktop && flipSession.direction === "prev"
      ? references[flipSession.toIndex]
      : references[safeIndex];
  const desktopLeftIdx =
    flipSession?.isDesktop && flipSession.direction === "prev"
      ? flipSession.toIndex
      : safeIndex;

  const desktopRightRef =
    flipSession?.isDesktop && flipSession.direction === "next"
      ? references[flipSession.toIndex]
      : references[safeIndex];
  const desktopRightIdx =
    flipSession?.isDesktop && flipSession.direction === "next"
      ? flipSession.toIndex
      : safeIndex;

  // Mobile single-page underlay
  const mobileBaseIndex =
    flipSession && !flipSession.isDesktop && flipSession.direction === "next"
      ? flipSession.toIndex
      : safeIndex;
  const mobileBaseRef = references[mobileBaseIndex];

  const activeRef = references[safeIndex];

  // Dynamic shadow values during drag vs CSS animation during click
  const midPeak = flipSession
    ? Math.sin(flipSession.progress * Math.PI)
    : 0;
  const isSettling = flipSession?.phase === "settling";

  let leafStyle: React.CSSProperties | undefined;
  if (flipSession) {
    if (flipSession.isDesktop) {
      const deg =
        flipSession.direction === "next"
          ? -flipSession.progress * 180
          : flipSession.progress * 180;
      leafStyle = {
        left: flipSession.direction === "next" ? "50%" : "0%",
        width: "50%",
        transformOrigin:
          flipSession.direction === "next" ? "left center" : "right center",
        transform: `translateZ(2px) rotateY(${deg}deg)`,
        transitionDuration: isSettling ? `${flipSession.durationMs}ms` : "0ms",
      };
    } else {
      const deg =
        flipSession.direction === "next"
          ? -flipSession.progress * 118
          : -(1 - flipSession.progress) * 118;
      const opacity =
        flipSession.direction === "next"
          ? flipSession.progress > 0.68
            ? Math.max(0, 1 - (flipSession.progress - 0.68) / 0.32)
            : 1
          : flipSession.progress < 0.22
            ? flipSession.progress / 0.22
            : 1;
      leafStyle = {
        inset: 0,
        transformOrigin: "left center",
        transform: `translateZ(2px) rotateY(${deg}deg)`,
        opacity,
        transitionDuration: isSettling ? `${flipSession.durationMs}ms` : "0ms",
      };
    }
  }

  return (
    <div className="space-y-4">
      {/* Hardcover Botanical Journal Container */}
      <div className="dreampsi-book-cover relative rounded-[22px] p-2.5 sm:p-3.5">
        {/* Stacked page thickness edges (Desktop) */}
        <div
          aria-hidden="true"
          className="dreampsi-book-stack-left pointer-events-none absolute bottom-3.5 left-1 top-3.5 hidden w-2 rounded-l-md md:block"
        />
        <div
          aria-hidden="true"
          className="dreampsi-book-stack-right pointer-events-none absolute bottom-3.5 right-1 top-3.5 hidden w-2 rounded-r-md md:block"
        />

        {/* Ribbon Bookmark at Spine Top */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-0 z-30 hidden -translate-x-1/2 md:block"
        >
          <div className="flex h-6 w-5 items-end justify-center rounded-b-sm bg-[var(--accent-warm)]/90 pb-1 shadow-sm">
            <span className="h-1 w-1 rounded-full bg-[var(--canvas)]/75" />
          </div>
        </div>

        {/* 3D Perspective Stage */}
        <div
          ref={stageRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={finishPointerDrag}
          onPointerCancel={finishPointerDrag}
          className={`dreampsi-book-stage relative select-none md:px-1.5 ${
            total > 1
              ? isDragging
                ? "cursor-grabbing"
                : "cursor-grab"
              : ""
          }`}
          style={{ touchAction: "pan-y" }}
        >
          {/* DESKTOP 2-PAGE SPREAD (>= md) */}
          <div className="dreampsi-book-spread hidden overflow-hidden rounded-xl ring-1 ring-[var(--hairline)] md:grid md:grid-cols-2">
            {/* Underlay Left Page */}
            <div className="relative border-r border-[var(--hairline)]/80">
              <StudyLeftPage
                reference={desktopLeftRef}
                pageIndex={desktopLeftIdx}
                totalCount={total}
                canGoPrev={desktopLeftIdx > 0}
                selectedTag={selectedTag}
                onSelectTag={onSelectTag}
                onPrev={() => triggerFlip("prev")}
              />
              {flipSession?.isDesktop && (
                <div
                  aria-hidden="true"
                  className={`pointer-events-none absolute inset-0 bg-gradient-to-l from-black/35 via-black/10 to-transparent ${
                    isSettling ? "dreampsi-book-cast-shadow--settling" : ""
                  }`}
                  style={
                    isSettling
                      ? ({
                          "--flip-duration": `${flipSession.durationMs}ms`,
                        } as React.CSSProperties)
                      : {
                          opacity:
                            flipSession.direction === "next"
                              ? Math.max(0, (flipSession.progress - 0.45) * 0.5)
                              : Math.max(0, 0.34 * midPeak),
                        }
                  }
                />
              )}
            </div>

            {/* Underlay Right Page */}
            <div className="relative">
              <StudyRightPage
                reference={desktopRightRef}
                pageIndex={desktopRightIdx}
                canGoNext={desktopRightIdx < total - 1}
                onOpenDetail={onOpenDetail}
                onNext={() => triggerFlip("next")}
              />
              {flipSession?.isDesktop && (
                <div
                  aria-hidden="true"
                  className={`pointer-events-none absolute inset-0 bg-gradient-to-r from-black/35 via-black/10 to-transparent ${
                    isSettling ? "dreampsi-book-cast-shadow--settling" : ""
                  }`}
                  style={
                    isSettling
                      ? ({
                          "--flip-duration": `${flipSession.durationMs}ms`,
                        } as React.CSSProperties)
                      : {
                          opacity:
                            flipSession.direction === "next"
                              ? Math.max(0, 0.34 * midPeak)
                              : Math.max(0, (flipSession.progress - 0.45) * 0.5),
                        }
                  }
                />
              )}
            </div>

            {/* Center Spine Seam */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute bottom-0 left-1/2 top-0 z-10 w-px -translate-x-1/2 bg-[var(--hairline)]"
            />

            {/* Outer Left/Right Edge Click Zones */}
            {safeIndex > 0 && (
              <button
                type="button"
                onClick={() => triggerFlip("prev")}
                aria-label="Klik tepi kiri untuk ke halaman sebelumnya"
                className="group absolute bottom-12 left-0 top-0 z-10 hidden w-5 items-center justify-center opacity-0 transition-opacity hover:opacity-100 md:flex"
              >
                <span className="h-14 w-1 rounded-full bg-[var(--accent-warm)]/45" />
              </button>
            )}
            {safeIndex < total - 1 && (
              <button
                type="button"
                onClick={() => triggerFlip("next")}
                aria-label="Klik tepi kanan untuk ke halaman berikutnya"
                className="group absolute bottom-12 right-0 top-0 z-10 hidden w-5 items-center justify-center opacity-0 transition-opacity hover:opacity-100 md:flex"
              >
                <span className="h-14 w-1 rounded-full bg-[var(--accent-warm)]/45" />
              </button>
            )}

            {/* Desktop 3D Turning Leaf Overlay */}
            {flipSession?.isDesktop && (
              <div
                key={`${flipSession.fromIndex}-${flipSession.toIndex}`}
                aria-hidden="true"
                className={`dreampsi-book-flip-leaf ${
                  isSettling ? "dreampsi-book-flip-leaf--settling" : ""
                }`}
                style={leafStyle}
              >
                {/* Front Face */}
                <div className="dreampsi-book-face">
                  {flipSession.direction === "next" ? (
                    <StudyRightPage
                      reference={references[flipSession.fromIndex]}
                      pageIndex={flipSession.fromIndex}
                      canGoNext={flipSession.fromIndex < total - 1}
                      interactive={false}
                    />
                  ) : (
                    <StudyLeftPage
                      reference={references[flipSession.fromIndex]}
                      pageIndex={flipSession.fromIndex}
                      totalCount={total}
                      canGoPrev={flipSession.fromIndex > 0}
                      interactive={false}
                    />
                  )}
                  <div
                    className="pointer-events-none absolute inset-0"
                    style={{
                      background:
                        flipSession.direction === "next"
                          ? "linear-gradient(to left, rgba(0,0,0,0.12) 0%, var(--book-fold-highlight) 14%, transparent 38%)"
                          : "linear-gradient(to right, rgba(0,0,0,0.12) 0%, var(--book-fold-highlight) 14%, transparent 38%)",
                      opacity: isSettling ? 0.85 : 0.4 + 0.6 * midPeak,
                    }}
                  />
                </div>

                {/* Back Face */}
                <div className="dreampsi-book-face dreampsi-book-face--back">
                  {flipSession.direction === "next" ? (
                    <StudyLeftPage
                      reference={references[flipSession.toIndex]}
                      pageIndex={flipSession.toIndex}
                      totalCount={total}
                      canGoPrev={flipSession.toIndex > 0}
                      interactive={false}
                    />
                  ) : (
                    <StudyRightPage
                      reference={references[flipSession.toIndex]}
                      pageIndex={flipSession.toIndex}
                      canGoNext={flipSession.toIndex < total - 1}
                      interactive={false}
                    />
                  )}
                  <div
                    className="pointer-events-none absolute inset-0"
                    style={{
                      background:
                        flipSession.direction === "next"
                          ? "linear-gradient(to right, rgba(0,0,0,0.12) 0%, var(--book-fold-highlight) 14%, transparent 38%)"
                          : "linear-gradient(to left, rgba(0,0,0,0.12) 0%, var(--book-fold-highlight) 14%, transparent 38%)",
                      opacity: isSettling ? 0.85 : 0.4 + 0.6 * midPeak,
                    }}
                  />
                </div>
              </div>
            )}
          </div>

          {/* MOBILE SINGLE FULL PAGE (< md) */}
          <div className="dreampsi-book-spread relative overflow-hidden rounded-xl ring-1 ring-[var(--hairline)] md:hidden">
            <MobileSinglePage
              reference={mobileBaseRef}
              pageIndex={mobileBaseIndex}
              totalCount={total}
              canGoNext={mobileBaseIndex < total - 1}
              selectedTag={selectedTag}
              onSelectTag={onSelectTag}
              onOpenDetail={onOpenDetail}
              onNext={() => triggerFlip("next")}
            />

            {flipSession && !flipSession.isDesktop && (
              <div
                key={`${flipSession.fromIndex}-${flipSession.toIndex}`}
                aria-hidden="true"
                className={`dreampsi-book-flip-leaf ${
                  isSettling ? "dreampsi-book-flip-leaf--settling" : ""
                }`}
                style={leafStyle}
              >
                <div className="dreampsi-book-face">
                  <MobileSinglePage
                    reference={
                      flipSession.direction === "next"
                        ? references[flipSession.fromIndex]
                        : references[flipSession.toIndex]
                    }
                    pageIndex={
                      flipSession.direction === "next"
                        ? flipSession.fromIndex
                        : flipSession.toIndex
                    }
                    totalCount={total}
                    canGoNext={false}
                    interactive={false}
                  />
                </div>
                <div
                  className="dreampsi-book-face dreampsi-book-face--back dreampsi-book-page"
                  aria-hidden="true"
                />
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Book Navigation Footer Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-1">
        <button
          type="button"
          onClick={() => triggerFlip("prev")}
          disabled={!canGoPrev}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-[var(--surface-raised)] px-4 py-2 text-xs font-medium text-[var(--ink)] ring-1 ring-inset ring-[var(--hairline)] transition-opacity hover:opacity-85 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <ChevronLeft className="h-4 w-4" strokeWidth={1.6} />
          <span>Sebelumnya</span>
        </button>

        <div className="flex flex-col items-center gap-1">
          <div className="flex items-center gap-2.5">
            <span
              aria-live="polite"
              className="tabular-nums text-xs font-medium text-[var(--ink)]"
            >
              Halaman {displayIndex + 1} dari {total}
            </span>
            {total > 1 && (
              <label className="sr-only" htmlFor="science-page-jump">
                Pilih halaman pustaka
              </label>
            )}
            {total > 1 && (
              <select
                id="science-page-jump"
                value={displayIndex}
                onChange={(e) => jumpToPage(Number(e.target.value))}
                aria-label="Lompat ke halaman rujukan"
                className="tabular-nums max-w-[170px] truncate rounded-full bg-[var(--surface)] px-3 py-1.5 text-[11px] text-[var(--ink-secondary)] ring-1 ring-inset ring-[var(--hairline)]"
              >
                {references.map((item, idx) => (
                  <option key={item.id} value={idx}>
                    {idx + 1}. {item.citation_key}
                  </option>
                ))}
              </select>
            )}
          </div>
          <p className="hidden text-[11px] text-[var(--ink-muted)] sm:block">
            Geser halaman, klik sudut kertas, atau tekan panah ← → ·{" "}
            <span className="text-[var(--ink-secondary)]">
              {references[displayIndex]?.citation_key ?? activeRef.citation_key}
            </span>
          </p>
        </div>

        <button
          type="button"
          onClick={() => triggerFlip("next")}
          disabled={!canGoNext}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-[var(--surface-raised)] px-4 py-2 text-xs font-medium text-[var(--ink)] ring-1 ring-inset ring-[var(--hairline)] transition-opacity hover:opacity-85 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <span>Berikutnya</span>
          <ChevronRight className="h-4 w-4" strokeWidth={1.6} />
        </button>
      </div>
    </div>
  );
}
