"use client";

import { RefreshCw, WifiOff } from "lucide-react";
import { API_BASE_URL } from "@/lib/api";

interface BackendOfflineCardProps {
  message?: string | null;
  onRetry?: () => void;
  retrying?: boolean;
}

export function BackendOfflineCard({
  message,
  onRetry,
  retrying = false,
}: BackendOfflineCardProps) {
  return (
    <div className="mx-auto max-w-xl rounded-2xl border border-[var(--hairline)] bg-[var(--surface-raised)]/90 p-6 sm:p-8">
      <div className="flex items-start gap-2.5 text-[var(--accent-warm)]">
        <WifiOff className="mt-1.5 h-4.5 w-4.5 shrink-0" strokeWidth={1.5} />
        <h2 className="font-display text-xl font-normal text-[var(--ink)]">
          Server lokal DreamPsi belum terhubung
        </h2>
      </div>

      <p className="mt-2.5 text-sm leading-relaxed text-[var(--ink-secondary)]">
        {message ||
          `Aplikasi web belum bisa menjangkau backend FastAPI di ${API_BASE_URL}. Pastikan server lokal sedang berjalan.`}
      </p>

      <p className="mt-2 text-xs text-[var(--ink-muted)]">
        Layanan bantuan darurat (Bantuan 119) di navigasi atas tetap dapat dibuka
        kapan saja tanpa koneksi server.
      </p>

      {onRetry && (
        <div className="mt-5">
          <button
            type="button"
            onClick={onRetry}
            disabled={retrying}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[var(--surface)] px-4 py-2 text-xs font-medium text-[var(--ink)] ring-1 ring-inset ring-[var(--hairline)] transition-opacity hover:opacity-85 disabled:opacity-50"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${retrying ? "animate-spin" : ""}`}
              strokeWidth={1.5}
            />
            {retrying ? "Menghubungkan..." : "Coba hubungkan ulang"}
          </button>
        </div>
      )}
    </div>
  );
}
