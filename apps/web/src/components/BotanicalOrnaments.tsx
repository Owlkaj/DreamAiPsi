"use client";

import type { ResolvedAtmosphere } from "./AtmosphereProvider";

export type EmotionQuadrantId =
  | "full_restless"
  | "relieved_warm"
  | "tired_heavy"
  | "tired_calm";

export function BotanicalCornerFlourish({
  position = "top-left",
  className = "",
}: {
  position?: "top-left" | "top-right" | "bottom-left" | "bottom-right";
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
      viewBox="0 0 36 36"
      fill="none"
      className={`pointer-events-none h-7 w-7 ${className}`}
      style={{ transform: transformMap[position] }}
    >
      <path
        d="M3 26V8C3 5.23858 5.23858 3 8 3H26"
        pathLength={1}
        stroke="currentColor"
        strokeWidth="1.1"
        strokeLinecap="round"
        strokeDasharray="1"
        opacity="0.55"
        className="dreampsi-flourish-stroke"
      />
      <path
        d="M6.5 14C6.5 10 9.5 6.8 14 6.5C13.7 11 10.5 14 6.5 14Z"
        stroke="currentColor"
        strokeWidth="1.1"
        strokeLinejoin="round"
        opacity="0.72"
        className="dreampsi-flourish-leaf"
      />
      <path
        d="M15.5 6.5C17.5 4.8 20.5 4.5 22.8 5.5C20.5 7.5 17.5 7.8 15.5 6.5Z"
        stroke="currentColor"
        strokeWidth="1"
        strokeLinejoin="round"
        opacity="0.55"
        className="dreampsi-flourish-leaf"
        style={{ transformOrigin: "15.5px 6.5px" }}
      />
    </svg>
  );
}

export function BotanicalDivider({
  atmosphere = "night",
  animate = false,
  className = "",
}: {
  atmosphere?: ResolvedAtmosphere;
  animate?: boolean;
  className?: string;
}) {
  return (
    <div
      aria-hidden="true"
      className={`flex items-center gap-3 text-[var(--ink-muted)] ${
        animate ? "dreampsi-divider-animate" : ""
      } ${className}`}
    >
      <div className="dreampsi-divider-line dreampsi-divider-line--left h-px flex-1 bg-[var(--hairline)]" />
      <svg
        viewBox="0 0 84 20"
        fill="none"
        className="h-4 w-20 shrink-0"
      >
        {/* Left botanical sprig (drawn from center outward) */}
        <path
          d="M29 10H4"
          pathLength={1}
          stroke="currentColor"
          strokeWidth="1"
          strokeLinecap="round"
          strokeDasharray="1"
          opacity="0.55"
          className="dreampsi-divider-sprig"
        />
        <path
          d="M17 10C15 6.8 18.5 4.5 21.5 6.2C20.2 8.8 18.4 9.8 17 10Z"
          stroke="currentColor"
          strokeWidth="1"
          strokeLinejoin="round"
          opacity="0.75"
          className="dreampsi-divider-leaf"
          style={{ transformOrigin: "17px 10px" }}
        />
        <path
          d="M22 10C20.5 13 23.8 15 26.5 13.5C25.2 11.1 23.6 10.2 22 10Z"
          stroke="currentColor"
          strokeWidth="1"
          strokeLinejoin="round"
          opacity="0.6"
          className="dreampsi-divider-leaf"
          style={{ transformOrigin: "22px 10px" }}
        />

        {/* Center emblem: crescent moon (night) or minimalist camomile flower (day) */}
        {atmosphere === "day" ? (
          <g className="dreampsi-divider-center text-[var(--accent-warm)]">
            <circle
              cx="42"
              cy="10"
              r="2.1"
              stroke="currentColor"
              strokeWidth="1.1"
            />
            <path
              d="M42 4.2V6.2M42 13.8V15.8M36.2 10H38.2M45.8 10H47.8M37.9 5.9L39.3 7.3M44.7 12.7L46.1 14.1M46.1 5.9L44.7 7.3M39.3 12.7L37.9 14.1"
              stroke="currentColor"
              strokeWidth="1.1"
              strokeLinecap="round"
            />
          </g>
        ) : (
          <path
            d="M44.6 5.2C41.8 5.2 39.6 7.4 39.6 10.2C39.6 13 41.8 15.2 44.6 15.2C45.6 15.2 46.5 14.9 47.2 14.4C45.7 14.2 44.4 12.6 44.4 10.2C44.4 7.8 45.7 6.2 47.2 6C46.5 5.5 45.6 5.2 44.6 5.2Z"
            stroke="var(--accent-warm)"
            strokeWidth="1.15"
            strokeLinejoin="round"
            className="dreampsi-divider-center"
          />
        )}

        {/* Right botanical sprig (drawn from center outward) */}
        <path
          d="M55 10H80"
          pathLength={1}
          stroke="currentColor"
          strokeWidth="1"
          strokeLinecap="round"
          strokeDasharray="1"
          opacity="0.55"
          className="dreampsi-divider-sprig"
        />
        <path
          d="M67 10C69 6.8 65.5 4.5 62.5 6.2C63.8 8.8 65.6 9.8 67 10Z"
          stroke="currentColor"
          strokeWidth="1"
          strokeLinejoin="round"
          opacity="0.75"
          className="dreampsi-divider-leaf"
          style={{ transformOrigin: "67px 10px" }}
        />
        <path
          d="M62 10C63.5 13 60.2 15 57.5 13.5C58.8 11.1 60.4 10.2 62 10Z"
          stroke="currentColor"
          strokeWidth="1"
          strokeLinejoin="round"
          opacity="0.6"
          className="dreampsi-divider-leaf"
          style={{ transformOrigin: "62px 10px" }}
        />
      </svg>
      <div className="dreampsi-divider-line dreampsi-divider-line--right h-px flex-1 bg-[var(--hairline)]" />
    </div>
  );
}

export function BotanicalTurnMark({
  atmosphere = "night",
  animateEnter = false,
  className = "",
}: {
  atmosphere?: ResolvedAtmosphere;
  animateEnter?: boolean;
  className?: string;
}) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 16 16"
      fill="none"
      className={`dreampsi-turn-mark ${
        animateEnter ? "dreampsi-turn-enter" : ""
      } h-3.5 w-3.5 shrink-0 ${className}`}
    >
      {atmosphere === "day" ? (
        <>
          <path
            d="M3 13C3 7.8 7.5 3.5 13 3C12.5 8.5 8.2 13 3 13Z"
            stroke="currentColor"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          <path
            d="M3 13L9.5 6.5"
            stroke="currentColor"
            strokeWidth="1.1"
            strokeLinecap="round"
          />
        </>
      ) : (
        <>
          <path
            d="M10.4 2.8C7.2 2.8 4.8 5.2 4.8 8.2C4.8 11.2 7.2 13.4 10.4 13.4C11.4 13.4 12.2 13.1 13 12.6C11.3 12.3 9.8 10.6 9.8 8.2C9.8 5.8 11.3 4.1 13 3.8C12.2 3.1 11.4 2.8 10.4 2.8Z"
            stroke="currentColor"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          <circle cx="12.5" cy="5" r="0.8" fill="currentColor" />
        </>
      )}
    </svg>
  );
}

export function QuadrantEmblem({
  id,
  className = "",
}: {
  id: EmotionQuadrantId;
  className?: string;
}) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 28 28"
      fill="none"
      className={`h-6 w-6 shrink-0 ${className}`}
    >
      {id === "full_restless" && (
        <>
          <path
            d="M4 11.5C8 8.5 12.5 8.5 16 11C18.5 12.8 21.5 12.6 24 10.2"
            stroke="currentColor"
            strokeWidth="1.3"
            strokeLinecap="round"
            className="dreampsi-emblem-wave-a"
          />
          <path
            d="M5 17C8.5 14.8 12.2 15 15 17.2C17.5 19.1 20.8 18.8 23.2 16.5"
            stroke="currentColor"
            strokeWidth="1.2"
            strokeLinecap="round"
            opacity="0.72"
            className="dreampsi-emblem-wave-b"
          />
          <path
            d="M17.5 6.8C19.6 5.2 22.3 5.4 23.5 7.2C21.7 8.8 19.2 8.7 17.5 6.8Z"
            stroke="currentColor"
            strokeWidth="1.2"
            strokeLinejoin="round"
            className="dreampsi-emblem-flutter-leaf"
          />
        </>
      )}

      {id === "relieved_warm" && (
        <>
          <circle
            cx="14"
            cy="14"
            r="4.2"
            stroke="currentColor"
            strokeWidth="1.3"
          />
          <path
            d="M14 4.5V7.2M14 20.8V23.5M4.5 14H7.2M20.8 14H23.5M7.3 7.3L9.2 9.2M18.8 18.8L20.7 20.7M20.7 7.3L18.8 9.2M9.2 18.8L7.3 20.7"
            stroke="currentColor"
            strokeWidth="1.3"
            strokeLinecap="round"
            className="dreampsi-emblem-sun-rays"
          />
        </>
      )}

      {id === "tired_heavy" && (
        <>
          <path
            d="M6 9.5C11 9.5 15.5 12 18.5 16.5"
            stroke="currentColor"
            strokeWidth="1.3"
            strokeLinecap="round"
          />
          <path
            d="M10.5 10.5C8.5 13 9.2 16.2 12 17C13.5 14.5 12.8 11.8 10.5 10.5Z"
            stroke="currentColor"
            strokeWidth="1.2"
            strokeLinejoin="round"
            className="dreampsi-emblem-nod-leaf"
          />
          <path
            d="M18.5 18.2C18.5 18.2 16.3 20.7 16.3 22.2C16.3 23.4 17.3 24.3 18.5 24.3C19.7 24.3 20.7 23.4 20.7 22.2C20.7 20.7 18.5 18.2 18.5 18.2Z"
            stroke="currentColor"
            strokeWidth="1.2"
            strokeLinejoin="round"
            opacity="0.85"
            className="dreampsi-emblem-drop"
          />
        </>
      )}

      {id === "tired_calm" && (
        <>
          <path
            d="M17.2 5.2C12.8 5.2 9.4 8.6 9.4 13C9.4 17.4 12.8 20.8 17.2 20.8C18.6 20.8 19.9 20.4 21 19.7C18.3 19.3 16.2 16.7 16.2 13C16.2 9.3 18.3 6.7 21 6.3C19.9 5.6 18.6 5.2 17.2 5.2Z"
            stroke="currentColor"
            strokeWidth="1.3"
            strokeLinejoin="round"
            className="dreampsi-emblem-moon"
          />
          <path
            d="M6.8 21.8C7.2 18.2 10.2 15.8 13.8 16.2C13.2 19.6 10.4 22 6.8 21.8Z"
            stroke="currentColor"
            strokeWidth="1.2"
            strokeLinejoin="round"
            opacity="0.85"
            className="dreampsi-emblem-calm-leaf"
          />
        </>
      )}
    </svg>
  );
}
