"use client";

import { useId } from "react";

export type DreamPsiLogoVariant = "mark" | "lockup-horizontal" | "seal";

interface DreamPsiLogoProps {
  variant?: DreamPsiLogoVariant;
  className?: string;
  markClassName?: string;
  wordmarkClassName?: string;
  tone?: "auto" | "day" | "night";
  size?: number;
}

function CrestPaths({
  warmColor,
  calmColor,
}: {
  warmColor: string;
  calmColor: string;
}) {
  return (
    <>
      <path
        d="M 10.6 17.8 C 9.2 32.4 16.2 44.6 27.9 47.1 C 28.0 44.9 28.1 42.9 28.2 41.0 C 19.8 38.7 13.6 29.8 10.6 17.8 Z"
        fill={warmColor}
      />
      <path
        d="M 53.4 23.0 C 53.4 35.4 46.4 45.0 36.1 47.1 C 36.0 44.9 35.9 42.9 35.8 41.0 C 44.2 38.8 50.4 31.8 53.4 23.0 Z"
        fill={warmColor}
      />
      <path
        d="M 32.0 15.8 C 33.1 24.0 33.3 41.0 33.6 54.4 C 33.6 55.3 32.9 55.8 32.0 55.8 C 31.1 55.8 30.4 55.3 30.4 54.4 C 30.7 41.0 30.9 24.0 32.0 15.8 Z"
        fill={calmColor}
      />
      <path
        d="M 29.8 36.2 C 24.2 34.4 18.8 28.2 18.4 19.8 C 25.0 21.8 29.0 28.0 29.8 36.2 Z"
        fill={calmColor}
      />
      <path
        d="M 34.2 35.6 C 39.8 33.8 45.0 27.8 45.6 19.4 C 39.0 21.4 35.0 27.6 34.2 35.6 Z"
        fill={calmColor}
      />
      <path
        d="M 32.0 8.0 C 33.9 10.6 34.0 13.4 32.0 14.3 C 30.0 13.4 30.1 10.6 32.0 8.0 Z"
        fill={warmColor}
      />
      <circle cx="46.0" cy="13.5" r="1.55" fill={warmColor} opacity="0.9" />
    </>
  );
}

/**
 * Brand logo DreamPsi (Konsep A: Botanical Crescent Crest).
 * Tersedia dalam varian mark, lockup-horizontal, dan seal.
 */
export function DreamPsiLogo({
  variant = "mark",
  className = "",
  markClassName = "h-7 w-7",
  wordmarkClassName = "text-[22px]",
  tone = "auto",
  size,
}: DreamPsiLogoProps) {
  const uid = useId().replace(/:/g, "");
  const rimId = `dreampsi-seal-rim-${uid}`;
  const coreId = `dreampsi-seal-core-${uid}`;

  const warmColor =
    tone === "day"
      ? "#8E561B"
      : tone === "night"
        ? "#E2B887"
        : "var(--accent-warm)";
  const calmColor =
    tone === "day"
      ? "#346B5F"
      : tone === "night"
        ? "#7FB3A8"
        : "var(--accent-calm)";
  const textColor =
    tone === "day" ? "#1E262A" : tone === "night" ? "#E8EDF2" : "var(--ink)";

  if (variant === "seal") {
    return (
      <svg
        aria-hidden="true"
        viewBox="0 0 64 64"
        fill="none"
        width={size}
        height={size}
        className={className || "h-full w-full"}
      >
        <defs>
          <linearGradient
            id={rimId}
            x1="8"
            y1="8"
            x2="56"
            y2="56"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#EDD0A7" />
            <stop offset="50%" stopColor="#B8874D" />
            <stop offset="100%" stopColor="#E2B887" />
          </linearGradient>
          <radialGradient id={coreId} cx="35%" cy="30%" r="72%">
            <stop offset="0%" stopColor="#3E7C6F" />
            <stop offset="100%" stopColor="#244D45" />
          </radialGradient>
        </defs>
        <circle cx="32" cy="32" r="30" fill={`url(#${rimId})`} />
        <circle cx="32" cy="32" r="26.5" fill="#18202B" />
        <circle
          cx="32"
          cy="32"
          r="24"
          fill={`url(#${coreId})`}
          stroke="#E2B887"
          strokeOpacity="0.45"
          strokeWidth="1"
        />
        <circle
          cx="32"
          cy="32"
          r="20.5"
          stroke="#FAF7F1"
          strokeOpacity="0.2"
          strokeWidth="0.75"
          strokeDasharray="2 2.4"
        />
        <g transform="translate(13.4 13.4) scale(0.58)">
          <path
            d="M 10.6 17.8 C 9.2 32.4 16.2 44.6 27.9 47.1 C 28.0 44.9 28.1 42.9 28.2 41.0 C 19.8 38.7 13.6 29.8 10.6 17.8 Z"
            fill="#F3DFC1"
          />
          <path
            d="M 53.4 23.0 C 53.4 35.4 46.4 45.0 36.1 47.1 C 36.0 44.9 35.9 42.9 35.8 41.0 C 44.2 38.8 50.4 31.8 53.4 23.0 Z"
            fill="#F3DFC1"
          />
          <path
            d="M 32.0 15.8 C 33.1 24.0 33.3 41.0 33.6 54.4 C 33.6 55.3 32.9 55.8 32.0 55.8 C 31.1 55.8 30.4 55.3 30.4 54.4 C 30.7 41.0 30.9 24.0 32.0 15.8 Z"
            fill="#FAF7F1"
          />
          <path
            d="M 29.8 36.2 C 24.2 34.4 18.8 28.2 18.4 19.8 C 25.0 21.8 29.0 28.0 29.8 36.2 Z"
            fill="#FAF7F1"
          />
          <path
            d="M 34.2 35.6 C 39.8 33.8 45.0 27.8 45.6 19.4 C 39.0 21.4 35.0 27.6 34.2 35.6 Z"
            fill="#FAF7F1"
          />
          <path
            d="M 32.0 8.0 C 33.9 10.6 34.0 13.4 32.0 14.3 C 30.0 13.4 30.1 10.6 32.0 8.0 Z"
            fill="#F3DFC1"
          />
        </g>
      </svg>
    );
  }

  const markSvg = (
    <svg
      aria-hidden="true"
      viewBox="0 0 64 64"
      fill="none"
      width={size}
      height={size}
      className={variant === "mark" ? className || markClassName : markClassName}
    >
      <CrestPaths warmColor={warmColor} calmColor={calmColor} />
    </svg>
  );

  if (variant === "mark") {
    return markSvg;
  }

  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      {markSvg}
      <span
        className={`font-display font-medium leading-none tracking-[-0.02em] ${wordmarkClassName}`}
        style={{ color: textColor }}
      >
        DreamPsi
      </span>
    </span>
  );
}
