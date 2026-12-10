"use client";

import Link from "next/link";
import {
  createContext,
  useCallback,
  useContext,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";

export const COOKIE_CONSENT_STORAGE_KEY = "ycs_cookie_consent_v1";
export const COOKIE_POLICY_VERSION = "2026-12";
const CONSENT_EVENT_NAME = "ycs-cookie-consent-change";

export type CookieConsentStatus =
  | "unset"
  | "essential_only"
  | "granted"
  | "withdrawn";

export interface CookieConsentState {
  necessary: true;
  analytics: boolean;
  mapsInteractive: boolean;
  status: CookieConsentStatus;
  policyVersion: string;
  updatedAt: string | null;
}

const DEFAULT_CONSENT_STATE: CookieConsentState = {
  necessary: true,
  analytics: false,
  mapsInteractive: false,
  status: "unset",
  policyVersion: COOKIE_POLICY_VERSION,
  updatedAt: null,
};

let cachedRawSnapshot: string | null = null;
let cachedParsedSnapshot: CookieConsentState = DEFAULT_CONSENT_STATE;

function parseConsentPayload(raw: string | null): CookieConsentState {
  if (!raw) return DEFAULT_CONSENT_STATE;
  try {
    const parsed = JSON.parse(raw) as Partial<CookieConsentState>;
    const status: CookieConsentStatus =
      parsed.status === "granted" ||
      parsed.status === "essential_only" ||
      parsed.status === "withdrawn"
        ? parsed.status
        : "unset";
    return {
      necessary: true,
      analytics: Boolean(parsed.analytics),
      mapsInteractive: Boolean(parsed.mapsInteractive),
      status,
      policyVersion:
        typeof parsed.policyVersion === "string"
          ? parsed.policyVersion
          : COOKIE_POLICY_VERSION,
      updatedAt:
        typeof parsed.updatedAt === "string" ? parsed.updatedAt : null,
    };
  } catch {
    return DEFAULT_CONSENT_STATE;
  }
}

function getClientConsentSnapshot(): CookieConsentState {
  if (typeof window === "undefined") return DEFAULT_CONSENT_STATE;
  try {
    const raw = window.localStorage.getItem(COOKIE_CONSENT_STORAGE_KEY);
    if (raw !== cachedRawSnapshot) {
      cachedRawSnapshot = raw;
      cachedParsedSnapshot = parseConsentPayload(raw);
    }
    return cachedParsedSnapshot;
  } catch {
    return DEFAULT_CONSENT_STATE;
  }
}

function getServerConsentSnapshot(): CookieConsentState {
  return DEFAULT_CONSENT_STATE;
}

function subscribeConsent(callback: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const handleStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === COOKIE_CONSENT_STORAGE_KEY) {
      callback();
    }
  };
  const handleCustom = () => callback();

  window.addEventListener("storage", handleStorage);
  window.addEventListener(CONSENT_EVENT_NAME, handleCustom);
  return () => {
    window.removeEventListener("storage", handleStorage);
    window.removeEventListener(CONSENT_EVENT_NAME, handleCustom);
  };
}

function subscribeHydration(): () => void {
  return () => {};
}

function persistConsentState(next: CookieConsentState) {
  if (typeof window === "undefined") return;
  try {
    const serialized = JSON.stringify(next);
    window.localStorage.setItem(COOKIE_CONSENT_STORAGE_KEY, serialized);
    cachedRawSnapshot = serialized;
    cachedParsedSnapshot = next;
  } catch {
    // Ignore restricted storage mode gracefully
  }
  window.dispatchEvent(new Event(CONSENT_EVENT_NAME));
}

function clearConsentState() {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(COOKIE_CONSENT_STORAGE_KEY);
    cachedRawSnapshot = null;
    cachedParsedSnapshot = DEFAULT_CONSENT_STATE;
  } catch {
    // Ignore storage removal errors
  }
  window.dispatchEvent(new Event(CONSENT_EVENT_NAME));
}

interface CookieConsentContextValue {
  consent: CookieConsentState;
  isClientReady: boolean;
  isModalOpen: boolean;
  openPreferences: () => void;
  closePreferences: () => void;
  acceptAll: () => void;
  selectEssentialOnly: () => void;
  saveCustomPreferences: (prefs: {
    analytics: boolean;
    mapsInteractive: boolean;
  }) => void;
  withdrawOptionalConsent: () => void;
  resetConsentPrompt: () => void;
}

const CookieConsentContext = createContext<CookieConsentContextValue | null>(
  null,
);

export function CookieConsentProvider({ children }: { children: ReactNode }) {
  const consent = useSyncExternalStore(
    subscribeConsent,
    getClientConsentSnapshot,
    getServerConsentSnapshot,
  );
  const isClientReady = useSyncExternalStore(
    subscribeHydration,
    () => true,
    () => false,
  );
  const [isModalOpen, setIsModalOpen] = useState(false);

  const openPreferences = useCallback(() => setIsModalOpen(true), []);
  const closePreferences = useCallback(() => setIsModalOpen(false), []);

  const acceptAll = useCallback(() => {
    persistConsentState({
      necessary: true,
      analytics: true,
      mapsInteractive: true,
      status: "granted",
      policyVersion: COOKIE_POLICY_VERSION,
      updatedAt: new Date().toISOString(),
    });
    setIsModalOpen(false);
  }, []);

  const selectEssentialOnly = useCallback(() => {
    persistConsentState({
      necessary: true,
      analytics: false,
      mapsInteractive: false,
      status: "essential_only",
      policyVersion: COOKIE_POLICY_VERSION,
      updatedAt: new Date().toISOString(),
    });
    setIsModalOpen(false);
  }, []);

  const saveCustomPreferences = useCallback(
    (prefs: { analytics: boolean; mapsInteractive: boolean }) => {
      const hasOptional = prefs.analytics || prefs.mapsInteractive;
      persistConsentState({
        necessary: true,
        analytics: prefs.analytics,
        mapsInteractive: prefs.mapsInteractive,
        status: hasOptional ? "granted" : "essential_only",
        policyVersion: COOKIE_POLICY_VERSION,
        updatedAt: new Date().toISOString(),
      });
      setIsModalOpen(false);
    },
    [],
  );

  const withdrawOptionalConsent = useCallback(() => {
    persistConsentState({
      necessary: true,
      analytics: false,
      mapsInteractive: false,
      status: "withdrawn",
      policyVersion: COOKIE_POLICY_VERSION,
      updatedAt: new Date().toISOString(),
    });
    setIsModalOpen(false);
  }, []);

  const resetConsentPrompt = useCallback(() => {
    clearConsentState();
    setIsModalOpen(false);
  }, []);

  const showFloatingNotice = isClientReady && consent.status === "unset" && !isModalOpen;

  return (
    <CookieConsentContext.Provider
      value={{
        consent,
        isClientReady,
        isModalOpen,
        openPreferences,
        closePreferences,
        acceptAll,
        selectEssentialOnly,
        saveCustomPreferences,
        withdrawOptionalConsent,
        resetConsentPrompt,
      }}
    >
      {children}

      {showFloatingNotice && (
        <aside
          aria-label="Cookie and browser storage preferences"
          className="fixed right-4 bottom-4 z-40 w-[calc(100%-2rem)] max-w-md rounded-[var(--ycs-radius-card)] border border-[var(--ycs-color-border)] bg-white p-4 shadow-lg"
        >
          <p className="text-xs font-semibold text-[var(--ycs-color-primary)]">
            Browser Storage &amp; Privacy Choice
          </p>
          <p className="mt-1 text-xs leading-relaxed text-[var(--ycs-color-muted)]">
            YCS uses strictly necessary storage for session security and language preferences. Optional analytics and interactive maps remain off unless enabled.{" "}
            <Link
              href="/cookie-policy"
              className="font-semibold text-[var(--ycs-color-primary)] underline underline-offset-4"
            >
              Cookie Policy
            </Link>
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={selectEssentialOnly}
              className="rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-primary)] bg-white px-3 py-1.5 text-xs font-semibold text-[var(--ycs-color-primary)] hover:bg-[var(--ycs-color-surface)] whitespace-nowrap"
            >
              Essential Only
            </button>
            <button
              type="button"
              onClick={acceptAll}
              className="rounded-[var(--ycs-radius-control)] bg-[var(--ycs-color-primary)] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[var(--ycs-color-primary-hover)] whitespace-nowrap"
            >
              Accept Optional
            </button>
            <button
              type="button"
              onClick={openPreferences}
              className="px-2 py-1.5 text-xs font-semibold text-[var(--ycs-color-muted)] underline underline-offset-4 hover:text-[var(--ycs-color-primary)] whitespace-nowrap"
            >
              Customize
            </button>
          </div>
        </aside>
      )}

      {isModalOpen && <CookiePreferencesDialog />}
    </CookieConsentContext.Provider>
  );
}

export function useCookieConsent() {
  const ctx = useContext(CookieConsentContext);
  if (!ctx) {
    throw new Error("useCookieConsent must be used inside CookieConsentProvider");
  }
  return ctx;
}

export function CookiePreferencesPanel({
  onSaved,
}: {
  onSaved?: () => void;
}) {
  const {
    consent,
    isClientReady,
    acceptAll,
    selectEssentialOnly,
    saveCustomPreferences,
    withdrawOptionalConsent,
    resetConsentPrompt,
  } = useCookieConsent();

  const [analyticsDraft, setAnalyticsDraft] = useState<boolean | null>(null);
  const [mapsDraft, setMapsDraft] = useState<boolean | null>(null);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const analyticsChecked = analyticsDraft ?? consent.analytics;
  const mapsChecked = mapsDraft ?? consent.mapsInteractive;

  const statusLabel = !isClientReady
    ? "Checking saved browser preference..."
    : consent.status === "granted"
      ? "Optional features enabled"
      : consent.status === "essential_only"
        ? "Essential storage only"
        : consent.status === "withdrawn"
          ? "Optional consent withdrawn"
          : "No preference saved yet (essential mode active)";

  return (
    <section
      aria-label="Manage cookie preferences"
      className="rounded-[var(--ycs-radius-card)] border border-[var(--ycs-color-border)] bg-white p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--ycs-color-border)] pb-4">
        <div>
          <h2 className="text-base font-semibold text-[var(--ycs-color-primary)]">
            Interactive Consent Controls
          </h2>
          <p className="mt-1 text-xs text-[var(--ycs-color-muted)]">
            Current state:{" "}
            <span className="font-semibold text-[var(--ycs-color-primary)]">
              {statusLabel}
            </span>
            {consent.updatedAt ? ` · Updated ${consent.updatedAt.slice(0, 10)}` : ""}
          </p>
        </div>
        <span className="font-mono-tabular text-xs text-[var(--ycs-color-muted)]">
          Policy v{consent.policyVersion}
        </span>
      </div>

      {savedNotice && (
        <div
          role="status"
          className="mt-4 rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-success)]/30 bg-emerald-50 px-3 py-2 text-xs font-medium text-[var(--ycs-color-success)]"
        >
          {savedNotice}
        </div>
      )}

      <div className="mt-4 space-y-3 text-xs">
        <div className="flex items-start justify-between gap-4 rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] p-3.5">
          <div>
            <p className="font-semibold text-[var(--ycs-color-primary)]">
              Strictly Necessary Security &amp; Preferences
            </p>
            <p className="mt-0.5 text-[var(--ycs-color-muted)]">
              Always active for authentication session integrity, CSRF protection, and chosen language (English, Bengali, or Hindi).
            </p>
          </div>
          <span className="font-semibold text-[var(--ycs-color-success)] whitespace-nowrap">
            Always Active
          </span>
        </div>

        <label className="flex cursor-pointer items-start justify-between gap-4 rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] p-3.5">
          <div>
            <span className="block font-semibold text-[var(--ycs-color-primary)]">
              Optional Service Diagnostics &amp; Aggregate Analytics
            </span>
            <span className="mt-0.5 block text-[var(--ycs-color-muted)]">
              Helps YCS improve regional job-board discovery speed without storing advertising profiles.
            </span>
          </div>
          <input
            type="checkbox"
            checked={analyticsChecked}
            onChange={(e) => setAnalyticsDraft(e.target.checked)}
            className="mt-1 h-4 w-4 rounded border-[var(--ycs-color-border)]"
          />
        </label>

        <label className="flex cursor-pointer items-start justify-between gap-4 rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] p-3.5">
          <div>
            <span className="block font-semibold text-[var(--ycs-color-primary)]">
              Interactive Coverage &amp; Commute Maps
            </span>
            <span className="mt-0.5 block text-[var(--ycs-color-muted)]">
              Enables interactive Google Maps Platform workplace coverage and address autocomplete helpers.
            </span>
          </div>
          <input
            type="checkbox"
            checked={mapsChecked}
            onChange={(e) => setMapsDraft(e.target.checked)}
            className="mt-1 h-4 w-4 rounded border-[var(--ycs-color-border)]"
          />
        </label>
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          onClick={() => {
            saveCustomPreferences({
              analytics: analyticsChecked,
              mapsInteractive: mapsChecked,
            });
            setAnalyticsDraft(null);
            setMapsDraft(null);
            setSavedNotice("Saved your custom browser storage preferences.");
            onSaved?.();
          }}
          className="rounded-[var(--ycs-radius-control)] bg-[var(--ycs-color-primary)] px-4 py-2 text-xs font-semibold text-white hover:bg-[var(--ycs-color-primary-hover)] whitespace-nowrap"
        >
          Save Preferences
        </button>

        <button
          type="button"
          onClick={() => {
            selectEssentialOnly();
            setAnalyticsDraft(null);
            setMapsDraft(null);
            setSavedNotice("Updated to Essential Only storage.");
            onSaved?.();
          }}
          className="rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-primary)] bg-white px-3.5 py-2 text-xs font-semibold text-[var(--ycs-color-primary)] hover:bg-[var(--ycs-color-surface)] whitespace-nowrap"
        >
          Essential Only
        </button>

        <button
          type="button"
          onClick={() => {
            acceptAll();
            setAnalyticsDraft(null);
            setMapsDraft(null);
            setSavedNotice("Optional analytics and interactive map preferences enabled.");
            onSaved?.();
          }}
          className="rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-3.5 py-2 text-xs font-semibold text-[var(--ycs-color-primary)] whitespace-nowrap"
        >
          Accept Optional
        </button>

        {(consent.status === "granted" || consent.status === "essential_only") && (
          <button
            type="button"
            onClick={() => {
              withdrawOptionalConsent();
              setAnalyticsDraft(null);
              setMapsDraft(null);
              setSavedNotice("Optional consent withdrawn.");
              onSaved?.();
            }}
            className="px-2 py-2 text-xs font-semibold text-[var(--ycs-color-danger)] underline underline-offset-4 whitespace-nowrap"
          >
            Withdraw Consent
          </button>
        )}

        {consent.status !== "unset" && (
          <button
            type="button"
            onClick={() => {
              resetConsentPrompt();
              setAnalyticsDraft(null);
              setMapsDraft(null);
              setSavedNotice("Saved preference cleared.");
            }}
            className="px-2 py-2 text-xs font-semibold text-[var(--ycs-color-muted)] underline underline-offset-4 whitespace-nowrap"
          >
            Reset Choice
          </button>
        )}
      </div>
    </section>
  );
}

function CookiePreferencesDialog() {
  const { closePreferences } = useCookieConsent();

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Cookie preference manager"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4"
    >
      <div className="w-full max-w-xl space-y-3 rounded-[var(--ycs-radius-card)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-ivory)] p-4 shadow-xl">
        <div className="flex items-center justify-between px-1">
          <p className="font-display text-lg font-semibold text-[var(--ycs-color-primary)]">
            Privacy &amp; Cookie Settings
          </p>
          <button
            type="button"
            onClick={closePreferences}
            className="rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-white px-3 py-1 text-xs font-semibold text-[var(--ycs-color-primary)]"
          >
            Close
          </button>
        </div>
        <CookiePreferencesPanel onSaved={closePreferences} />
      </div>
    </div>
  );
}
