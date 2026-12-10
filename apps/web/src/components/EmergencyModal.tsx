"use client";

import { useEffect } from "react";
import { ExternalLink, Phone, X } from "lucide-react";
import { OFFICIAL_EMERGENCY_HOTLINES } from "@/lib/constants";
import { SanctuaryShieldGlyph } from "./DreamPsiGlyphs";

interface EmergencyModalProps {
  open: boolean;
  onClose: () => void;
}

export function EmergencyModal({ open, onClose }: EmergencyModalProps) {
  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="dreampsi-backdrop-enter fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="emergency-modal-title"
      onClick={onClose}
    >
      <div
        className="dreampsi-modal-enter max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-2xl border p-6 sm:p-7"
        style={{
          backgroundColor: "var(--crisis-bg)",
          borderColor: "color-mix(in srgb, var(--crisis) 42%, transparent)",
          boxShadow: "var(--shadow-overlay)",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-2.5 text-[var(--crisis)]">
            <SanctuaryShieldGlyph className="h-5 w-5 shrink-0" />
            <h2
              id="emergency-modal-title"
              className="font-display text-xl font-normal text-[var(--ink)]"
            >
              {OFFICIAL_EMERGENCY_HOTLINES.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal bantuan darurat"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--surface)]/80 text-[var(--ink-secondary)] transition-colors hover:bg-[var(--surface)] hover:text-[var(--ink)]"
          >
            <X className="h-5 w-5" strokeWidth={1.5} />
          </button>
        </div>

        <p className="mt-3 text-sm leading-relaxed text-[var(--ink-secondary)]">
          {OFFICIAL_EMERGENCY_HOTLINES.message}
        </p>

        <div className="mt-5 divide-y divide-[var(--hairline)] border-y border-[var(--hairline)]">
          {OFFICIAL_EMERGENCY_HOTLINES.hotlines.map((hotline, index) => (
            <div key={hotline.name} className="py-4">
              <div className="flex flex-wrap items-center justify-between gap-2.5">
                <h3 className="text-sm font-medium text-[var(--ink)]">
                  {hotline.name}
                </h3>
                {hotline.phone && (
                  <a
                    href={`tel:${hotline.phone.replace(/[^\d+]/g, "")}`}
                    className={`tabular-nums inline-flex min-h-[44px] items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition-opacity hover:opacity-90 ${
                      index === 0
                        ? "bg-[var(--crisis-cta)] text-[var(--crisis-cta-ink)]"
                        : "bg-[var(--surface)] text-[var(--accent-warm)] ring-1 ring-inset ring-[var(--hairline)]"
                    }`}
                  >
                    <Phone className="h-3.5 w-3.5" strokeWidth={1.6} />
                    Telepon {hotline.phone}
                  </a>
                )}
              </div>
              {hotline.note && (
                <p className="mt-1.5 text-xs leading-relaxed text-[var(--ink-secondary)]">
                  {hotline.note}
                </p>
              )}
              {hotline.url && (
                <a
                  href={hotline.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-2 inline-flex min-h-[44px] items-center gap-1.5 text-xs font-medium text-[var(--accent-calm)] underline decoration-[var(--hairline)] underline-offset-4 hover:opacity-85"
                >
                  Buka Layanan Healing 119 ({hotline.url})
                  <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.5} />
                </a>
              )}
            </div>
          ))}
        </div>

        <p className="mt-4 text-xs leading-relaxed text-[var(--ink-secondary)]">
          Jika memungkinkan sekarang, tarik napas pelan dan beri tahu satu orang
          tepercaya di sekitarmu (keluarga, sahabat, atau petugas medis) bahwa
          kamu sedang butuh ditemani.
        </p>

        <div className="mt-5 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] rounded-full bg-[var(--surface)] px-5 py-2 text-xs font-medium text-[var(--ink)] ring-1 ring-inset ring-[var(--hairline)] transition-opacity hover:opacity-85"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
}
