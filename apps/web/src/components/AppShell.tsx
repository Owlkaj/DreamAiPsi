"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { BookOpen, ChevronsUpDown, SlidersHorizontal } from "lucide-react";
import {
  useAtmosphere,
  type AtmosphereMode,
} from "./AtmosphereProvider";
import {
  AutoCycleGlyph,
  BotanicalScrollGlyph,
  ConstellationGlyph,
  LanternCrestGlyph,
  MoonCrestGlyph,
  SanctuaryShieldGlyph,
  SettingsAstrolabeGlyph,
  SunArchGlyph,
} from "./DreamPsiGlyphs";
import { DreamPsiLogo } from "./DreamPsiLogo";
import { useDreamPsi } from "./DreamPsiProvider";

const ATMOSPHERE_OPTIONS: {
  value: AtmosphereMode;
  label: string;
  Glyph: typeof AutoCycleGlyph;
}[] = [
  { value: "auto", label: "Auto", Glyph: AutoCycleGlyph },
  { value: "day", label: "Siang", Glyph: SunArchGlyph },
  { value: "night", label: "Malam", Glyph: LanternCrestGlyph },
];

const MOBILE_CYCLE_ORDER: AtmosphereMode[] = ["night", "day", "auto"];

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { activePersona, openEmergencyModal } = useDreamPsi();
  const { atmosphereMode, resolvedAtmosphere, setAtmosphereMode } =
    useAtmosphere();
  const [hasSwitchedMode, setHasSwitchedMode] = useState(false);

  const homeLabel = resolvedAtmosphere === "day" ? "Hari Ini" : "Malam Ini";

  const desktopNavItems: {
    href: string;
    label: string;
    Glyph: typeof AutoCycleGlyph;
    iconClass?: string;
  }[] = [
    {
      href: "/",
      label: homeLabel,
      Glyph: resolvedAtmosphere === "day" ? SunArchGlyph : LanternCrestGlyph,
      iconClass:
        resolvedAtmosphere === "day"
          ? "dreampsi-nav-sun"
          : "dreampsi-nav-lantern",
    },
    { href: "/insights", label: "Peta Pola", Glyph: ConstellationGlyph },
    { href: "/science", label: "Pustaka", Glyph: BotanicalScrollGlyph },
    { href: "/settings", label: "Pengaturan", Glyph: SettingsAstrolabeGlyph },
  ];

  const activeModeIndex = Math.max(
    0,
    ATMOSPHERE_OPTIONS.findIndex((opt) => opt.value === atmosphereMode)
  );

  const currentMobileOpt =
    ATMOSPHERE_OPTIONS.find((opt) => opt.value === atmosphereMode) ??
    ATMOSPHERE_OPTIONS[0];

  function handleCycleMobileAtmosphere() {
    const idx = MOBILE_CYCLE_ORDER.indexOf(atmosphereMode);
    const next = MOBILE_CYCLE_ORDER[(idx + 1) % MOBILE_CYCLE_ORDER.length];
    setHasSwitchedMode(true);
    setAtmosphereMode(next);
  }

  const isActive = (href: string) => {
    if (href === "/") {
      return pathname === "/" || pathname === "/checkin/tonight";
    }
    return pathname.startsWith(href);
  };

  const MobileCycleGlyph =
    atmosphereMode === "auto"
      ? AutoCycleGlyph
      : atmosphereMode === "day"
        ? SunArchGlyph
        : MoonCrestGlyph;

  return (
    <div className="flex min-h-screen flex-col">
      <header
        className="sticky top-0 z-30 border-b border-[var(--hairline)]/60 backdrop-blur-md transition-colors duration-500 ease-out"
        style={{
          background:
            "linear-gradient(to bottom, color-mix(in srgb, var(--canvas) 92%, transparent) 0%, color-mix(in srgb, var(--canvas) 78%, transparent) 78%, transparent 100%)",
        }}
      >
        <div className="mx-auto flex w-full max-w-[1640px] items-center justify-between gap-3 px-3 py-2.5 sm:px-5 lg:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <Link
              href="/"
              aria-label="DreamPsi — Beranda"
              className="group inline-flex shrink-0 items-center rounded-lg py-1 transition-opacity hover:opacity-85"
            >
              <DreamPsiLogo
                variant="lockup-horizontal"
                markClassName="h-7 w-7 shrink-0"
                wordmarkClassName="text-[21px] sm:text-[22px]"
              />
            </Link>
            <span className="hidden truncate text-xs text-[var(--ink-secondary)] sm:inline">
              · {activePersona.name} · {activePersona.role}
            </span>
          </div>

          <nav
            aria-label="Navigasi utama"
            className="hidden items-center gap-7 md:flex"
          >
            {desktopNavItems.map((item) => {
              const Glyph = item.Glyph;
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  data-active={active ? "true" : undefined}
                  className={`dreampsi-nav-link group/nav relative inline-flex items-center gap-1.5 py-2 text-sm transition-colors ${
                    active
                      ? "font-medium text-[var(--ink)]"
                      : "text-[var(--ink-secondary)] hover:text-[var(--ink)]"
                  }`}
                >
                  <Glyph
                    className={`h-3.5 w-3.5 transition-opacity ${
                      active
                        ? "text-[var(--accent-calm)] opacity-100"
                        : "opacity-80 group-hover/nav:opacity-100"
                    } ${item.iconClass ?? ""}`}
                  />
                  <span>{item.label}</span>
                  <span
                    aria-hidden="true"
                    className={`dreampsi-nav-indicator pointer-events-none absolute inset-x-0 -bottom-0.5 h-[2px] origin-center rounded-full bg-[var(--accent-calm)] ${
                      active
                        ? "scale-x-100 opacity-100"
                        : "scale-x-0 opacity-0 group-hover/nav:scale-x-50 group-hover/nav:opacity-45"
                    }`}
                  />
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-2.5 sm:gap-3.5">
            {/* Desktop Atmosphere Segmented Switcher */}
            <div
              role="group"
              aria-label="Atmosfer tampilan"
              className="relative hidden grid-cols-3 items-center rounded-full bg-[var(--surface)]/85 p-0.5 ring-1 ring-inset ring-[var(--hairline)] backdrop-blur-xs md:grid"
            >
              <span
                aria-hidden="true"
                className="dreampsi-mode-pill pointer-events-none absolute inset-y-0.5 left-0.5 w-[calc((100%-4px)/3)] rounded-full bg-[var(--surface-raised)]"
                style={{ transform: `translateX(${activeModeIndex * 100}%)` }}
              />
              {ATMOSPHERE_OPTIONS.map((opt) => {
                const Glyph = opt.Glyph;
                const selected = atmosphereMode === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => {
                      setHasSwitchedMode(true);
                      setAtmosphereMode(opt.value);
                    }}
                    aria-pressed={selected}
                    className={`dreampsi-mode-btn relative z-10 inline-flex items-center justify-center gap-1 rounded-full px-3 py-1.5 text-xs transition-colors ${
                      selected
                        ? "font-medium text-[var(--ink)]"
                        : "text-[var(--ink-secondary)] hover:text-[var(--ink)]"
                    }`}
                  >
                    <span
                      key={
                        selected && hasSwitchedMode
                          ? `${opt.value}-on`
                          : opt.value
                      }
                      className={`dreampsi-mode-icon dreampsi-mode-icon--${opt.value} inline-flex ${
                        selected && hasSwitchedMode
                          ? "dreampsi-mode-icon-selected"
                          : ""
                      }`}
                    >
                      <Glyph className="h-3 w-3" />
                    </span>
                    <span>{opt.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Mobile Atmosphere Cycle Pill (>= 44x44px, clear icon + label) */}
            <button
              type="button"
              onClick={handleCycleMobileAtmosphere}
              aria-label={`Ubah atmosfer tampilan (saat ini ${currentMobileOpt.label})`}
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1.5 rounded-full bg-[var(--surface)]/90 px-3 text-xs font-medium text-[var(--ink)] ring-1 ring-inset ring-[var(--hairline)] backdrop-blur-xs transition-colors hover:bg-[var(--surface-raised)] md:hidden"
            >
              <MobileCycleGlyph className="h-3.5 w-3.5 text-[var(--accent-warm)]" />
              <span>{currentMobileOpt.label}</span>
              <ChevronsUpDown
                className="h-3 w-3 text-[var(--ink-muted)]"
                strokeWidth={1.6}
              />
            </button>

            <button
              type="button"
              onClick={openEmergencyModal}
              aria-label="Bantuan Darurat 119"
              className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center gap-1.5 rounded-full px-2.5 text-xs font-medium text-[var(--crisis)] transition-colors hover:bg-[var(--crisis-bg)] sm:px-3"
            >
              <SanctuaryShieldGlyph className="h-4 w-4" />
              <span className="hidden sm:inline">Bantuan 119</span>
              <span className="sm:hidden">119</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1640px] flex-1 px-3 pb-24 pt-3 sm:px-5 lg:px-6 md:pb-8 md:pt-4">
        {children}
      </main>

      <footer className="hidden border-t border-[var(--hairline)] md:block">
        <div className="mx-auto flex w-full max-w-[1640px] flex-wrap items-center justify-between gap-2 px-3 py-4 text-xs text-[var(--ink-secondary)] sm:px-5 lg:px-6">
          <p>
            DreamPsi (didampingi {activePersona.name}) adalah AI pendamping
            refleksi berbasis ilmu psikologi, bukan psikolog klinis (UU No.
            23/2022) dan tidak memberikan diagnosis medis.
          </p>
          <button
            type="button"
            onClick={openEmergencyModal}
            className="font-medium text-[var(--ink)] underline decoration-[var(--hairline)] underline-offset-4 transition-opacity hover:opacity-80"
          >
            Layanan krisis resmi: Kemenkes Healing 119 ext. 8
          </button>
        </div>
      </footer>

      {/* Mobile Bottom Navigation: 4 distinct icons (stroke 1.5) */}
      <nav
        aria-label="Navigasi seluler"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-[var(--hairline)] bg-[var(--surface-raised)]/95 px-2 pb-[max(0.45rem,env(safe-area-inset-bottom))] pt-1.5 backdrop-blur-md md:hidden"
      >
        <div className="grid grid-cols-4 gap-1">
          <Link
            href="/"
            data-active={isActive("/") ? "true" : undefined}
            aria-current={isActive("/") ? "page" : undefined}
            className={`dreampsi-nav-link group/nav relative flex min-h-[48px] flex-col items-center justify-center gap-1 rounded-xl py-1 text-[11px] transition-colors ${
              isActive("/")
                ? "font-medium text-[var(--accent-calm)]"
                : "text-[var(--ink-secondary)] hover:text-[var(--ink)]"
            }`}
          >
            {resolvedAtmosphere === "day" ? (
              <SunArchGlyph className="dreampsi-nav-sun h-4 w-4" />
            ) : (
              <MoonCrestGlyph className="dreampsi-nav-lantern h-4 w-4" />
            )}
            <span>{homeLabel}</span>
            <span
              aria-hidden="true"
              className={`dreampsi-nav-indicator pointer-events-none h-[2px] w-6 origin-center rounded-full bg-[var(--accent-calm)] ${
                isActive("/") ? "scale-x-100 opacity-100" : "scale-x-0 opacity-0"
              }`}
            />
          </Link>

          <Link
            href="/insights"
            data-active={isActive("/insights") ? "true" : undefined}
            aria-current={isActive("/insights") ? "page" : undefined}
            className={`dreampsi-nav-link group/nav relative flex min-h-[48px] flex-col items-center justify-center gap-1 rounded-xl py-1 text-[11px] transition-colors ${
              isActive("/insights")
                ? "font-medium text-[var(--accent-calm)]"
                : "text-[var(--ink-secondary)] hover:text-[var(--ink)]"
            }`}
          >
            <ConstellationGlyph className="h-4 w-4" />
            <span>Peta Pola</span>
            <span
              aria-hidden="true"
              className={`dreampsi-nav-indicator pointer-events-none h-[2px] w-6 origin-center rounded-full bg-[var(--accent-calm)] ${
                isActive("/insights")
                  ? "scale-x-100 opacity-100"
                  : "scale-x-0 opacity-0"
              }`}
            />
          </Link>

          <Link
            href="/science"
            data-active={isActive("/science") ? "true" : undefined}
            aria-current={isActive("/science") ? "page" : undefined}
            className={`dreampsi-nav-link group/nav relative flex min-h-[48px] flex-col items-center justify-center gap-1 rounded-xl py-1 text-[11px] transition-colors ${
              isActive("/science")
                ? "font-medium text-[var(--accent-calm)]"
                : "text-[var(--ink-secondary)] hover:text-[var(--ink)]"
            }`}
          >
            <BookOpen className="h-4 w-4" strokeWidth={1.5} />
            <span>Pustaka</span>
            <span
              aria-hidden="true"
              className={`dreampsi-nav-indicator pointer-events-none h-[2px] w-6 origin-center rounded-full bg-[var(--accent-calm)] ${
                isActive("/science")
                  ? "scale-x-100 opacity-100"
                  : "scale-x-0 opacity-0"
              }`}
            />
          </Link>

          <Link
            href="/settings"
            data-active={isActive("/settings") ? "true" : undefined}
            aria-current={isActive("/settings") ? "page" : undefined}
            className={`dreampsi-nav-link group/nav relative flex min-h-[48px] flex-col items-center justify-center gap-1 rounded-xl py-1 text-[11px] transition-colors ${
              isActive("/settings")
                ? "font-medium text-[var(--accent-calm)]"
                : "text-[var(--ink-secondary)] hover:text-[var(--ink)]"
            }`}
          >
            <SlidersHorizontal className="h-4 w-4" strokeWidth={1.5} />
            <span>Pengaturan</span>
            <span
              aria-hidden="true"
              className={`dreampsi-nav-indicator pointer-events-none h-[2px] w-6 origin-center rounded-full bg-[var(--accent-calm)] ${
                isActive("/settings")
                  ? "scale-x-100 opacity-100"
                  : "scale-x-0 opacity-0"
              }`}
            />
          </Link>
        </div>
      </nav>
    </div>
  );
}
