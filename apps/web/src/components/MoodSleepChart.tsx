"use client";

import { useState } from "react";
import { MOOD_SCALE_LABELS, SLEEP_READINESS_LABELS } from "@/lib/constants";
import { formatShortDay } from "@/lib/format";
import type { DailyTrendPoint } from "@/types/dreampsi";

interface MoodSleepChartProps {
  points: DailyTrendPoint[];
}

function buildSmoothPath(coords: { x: number; y: number }[]): string {
  if (coords.length === 0) return "";
  if (coords.length === 1) return `M ${coords[0].x} ${coords[0].y}`;

  let d = `M ${coords[0].x.toFixed(1)} ${coords[0].y.toFixed(1)}`;
  for (let i = 0; i < coords.length - 1; i++) {
    const p0 = coords[Math.max(0, i - 1)];
    const p1 = coords[i];
    const p2 = coords[i + 1];
    const p3 = coords[Math.min(coords.length - 1, i + 2)];

    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;

    d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }
  return d;
}

export function MoodSleepChart({ points }: MoodSleepChartProps) {
  const [selectedIndex, setSelectedIndex] = useState<number | null>(
    points.length > 0 ? points.length - 1 : null
  );

  if (points.length === 0) {
    return (
      <p className="border-y border-[var(--hairline)] py-6 text-sm leading-relaxed text-[var(--ink-muted)]">
        Belum ada catatan check-in 7 hari terakhir. Setelah kamu menaruh rasa
        emosi atau check-in harian, kurva suasana hati dan kesiapan istirahat
        akan mengalir di sini secara lembut tanpa angka penilai.
      </p>
    );
  }

  const width = 640;
  const height = 210;
  const padX = 36;
  const padTop = 22;
  const padBottom = 38;
  const chartW = width - padX * 2;
  const chartH = height - padTop - padBottom;

  const getX = (idx: number) => {
    if (points.length === 1) return padX + chartW / 2;
    return padX + (idx / (points.length - 1)) * chartW;
  };

  const getY = (val: number) => {
    const clamped = Math.max(1, Math.min(5, val));
    return padTop + ((5 - clamped) / 4) * chartH;
  };

  const moodCoords = points.map((p, i) => ({
    x: getX(i),
    y: getY(p.mood_valence),
  }));
  const sleepCoords = points.map((p, i) => ({
    x: getX(i),
    y: getY(p.sleep_readiness),
  }));

  const moodPath = buildSmoothPath(moodCoords);
  const sleepPath = buildSmoothPath(sleepCoords);

  const activePoint =
    selectedIndex !== null && points[selectedIndex]
      ? points[selectedIndex]
      : points[points.length - 1];

  return (
    <div className="min-w-0 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-5">
          <span className="inline-flex items-center gap-2 text-[var(--ink)]">
            <span className="h-2.5 w-2.5 rounded-full bg-[var(--accent-warm)]" />
            Suasana hati
          </span>
          <span className="inline-flex items-center gap-2 text-[var(--ink)]">
            <span className="h-2.5 w-2.5 rounded-full bg-[var(--accent-calm)]" />
            Kesiapan tidur
          </span>
        </div>

        {activePoint && (
          <p className="tabular-nums text-xs text-[var(--ink-secondary)]">
            <span className="font-medium text-[var(--ink)]">
              {formatShortDay(activePoint.date)}:
            </span>{" "}
            {MOOD_SCALE_LABELS[Math.round(activePoint.mood_valence)] ||
              `${activePoint.mood_valence}/5`}{" "}
            ·{" "}
            {SLEEP_READINESS_LABELS[Math.round(activePoint.sleep_readiness)] ||
              `${activePoint.sleep_readiness}/5`}
          </p>
        )}
      </div>

      <div className="w-full min-w-0 overflow-x-auto">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="h-auto w-full min-w-[420px]"
          role="img"
          aria-label="Kurva 7 hari suasana hati dan kesiapan tidur"
        >
          {[1, 3, 5].map((level) => {
            const y = getY(level);
            return (
              <g key={level}>
                <line
                  x1={padX}
                  y1={y}
                  x2={width - padX}
                  y2={y}
                  stroke="var(--hairline)"
                  strokeWidth="1"
                />
                <text
                  x={padX - 12}
                  y={y + 4}
                  textAnchor="end"
                  className="tabular-nums fill-[var(--ink-muted)] text-[11px]"
                >
                  {level}
                </text>
              </g>
            );
          })}

          {points.length > 1 && (
            <>
              <path
                d={sleepPath}
                fill="none"
                stroke="var(--accent-calm)"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
              <path
                d={moodPath}
                fill="none"
                stroke="var(--accent-warm)"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
            </>
          )}

          {points.map((pt, i) => {
            const cx = getX(i);
            const isSelected = selectedIndex === i;
            const moodLabel =
              MOOD_SCALE_LABELS[Math.round(pt.mood_valence)] ||
              `${pt.mood_valence}/5`;
            const sleepLabel =
              SLEEP_READINESS_LABELS[Math.round(pt.sleep_readiness)] ||
              `${pt.sleep_readiness}/5`;

            return (
              <g
                key={pt.date}
                role="button"
                tabIndex={0}
                aria-label={`${formatShortDay(pt.date)}: Suasana hati ${moodLabel}, kesiapan tidur ${sleepLabel}`}
                className="group cursor-pointer rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-calm)]"
                onClick={() => setSelectedIndex(i)}
                onMouseEnter={() => setSelectedIndex(i)}
                onFocus={() => setSelectedIndex(i)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setSelectedIndex(i);
                  }
                }}
              >
                <rect
                  x={cx - 20}
                  y={padTop}
                  width={40}
                  height={chartH + 22}
                  fill="transparent"
                />
                {isSelected && (
                  <line
                    x1={cx}
                    y1={padTop}
                    x2={cx}
                    y2={height - padBottom}
                    stroke="var(--hairline)"
                    strokeWidth="1.5"
                  />
                )}
                <circle
                  cx={cx}
                  cy={getY(pt.sleep_readiness)}
                  r={9}
                  fill="none"
                  stroke="var(--accent-calm)"
                  strokeWidth="1.5"
                  className="pointer-events-none opacity-0 transition-opacity group-focus-visible:opacity-100"
                />
                <circle
                  cx={cx}
                  cy={getY(pt.mood_valence)}
                  r={9}
                  fill="none"
                  stroke="var(--accent-warm)"
                  strokeWidth="1.5"
                  className="pointer-events-none opacity-0 transition-opacity group-focus-visible:opacity-100"
                />
                <circle
                  cx={cx}
                  cy={getY(pt.sleep_readiness)}
                  r={isSelected ? 5.5 : 4}
                  fill="var(--accent-calm)"
                  stroke="var(--canvas)"
                  strokeWidth="1.5"
                />
                <circle
                  cx={cx}
                  cy={getY(pt.mood_valence)}
                  r={isSelected ? 5.5 : 4}
                  fill="var(--accent-warm)"
                  stroke="var(--canvas)"
                  strokeWidth="1.5"
                />
                <text
                  x={cx}
                  y={height - 12}
                  textAnchor="middle"
                  className={`tabular-nums text-[11px] ${
                    isSelected
                      ? "fill-[var(--ink)] font-medium"
                      : "fill-[var(--ink-muted)]"
                  }`}
                >
                  {formatShortDay(pt.date)}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}
