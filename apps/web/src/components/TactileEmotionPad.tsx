"use client";

import { useEffect, useState } from "react";
import { Check, Plus, Trash2, X } from "lucide-react";
import { submitQuickCheckin } from "@/lib/api";
import { SLEEP_READINESS_LABELS } from "@/lib/constants";
import { formatDisplayProse } from "@/lib/format";
import type { QuickCheckinResponse, VerifiedReference } from "@/types/dreampsi";
import { useAtmosphere } from "./AtmosphereProvider";
import {
  BotanicalCornerFlourish,
  BotanicalDivider,
  QuadrantEmblem,
  type EmotionQuadrantId,
} from "./BotanicalOrnaments";
import { CrisisCard } from "./CrisisCard";
import { BotanicalScrollGlyph } from "./DreamPsiGlyphs";

interface TactileEmotionPadProps {
  open: boolean;
  initialQuadrantId?: EmotionQuadrantId | null;
  onClose: () => void;
  onCompleted: (res: QuickCheckinResponse) => void;
  onOpenCitation: (ref: VerifiedReference) => void;
}

interface EmotionWord {
  label: string;
  mood: number;
  arousal: number;
}

interface QuadrantSpec {
  id: EmotionQuadrantId;
  title: string;
  subtitle: string;
  radiusClass: string;
  accentVar: string;
  washSecondaryVar: string;
  baseMood: number;
  baseArousal: number;
  words: EmotionWord[];
}

const QUADRANTS: QuadrantSpec[] = [
  {
    id: "full_restless",
    title: "Penuh & Gelisah",
    subtitle: "Energi tinggi, terasa sesak atau ramai",
    radiusClass: "rounded-[20px_10px_22px_12px]",
    accentVar: "var(--accent-warm)",
    washSecondaryVar: "var(--crisis)",
    baseMood: 2,
    baseArousal: 4,
    words: [
      { label: "Kewalahan", mood: 1, arousal: 5 },
      { label: "Sumpek", mood: 2, arousal: 4 },
      { label: "Gelisah", mood: 2, arousal: 5 },
      { label: "Pikiran ramai", mood: 2, arousal: 4 },
      { label: "Tegang", mood: 2, arousal: 5 },
    ],
  },
  {
    id: "relieved_warm",
    title: "Lega & Hangat",
    subtitle: "Energi cukup hangat, terasa nyaman",
    radiusClass: "rounded-[14px_26px_16px_24px]",
    accentVar: "var(--accent-warm)",
    washSecondaryVar: "var(--accent-calm)",
    baseMood: 4,
    baseArousal: 3,
    words: [
      { label: "Bersyukur", mood: 5, arousal: 3 },
      { label: "Lega", mood: 4, arousal: 2 },
      { label: "Cukup puas", mood: 4, arousal: 3 },
      { label: "Hangat", mood: 5, arousal: 2 },
      { label: "Bersemangat pelan", mood: 4, arousal: 4 },
    ],
  },
  {
    id: "tired_heavy",
    title: "Lelah & Berat",
    subtitle: "Energi rendah, terasa suram atau kosong",
    radiusClass: "rounded-[12px_22px_28px_14px]",
    accentVar: "var(--accent-dusk)",
    washSecondaryVar: "var(--ink-muted)",
    baseMood: 2,
    baseArousal: 2,
    words: [
      { label: "Hampa", mood: 1, arousal: 2 },
      { label: "Murung", mood: 1, arousal: 2 },
      { label: "Kuras tenaga", mood: 2, arousal: 1 },
      { label: "Sepi", mood: 2, arousal: 2 },
      { label: "Letih sekali", mood: 2, arousal: 1 },
    ],
  },
  {
    id: "tired_calm",
    title: "Lelah & Tenang",
    subtitle: "Energi mereda, siap beristirahat",
    radiusClass: "rounded-[26px_18px_24px_20px]",
    accentVar: "var(--accent-calm)",
    washSecondaryVar: "var(--accent-warm)",
    baseMood: 4,
    baseArousal: 1,
    words: [
      { label: "Mengantuk", mood: 4, arousal: 1 },
      { label: "Damai", mood: 5, arousal: 1 },
      { label: "Rileks", mood: 4, arousal: 1 },
      { label: "Cukup tenang", mood: 4, arousal: 2 },
      { label: "Siap rehat", mood: 5, arousal: 1 },
    ],
  },
];

export function TactileEmotionPad({
  open,
  initialQuadrantId = null,
  onClose,
  onCompleted,
  onOpenCitation,
}: TactileEmotionPadProps) {
  const { resolvedAtmosphere } = useAtmosphere();
  const [selectedQuadrantId, setSelectedQuadrantId] =
    useState<EmotionQuadrantId | null>(initialQuadrantId);
  const [selectedWords, setSelectedWords] = useState<EmotionWord[]>([]);
  const [sleepReadiness, setSleepReadiness] = useState(3);
  const [goodThing, setGoodThing] = useState("");
  const [offloadDraft, setOffloadDraft] = useState("");
  const [tomorrowOffload, setTomorrowOffload] = useState<string[]>([]);
  const [note, setNote] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<QuickCheckinResponse | null>(null);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [open, onClose]);

  if (!open) return null;

  const selectedQuadrant =
    QUADRANTS.find((q) => q.id === selectedQuadrantId) ?? null;

  function handleSelectQuadrant(quadrant: QuadrantSpec) {
    setSelectedQuadrantId(quadrant.id);
    setSelectedWords([]);
    setError(null);
  }

  function handleToggleWord(word: EmotionWord) {
    setSelectedWords((prev) => {
      const exists = prev.some((w) => w.label === word.label);
      if (exists) return prev.filter((w) => w.label !== word.label);
      if (prev.length >= 2) return [prev[1], word];
      return [...prev, word];
    });
  }

  function handleAddOffloadDraft() {
    const trimmed = offloadDraft.trim();
    if (!trimmed) return;
    setTomorrowOffload((prev) => [...prev, trimmed].slice(0, 3));
    setOffloadDraft("");
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedQuadrant || submitting) return;

    const moodVal =
      selectedWords.length > 0
        ? Math.round(
            selectedWords.reduce((sum, w) => sum + w.mood, 0) /
              selectedWords.length
          )
        : selectedQuadrant.baseMood;

    const arousalVal =
      selectedWords.length > 0
        ? Math.round(
            selectedWords.reduce((sum, w) => sum + w.arousal, 0) /
              selectedWords.length
          )
        : selectedQuadrant.baseArousal;

    const pendingOffloads = offloadDraft.trim()
      ? [...tomorrowOffload, offloadDraft.trim()].slice(0, 3)
      : tomorrowOffload;

    const emotionTagPrefix =
      selectedWords.length > 0
        ? `${selectedQuadrant.title} (${selectedWords.map((w) => w.label).join(", ")})`
        : selectedQuadrant.title;

    const combinedNote = note.trim()
      ? `${emotionTagPrefix}: ${note.trim()}`
      : emotionTagPrefix;

    setSubmitting(true);
    setError(null);
    try {
      const response = await submitQuickCheckin({
        mood_valence: Math.max(1, Math.min(5, moodVal)),
        arousal_level: Math.max(1, Math.min(5, arousalVal)),
        sleep_readiness: sleepReadiness,
        good_thing: goodThing.trim() || undefined,
        tomorrow_offload:
          pendingOffloads.length > 0 ? pendingOffloads : undefined,
        note: combinedNote,
      });
      setResult(response);
      onCompleted(response);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Gagal menyimpan catatan emosi. Coba sebentar lagi ya."
      );
    } finally {
      setSubmitting(false);
    }
  }

  function handleResetAndClose() {
    setResult(null);
    setError(null);
    onClose();
  }

  return (
    <div
      className="dreampsi-backdrop-enter fixed inset-0 z-50 flex items-end justify-center overflow-y-auto bg-black/55 backdrop-blur-xs md:items-center md:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="emotion-pad-title"
      onClick={handleResetAndClose}
    >
      <div
        className="dreampsi-modal-enter relative max-h-[90dvh] w-full max-w-xl overflow-y-auto rounded-t-3xl bg-[var(--surface-raised)] p-3 md:my-4 md:rounded-2xl"
        style={{ boxShadow: "var(--shadow-overlay)" }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          aria-hidden="true"
          className="mx-auto mb-2 mt-1 h-1 w-10 rounded-full bg-[var(--chip-border)] md:hidden"
        />
        <div className="relative rounded-xl p-4 ring-1 ring-inset ring-[var(--hairline)] sm:p-6">
          <BotanicalCornerFlourish
            position="top-left"
            className="absolute left-2 top-2 text-[var(--accent-warm)]"
          />
          <BotanicalCornerFlourish
            position="bottom-right"
            className="absolute bottom-2 right-2 text-[var(--accent-calm)]"
          />

          <div className="relative z-10 flex items-start justify-between gap-4">
            <div>
              <h2
                id="emotion-pad-title"
                className="font-display text-2xl font-normal text-[var(--ink)]"
              >
                Rasakan emosimu saat ini
              </h2>
              <p className="mt-1 text-xs text-[var(--ink-secondary)]">
                Sentuh ruang yang paling menggambarkan energi dan rasanya
                sekarang.
              </p>
            </div>
            <button
              type="button"
              onClick={handleResetAndClose}
              aria-label="Tutup kompas emosi"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--surface)]/80 text-[var(--ink)] ring-1 ring-inset ring-[var(--hairline)] transition-colors hover:bg-[var(--surface)]"
            >
              <X className="h-5 w-5" strokeWidth={1.5} />
            </button>
          </div>

          <BotanicalDivider
            atmosphere={resolvedAtmosphere}
            className="mt-4 mb-5"
          />

          {result ? (
            <div className="relative z-10 space-y-5">
              <div className="border-b border-[var(--hairline)] pb-4">
                <div className="flex items-center gap-2 text-xs font-medium text-[var(--accent-calm)]">
                  <Check className="h-4 w-4" strokeWidth={1.5} />
                  <span>Tersimpan untuk hari ini</span>
                </div>
                <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-[var(--ink)]">
                  {formatDisplayProse(result.closing_note)}
                </p>
              </div>

              {result.risk_level === 2 && result.crisis_card && (
                <CrisisCard card={result.crisis_card} />
              )}

              {result.citations && result.citations.length > 0 && (
                <div className="flex flex-wrap gap-3">
                  {result.citations.map((ref) => (
                    <button
                      key={ref.id}
                      type="button"
                      onClick={() => onOpenCitation(ref)}
                      className="dreampsi-scroll-trigger dreampsi-citation-shimmer -mx-1 inline-flex min-h-[36px] items-center gap-1.5 px-1 text-xs font-medium text-[var(--accent-calm)] underline decoration-[var(--hairline)] underline-offset-4 hover:opacity-80"
                    >
                      <BotanicalScrollGlyph className="h-3.5 w-3.5" />
                      <span>Mengapa ini membantu · {ref.citation_key}</span>
                    </button>
                  ))}
                </div>
              )}

              <div className="flex justify-end pt-1">
                <button
                  type="button"
                  onClick={handleResetAndClose}
                  className="min-h-[44px] rounded-full bg-[var(--accent-calm)] px-5 py-2 text-xs font-medium text-[var(--ink-on-accent)] transition-opacity hover:opacity-90"
                >
                  Kembali ke Ruang Refleksi
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="relative z-10 space-y-6">
              {/* 4 Organic Tactile Quadrants with Botanical Emblems & Watercolor Washes */}
              <div className="grid grid-cols-2 gap-3.5">
                {QUADRANTS.map((q) => {
                  const isSelected = selectedQuadrantId === q.id;
                  const topTint = isSelected
                    ? `color-mix(in srgb, ${q.accentVar} 28%, var(--surface))`
                    : `color-mix(in srgb, ${q.accentVar} 14%, var(--surface))`;
                  const bottomTint = isSelected
                    ? `color-mix(in srgb, ${q.washSecondaryVar} 18%, var(--surface))`
                    : `color-mix(in srgb, ${q.washSecondaryVar} 8%, var(--surface))`;

                  return (
                    <button
                      key={q.id}
                      type="button"
                      data-selected={isSelected ? "true" : undefined}
                      onClick={() => handleSelectQuadrant(q)}
                      aria-pressed={isSelected}
                      className={`dreampsi-quadrant-trigger group relative overflow-hidden ${q.radiusClass} p-4 text-left transition-all duration-200`}
                      style={{
                        backgroundImage: `linear-gradient(145deg, ${topTint} 0%, ${bottomTint} 100%)`,
                        boxShadow: isSelected
                          ? `inset 0 0 0 1.5px ${q.accentVar}`
                          : "inset 0 0 0 1px var(--hairline)",
                      }}
                    >
                      <BotanicalCornerFlourish
                        position="top-right"
                        className={`absolute right-1.5 top-1.5 h-5 w-5 transition-opacity duration-200 ${
                          isSelected
                            ? "opacity-75"
                            : "opacity-0 group-hover:opacity-50 group-focus-visible:opacity-50"
                        }`}
                      />
                      <div
                        className="mb-2.5"
                        style={{ color: q.accentVar }}
                      >
                        <QuadrantEmblem id={q.id} />
                      </div>
                      <p className="font-display text-base font-normal text-[var(--ink)]">
                        {q.title}
                      </p>
                      <p
                        className={`mt-1 text-xs leading-snug ${
                          isSelected
                            ? "text-[var(--ink)]"
                            : "text-[var(--ink-secondary)]"
                        }`}
                      >
                        {q.subtitle}
                      </p>
                    </button>
                  );
                })}
              </div>

              {selectedQuadrant && (
                <div className="space-y-5 border-t border-[var(--hairline)] pt-5">
                  <div>
                    <p className="text-xs font-medium text-[var(--ink)]">
                      Kata yang paling dekat (opsional, pilih hingga 2)
                    </p>
                    <div className="mt-2.5 flex flex-wrap gap-2">
                      {selectedQuadrant.words.map((word) => {
                        const active = selectedWords.some(
                          (w) => w.label === word.label
                        );
                        return (
                          <button
                            key={word.label}
                            type="button"
                            onClick={() => handleToggleWord(word)}
                            aria-pressed={active}
                            className={`min-h-[40px] rounded-full border px-3.5 py-1.5 text-xs transition-colors ${
                              active
                                ? "border-[var(--accent-warm)] bg-[var(--accent-warm)] font-medium text-[var(--ink-on-accent)]"
                                : "border-[var(--chip-border)] bg-[var(--surface)] text-[var(--ink-secondary)] hover:text-[var(--ink)]"
                            }`}
                          >
                            {word.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <label
                        htmlFor="pad-sleep-slider"
                        className="font-medium text-[var(--ink)]"
                      >
                        Seberapa siap istirahat?
                      </label>
                      <span className="tabular-nums text-[var(--accent-calm)]">
                        {SLEEP_READINESS_LABELS[sleepReadiness]}
                      </span>
                    </div>
                    <input
                      id="pad-sleep-slider"
                      type="range"
                      min={1}
                      max={5}
                      step={1}
                      value={sleepReadiness}
                      onChange={(e) =>
                        setSleepReadiness(Number(e.target.value))
                      }
                      className="mt-2.5 h-2 w-full cursor-pointer appearance-none rounded-full bg-[var(--surface)] accent-[var(--accent-calm)]"
                    />
                    <div className="mt-1 flex justify-between text-[11px] text-[var(--ink-muted)]">
                      <span>Masih terjaga</span>
                      <span>Siap tidur</span>
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="pad-good-thing"
                      className="block text-xs font-medium text-[var(--ink)]"
                    >
                      1 Hal Baik Hari Ini (opsional)
                    </label>
                    <input
                      id="pad-good-thing"
                      type="text"
                      value={goodThing}
                      onChange={(e) => setGoodThing(e.target.value)}
                      placeholder="Sekecil apa pun yang patut dihargai hari ini..."
                      className="mt-1.5 w-full rounded-xl border border-[var(--hairline)] bg-[var(--surface)] px-3.5 py-2.5 text-sm text-[var(--ink)] placeholder:text-[var(--ink-muted)]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="pad-offload"
                      className="block text-xs font-medium text-[var(--ink)]"
                    >
                      Taruh di Rak Besok (opsional)
                    </label>
                    <div className="mt-1.5 flex gap-2">
                      <input
                        id="pad-offload"
                        type="text"
                        value={offloadDraft}
                        onChange={(e) => setOffloadDraft(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            handleAddOffloadDraft();
                          }
                        }}
                        placeholder="1 hal untuk besok biar nggak kebawa tidur..."
                        className="min-w-0 flex-1 rounded-xl border border-[var(--hairline)] bg-[var(--surface)] px-3.5 py-2 text-sm text-[var(--ink)] placeholder:text-[var(--ink-muted)]"
                      />
                      <button
                        type="button"
                        onClick={handleAddOffloadDraft}
                        className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-[var(--hairline)] bg-[var(--surface)] px-3.5 py-2 text-xs font-medium text-[var(--accent-warm)] transition-opacity hover:opacity-85"
                      >
                        <Plus className="h-3.5 w-3.5" strokeWidth={1.5} />
                        Tambah
                      </button>
                    </div>
                    {tomorrowOffload.length > 0 && (
                      <ul className="mt-2 divide-y divide-[var(--hairline)]">
                        {tomorrowOffload.map((item, idx) => (
                          <li
                            key={`${item}-${idx}`}
                            className="flex items-center justify-between gap-2 py-1 text-xs text-[var(--ink)]"
                          >
                            <span className="truncate">{item}</span>
                            <button
                              type="button"
                              onClick={() =>
                                setTomorrowOffload((prev) =>
                                  prev.filter((_, i) => i !== idx)
                                )
                              }
                              aria-label={`Hapus item: ${item}`}
                              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-[var(--ink-muted)] hover:bg-[var(--surface)] hover:text-[var(--crisis)]"
                            >
                              <Trash2 className="h-4 w-4" strokeWidth={1.5} />
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="pad-note"
                      className="block text-xs font-medium text-[var(--ink)]"
                    >
                      Catatan singkat (opsional)
                    </label>
                    <textarea
                      id="pad-note"
                      rows={2}
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      placeholder="Satu kalimat kalau ingin dititipkan..."
                      className="mt-1.5 w-full resize-none rounded-xl border border-[var(--hairline)] bg-[var(--surface)] px-3.5 py-2.5 text-sm text-[var(--ink)] placeholder:text-[var(--ink-muted)]"
                    />
                  </div>
                </div>
              )}

              {error && (
                <p className="text-xs text-[var(--crisis)]" role="alert">
                  {error}
                </p>
              )}

              <div className="flex items-center justify-end gap-3 pt-1">
                <button
                  type="button"
                  onClick={handleResetAndClose}
                  className="min-h-[44px] rounded-full px-4 py-2 text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink)]"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={!selectedQuadrant || submitting}
                  className="min-h-[44px] rounded-full bg-[var(--accent-calm)] px-5 py-2 text-xs font-medium text-[var(--ink-on-accent)] transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {submitting ? "Menyimpan..." : "Simpan Check-in"}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
