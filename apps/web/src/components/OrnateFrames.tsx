"use client";

import Image from "next/image";
import { useState, type ReactNode } from "react";
import type { ResolvedAtmosphere } from "./AtmosphereProvider";
import {
  LanternCrestGlyph,
  MoonCrestGlyph,
  SunArchGlyph,
} from "./DreamPsiGlyphs";
import { DreamPsiLogo } from "./DreamPsiLogo";

export type PortraitActivityState = "idle" | "typing" | "thinking" | "replied";

function FiligreeCorner({
  position,
  className = "",
}: {
  position: "top-left" | "top-right" | "bottom-left" | "bottom-right";
  className?: string;
}) {
  const transformMap: Record<typeof position, string> = {
    "top-left": "",
    "top-right": "scale(-1, 1)",
    "bottom-left": "scale(1, -1)",
    "bottom-right": "scale(-1, -1)",
  };

  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 44 44"
      fill="none"
      className={`pointer-events-none h-9 w-9 ${className}`}
      style={{ transform: transformMap[position] }}
    >
      {/* Carved outer corner bracket */}
      <path
        d="M3 31V11C3 6.58172 6.58172 3 11 3H31"
        pathLength={1}
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeDasharray="1"
        className="dreampsi-filigree-stroke dreampsi-filigree-stroke--outer"
      />
      {/* Inner filigree scroll */}
      <path
        d="M7.5 23V12.5C7.5 9.73858 9.73858 7.5 12.5 7.5H23"
        pathLength={1}
        stroke="currentColor"
        strokeWidth="1"
        strokeLinecap="round"
        strokeDasharray="1"
        opacity="0.72"
        className="dreampsi-filigree-stroke dreampsi-filigree-stroke--inner"
      />
      {/* Botanical leaf nib */}
      <path
        d="M8.5 16.5C8.5 12 12 8.5 16.5 8.5C16.1 13 12.8 16.2 8.5 16.5Z"
        stroke="currentColor"
        strokeWidth="1.15"
        strokeLinejoin="round"
        className="dreampsi-filigree-leaf"
      />
      {/* Engraved corner bead */}
      <circle cx="5.5" cy="5.5" r="1.5" fill="currentColor" opacity="0.9" />
      <circle cx="28" cy="5.2" r="1" fill="currentColor" opacity="0.65" />
      <circle cx="5.2" cy="28" r="1" fill="currentColor" opacity="0.65" />
    </svg>
  );
}

export function PortraitOrnateFrame({
  src,
  alt,
  atmosphere,
  size = "lg",
  activityState = "idle",
  replyPulseKey = 0,
}: {
  src: string;
  alt: string;
  atmosphere: ResolvedAtmosphere;
  size?: "md" | "lg";
  activityState?: PortraitActivityState;
  replyPulseKey?: number;
}) {
  const dimClass =
    size === "lg" ? "h-28 w-28 xl:h-32 xl:w-32" : "h-20 w-20";

  return (
    <div
      data-activity={activityState}
      className="dreampsi-portrait-frame group/portrait relative inline-flex items-center justify-center"
    >
      {/* Calm aura at rest; softly breathing on hover or when DreamPsi is thinking */}
      <div
        aria-hidden="true"
        className="dreampsi-portrait-aura absolute -inset-2 rounded-full blur-md"
        style={{ backgroundColor: "var(--frame-aura)" }}
      />

      {/* Super-slow celestial filigree ring active only on hover or thinking */}
      <svg
        aria-hidden="true"
        viewBox="0 0 140 140"
        fill="none"
        className="dreampsi-portrait-ring pointer-events-none absolute -inset-1.5 h-[calc(100%+12px)] w-[calc(100%+12px)] text-[var(--frame-rim-bright)]"
      >
        <circle
          cx="70"
          cy="70"
          r="67"
          stroke="currentColor"
          strokeWidth="1"
          strokeDasharray="10 8 2 8"
          strokeLinecap="round"
        />
      </svg>

      {/* Single warm light ripple emitted when a new reply arrives */}
      {replyPulseKey > 0 && (
        <span
          key={replyPulseKey}
          aria-hidden="true"
          className="dreampsi-portrait-ripple pointer-events-none absolute -inset-1.5 rounded-full ring-2 ring-[var(--accent-warm)]"
        />
      )}

      {/* Outer beveled brass/sage medallion */}
      <div
        className={`relative ${dimClass} rounded-full p-[3px] transition-transform duration-500`}
        style={{
          backgroundImage:
            "linear-gradient(145deg, var(--frame-rim-bright) 0%, var(--frame-rim-dark) 48%, var(--frame-rim-mid) 78%, var(--frame-rim-bright) 100%)",
        }}
      >
        {/* Recessed moat */}
        <div className="h-full w-full rounded-full bg-[var(--canvas)] p-[2px]">
          {/* Inner engraved ring */}
          <div
            className="h-full w-full rounded-full p-[1.5px]"
            style={{ backgroundColor: "var(--frame-rim-mid)" }}
          >
            <div className="relative h-full w-full overflow-hidden rounded-full bg-[var(--surface)]">
              <Image
                src={src}
                alt={alt}
                fill
                priority
                unoptimized
                sizes="128px"
                className="object-cover transition-opacity duration-500"
              />
            </div>
          </div>
        </div>

        {/* Top cardinal clasp ornament */}
        <div
          aria-hidden="true"
          className="absolute -top-2.5 left-1/2 flex h-6 w-6 -translate-x-1/2 items-center justify-center rounded-full bg-[var(--surface-raised)] text-[var(--accent-warm)] ring-1 ring-[var(--frame-rim-mid)]"
        >
          {atmosphere === "day" ? (
            <SunArchGlyph className="dreampsi-clasp-sun h-3.5 w-3.5" />
          ) : (
            <LanternCrestGlyph className="dreampsi-clasp-lantern h-3.5 w-3.5" />
          )}
        </div>

        {/* Side cardinal micro-rivets */}
        <span
          aria-hidden="true"
          className="absolute left-0 top-1/2 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rotate-45 bg-[var(--frame-rim-bright)] ring-1 ring-[var(--canvas)]"
        />
        <span
          aria-hidden="true"
          className="absolute right-0 top-1/2 h-2 w-2 translate-x-1/2 -translate-y-1/2 rotate-45 bg-[var(--frame-rim-bright)] ring-1 ring-[var(--canvas)]"
        />
      </div>
    </div>
  );
}

export function ComposerOrnateFrame({
  children,
  atmosphere,
  isTyping = false,
  className = "",
}: {
  children: ReactNode;
  atmosphere: ResolvedAtmosphere;
  isTyping?: boolean;
  className?: string;
}) {
  return (
    <div className={`dreampsi-composer-frame group relative ${className}`}>
      {/* Focus aura behind carved rim */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-1 rounded-[20px] opacity-0 blur-md transition-opacity duration-300 group-focus-within:opacity-100"
        style={{ backgroundColor: "var(--frame-aura)" }}
      />

      {/* Outer beveled antique brass / sage metallic rim */}
      <div
        className="relative rounded-2xl p-[2.5px] transition-all duration-300"
        style={{
          backgroundImage:
            "linear-gradient(135deg, var(--frame-rim-bright) 0%, var(--frame-rim-mid) 34%, var(--frame-rim-dark) 66%, var(--frame-rim-bright) 100%)",
        }}
      >
        {/* Subtle focus sheen sweep clipped cleanly inside outer rim */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden rounded-2xl"
        >
          <div
            className="h-full w-1/3 -translate-x-[140%] opacity-0 transition-all duration-1000 ease-out group-focus-within:translate-x-[340%] group-focus-within:opacity-45"
            style={{
              background:
                "linear-gradient(105deg, transparent 0%, rgba(255,255,255,0.45) 50%, transparent 100%)",
            }}
          />
        </div>

        {/* Recessed dark/warm bevel gap */}
        <div className="relative rounded-[14px] bg-[var(--canvas)]/90 p-[2px]">
          {/* Inner recessed parchment/velvet writing well */}
          <div
            className="dreampsi-composer-well relative rounded-[12px] bg-[var(--frame-well)] px-4 pb-3.5 pt-4.5 backdrop-blur-xs sm:px-5 sm:pb-4 sm:pt-5"
            style={{ boxShadow: "var(--frame-well-inset)" }}
          >
            {/* 4 Engraved Filigree Corner Brackets */}
            <FiligreeCorner
              position="top-left"
              className="absolute left-1.5 top-1.5 text-[var(--frame-rim-bright)] opacity-80 transition-opacity group-focus-within:opacity-100"
            />
            <FiligreeCorner
              position="top-right"
              className="absolute right-1.5 top-1.5 text-[var(--frame-rim-bright)] opacity-80 transition-opacity group-focus-within:opacity-100"
            />
            <FiligreeCorner
              position="bottom-left"
              className="absolute bottom-1.5 left-1.5 text-[var(--frame-rim-mid)] opacity-75 transition-opacity group-focus-within:opacity-100"
            />
            <FiligreeCorner
              position="bottom-right"
              className="absolute bottom-1.5 right-1.5 text-[var(--frame-rim-mid)] opacity-75 transition-opacity group-focus-within:opacity-100"
            />

            <div className="relative z-10">{children}</div>
          </div>
        </div>
      </div>

      {/* Top-center engraved circular clasp medallion (crescent strictly centered) */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute -top-3.5 left-1/2 z-20 flex h-7 w-7 -translate-x-1/2 items-center justify-center rounded-full bg-[var(--surface-raised)] text-[var(--frame-rim-bright)] ring-1 ring-[var(--frame-rim-bright)] transition-transform duration-300 group-focus-within:scale-105 ${
          isTyping ? "dreampsi-clasp-typing" : ""
        }`}
      >
        {atmosphere === "day" ? (
          <SunArchGlyph className="h-3.5 w-3.5" />
        ) : (
          <MoonCrestGlyph className="h-3.5 w-3.5" />
        )}
      </div>
    </div>
  );
}

export function SendSealButton({
  disabled,
  sending,
  onClick,
  type = "submit",
  agentName = "DreamPsi",
}: {
  disabled: boolean;
  sending: boolean;
  onClick?: () => void;
  type?: "submit" | "button";
  agentName?: string;
}) {
  const [rippleId, setRippleId] = useState(0);
  const isReady = !disabled && !sending;

  function handleClick() {
    if (!disabled && !sending) {
      setRippleId((n) => n + 1);
    }
    onClick?.();
  }

  return (
    <div className="relative inline-flex items-center gap-2.5">
      {isReady && (
        <span className="hidden text-[11px] font-medium text-[var(--ink-secondary)] sm:inline">
          Kirim
        </span>
      )}

      <div className="relative inline-flex h-12 w-12 items-center justify-center">
        {/* Breathing halo ring when message is ready to send */}
        {isReady && (
          <span
            aria-hidden="true"
            className="animate-seal-halo pointer-events-none absolute -inset-1 rounded-full ring-2 ring-[var(--accent-warm)]/45"
          />
        )}

        {/* Click light ripple ring */}
        {rippleId > 0 && (
          <span
            key={rippleId}
            aria-hidden="true"
            className="animate-seal-ripple pointer-events-none absolute inset-0 rounded-full ring-2 ring-[var(--accent-warm)]"
          />
        )}

        {/* Orbital SVG ring while DreamPsi is composing */}
        {sending && (
          <svg
            aria-hidden="true"
            viewBox="0 0 56 56"
            fill="none"
            className="animate-seal-orbit pointer-events-none absolute -inset-1 h-[56px] w-[56px] text-[var(--accent-warm)]"
          >
            <circle
              cx="28"
              cy="28"
              r="26"
              stroke="currentColor"
              strokeWidth="1.4"
              strokeDasharray="18 10 6 12"
              strokeLinecap="round"
            />
          </svg>
        )}

        <button
          type={type}
          onClick={handleClick}
          disabled={disabled || sending}
          aria-label={
            sending
              ? `${agentName} sedang merangkai jawaban`
              : `Kirim pesan ke ${agentName}`
          }
          className={`group/seal relative flex h-12 w-12 items-center justify-center overflow-hidden rounded-full transition-transform duration-200 active:scale-[0.96] ${
            isReady
              ? "cursor-pointer hover:-translate-y-0.5 hover:scale-[1.03]"
              : "cursor-not-allowed opacity-55"
          }`}
        >
          <DreamPsiLogo
            variant="seal"
            className="relative z-10 h-full w-full transition-transform duration-200"
          />
          {isReady && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-20 -translate-x-full rounded-full bg-gradient-to-r from-transparent via-white/30 to-transparent transition-transform duration-700 ease-out group-hover/seal:translate-x-full"
            />
          )}
        </button>
      </div>
    </div>
  );
}
