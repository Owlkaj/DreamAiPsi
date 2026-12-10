"use client";

import { useState } from "react";
import { Check } from "lucide-react";
import { updateProfile } from "@/lib/api";
import { INDONESIAN_TIMEZONES } from "@/lib/constants";
import type { TonePreset, UserProfile } from "@/types/dreampsi";
import { SanctuaryShieldGlyph } from "./DreamPsiGlyphs";
import { DreamPsiLogo } from "./DreamPsiLogo";

interface OnboardingModalProps {
  profile: UserProfile;
  onComplete: (updated: UserProfile) => void;
  onOpenEmergency: () => void;
}

export function OnboardingModal({
  profile,
  onComplete,
  onOpenEmergency,
}: OnboardingModalProps) {
  const browserTz =
    typeof window !== "undefined"
      ? Intl.DateTimeFormat().resolvedOptions().timeZone
      : "Asia/Jakarta";

  const [displayName, setDisplayName] = useState(
    profile.display_name && profile.display_name !== "Sahabat"
      ? profile.display_name
      : ""
  );
  const [bedtimeTime, setBedtimeTime] = useState(
    profile.bedtime_checkin_time || "22:00"
  );
  const [timezone, setTimezone] = useState(
    profile.timezone || browserTz || "Asia/Jakarta"
  );
  const [tonePreset, setTonePreset] = useState<TonePreset>(
    profile.tone_preset || "hangat_santai"
  );
  const [acceptedBoundary, setAcceptedBoundary] = useState(false);
  const [acceptedPrivacy, setAcceptedPrivacy] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const canSubmit = acceptedBoundary && acceptedPrivacy && !submitting;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!canSubmit) return;
    setSubmitting(true);
    setError(null);
    try {
      const updated = await updateProfile({
        display_name: displayName.trim() || "Sahabat",
        bedtime_checkin_time: bedtimeTime || "22:00",
        timezone: timezone || "Asia/Jakarta",
        tone_preset: tonePreset,
        consent_accepted: true,
        consent_version: profile.consent_version || "1.0",
        consent_at: new Date().toISOString(),
      });
      onComplete(updated);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Gagal menyimpan persetujuan awal. Coba lagi sebentar ya."
      );
    } finally {
      setSubmitting(false);
    }
  }

  const timezoneOptions = INDONESIAN_TIMEZONES.some(
    (tz) => tz.value === timezone
  )
    ? INDONESIAN_TIMEZONES
    : [
        ...INDONESIAN_TIMEZONES,
        { value: timezone, label: `${timezone} (Terdeteksi)` },
      ];

  return (
    <div
      className="dreampsi-backdrop-enter fixed inset-0 z-40 overflow-y-auto bg-[var(--canvas)]/92 p-4 backdrop-blur-md sm:p-8"
      role="dialog"
      aria-modal="true"
      aria-labelledby="onboarding-title"
    >
      <div
        className="dreampsi-modal-enter mx-auto my-6 max-w-2xl rounded-2xl border border-[var(--hairline)] bg-[var(--surface-raised)] p-6 sm:p-9"
        style={{ boxShadow: "var(--shadow-overlay)" }}
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-3">
            <DreamPsiLogo
              variant="lockup-horizontal"
              markClassName="h-7 w-7"
              wordmarkClassName="text-xl"
            />
            <h1
              id="onboarding-title"
              className="font-display text-2xl font-normal text-[var(--ink)] sm:text-3xl"
            >
              Selamat datang di DreamPsi
            </h1>
            <p className="max-w-[65ch] text-sm leading-relaxed text-[var(--ink-secondary)]">
              Ruang refleksi berbasis ilmu psikologi untuk membantumu meletakkan
              isi pikiran sebelum tidur. Sebelum mulai, atur ritme malammu dan
              pahami batasan layanan ini.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenEmergency}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full px-3 text-xs font-medium text-[var(--crisis)] transition-colors hover:bg-[var(--crisis-bg)]"
          >
            <SanctuaryShieldGlyph className="h-4 w-4" />
            Bantuan 119
          </button>
        </div>

        <div className="mt-6 grid gap-6 border-y border-[var(--hairline)] py-5 sm:grid-cols-2">
          <div>
            <h2 className="text-xs font-medium text-[var(--accent-warm)]">
              Batasan non-klinis (UU No. 23/2022)
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-[var(--ink-secondary)]">
              DreamPsi adalah pendamping refleksi AI,{" "}
              <strong className="font-medium text-[var(--ink)]">
                bukan psikolog klinis berizin
              </strong>{" "}
              dan tidak memberi diagnosis gangguan jiwa, resep obat, atau
              penanganan krisis darurat.
            </p>
          </div>
          <div>
            <h2 className="text-xs font-medium text-[var(--accent-calm)]">
              Privasi data pribadi (UU PDP)
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-[var(--ink-secondary)]">
              Catatan perasaan dan refleksimu disimpan terenkripsi lokal sesuai
              UU No. 27/2022. Kamu bebas melihat, mengekspor, atau menghapusnya
              permanen kapan pun.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-6">
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label
                htmlFor="onb-name"
                className="block text-xs font-medium text-[var(--ink)]"
              >
                Nama panggilan (label dokumen ekspor)
              </label>
              <input
                id="onb-name"
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Mis. Raka (opsional)"
                className="mt-1.5 w-full rounded-xl border border-[var(--hairline)] bg-[var(--surface)] px-3.5 py-2.5 text-sm text-[var(--ink)] placeholder:text-[var(--ink-muted)]"
              />
            </div>
            <div>
              <label
                htmlFor="onb-time"
                className="block text-xs font-medium text-[var(--ink)]"
              >
                Jam check-in malam
              </label>
              <input
                id="onb-time"
                type="time"
                value={bedtimeTime}
                onChange={(e) => setBedtimeTime(e.target.value)}
                className="tabular-nums mt-1.5 w-full rounded-xl border border-[var(--hairline)] bg-[var(--surface)] px-3.5 py-2.5 text-sm text-[var(--ink)]"
              />
            </div>
            <div>
              <label
                htmlFor="onb-tz"
                className="block text-xs font-medium text-[var(--ink)]"
              >
                Zona waktu
              </label>
              <select
                id="onb-tz"
                value={timezone}
                onChange={(e) => setTimezone(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-[var(--hairline)] bg-[var(--surface)] px-3.5 py-2.5 text-sm text-[var(--ink)]"
              >
                {timezoneOptions.map((tz) => (
                  <option key={tz.value} value={tz.value}>
                    {tz.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <p className="text-xs font-medium text-[var(--ink)]">
              Gaya ngobrol yang paling nyaman buatmu (mode pendamping bisa
              diganti langsung di Layar Utama)
            </p>
            <div className="mt-2 grid gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setTonePreset("hangat_santai")}
                className={`rounded-xl p-4 text-left transition-colors ${
                  tonePreset === "hangat_santai"
                    ? "bg-[var(--surface)] ring-1 ring-[var(--accent-warm)]"
                    : "bg-[var(--surface)]/55 hover:bg-[var(--surface)]"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-[var(--ink)]">
                    Hangat &amp; Santai
                  </span>
                  {tonePreset === "hangat_santai" && (
                    <Check
                      className="h-4 w-4 text-[var(--accent-warm)]"
                      strokeWidth={1.5}
                    />
                  )}
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-[var(--ink-secondary)]">
                  &ldquo;Malam! Gimana kepala sama badanmu hari ini? Cerita
                  pelan-pelan aja kalau mau.&rdquo;
                </p>
              </button>

              <button
                type="button"
                onClick={() => setTonePreset("tenang_minimalis")}
                className={`rounded-xl p-4 text-left transition-colors ${
                  tonePreset === "tenang_minimalis"
                    ? "bg-[var(--surface)] ring-1 ring-[var(--accent-calm)]"
                    : "bg-[var(--surface)]/55 hover:bg-[var(--surface)]"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-[var(--ink)]">
                    Tenang &amp; Minimalis
                  </span>
                  {tonePreset === "tenang_minimalis" && (
                    <Check
                      className="h-4 w-4 text-[var(--accent-calm)]"
                      strokeWidth={1.5}
                    />
                  )}
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-[var(--ink-secondary)]">
                  &ldquo;Selamat malam. Ada satu hal yang ingin kamu letakkan
                  sebelum istirahat?&rdquo;
                </p>
              </button>
            </div>
          </div>

          <div className="space-y-3 border-t border-[var(--hairline)] pt-5">
            <label className="flex min-h-[44px] cursor-pointer items-start gap-3 py-1 text-xs leading-relaxed text-[var(--ink-secondary)]">
              <input
                type="checkbox"
                checked={acceptedBoundary}
                onChange={(e) => setAcceptedBoundary(e.target.checked)}
                className="mt-0.5 h-4 w-4 shrink-0 accent-[var(--accent-warm)]"
              />
              <span>
                Saya memahami bahwa{" "}
                <strong className="font-medium text-[var(--ink)]">
                  DreamPsi bukan psikolog klinis
                </strong>
                , tidak menggantikan konsultasi profesional atau layanan gawat
                darurat (Healing 119 ext. 8), dan tidak memberikan diagnosis
                medis (UU No. 23/2022).
              </span>
            </label>

            <label className="flex min-h-[44px] cursor-pointer items-start gap-3 py-1 text-xs leading-relaxed text-[var(--ink-secondary)]">
              <input
                type="checkbox"
                checked={acceptedPrivacy}
                onChange={(e) => setAcceptedPrivacy(e.target.checked)}
                className="mt-0.5 h-4 w-4 shrink-0 accent-[var(--accent-calm)]"
              />
              <span>
                Saya menyetujui pemrosesan catatan refleksi, check-in, dan
                ringkasan memori secara lokal sesuai UU PDP No. 27/2022. Saya
                dapat mengekspor atau menghapus seluruh data kapan pun di
                Pengaturan.
              </span>
            </label>
          </div>

          {error && (
            <p className="text-xs text-[var(--crisis)]" role="alert">
              {error}
            </p>
          )}

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={!canSubmit}
              className="min-h-[44px] rounded-full bg-[var(--accent-calm)] px-6 py-2.5 text-sm font-medium text-[var(--ink-on-accent)] transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {submitting ? "Menyimpan..." : "Mulai di Ruang DreamPsi"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
