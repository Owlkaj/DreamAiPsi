"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { Check, Plus, Trash2, X } from "lucide-react";
import {
  addOffloadItem,
  deleteOffloadItem,
  updateOffloadItem,
} from "@/lib/api";
import type { OffloadItem, VerifiedReference } from "@/types/dreampsi";
import { useAtmosphere } from "./AtmosphereProvider";
import {
  BotanicalCornerFlourish,
  BotanicalDivider,
  BotanicalTurnMark,
} from "./BotanicalOrnaments";
import { BotanicalScrollGlyph, WaxSealGlyph } from "./DreamPsiGlyphs";

interface OffloadContentProps {
  items: OffloadItem[];
  onItemsChange: (next: OffloadItem[]) => void;
  onOpenCitation: (ref: VerifiedReference) => void;
  onCloseButton?: () => void;
  compactBanner?: boolean;
}

export function OffloadPanelContent({
  items,
  onItemsChange,
  onOpenCitation,
  onCloseButton,
  compactBanner = false,
}: OffloadContentProps) {
  const { resolvedAtmosphere } = useAtmosphere();
  const [newText, setNewText] = useState("");
  const [adding, setAdding] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [lastCitation, setLastCitation] = useState<VerifiedReference | null>(
    null
  );
  const [freshItemIds, setFreshItemIds] = useState<Set<string>>(
    () => new Set()
  );
  const [sealStampKey, setSealStampKey] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const citationFromItems =
    lastCitation || items.find((item) => item.citation)?.citation || null;

  const bannerSrc =
    resolvedAtmosphere === "day"
      ? "/art/rak-besok-day.jpg"
      : "/art/rak-besok-night.jpg";

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = newText.trim();
    if (!trimmed || adding) return;

    setAdding(true);
    setError(null);
    try {
      const created = await addOffloadItem(trimmed);
      setFreshItemIds((prev) => {
        const next = new Set(prev);
        next.add(created.id);
        return next;
      });
      if (created.citation) {
        setLastCitation(created.citation);
      }
      onItemsChange([created, ...items]);
      setNewText("");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Gagal menambahkan catatan untuk besok."
      );
    } finally {
      setAdding(false);
    }
  }

  async function handleToggle(item: OffloadItem) {
    if (busyId) return;
    setBusyId(item.id);
    setError(null);
    try {
      const updated = await updateOffloadItem(item.id, { done: !item.done });
      if (!item.done && updated.done) {
        setSealStampKey((k) => k + 1);
      }
      onItemsChange(
        items.map((existing) =>
          existing.id === item.id ? { ...existing, ...updated } : existing
        )
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal memperbarui status item."
      );
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(itemId: string) {
    if (busyId) return;
    setBusyId(itemId);
    setError(null);
    try {
      await deleteOffloadItem(itemId);
      onItemsChange(items.filter((existing) => existing.id !== itemId));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menghapus item.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="flex h-full flex-col overflow-hidden">
      {/* Panoramic Storybook Art Banner */}
      <div
        className={`relative w-full shrink-0 overflow-hidden ${
          compactBanner ? "h-24" : "h-32 sm:h-36"
        }`}
      >
        <Image
          src={bannerSrc}
          alt="Ilustrasi suasana tenang Rak Besok"
          fill
          unoptimized
          sizes="448px"
          className="object-cover object-center transition-opacity duration-500"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(180deg, transparent 15%, var(--surface-raised) 100%)",
          }}
        />
        <BotanicalCornerFlourish
          position="top-left"
          className="absolute left-2.5 top-2.5 h-6 w-6 text-[var(--accent-warm)]"
        />
        {onCloseButton && (
          <button
            type="button"
            onClick={onCloseButton}
            aria-label="Tutup rak besok"
            className="absolute right-3 top-3 flex h-11 w-11 items-center justify-center rounded-full bg-[var(--surface-raised)]/90 text-[var(--ink)] ring-1 ring-inset ring-[var(--hairline)] backdrop-blur-xs transition-colors hover:bg-[var(--surface)]"
          >
            <X className="h-5 w-5" strokeWidth={1.5} />
          </button>
        )}
      </div>

      <div className="px-5 pb-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="relative inline-flex items-center justify-center">
              {sealStampKey > 0 && (
                <span
                  key={`ring-${sealStampKey}`}
                  aria-hidden="true"
                  className="dreampsi-wax-stamp-ring pointer-events-none absolute -inset-1 rounded-full ring-1 ring-[var(--accent-warm)]"
                />
              )}
              <WaxSealGlyph
                key={sealStampKey > 0 ? `seal-${sealStampKey}` : "seal-idle"}
                className={`h-4 w-4 text-[var(--accent-warm)] ${
                  sealStampKey > 0 ? "dreampsi-wax-stamp" : ""
                }`}
              />
            </span>
            <h2 className="font-display text-xl font-normal text-[var(--ink)]">
              Taruh di Rak Besok
            </h2>
          </div>
          {items.length > 0 && (
            <span className="tabular-nums text-[11px] text-[var(--ink-muted)]">
              {items.length} catatan
            </span>
          )}
        </div>
        <p className="mt-1 text-xs leading-relaxed text-[var(--ink-secondary)]">
          Parkir 1–3 langkah kecil untuk besok agar otak merasa aman untuk
          istirahat.
        </p>
        <BotanicalDivider atmosphere={resolvedAtmosphere} className="mt-3" />
      </div>

      <div className="relative flex-1 overflow-y-auto px-5 pb-5">
        {citationFromItems && (
          <button
            type="button"
            onClick={() => onOpenCitation(citationFromItems)}
            className={`dreampsi-scroll-trigger ${
              lastCitation ? "dreampsi-citation-shimmer" : ""
            } -mx-1 mb-3 inline-flex min-h-[36px] items-center gap-1.5 px-1 text-xs font-medium text-[var(--accent-calm)] underline decoration-[var(--hairline)] underline-offset-4 hover:opacity-80`}
          >
            <BotanicalScrollGlyph className="h-3.5 w-3.5" />
            <span>Mengapa ini membantu · {citationFromItems.citation_key}</span>
          </button>
        )}

        {/* Stationery Input Strip */}
        <form
          onSubmit={handleAdd}
          className="relative flex gap-2 rounded-xl bg-[var(--surface)]/85 p-1.5 ring-1 ring-inset ring-[var(--hairline)] focus-within:ring-[color-mix(in_srgb,var(--accent-warm)_45%,transparent)]"
        >
          <input
            type="text"
            value={newText}
            onChange={(e) => setNewText(e.target.value)}
            disabled={adding}
            placeholder="Titip satu hal buat besok..."
            aria-label="Titip satu hal buat besok"
            className="min-w-0 flex-1 bg-transparent px-2.5 py-2 text-xs text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:outline-none disabled:opacity-50"
          />
          <button
            type="submit"
            disabled={adding || !newText.trim()}
            className="inline-flex min-h-[38px] shrink-0 items-center gap-1 rounded-lg bg-[var(--accent-warm)] px-3 py-1.5 text-xs font-medium text-[var(--ink-on-accent)] transition-opacity hover:opacity-90 disabled:opacity-40"
          >
            <Plus className="h-3.5 w-3.5" strokeWidth={1.5} />
            Taruh
          </button>
        </form>

        {items.length >= 3 && (
          <p className="mt-2 text-[11px] leading-relaxed text-[var(--accent-calm)]">
            Cukup 1–3 langkah paling ringan agar pikiran tetap tenang (Scullin et
            al., 2018).
          </p>
        )}

        {error && (
          <p className="mt-2.5 text-xs text-[var(--crisis)]" role="alert">
            {error}
          </p>
        )}

        <div className="mt-4">
          {items.length === 0 ? (
            <div className="relative rounded-xl bg-[var(--surface)]/55 px-4 py-5 text-center">
              <BotanicalCornerFlourish
                position="top-left"
                className="absolute left-1.5 top-1.5 h-5 w-5 text-[var(--ink-muted)]"
              />
              <BotanicalCornerFlourish
                position="bottom-right"
                className="absolute bottom-1.5 right-1.5 h-5 w-5 text-[var(--ink-muted)]"
              />
              <p className="text-xs leading-relaxed text-[var(--ink-muted)]">
                Rak besok masih kosong. Kalau tak ada yang mengganjal, berarti
                kepalamu siap beristirahat.
              </p>
            </div>
          ) : (
            <ul className="space-y-2">
              {items.map((item) => {
                const isFresh = freshItemIds.has(item.id);
                return (
                  <li
                    key={item.id}
                    className={`${
                      isFresh ? "dreampsi-paper-slip-in" : ""
                    } relative flex items-center gap-1.5 rounded-xl px-3 py-2 transition-colors ${
                      item.done
                        ? "bg-[var(--surface)]/55"
                        : "bg-[var(--surface)]/85"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => handleToggle(item)}
                      disabled={busyId === item.id}
                      aria-label={
                        item.done
                          ? `Tandai belum selesai: ${item.text}`
                          : `Tandai selesai: ${item.text}`
                      }
                      className="flex h-11 w-11 -my-1.5 -ml-1.5 shrink-0 items-center justify-center rounded-xl transition-colors hover:bg-[var(--surface-raised)]/60"
                    >
                      <span
                        className={`flex h-5 w-5 items-center justify-center rounded-full border transition-colors ${
                          item.done
                            ? "border-[var(--accent-calm)] bg-[var(--accent-calm)] text-[var(--ink-on-accent)]"
                            : "border-[var(--ink-muted)] bg-transparent hover:border-[var(--accent-calm)]"
                        }`}
                      >
                        {item.done && (
                          <Check
                            className="dreampsi-check-enter h-3 w-3"
                            strokeWidth={2.2}
                          />
                        )}
                      </span>
                    </button>

                    <div className="min-w-0 flex-1 py-0.5">
                      <span
                        data-done={item.done ? "true" : "false"}
                        className={`dreampsi-offload-text text-xs leading-relaxed ${
                          item.done
                            ? "text-[var(--ink-muted)]"
                            : "text-[var(--ink)]"
                        }`}
                      >
                        {item.text}
                      </span>
                      {item.done && (
                        <span className="dreampsi-offload-done-note mt-1 inline-flex items-center gap-1 text-[10px] text-[var(--accent-calm)]">
                          <BotanicalTurnMark
                            atmosphere={resolvedAtmosphere}
                            animateEnter
                          />
                          <span>Sudah aman ditandai</span>
                        </span>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => handleDelete(item.id)}
                      disabled={busyId === item.id}
                      aria-label={`Hapus item: ${item.text}`}
                      className="flex h-11 w-11 -my-1.5 -mr-1.5 shrink-0 items-center justify-center rounded-xl text-[var(--ink-muted)] transition-colors hover:bg-[var(--surface-raised)] hover:text-[var(--crisis)] disabled:opacity-40"
                    >
                      <Trash2 className="h-4 w-4" strokeWidth={1.5} />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}

interface OffloadSheetProps {
  open: boolean;
  onClose: () => void;
  items: OffloadItem[];
  onItemsChange: (next: OffloadItem[]) => void;
  onOpenCitation: (ref: VerifiedReference) => void;
}

export function OffloadSheet({
  open,
  onClose,
  items,
  onItemsChange,
  onOpenCitation,
}: OffloadSheetProps) {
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
      className="dreampsi-backdrop-enter fixed inset-0 z-50 flex items-end justify-center bg-black/55 backdrop-blur-xs md:items-stretch md:justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Taruh di Rak Besok"
      onClick={onClose}
    >
      <div
        className="dreampsi-sheet-enter flex max-h-[88dvh] w-full max-w-lg flex-col rounded-t-3xl border-t border-[var(--hairline)] bg-[var(--surface-raised)] md:h-full md:max-h-none md:max-w-md md:rounded-none md:border-l md:border-t-0"
        style={{ boxShadow: "var(--shadow-overlay)" }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          aria-hidden="true"
          className="mx-auto mt-2.5 h-1 w-10 shrink-0 rounded-full bg-[var(--chip-border)] md:hidden"
        />
        <OffloadPanelContent
          items={items}
          onItemsChange={onItemsChange}
          onOpenCitation={onOpenCitation}
          onCloseButton={onClose}
        />
      </div>
    </div>
  );
}
