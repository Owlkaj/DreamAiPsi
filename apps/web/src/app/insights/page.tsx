"use client";

import { useCallback, useEffect, useState } from "react";
import { Download, RefreshCw } from "lucide-react";
import {
  ApiError,
  exportPrivacyData,
  generateWeeklyReview,
  getFormulation,
  getWeeklyInsights,
  listAssessments,
} from "@/lib/api";
import {
  downloadTextFile,
  formatDisplayProse,
  formatIndonesianDate,
} from "@/lib/format";
import type {
  AssessmentRecord,
  CaseFormulation,
  WeeklyInsightsResponse,
} from "@/types/dreampsi";
import { BackendOfflineCard } from "@/components/BackendOfflineCard";
import { ConstellationGlyph } from "@/components/DreamPsiGlyphs";
import { useDreamPsi } from "@/components/DreamPsiProvider";
import { FormulationEditor } from "@/components/FormulationEditor";
import { MoodSleepChart } from "@/components/MoodSleepChart";
import { SelfAssessmentPanel } from "@/components/SelfAssessmentPanel";

export default function InsightsPage() {
  const { openCitation, openEmergencyModal, refreshHealth } = useDreamPsi();

  const [insights, setInsights] = useState<WeeklyInsightsResponse | null>(null);
  const [formulation, setFormulation] = useState<CaseFormulation | null>(null);
  const [assessments, setAssessments] = useState<AssessmentRecord[]>([]);

  const [loading, setLoading] = useState(true);
  const [offlineError, setOfflineError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const [generatingReview, setGeneratingReview] = useState(false);
  const [exportingMd, setExportingMd] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setOfflineError(null);
    setActionError(null);
    try {
      const [weeklyData, formulationData, assessmentList] = await Promise.all([
        getWeeklyInsights(),
        getFormulation(),
        listAssessments().catch(() => [] as AssessmentRecord[]),
      ]);
      setInsights(weeklyData);
      setFormulation(formulationData);
      setAssessments(
        assessmentList.length > 0
          ? assessmentList
          : weeklyData.recent_assessments || []
      );
    } catch (err) {
      if (err instanceof ApiError && err.isNetworkError) {
        setOfflineError(err.message);
      } else if (err instanceof Error) {
        setActionError(err.message);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function init() {
      try {
        const [weeklyData, formulationData, assessmentList] = await Promise.all([
          getWeeklyInsights(),
          getFormulation(),
          listAssessments().catch(() => [] as AssessmentRecord[]),
        ]);
        if (!cancelled) {
          setInsights(weeklyData);
          setFormulation(formulationData);
          setAssessments(
            assessmentList.length > 0
              ? assessmentList
              : weeklyData.recent_assessments || []
          );
          setOfflineError(null);
          setActionError(null);
        }
      } catch (err) {
        if (!cancelled) {
          if (err instanceof ApiError && err.isNetworkError) {
            setOfflineError(err.message);
          } else if (err instanceof Error) {
            setActionError(err.message);
          }
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void init();
    return () => {
      cancelled = true;
    };
  }, []);

  async function handleGenerateReview() {
    if (generatingReview) return;
    setGeneratingReview(true);
    setActionError(null);
    try {
      const review = await generateWeeklyReview();
      setInsights((prev) =>
        prev
          ? { ...prev, latest_review: review }
          : {
              week_start: "",
              week_end: "",
              daily_points: [],
              latest_review: review,
              recent_assessments: assessments,
            }
      );
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : "Gagal membuat ringkasan refleksi mingguan."
      );
    } finally {
      setGeneratingReview(false);
    }
  }

  async function handleDownloadMarkdown() {
    if (exportingMd) return;
    setExportingMd(true);
    setActionError(null);
    try {
      const exported = await exportPrivacyData("markdown");
      downloadTextFile(exported.content, exported.filename, exported.mimeType);
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : "Gagal mengunduh ringkasan untuk psikolog."
      );
    } finally {
      setExportingMd(false);
    }
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-[1440px] space-y-6 py-4">
        <div className="h-12 w-2/3 animate-pulse rounded-2xl bg-[var(--surface)]" />
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
          <div className="h-72 animate-pulse rounded-2xl bg-[var(--surface)]" />
          <div className="h-72 animate-pulse rounded-2xl bg-[var(--surface)]" />
        </div>
      </div>
    );
  }

  if (offlineError) {
    return (
      <div className="py-10">
        <BackendOfflineCard
          message={offlineError}
          onRetry={() => {
            void refreshHealth();
            void loadData();
          }}
        />
      </div>
    );
  }

  const review = insights?.latest_review ?? null;

  return (
    <div className="mx-auto max-w-[1440px] space-y-8">
      {/* Page Title & Actions */}
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--hairline)] pb-6">
        <div>
          <h1 className="font-display text-3xl font-normal text-[var(--ink)] sm:text-4xl">
            Peta Pola &amp; Narasi Mingguan
          </h1>
          <p className="tabular-nums mt-1.5 text-xs text-[var(--ink-secondary)]">
            {insights?.week_start && insights?.week_end
              ? `Rentang ${formatIndonesianDate(insights.week_start)} – ${formatIndonesianDate(insights.week_end)} · `
              : ""}
            Refleksi tanpa skor kegagalan atau streak
          </p>
        </div>

        <button
          type="button"
          onClick={handleDownloadMarkdown}
          disabled={exportingMd}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[var(--surface-raised)] px-4 py-2 text-xs font-medium text-[var(--ink)] ring-1 ring-inset ring-[var(--hairline)] transition-opacity hover:opacity-85 disabled:opacity-50"
        >
          <Download className="h-3.5 w-3.5" strokeWidth={1.5} />
          <span>
            {exportingMd
              ? "Menyiapkan..."
              : "Unduh Ringkasan untuk Psikolog (.md)"}
          </span>
        </button>
      </header>

      {actionError && (
        <p className="text-xs text-[var(--crisis)]" role="alert">
          {actionError}
        </p>
      )}

      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] xl:gap-10">
        {/* Left Column: Weekly Narrative + Organic 7-Day Curve */}
        <div className="min-w-0 space-y-8">
          <section className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-sm font-medium text-[var(--ink-secondary)]">
                Cerita perjalanan tujuh hari terakhir
              </h2>
              <button
                type="button"
                onClick={handleGenerateReview}
                disabled={generatingReview}
                className="inline-flex min-h-[44px] min-w-[44px] items-center gap-1.5 rounded-full bg-[var(--accent-calm)] px-4 py-2 text-xs font-medium text-[var(--ink-on-accent)] transition-opacity hover:opacity-90 disabled:opacity-50"
              >
                {generatingReview ? (
                  <RefreshCw
                    className="h-3.5 w-3.5 animate-spin"
                    strokeWidth={1.5}
                  />
                ) : (
                  <ConstellationGlyph className="h-3.5 w-3.5" />
                )}
                <span>
                  {generatingReview
                    ? "Menyusun narasi..."
                    : review
                      ? "Perbarui Ringkasan"
                      : "Buat Ringkasan Mingguan"}
                </span>
              </button>
            </div>

            {review ? (
              <div className="space-y-6 rounded-2xl bg-[var(--surface-raised)]/85 p-6 ring-1 ring-inset ring-[var(--hairline)] sm:p-7">
                <p className="font-display text-xl leading-relaxed font-normal text-[var(--ink)] sm:text-2xl">
                  {formatDisplayProse(review.pattern_summary)}
                </p>

                <div className="grid gap-6 border-t border-[var(--hairline)] pt-5 sm:grid-cols-2">
                  <div>
                    <h3 className="text-xs font-medium text-[var(--accent-calm)]">
                      Tidur &amp; suasana hati
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-[var(--ink-secondary)]">
                      {formatDisplayProse(review.sleep_mood_insight)}
                    </p>
                  </div>
                  <div>
                    <h3 className="text-xs font-medium text-[var(--accent-warm)]">
                      Langkah ringan minggu depan
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-[var(--ink-secondary)]">
                      {formatDisplayProse(review.next_week_focus)}
                    </p>
                  </div>
                </div>

                {review.recommend_human_care && (
                  <div className="border-t border-[var(--hairline)] pt-4 text-xs leading-relaxed text-[var(--ink-secondary)]">
                    Catatan mingguan menunjukkan beban emosional yang cukup
                    menetap. Mengobrol langsung dengan psikolog profesional
                    manusia bisa memberi dukungan yang lebih utuh.{" "}
                    <button
                      type="button"
                      onClick={openEmergencyModal}
                      className="font-medium text-[var(--accent-warm)] underline underline-offset-4"
                    >
                      Lihat info layanan resmi
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <p className="border-y border-[var(--hairline)] py-6 text-sm leading-relaxed text-[var(--ink-muted)]">
                Belum ada ringkasan minggu ini. Tekan{" "}
                <strong className="font-medium text-[var(--ink)]">
                  Buat Ringkasan Mingguan
                </strong>{" "}
                kapan pun kamu ingin merangkum ritme tujuh hari terakhir.
              </p>
            )}
          </section>

          <section className="min-w-0 space-y-4 rounded-2xl bg-[var(--surface)]/72 p-6 ring-1 ring-inset ring-[var(--hairline)] backdrop-blur-xs">
            <div>
              <h2 className="font-display text-2xl font-normal text-[var(--ink)]">
                Ritme Suasana Hati &amp; Kesiapan Tidur
              </h2>
              <p className="mt-1 text-xs text-[var(--ink-secondary)]">
                Sentuh atau arahkan fokus pada titik hari mana saja untuk
                membaca catatan singkatnya.
              </p>
            </div>
            <MoodSleepChart points={insights?.daily_points || []} />
          </section>
        </div>

        {/* Right Column: Collaborative Case Formulation + Optional PHQ-9 & GAD-7 */}
        <div className="min-w-0 space-y-6">
          <FormulationEditor
            formulation={formulation}
            onUpdated={(next) => setFormulation(next)}
          />

          <SelfAssessmentPanel
            recentAssessments={assessments}
            onSubmitted={(record) => {
              setAssessments((prev) => [record, ...prev]);
            }}
            onOpenCitation={openCitation}
          />
        </div>
      </div>
    </div>
  );
}
