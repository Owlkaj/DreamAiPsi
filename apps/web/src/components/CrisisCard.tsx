"use client";

import { ExternalLink, Phone } from "lucide-react";
import { OFFICIAL_EMERGENCY_HOTLINES } from "@/lib/constants";
import type { CrisisCard as CrisisCardType } from "@/types/dreampsi";
import { SanctuaryShieldGlyph } from "./DreamPsiGlyphs";

interface CrisisCardProps {
  card?: CrisisCardType | null;
}

export function CrisisCard({ card }: CrisisCardProps) {
  const data =
    card && card.hotlines && card.hotlines.length > 0
      ? card
      : OFFICIAL_EMERGENCY_HOTLINES;

  return (
    <div
      role="alert"
      className="rounded-2xl border p-5 sm:p-6"
      style={{
        backgroundColor: "var(--crisis-bg)",
        borderColor: "color-mix(in srgb, var(--crisis) 38%, transparent)",
      }}
    >
      <div className="flex items-center gap-2 text-[var(--crisis)]">
        <SanctuaryShieldGlyph className="h-4.5 w-4.5 shrink-0" />
        <span className="text-xs font-medium">Dukungan keselamatan segera</span>
      </div>

      <h3 className="font-display mt-2 text-lg font-normal text-[var(--ink)]">
        {data.title || OFFICIAL_EMERGENCY_HOTLINES.title}
      </h3>
      <p className="mt-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
        {data.message || OFFICIAL_EMERGENCY_HOTLINES.message}
      </p>

      <div className="mt-4 divide-y divide-[var(--hairline)] border-t border-[var(--hairline)]">
        {data.hotlines.map((hotline, index) => (
          <div
            key={`${hotline.name}-${hotline.phone ?? ""}`}
            className="flex flex-col gap-2.5 py-3.5 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="min-w-0">
              <p className="text-sm font-medium text-[var(--ink)]">
                {hotline.name}
              </p>
              {hotline.note && (
                <p className="mt-0.5 text-xs leading-relaxed text-[var(--ink-secondary)]">
                  {hotline.note}
                </p>
              )}
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-2">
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
                  {hotline.phone}
                </a>
              )}
              {hotline.url && (
                <a
                  href={hotline.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-[var(--surface)] px-4 py-2 text-xs font-medium text-[var(--accent-calm)] ring-1 ring-inset ring-[var(--hairline)] transition-opacity hover:opacity-85"
                >
                  Buka tautan
                  <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.5} />
                </a>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
