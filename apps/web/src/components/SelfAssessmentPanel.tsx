"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { submitAssessment } from "@/lib/api";
import {
  ASSESSMENT_SCORE_OPTIONS,
  GAD7_QUESTIONS,
  PHQ9_QUESTIONS,
} from "@/lib/constants";
import { formatIndonesianDate } from "@/lib/format";
import type {
  AssessmentInstrument,
  AssessmentRecord,
  VerifiedReference,
} from "@/types/dreampsi";
import { CrisisCard } from "./CrisisCard";
import { BotanicalScrollGlyph } from "./DreamPsiGlyphs";

interface SelfAssessmentPanelProps {
  recentAssessments: AssessmentRecord[];
  onSubmitted: (record: AssessmentRecord) => void;
  onOpenCitation: (ref: VerifiedReference) => void;
}

export function SelfAssessmentPanel({
  recentAssessments,
  onSubmitted,
  onOpenCitation,
}: SelfAssessmentPanelProps) {
  const [expanded, setExpanded] = useState(false);
  const [instrument, setInstrument] = useState<AssessmentInstrument>("PHQ9");
  const questions = instrument === "PHQ9" ? PHQ9_QUESTIONS : GAD7_QUESTIONS;

  const [phqScores, setPhqScores] = useState<(number | null)[]>(
    Array(9).fill(null)
  );
  const [gadScores, setGadScores] = useState<(number | null)[]>(
    Array(7).fill(null)
  );

  const scores = instrument === "PHQ9" ? phqScores : gadScores;
  const setScores = instrument === "PHQ9" ? setPhqScores : setGadScores;

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [latestResult, setLatestResult] = useState<AssessmentRecord | null>(
    null
  );

  const answeredCount = scores.filter((s) => s !== null).length;
  const allAnswered = answeredCount === questions.length;
  const mostRecent = latestResult ?? recentAssessments[0] ?? null;

  function handleSelectScore(idx: number, val: number) {
    setScores((prev) => prev.map((existing, i) => (i === idx ? val : existing)));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!allAnswered || submitting) return;
    setSubmitting(true);
    setError(null);
    try {
      const res = await submitAssessment({
        instrument,
        item_scores: scores.map((s) => s ?? 0),
      });
      setLatestResult(res);
      onSubmitted(res);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Gagal menyimpan refleksi mandiri."
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="rounded-2xl bg-[var(--surface)]/72 p-6 ring-1 ring-inset ring-[var(--hairline)] backdrop-blur-xs">
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        aria-expanded={expanded}
        aria-controls="self-assessment-body"
        className="flex min-h-[44px] w-full items-start justify-between gap-4 text-left"
      >
        <div>
          <h2 className="font-display text-2xl font-normal text-[var(--ink)]">
            Cermin Refleksi Mandiri (PHQ-9 &amp; GAD-7)
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-[var(--ink-secondary)]">
            Opsional — kuesioner tervalidasi sebagai cermin kondisi 2 minggu
            terakhir, bukan diagnosis medis atau pengganti psikolog. Pengaman
            butir 9 ke 119 selalu aktif.
          </p>
        </div>
        <ChevronDown
          className={`mt-1.5 h-5 w-5 shrink-0 text-[var(--ink-secondary)] transition-transform duration-200 ${
            expanded ? "rotate-180" : ""
          }`}
          strokeWidth={1.5}
        />
      </button>

      {expanded && (
        <div id="self-assessment-body" className="mt-6 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex rounded-full bg-[var(--canvas)]/60 p-1 ring-1 ring-inset ring-[var(--hairline)]">
              <button
                type="button"
                onClick={() => {
                  setInstrument("PHQ9");
                  setError(null);
                }}
                aria-pressed={instrument === "PHQ9"}
                className={`min-h-[36px] rounded-full px-4 py-1.5 text-xs font-medium transition-colors ${
                  instrument === "PHQ9"
                    ? "bg-[var(--surface-raised)] text-[var(--ink)]"
                    : "text-[var(--ink-secondary)] hover:text-[var(--ink)]"
                }`}
              >
                PHQ-9 · Suasana hati
              </button>
              <button
                type="button"
                onClick={() => {
                  setInstrument("GAD7");
                  setError(null);
                }}
                aria-pressed={instrument === "GAD7"}
                className={`min-h-[36px] rounded-full px-4 py-1.5 text-xs font-medium transition-colors ${
                  instrument === "GAD7"
                    ? "bg-[var(--surface-raised)] text-[var(--ink)]"
                    : "text-[var(--ink-secondary)] hover:text-[var(--ink)]"
                }`}
              >
                GAD-7 · Kecemasan
              </button>
            </div>

            <span className="tabular-nums text-xs text-[var(--accent-warm)]">
              {answeredCount}/{questions.length} terjawab
            </span>
          </div>

          {latestResult && (
            <div className="space-y-4 border-y border-[var(--hairline)] py-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-xs text-[var(--ink-secondary)]">
                    Hasil Cermin Refleksi ({latestResult.instrument})
                  </p>
                  <p className="tabular-nums font-display mt-1 text-xl text-[var(--ink)]">
                    Skor {latestResult.total_score} ·{" "}
                    <span className="capitalize text-[var(--accent-warm)]">
                      {latestResult.severity_band}
                    </span>
                  </p>
                </div>

                {latestResult.citation && (
                  <button
                    type="button"
                    onClick={() => onOpenCitation(latestResult.citation!)}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--accent-calm)] underline decoration-[var(--hairline)] underline-offset-4 hover:opacity-80"
                  >
                    <BotanicalScrollGlyph className="h-3.5 w-3.5" />
                    <span>
                      Mengapa ini membantu ·{" "}
                      {latestResult.citation.citation_key}
                    </span>
                  </button>
                )}
              </div>

              {latestResult.disclaimer && (
                <p className="text-xs leading-relaxed text-[var(--ink-secondary)]">
                  {latestResult.disclaimer}
                </p>
              )}

              {latestResult.item9_flagged && (
                <CrisisCard card={latestResult.crisis_card} />
              )}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <p className="text-xs text-[var(--ink-secondary)]">
              Dalam <strong>2 minggu terakhir</strong>, seberapa sering kamu
              merasa terganggu oleh hal-hal berikut?
            </p>

            <div className="divide-y divide-[var(--hairline)] border-t border-[var(--hairline)]">
              {questions.map((question, idx) => (
                <div key={`${instrument}-${idx}`} className="py-4">
                  <p className="text-sm leading-relaxed text-[var(--ink)]">
                    <span className="tabular-nums mr-1.5 text-[var(--ink-muted)]">
                      {idx + 1}.
                    </span>
                    {question}
                  </p>
                  <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {ASSESSMENT_SCORE_OPTIONS.map((opt) => {
                      const selected = scores[idx] === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => handleSelectScore(idx, opt.value)}
                          aria-pressed={selected}
                          className={`min-h-[40px] rounded-xl px-3 py-2 text-left text-xs transition-colors ${
                            selected
                              ? "bg-[var(--accent-calm)] font-medium text-[var(--ink-on-accent)]"
                              : "bg-[var(--surface-raised)]/80 text-[var(--ink-secondary)] ring-1 ring-inset ring-[var(--hairline)] hover:text-[var(--ink)]"
                          }`}
                        >
                          <span className="tabular-nums mr-1.5 opacity-75">
                            {opt.value}
                          </span>
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>

            {error && (
              <p className="text-xs text-[var(--crisis)]" role="alert">
                {error}
              </p>
            )}

            <div className="flex justify-end pt-2">
              <button
                type="submit"
                disabled={!allAnswered || submitting}
                className="min-h-[44px] rounded-full bg-[var(--accent-calm)] px-5 py-2.5 text-xs font-medium text-[var(--ink-on-accent)] transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
              >
                {submitting
                  ? "Menyimpan..."
                  : `Simpan & Lihat Refleksi ${instrument}`}
              </button>
            </div>
          </form>

          {recentAssessments.length > 0 && (
            <div className="border-t border-[var(--hairline)] pt-5">
              <h3 className="text-xs font-medium text-[var(--ink-secondary)]">
                Riwayat refleksi mandiri sebelumnya
              </h3>
              <ul className="mt-3 divide-y divide-[var(--hairline)]">
                {recentAssessments.map((item) => (
                  <li
                    key={item.id}
                    className="tabular-nums flex items-center justify-between gap-3 py-2.5 text-xs"
                  >
                    <div>
                      <span className="font-medium text-[var(--ink)]">
                        {item.instrument}
                      </span>
                      <span className="ml-2 capitalize text-[var(--accent-warm)]">
                        {item.severity_band}
                      </span>
                      <span className="ml-2 text-[var(--ink-muted)]">
                        {formatIndonesianDate(
                          item.administered_at || item.created_at
                        )}
                      </span>
                    </div>
                    <span className="text-[var(--ink-secondary)]">
                      Skor {item.total_score}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {/* Accordion Card Footer: Last Filled Metadata Integrated Cleanly */}
      <div className="tabular-nums mt-4 border-t border-[var(--hairline)] pt-3 text-xs text-[var(--ink-muted)]">
        {mostRecent ? (
          <span>
            Terakhir diisi:{" "}
            {formatIndonesianDate(
              mostRecent.administered_at || mostRecent.created_at
            )}{" "}
            · {mostRecent.instrument} ({mostRecent.severity_band}, skor{" "}
            {mostRecent.total_score})
          </span>
        ) : (
          <span>
            Terakhir diisi: belum ada riwayat · Kuesioner opsional tanpa tekanan
          </span>
        )}
      </div>
    </section>
  );
}
