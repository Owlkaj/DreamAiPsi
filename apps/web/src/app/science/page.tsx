"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { RefreshCw, Search, X } from "lucide-react";
import { ApiError, listReferences, searchReferences } from "@/lib/api";
import {
  FEATURED_TOPIC_ORDER,
  formatTopicTagLabel,
} from "@/lib/constants";
import type { VerifiedReference } from "@/types/dreampsi";
import { BackendOfflineCard } from "@/components/BackendOfflineCard";
import { BotanicalScrollGlyph } from "@/components/DreamPsiGlyphs";
import { useDreamPsi } from "@/components/DreamPsiProvider";
import { ScienceBookReader } from "@/components/ScienceBookReader";

export default function ScienceLibraryPage() {
  const { openCitation, refreshHealth } = useDreamPsi();

  const [catalog, setCatalog] = useState<VerifiedReference[]>([]);
  const [searchResults, setSearchResults] = useState<
    VerifiedReference[] | null
  >(null);
  const [activeQuery, setActiveQuery] = useState("");
  const [queryInput, setQueryInput] = useState("");
  const [selectedTag, setSelectedTag] = useState<string>("all");

  const [loadingCatalog, setLoadingCatalog] = useState(true);
  const [searching, setSearching] = useState(false);
  const [offlineError, setOfflineError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadCatalog = useCallback(async () => {
    setLoadingCatalog(true);
    setOfflineError(null);
    setError(null);
    try {
      const refs = await listReferences();
      setCatalog(refs);
    } catch (err) {
      if (err instanceof ApiError && err.isNetworkError) {
        setOfflineError(err.message);
      } else if (err instanceof Error) {
        setError(err.message);
      }
    } finally {
      setLoadingCatalog(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function init() {
      try {
        const refs = await listReferences();
        if (!cancelled) {
          setCatalog(refs);
          setOfflineError(null);
          setError(null);
        }
      } catch (err) {
        if (!cancelled) {
          if (err instanceof ApiError && err.isNetworkError) {
            setOfflineError(err.message);
          } else if (err instanceof Error) {
            setError(err.message);
          }
        }
      } finally {
        if (!cancelled) setLoadingCatalog(false);
      }
    }
    void init();
    return () => {
      cancelled = true;
    };
  }, []);

  async function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    const q = queryInput.trim();
    if (!q) {
      setSearchResults(null);
      setActiveQuery("");
      setSelectedTag("all");
      return;
    }

    setSearching(true);
    setError(null);
    setSelectedTag("all");
    try {
      const results = await searchReferences(q);
      setSearchResults(results);
      setActiveQuery(q);
    } catch (err) {
      if (err instanceof ApiError && err.isNetworkError) {
        setOfflineError(err.message);
      } else if (err instanceof Error) {
        setError(err.message);
      }
    } finally {
      setSearching(false);
    }
  }

  function handleClearSearch() {
    setQueryInput("");
    setActiveQuery("");
    setSearchResults(null);
    setSelectedTag("all");
  }

  function handleSelectTag(tag: string) {
    if (tag === "all") {
      setSelectedTag("all");
      return;
    }
    setSelectedTag((prev) => (prev === tag ? "all" : tag));
  }

  const displayedList = searchResults ?? catalog;

  const availableTags = useMemo(() => {
    const counts = new Map<string, number>();
    for (const ref of displayedList) {
      for (const tag of ref.technique_tags || []) {
        counts.set(tag, (counts.get(tag) ?? 0) + 1);
      }
    }
    const orderRank = new Map<string, number>(
      FEATURED_TOPIC_ORDER.map((tag, idx) => [tag, idx])
    );

    const sorted = Array.from(counts.keys()).sort((a, b) => {
      const ra = orderRank.get(a);
      const rb = orderRank.get(b);
      if (ra !== undefined && rb !== undefined) return ra - rb;
      if (ra !== undefined) return -1;
      if (rb !== undefined) return 1;
      return (counts.get(b) ?? 0) - (counts.get(a) ?? 0);
    });

    const uniqueByLabel: string[] = [];
    const seenLabels = new Set<string>();
    for (const tag of sorted) {
      const label = formatTopicTagLabel(tag);
      if (!seenLabels.has(label)) {
        seenLabels.add(label);
        uniqueByLabel.push(tag);
      }
      if (uniqueByLabel.length >= 10) break;
    }
    return uniqueByLabel;
  }, [displayedList]);

  const filteredList = useMemo(() => {
    if (selectedTag === "all") return displayedList;
    return displayedList.filter((ref) =>
      (ref.technique_tags || []).includes(selectedTag)
    );
  }, [displayedList, selectedTag]);

  if (loadingCatalog) {
    return (
      <div className="mx-auto max-w-[1200px] space-y-5 py-4">
        <div className="h-12 w-2/3 animate-pulse rounded-2xl bg-[var(--surface)]" />
        <div className="h-28 animate-pulse rounded-2xl bg-[var(--surface)]" />
        <div className="h-[460px] animate-pulse rounded-2xl bg-[var(--surface)]" />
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
            void loadCatalog();
          }}
        />
      </div>
    );
  }

  const bookFilterKey = `${activeQuery}::${selectedTag}::${filteredList.length}`;

  return (
    <div className="mx-auto max-w-[1200px] space-y-6">
      <header className="flex flex-wrap items-baseline justify-between gap-3 border-b border-[var(--hairline)] pb-5">
        <div>
          <h1 className="font-display text-3xl font-normal text-[var(--ink)] sm:text-4xl">
            Pustaka Ilmiah Terverifikasi
          </h1>
          <p className="mt-1.5 max-w-[70ch] text-sm leading-relaxed text-[var(--ink-secondary)]">
            Seluruh rujukan psikologi dan tidur di bawah ini berasal dari
            katalog kurasi terverifikasi atau pencarian langsung ke NCBI PubMed,
            tanpa sitasi karangan AI.
          </p>
        </div>
        <span className="tabular-nums inline-flex items-center gap-1.5 text-xs font-medium text-[var(--accent-calm)]">
          <BotanicalScrollGlyph className="h-3.5 w-3.5" />
          <span>{catalog.length} rujukan terkurasi</span>
        </span>
      </header>

      {/* Top Bookmark-Ribbon Search & Topic Index Bar */}
      <section
        aria-label="Indeks pencarian dan topik pustaka"
        className="space-y-4 rounded-2xl bg-[var(--surface)]/78 p-4 ring-1 ring-inset ring-[var(--hairline)] backdrop-blur-xs sm:p-5"
      >
        <form
          onSubmit={handleSearch}
          className="flex flex-col gap-3 sm:flex-row sm:items-center"
        >
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-muted)]"
              strokeWidth={1.5}
            />
            <input
              type="text"
              value={queryInput}
              onChange={(e) => setQueryInput(e.target.value)}
              aria-label="Cari studi ilmiah di katalog dan PubMed"
              placeholder="Cari studi di katalog & PubMed (mis. insomnia, cognitive, worry)..."
              className="min-h-[44px] w-full rounded-xl border border-[var(--hairline)] bg-[var(--surface-raised)] py-2.5 pl-10 pr-11 text-sm text-[var(--ink)] placeholder:text-[var(--ink-muted)]"
            />
            {queryInput && (
              <button
                type="button"
                onClick={handleClearSearch}
                aria-label="Bersihkan pencarian"
                className="absolute right-1.5 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-[var(--ink-muted)] hover:text-[var(--ink)]"
              >
                <X className="h-4 w-4" strokeWidth={1.5} />
              </button>
            )}
          </div>
          <button
            type="submit"
            disabled={searching}
            className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-full bg-[var(--accent-calm)] px-5 py-2.5 text-xs font-medium text-[var(--ink-on-accent)] transition-opacity hover:opacity-90 disabled:opacity-50"
          >
            {searching ? (
              <RefreshCw
                className="h-3.5 w-3.5 animate-spin"
                strokeWidth={1.5}
              />
            ) : (
              <Search className="h-3.5 w-3.5" strokeWidth={1.5} />
            )}
            <span>
              {searching ? "Mencari di PubMed..." : "Cari PubMed & Katalog"}
            </span>
          </button>
        </form>

        {activeQuery && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--hairline)] pt-3 text-xs text-[var(--ink-secondary)]">
            <p className="tabular-nums">
              Menampilkan {filteredList.length} halaman untuk{" "}
              <strong className="font-medium text-[var(--ink)]">
                &ldquo;{activeQuery}&rdquo;
              </strong>
            </p>
            <button
              type="button"
              onClick={handleClearSearch}
              className="font-medium text-[var(--accent-warm)] underline underline-offset-4"
            >
              Tampilkan seluruh katalog
            </button>
          </div>
        )}

        {availableTags.length > 0 && (
          <div className="relative border-t border-[var(--hairline)] pt-3">
            <div
              role="group"
              aria-label="Filter topik pustaka"
              className="flex flex-nowrap items-center gap-2 overflow-x-auto pb-1 pr-8 md:flex-wrap md:overflow-visible md:pb-0 md:pr-0"
            >
              <span className="shrink-0 text-[11px] font-medium text-[var(--ink-muted)]">
                Pembatas topik:
              </span>
              <button
                type="button"
                aria-pressed={selectedTag === "all"}
                onClick={() => handleSelectTag("all")}
                className={`min-h-[38px] shrink-0 rounded-full px-3.5 py-1.5 text-xs transition-colors ${
                  selectedTag === "all"
                    ? "bg-[var(--accent-calm)] font-medium text-[var(--ink-on-accent)]"
                    : "bg-[var(--surface-raised)]/85 text-[var(--ink-secondary)] ring-1 ring-inset ring-[var(--hairline)] hover:text-[var(--ink)]"
                }`}
              >
                Semua topik
              </button>
              {availableTags.map((tag) => {
                const isSelected = selectedTag === tag;
                return (
                  <button
                    key={tag}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => handleSelectTag(tag)}
                    className={`min-h-[38px] shrink-0 rounded-full px-3.5 py-1.5 text-xs transition-colors ${
                      isSelected
                        ? "bg-[var(--accent-calm)] font-medium text-[var(--ink-on-accent)]"
                        : "bg-[var(--surface-raised)]/85 text-[var(--ink-secondary)] ring-1 ring-inset ring-[var(--hairline)] hover:text-[var(--ink)]"
                    }`}
                  >
                    {formatTopicTagLabel(tag)}
                  </button>
                );
              })}
            </div>
            {/* Subtle right-edge scroll fade cue on mobile */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute bottom-1 right-0 top-3 w-8 bg-gradient-to-l from-[var(--surface)] to-transparent md:hidden"
            />
          </div>
        )}
      </section>

      {error && (
        <p className="text-xs text-[var(--crisis)]" role="alert">
          {error}
        </p>
      )}

      {/* Interactive 3D Flip Book Reader */}
      <ScienceBookReader
        key={bookFilterKey}
        references={filteredList}
        activeQuery={activeQuery}
        selectedTag={selectedTag}
        onSelectTag={handleSelectTag}
        onOpenDetail={openCitation}
        onResetFilters={handleClearSearch}
      />
    </div>
  );
}
