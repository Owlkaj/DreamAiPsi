"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { ApiError, getHealth, getProfile, updateProfile } from "@/lib/api";
import {
  getPersonaProfile,
  PERSONA_PROFILES,
  resolvePersonaMode,
  type PersonaProfile,
} from "@/lib/constants";
import type {
  HealthResponse,
  PersonaMode,
  UserProfile,
  VerifiedReference,
} from "@/types/dreampsi";
import { EmergencyModal } from "./EmergencyModal";
import { OnboardingModal } from "./OnboardingModal";
import { ScienceDrawer } from "./ScienceDrawer";

interface DreamPsiContextValue {
  profile: UserProfile | null;
  profileLoading: boolean;
  personaMode: PersonaMode;
  activePersona: PersonaProfile;
  switchingPersona: boolean;
  backendOnline: boolean;
  backendError: string | null;
  health: HealthResponse | null;
  swRegistered: boolean;
  refreshProfile: () => Promise<void>;
  refreshHealth: () => Promise<void>;
  setProfileState: (next: UserProfile) => void;
  switchPersonaMode: (mode: PersonaMode) => Promise<UserProfile>;
  openEmergencyModal: () => void;
  closeEmergencyModal: () => void;
  activeCitation: VerifiedReference | null;
  openCitation: (ref: VerifiedReference) => void;
  closeCitation: () => void;
}

const DreamPsiContext = createContext<DreamPsiContextValue | null>(null);

export function useDreamPsi() {
  const ctx = useContext(DreamPsiContext);
  if (!ctx) {
    throw new Error("useDreamPsi harus dipanggil di dalam DreamPsiProvider");
  }
  return ctx;
}

export function DreamPsiProvider({ children }: { children: ReactNode }) {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [profileLoading, setProfileLoading] = useState(true);
  const [switchingPersona, setSwitchingPersona] = useState(false);
  const [backendOnline, setBackendOnline] = useState(true);
  const [backendError, setBackendError] = useState<string | null>(null);
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [swRegistered, setSwRegistered] = useState(false);

  const [emergencyModalOpen, setEmergencyModalOpen] = useState(false);
  const [activeCitation, setActiveCitation] = useState<VerifiedReference | null>(
    null
  );

  const refreshHealth = useCallback(async () => {
    try {
      const h = await getHealth();
      setHealth(h);
      setBackendOnline(true);
      setBackendError(null);
    } catch (err) {
      if (err instanceof ApiError && err.isNetworkError) {
        setBackendOnline(false);
        setBackendError(err.message);
      }
      setHealth(null);
    }
  }, []);

  const refreshProfile = useCallback(async () => {
    setProfileLoading(true);
    try {
      const data = await getProfile();
      setProfile(data);
      setBackendOnline(true);
      setBackendError(null);
    } catch (err) {
      if (err instanceof ApiError && err.isNetworkError) {
        setBackendOnline(false);
        setBackendError(err.message);
      } else if (err instanceof Error) {
        setBackendError(err.message);
      }
    } finally {
      setProfileLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function init() {
      try {
        const data = await getProfile();
        if (!cancelled) {
          setProfile(data);
          setBackendOnline(true);
          setBackendError(null);
        }
      } catch (err) {
        if (!cancelled) {
          if (err instanceof ApiError && err.isNetworkError) {
            setBackendOnline(false);
            setBackendError(err.message);
          } else if (err instanceof Error) {
            setBackendError(err.message);
          }
        }
      } finally {
        if (!cancelled) setProfileLoading(false);
      }

      try {
        const h = await getHealth();
        if (!cancelled) {
          setHealth(h);
          setBackendOnline(true);
          setBackendError(null);
        }
      } catch (err) {
        if (!cancelled) {
          if (err instanceof ApiError && err.isNetworkError) {
            setBackendOnline(false);
            setBackendError(err.message);
          }
          setHealth(null);
        }
      }
    }
    void init();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (!("serviceWorker" in navigator)) return;

    navigator.serviceWorker
      .register("/sw.js", { scope: "/" })
      .then(() => {
        setSwRegistered(true);
      })
      .catch(() => {
        setSwRegistered(false);
      });
  }, []);

  const switchPersonaMode = useCallback(
    async (mode: PersonaMode): Promise<UserProfile> => {
      const prevProfile = profile;
      const meta = PERSONA_PROFILES[mode];
      setSwitchingPersona(true);
      if (prevProfile) {
        setProfile({
          ...prevProfile,
          persona_mode: mode,
          agent_name: meta.name,
          user_address_term: meta.addressTerm,
        });
      }
      try {
        const updated = await updateProfile({ persona_mode: mode });
        const normalized: UserProfile = {
          ...updated,
          persona_mode: updated.persona_mode ?? mode,
          agent_name: updated.agent_name || meta.name,
          user_address_term: updated.user_address_term || meta.addressTerm,
        };
        setProfile(normalized);
        setBackendOnline(true);
        setBackendError(null);
        return normalized;
      } catch (err) {
        if (prevProfile) {
          setProfile(prevProfile);
        }
        throw err;
      } finally {
        setSwitchingPersona(false);
      }
    },
    [profile]
  );

  const personaMode = resolvePersonaMode(profile?.persona_mode);
  const activePersona = getPersonaProfile(personaMode, {
    agentName: profile?.agent_name,
    addressTerm: profile?.user_address_term,
  });

  const openEmergencyModal = useCallback(() => setEmergencyModalOpen(true), []);
  const closeEmergencyModal = useCallback(() => setEmergencyModalOpen(false), []);
  const openCitation = useCallback((ref: VerifiedReference) => {
    setActiveCitation(ref);
  }, []);
  const closeCitation = useCallback(() => setActiveCitation(null), []);

  const showOnboarding =
    !profileLoading &&
    backendOnline &&
    profile !== null &&
    profile.consent_accepted === false;

  return (
    <DreamPsiContext.Provider
      value={{
        profile,
        profileLoading,
        personaMode,
        activePersona,
        switchingPersona,
        backendOnline,
        backendError,
        health,
        swRegistered,
        refreshProfile,
        refreshHealth,
        setProfileState: setProfile,
        switchPersonaMode,
        openEmergencyModal,
        closeEmergencyModal,
        activeCitation,
        openCitation,
        closeCitation,
      }}
    >
      {children}

      {showOnboarding && profile && (
        <OnboardingModal
          profile={profile}
          onComplete={(updated) => setProfile(updated)}
          onOpenEmergency={openEmergencyModal}
        />
      )}

      <EmergencyModal
        open={emergencyModalOpen}
        onClose={closeEmergencyModal}
      />

      <ScienceDrawer reference={activeCitation} onClose={closeCitation} />
    </DreamPsiContext.Provider>
  );
}
