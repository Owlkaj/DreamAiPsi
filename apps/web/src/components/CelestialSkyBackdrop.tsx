"use client";

import { useAtmosphere } from "./AtmosphereProvider";

interface StarSpec {
  id: string;
  left: string;
  top: string;
  size: number;
  duration: string;
  delay: string;
  warm?: boolean;
  sparkle?: boolean;
}

interface CloudSpec {
  id: string;
  left: string;
  top: string;
  widthClass: string;
  duration: string;
  delay: string;
  opacity: number;
}

const NIGHT_STARS: StarSpec[] = [
  { id: "st-1", left: "8%", top: "12%", size: 2.4, duration: "5.6s", delay: "0s", sparkle: true },
  { id: "st-2", left: "17%", top: "21%", size: 2, duration: "6.8s", delay: "-1.4s" },
  { id: "st-3", left: "27%", top: "14%", size: 2, duration: "7.2s", delay: "-2.8s", warm: true },
  { id: "st-4", left: "34%", top: "23%", size: 1.6, duration: "6.2s", delay: "-4s" },
  { id: "st-5", left: "42%", top: "11%", size: 2.2, duration: "7.6s", delay: "-3.1s", sparkle: true },
  { id: "st-6", left: "49%", top: "18%", size: 1.8, duration: "6.5s", delay: "-0.8s", warm: true },
  { id: "st-7", left: "58%", top: "12%", size: 2, duration: "8s", delay: "-2.1s" },
  { id: "st-8", left: "63%", top: "24%", size: 2.3, duration: "5.9s", delay: "-3.4s", sparkle: true },
  { id: "st-9", left: "73%", top: "14%", size: 2, duration: "6.4s", delay: "-1.9s", warm: true },
  { id: "st-10", left: "84%", top: "19%", size: 2, duration: "7.4s", delay: "-5s" },
  { id: "st-11", left: "93%", top: "13%", size: 2.2, duration: "6.9s", delay: "-2.5s", sparkle: true },
  { id: "st-12", left: "6%", top: "30%", size: 1.8, duration: "8.2s", delay: "-4.6s" },
  { id: "st-13", left: "31%", top: "32%", size: 1.6, duration: "6.7s", delay: "-1.2s", warm: true },
  { id: "st-14", left: "54%", top: "29%", size: 1.7, duration: "7.5s", delay: "-3.7s" },
  { id: "st-15", left: "70%", top: "31%", size: 1.6, duration: "7.1s", delay: "-5.2s" },
  { id: "st-16", left: "89%", top: "32%", size: 2, duration: "8.4s", delay: "-2.2s" },
  { id: "st-17", left: "38%", top: "8%", size: 1.8, duration: "6.3s", delay: "-4.4s" },
  { id: "st-18", left: "66%", top: "8%", size: 1.6, duration: "7.9s", delay: "-0.5s", warm: true },
];

const DAY_CLOUDS: CloudSpec[] = [
  {
    id: "cl-1",
    left: "26%",
    top: "10%",
    widthClass: "w-44 sm:w-56",
    duration: "38s",
    delay: "-4s",
    opacity: 0.46,
  },
  {
    id: "cl-2",
    left: "48%",
    top: "17%",
    widthClass: "w-36 sm:w-48",
    duration: "46s",
    delay: "-19s",
    opacity: 0.36,
  },
  {
    id: "cl-3",
    left: "6%",
    top: "14%",
    widthClass: "w-36 sm:w-44",
    duration: "42s",
    delay: "-11s",
    opacity: 0.34,
  },
];

/**
 * Living sky atmosphere layer rendered above the legacy sanctuary art
 * and underneath the foreground UI content. GPU-only (transform & opacity),
 * scaled by --motion-scale, and safe for WCAG AA (>= 4.5:1) readability.
 */
export function CelestialSkyBackdrop() {
  const { resolvedAtmosphere } = useAtmosphere();
  const isDay = resolvedAtmosphere === "day";

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden"
    >
      {/* NIGHT SKY: Crescent moon, constellation, twinkling stars & rare gentle shooting star */}
      <div
        className={`absolute inset-0 transition-opacity duration-700 ease-out ${
          isDay ? "opacity-0" : "opacity-100"
        }`}
      >
        {/* Soft upper-left constellation shimmer (clear of Left Wing on desktop) */}
        <svg
          viewBox="0 0 240 120"
          fill="none"
          className="dreampsi-constellation-shimmer absolute left-[4%] top-[8%] h-24 w-48 text-[#e2b887] lg:left-[26%] lg:top-[10.5%]"
        >
          <path
            d="M22 76L78 44L142 62L204 26"
            stroke="currentColor"
            strokeWidth="0.85"
            strokeDasharray="2 4"
            opacity="0.52"
          />
          <circle cx="22" cy="76" r="1.5" fill="currentColor" />
          <circle cx="78" cy="44" r="1.8" fill="currentColor" />
          <circle cx="142" cy="62" r="1.4" fill="currentColor" />
          <circle cx="204" cy="26" r="1.9" fill="currentColor" />
        </svg>

        {/* Luminous floating crescent moon (clear of Right Wing on desktop; opacity tuned for >= 4.5:1 AA) */}
        <div className="dreampsi-celestial-float absolute right-[6%] top-[9%] flex h-24 w-24 items-center justify-center sm:right-[9%] sm:top-[9%] sm:h-28 sm:w-28 lg:right-[28.5%] lg:top-[10.5%]">
          <div
            className="dreampsi-celestial-halo absolute inset-0 rounded-full blur-2xl"
            style={{
              background:
                "radial-gradient(circle, rgba(226, 184, 135, 0.22) 0%, rgba(127, 179, 168, 0.10) 58%, transparent 100%)",
            }}
          />
          <svg
            viewBox="0 0 80 80"
            fill="none"
            className="relative h-14 w-14 sm:h-16 sm:w-16"
          >
            <path
              d="M49.5 14.5C35.8 14.5 25 25.4 25 39C25 52.6 35.8 63.5 49.5 63.5C53.6 63.5 57.5 62.5 60.8 60.7C52.1 59.3 45.2 50.6 45.2 39C45.2 27.4 52.1 18.7 60.8 17.3C57.5 15.5 53.6 14.5 49.5 14.5Z"
              fill="#E2B887"
              fillOpacity="0.44"
            />
            <circle cx="59" cy="26" r="1.35" fill="#E2B887" opacity="0.62" />
            <circle cx="64" cy="36" r="0.9" fill="#E8EDF2" opacity="0.52" />
          </svg>
        </div>

        {/* Twinkling stars & calm four-point starlight glints */}
        {NIGHT_STARS.map((star) =>
          star.sparkle ? (
            <svg
              key={star.id}
              viewBox="0 0 16 16"
              fill="none"
              className="animate-star-twinkle absolute"
              style={{
                left: star.left,
                top: star.top,
                width: `${star.size * 4}px`,
                height: `${star.size * 4}px`,
                color: star.warm ? "#e2b887" : "#e8edf2",
                animationDuration: star.duration,
                animationDelay: star.delay,
              }}
            >
              <path
                d="M8 1L9.3 6.7L15 8L9.3 9.3L8 15L6.7 9.3L1 8L6.7 6.7L8 1Z"
                fill="currentColor"
                fillOpacity="0.68"
              />
            </svg>
          ) : (
            <span
              key={star.id}
              className="animate-star-twinkle absolute rounded-full"
              style={{
                left: star.left,
                top: star.top,
                width: `${star.size}px`,
                height: `${star.size}px`,
                backgroundColor: star.warm ? "#e2b887" : "#e8edf2",
                animationDuration: star.duration,
                animationDelay: star.delay,
              }}
            />
          )
        )}

        {/* Rare & very subtle shooting star glint across the upper sky */}
        <div
          className="dreampsi-shooting-star absolute left-[34%] top-[13%] h-[1.5px] w-24 origin-left rounded-full"
          style={{
            background:
              "linear-gradient(90deg, transparent 0%, rgba(226, 184, 135, 0.28) 55%, rgba(243, 223, 193, 0.72) 100%)",
          }}
        />
      </div>

      {/* DAY SKY: Warm morning sun with slow rotating rays, pulsing halo & wispy drifting morning clouds */}
      <div
        className={`absolute inset-0 transition-opacity duration-700 ease-out ${
          isDay ? "opacity-100" : "opacity-0"
        }`}
      >
        {/* Warm sunlit morning sun (clear of Right Wing on desktop) */}
        <div className="dreampsi-celestial-float absolute right-[6%] top-[8%] flex h-28 w-28 items-center justify-center sm:right-[9%] sm:top-[8%] sm:h-32 sm:w-32 lg:right-[28.5%] lg:top-[9.5%]">
          <div
            className="dreampsi-celestial-halo absolute inset-0 rounded-full blur-2xl"
            style={{
              background:
                "radial-gradient(circle, rgba(242, 198, 128, 0.40) 0%, rgba(226, 184, 135, 0.14) 58%, transparent 100%)",
            }}
          />
          <svg
            viewBox="0 0 96 96"
            fill="none"
            className="relative h-20 w-20 sm:h-24 sm:w-24"
          >
            <g className="dreampsi-sun-rays-spin" opacity="0.52">
              <path
                d="M48 8V16M48 80V88M8 48H16M80 48H88M19.7 19.7L25.4 25.4M70.6 70.6L76.3 76.3M76.3 19.7L70.6 25.4M25.4 70.6L19.7 76.3"
                stroke="#C6893E"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
              <path
                d="M32.6 11.1L35.7 18.5M60.3 77.5L63.4 84.9M11.1 63.4L18.5 60.3M77.5 35.7L84.9 32.6M11.1 32.6L18.5 35.7M77.5 60.3L84.9 63.4M63.4 11.1L60.3 18.5M35.7 77.5L32.6 84.9"
                stroke="#D4A35E"
                strokeWidth="1.1"
                strokeLinecap="round"
              />
            </g>
            <circle
              cx="48"
              cy="48"
              r="18"
              fill="#F5D79D"
              fillOpacity="0.6"
            />
            <circle
              cx="48"
              cy="48"
              r="12"
              fill="#E5AF62"
              fillOpacity="0.58"
            />
          </svg>
        </div>

        {/* Soft wispy watercolor-style drifting morning clouds */}
        {DAY_CLOUDS.map((cloud) => (
          <svg
            key={cloud.id}
            viewBox="0 0 220 68"
            fill="none"
            className={`dreampsi-cloud-drift absolute ${cloud.widthClass}`}
            style={{
              left: cloud.left,
              top: cloud.top,
              opacity: cloud.opacity,
              animationDuration: cloud.duration,
              animationDelay: cloud.delay,
            }}
          >
            <path
              d="M28 48C17 48 10 41 12 32C14 24 23 20 33 22C39 11 54 6 69 10C79 4 95 6 105 14C116 11 131 15 138 25C148 23 160 28 164 36C174 36 184 41 184 48C184 53 176 56 164 56H38C30 56 26 53 28 48Z"
              fill="#FAF7F1"
              fillOpacity="0.82"
            />
            <path
              d="M52 54H194C202 54 208 50 206 45C204 40 194 38 184 40C178 32 166 29 154 32C143 24 125 23 114 31C104 28 92 31 86 38C74 36 60 40 54 47C51 50 50 53 52 54Z"
              fill="#FFFFFF"
              fillOpacity="0.54"
            />
          </svg>
        ))}
      </div>
    </div>
  );
}
