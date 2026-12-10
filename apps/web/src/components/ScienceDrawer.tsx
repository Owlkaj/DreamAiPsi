"use client";

import { useEffect } from "react";
import { ExternalLink, X } from "lucide-react";
import {
  formatTopicTagLabel,
  formatVerificationSourceLabel,
} from "@/lib/constants";
import type { VerifiedReference } from "@/types/dreampsi";
import { BotanicalScrollGlyph } from "./DreamPsiGlyphs";

interface ScienceDrawerProps {
  reference: VerifiedReference | null;
  onClose: () => void;
}

export function ScienceDrawer({ reference, onClose }: ScienceDrawerProps) {
  useEffect(() => {
    if (!reference) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [reference, onClose]);

  if (!reference) return null;

  return (
    <div
      className="dreampsi-backdrop-enter fixed inset-0 z-50 flex items-end justify-center bg-black/55 backdrop-blur-xs md:items-stretch md:justify-end"
      role="dialog"
      aria-modal="true"
      aria-labelledby="science-drawer-title"
      onClick={onClose}
    >
      <div
        className="dreampsi-sheet-enter flex max-h-[88dvh] w-full max-w-md flex-col rounded-t-3xl border-t border-[var(--hairline)] bg-[var(--surface-raised)] md:h-full md:max-h-none md:rounded-none md:border-l md:border-t-0"
        style={{ boxShadow: "var(--shadow-overlay)" }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          aria-hidden="true"
          className="mx-auto mt-2.5 h-1 w-10 shrink-0 rounded-full bg-[var(--chip-border)] md:hidden"
        />
        <div className="flex items-start justify-between gap-4 border-b border-[var(--hairline)] px-6 py-5">
          <div>
            <div className="flex items-center gap-2 text-xs font-medium text-[var(--accent-calm)]">
              <BotanicalScrollGlyph className="h-3.5 w-3.5" />
              <span>Rujukan Ilmiah Terverifikasi</span>
            </div>
            <h2
              id="science-drawer-title"
              className="font-display mt-1 text-xl font-normal text-[var(--ink)]"
            >
              {reference.citation_key}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup panel rujukan ilmiah"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--surface)] text-[var(--ink)] ring-1 ring-inset ring-[var(--hairline)] transition-opacity hover:opacity-85"
          >
            <X className="h-5 w-5" strokeWidth={1.5} />
          </button>
        </div>

        <div className="flex-1 space-y-6 overflow-y-auto px-6 py-6">
          <div>
            <p className="text-xs text-[var(--ink-muted)]">Judul publikasi</p>
            <h3 className="mt-1 text-sm font-medium leading-relaxed text-[var(--ink)]">
              {reference.title}
            </h3>
          </div>

          <div className="border-t border-[var(--hairline)] pt-5">
            <p className="text-xs font-medium text-[var(--accent-calm)]">
              Mengapa cara ini membantu?
            </p>
            <p className="mt-2 text-sm leading-relaxed text-[var(--ink)]">
              {reference.plain_summary_id}
            </p>
          </div>

          {reference.limitations_id && (
            <div className="border-t border-[var(--hairline)] pt-5">
              <p className="text-xs font-medium text-[var(--accent-warm)]">
                Batasan penelitian &amp; konteks
              </p>
              <p className="mt-2 text-xs leading-relaxed text-[var(--ink-secondary)]">
                {reference.limitations_id}
              </p>
            </div>
          )}

          <dl className="tabular-nums space-y-2.5 border-t border-[var(--hairline)] pt-5 text-xs">
            <div className="flex justify-between gap-4">
              <dt className="text-[var(--ink-muted)]">Penulis</dt>
              <dd className="text-right text-[var(--ink-secondary)]">
                {reference.authors}
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-[var(--ink-muted)]">Jurnal</dt>
              <dd className="text-right text-[var(--ink-secondary)]">
                {reference.journal} ({reference.year})
              </dd>
            </div>
            {reference.pmid && (
              <div className="flex justify-between gap-4">
                <dt className="text-[var(--ink-muted)]">PMID</dt>
                <dd className="text-[var(--ink)]">{reference.pmid}</dd>
              </div>
            )}
            {reference.doi && (
              <div className="flex justify-between gap-4">
                <dt className="text-[var(--ink-muted)]">DOI</dt>
                <dd className="text-[var(--ink)]">{reference.doi}</dd>
              </div>
            )}
            <div className="flex justify-between gap-4">
              <dt className="text-[var(--ink-muted)]">Sumber</dt>
              <dd className="text-right text-[var(--ink-secondary)]">
                {formatVerificationSourceLabel(reference.verification_source)}
              </dd>
            </div>
          </dl>

          {reference.technique_tags && reference.technique_tags.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pt-1">
              {reference.technique_tags.map((tag) => (
                <span
                  key={tag}
                  className="rounded-full bg-[var(--surface)] px-2.5 py-1 text-[11px] text-[var(--ink-secondary)] ring-1 ring-inset ring-[var(--hairline)]"
                >
                  {formatTopicTagLabel(tag)}
                </span>
              ))}
            </div>
          )}
        </div>

        <div className="border-t border-[var(--hairline)] px-6 py-4">
          {reference.canonical_url ? (
            <a
              href={reference.canonical_url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full bg-[var(--accent-calm)] px-5 py-2.5 text-xs font-medium text-[var(--ink-on-accent)] transition-opacity hover:opacity-90"
            >
              <span>Buka Publikasi Asli (PubMed / DOI)</span>
              <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.5} />
            </a>
          ) : (
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] w-full rounded-full bg-[var(--surface)] px-5 py-2.5 text-xs font-medium text-[var(--ink)]"
            >
              Tutup
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
