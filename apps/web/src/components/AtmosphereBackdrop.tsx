"use client";

import Image from "next/image";
import { useAtmosphere } from "./AtmosphereProvider";
import { CelestialSkyBackdrop } from "./CelestialSkyBackdrop";

interface ParticleSpec {
  id: string;
  left: string;
  bottom: string;
  size: number;
  duration: string;
  delay: string;
}

const NIGHT_FIREFLIES: ParticleSpec[] = [
  { id: "ff-1", left: "5%", bottom: "14%", size: 4, duration: "11s", delay: "0s" },
  { id: "ff-2", left: "11%", bottom: "26%", size: 3, duration: "13s", delay: "-3s" },
  { id: "ff-3", left: "17%", bottom: "9%", size: 5, duration: "14s", delay: "-6s" },
  { id: "ff-4", left: "24%", bottom: "19%", size: 3, duration: "12s", delay: "-2s" },
  { id: "ff-5", left: "6%", bottom: "39%", size: 3, duration: "15s", delay: "-8s" },
  { id: "ff-6", left: "76%", bottom: "16%", size: 4, duration: "12s", delay: "-1.5s" },
  { id: "ff-7", left: "83%", bottom: "29%", size: 3, duration: "14s", delay: "-5s" },
  { id: "ff-8", left: "90%", bottom: "12%", size: 5, duration: "11.5s", delay: "-7s" },
  { id: "ff-9", left: "94%", bottom: "25%", size: 3, duration: "13.5s", delay: "-4s" },
  { id: "ff-10", left: "69%", bottom: "10%", size: 3, duration: "15s", delay: "-9s" },
  { id: "ff-11", left: "48%", bottom: "7%", size: 4, duration: "16s", delay: "-3.5s" },
];

const DAY_MOTES: ParticleSpec[] = [
  { id: "dm-1", left: "8%", bottom: "22%", size: 4, duration: "14s", delay: "0s" },
  { id: "dm-2", left: "14%", bottom: "45%", size: 3, duration: "16s", delay: "-4s" },
  { id: "dm-3", left: "21%", bottom: "16%", size: 5, duration: "15s", delay: "-8s" },
  { id: "dm-4", left: "10%", bottom: "62%", size: 3, duration: "17s", delay: "-2s" },
  { id: "dm-5", left: "79%", bottom: "24%", size: 4, duration: "14.5s", delay: "-3s" },
  { id: "dm-6", left: "86%", bottom: "48%", size: 3, duration: "16.5s", delay: "-6s" },
  { id: "dm-7", left: "91%", bottom: "18%", size: 5, duration: "15s", delay: "-9s" },
  { id: "dm-8", left: "83%", bottom: "66%", size: 3, duration: "18s", delay: "-5s" },
  { id: "dm-9", left: "34%", bottom: "12%", size: 3, duration: "17s", delay: "-7s" },
  { id: "dm-10", left: "66%", bottom: "14%", size: 3, duration: "15.5s", delay: "-1.5s" },
];

export function AtmosphereBackdrop() {
  const { resolvedAtmosphere } = useAtmosphere();
  const isDay = resolvedAtmosphere === "day";

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-[var(--canvas)] transition-colors duration-500 ease-out"
    >
      {/* Night Sanctuary Legacy Bespoke Artwork */}
      <div
        className={`absolute inset-0 transition-opacity duration-500 ease-out ${
          isDay ? "opacity-0" : "opacity-100"
        }`}
      >
        <Image
          src="/art/night-sanctuary.jpg"
          alt=""
          fill
          priority
          unoptimized
          sizes="100vw"
          className="object-cover object-bottom"
        />
      </div>

      {/* Day Sanctuary Legacy Bespoke Artwork */}
      <div
        className={`absolute inset-0 transition-opacity duration-500 ease-out ${
          isDay ? "opacity-100" : "opacity-0"
        }`}
      >
        <Image
          src="/art/day-sanctuary.jpg"
          alt=""
          fill
          priority
          unoptimized
          sizes="100vw"
          className="object-cover object-bottom"
        />
      </div>

      {/* Atmospheric Readability Veil */}
      <div
        className="absolute inset-0 transition-opacity duration-500 ease-out"
        style={{ backgroundImage: "var(--veil-vertical)" }}
      />
      <div
        className="absolute inset-y-0 left-1/2 w-full max-w-[1640px] -translate-x-1/2 transition-opacity duration-500 ease-out"
        style={{ backgroundImage: "var(--veil-center)" }}
      />

      {/* Living Celestial Sky Layer (Moon, Stars, Shooting Star / Morning Sun, Soft Clouds) */}
      <CelestialSkyBackdrop />

      {/* Night Botanical & Firefly Living Layers */}
      <div
        className={`absolute inset-0 transition-opacity duration-700 ease-out ${
          isDay ? "opacity-0" : "opacity-100"
        }`}
      >
        {/* Soft breathing mist near lower-right horizon */}
        <div
          className="animate-moon-breath absolute bottom-[22%] right-[22%] h-40 w-40 rounded-full blur-3xl"
          style={{ backgroundColor: "rgba(127, 179, 168, 0.14)" }}
        />

        {/* Swaying foreground botanical sprigs at edges */}
        <svg
          viewBox="0 0 180 220"
          fill="none"
          className="animate-leaf-sway absolute -bottom-2 -left-2 h-48 w-40 text-[#0d141d] opacity-70"
        >
          <path
            d="M18 220C28 164 52 110 86 58"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <path
            d="M42 152C22 140 14 120 20 104C38 112 46 130 42 152Z"
            fill="currentColor"
          />
          <path
            d="M58 122C80 118 96 102 98 84C78 86 64 100 58 122Z"
            fill="currentColor"
          />
          <path
            d="M74 88C58 76 54 58 62 44C76 52 80 68 74 88Z"
            fill="currentColor"
          />
        </svg>

        <svg
          viewBox="0 0 180 220"
          fill="none"
          className="animate-leaf-sway-right absolute -bottom-2 -right-2 h-48 w-40 text-[#0d141d] opacity-70"
        >
          <path
            d="M162 220C152 164 128 110 94 58"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <path
            d="M138 152C158 140 166 120 160 104C142 112 134 130 138 152Z"
            fill="currentColor"
          />
          <path
            d="M122 122C100 118 84 102 82 84C102 86 116 100 122 122Z"
            fill="currentColor"
          />
          <path
            d="M106 88C122 76 126 58 118 44C104 52 100 68 106 88Z"
            fill="currentColor"
          />
        </svg>

        {NIGHT_FIREFLIES.map((p) => (
          <span
            key={p.id}
            className="atmosphere-firefly absolute"
            style={{
              left: p.left,
              bottom: p.bottom,
              width: `${p.size}px`,
              height: `${p.size}px`,
              animationDuration: p.duration,
              animationDelay: p.delay,
            }}
          />
        ))}
      </div>

      {/* Day Sunbeam, Sage Leaf & Dust Mote Living Layers */}
      <div
        className={`absolute inset-0 transition-opacity duration-700 ease-out ${
          isDay ? "opacity-100" : "opacity-0"
        }`}
      >
        <div
          className="animate-morning-beam absolute -top-24 left-[8%] h-[130%] w-64 blur-2xl"
          style={{
            background:
              "linear-gradient(180deg, rgba(255, 243, 214, 0.34) 0%, rgba(255, 243, 214, 0.08) 70%, transparent 100%)",
          }}
        />
        <div
          className="animate-morning-beam absolute -top-24 left-[42%] h-[125%] w-52 blur-2xl"
          style={{
            animationDelay: "-7s",
            background:
              "linear-gradient(180deg, rgba(255, 243, 214, 0.24) 0%, rgba(255, 243, 214, 0.05) 70%, transparent 100%)",
          }}
        />

        {/* Soft swaying sage leaf shadows at margins */}
        <svg
          viewBox="0 0 180 220"
          fill="none"
          className="animate-leaf-sway absolute -bottom-2 -left-2 h-44 w-36 text-[#6f8672] opacity-25"
        >
          <path
            d="M16 220C28 164 50 112 82 64"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <path
            d="M40 152C20 140 14 120 20 104C38 112 46 130 40 152Z"
            fill="currentColor"
          />
          <path
            d="M58 120C80 116 94 100 96 84C76 86 64 100 58 120Z"
            fill="currentColor"
          />
        </svg>

        <svg
          viewBox="0 0 180 220"
          fill="none"
          className="animate-leaf-sway-right absolute -bottom-2 -right-2 h-44 w-36 text-[#6f8672] opacity-25"
        >
          <path
            d="M164 220C152 164 130 112 98 64"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <path
            d="M140 152C160 140 166 120 160 104C142 112 134 130 140 152Z"
            fill="currentColor"
          />
          <path
            d="M122 120C100 116 86 100 84 84C104 86 116 100 122 120Z"
            fill="currentColor"
          />
        </svg>

        {DAY_MOTES.map((p) => (
          <span
            key={p.id}
            className="atmosphere-mote absolute"
            style={{
              left: p.left,
              bottom: p.bottom,
              width: `${p.size}px`,
              height: `${p.size}px`,
              animationDuration: p.duration,
              animationDelay: p.delay,
            }}
          />
        ))}
      </div>
    </div>
  );
}
