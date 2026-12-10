"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useSyncExternalStore,
  type ReactNode,
} from "react";

export type AtmosphereMode = "auto" | "day" | "night";
export type ResolvedAtmosphere = "day" | "night";

const STORAGE_KEY = "dreampsi-atmosphere-mode";
const CHANGE_EVENT = "dreampsi-atmosphere-change";

function getClockAtmosphere(): ResolvedAtmosphere {
  const hour = new Date().getHours();
  return hour >= 6 && hour < 18 ? "day" : "night";
}

function readStoredMode(): AtmosphereMode {
  if (typeof window === "undefined") return "auto";
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === "day" || raw === "night" || raw === "auto") {
      return raw;
    }
  } catch {
    // ignore storage errors
  }
  return "auto";
}

function subscribeAtmosphere(callback: () => void) {
  window.addEventListener(CHANGE_EVENT, callback);
  window.addEventListener("storage", callback);
  const timer = window.setInterval(callback, 60_000);
  return () => {
    window.removeEventListener(CHANGE_EVENT, callback);
    window.removeEventListener("storage", callback);
    window.clearInterval(timer);
  };
}

function getModeSnapshot(): AtmosphereMode {
  return readStoredMode();
}

function getServerModeSnapshot(): AtmosphereMode {
  return "auto";
}

function getResolvedSnapshot(): ResolvedAtmosphere {
  const mode = readStoredMode();
  if (mode === "day" || mode === "night") return mode;
  return getClockAtmosphere();
}

function getServerResolvedSnapshot(): ResolvedAtmosphere {
  return "night";
}

interface AtmosphereContextValue {
  atmosphereMode: AtmosphereMode;
  resolvedAtmosphere: ResolvedAtmosphere;
  setAtmosphereMode: (mode: AtmosphereMode) => void;
}

const AtmosphereContext = createContext<AtmosphereContextValue | null>(null);

export function useAtmosphere() {
  const ctx = useContext(AtmosphereContext);
  if (!ctx) {
    throw new Error("useAtmosphere harus dipakai di dalam AtmosphereProvider");
  }
  return ctx;
}

export function AtmosphereProvider({ children }: { children: ReactNode }) {
  const atmosphereMode = useSyncExternalStore(
    subscribeAtmosphere,
    getModeSnapshot,
    getServerModeSnapshot
  );

  const resolvedAtmosphere = useSyncExternalStore(
    subscribeAtmosphere,
    getResolvedSnapshot,
    getServerResolvedSnapshot
  );

  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute("data-atmosphere", resolvedAtmosphere);

    const themeColor = resolvedAtmosphere === "day" ? "#F5F1E8" : "#111720";
    let meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    if (!meta) {
      meta = document.createElement("meta");
      meta.name = "theme-color";
      document.head.appendChild(meta);
    }
    meta.content = themeColor;
  }, [resolvedAtmosphere]);

  const setAtmosphereMode = useCallback((next: AtmosphereMode) => {
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // ignore storage errors
    }
    window.dispatchEvent(new Event(CHANGE_EVENT));
  }, []);

  return (
    <AtmosphereContext.Provider
      value={{
        atmosphereMode,
        resolvedAtmosphere,
        setAtmosphereMode,
      }}
    >
      {children}
    </AtmosphereContext.Provider>
  );
}
