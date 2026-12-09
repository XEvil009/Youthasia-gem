"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { UI_COPY, type LocalizedUiCopy } from "@/modules/platform/i18n";
import type { LocaleCode } from "@/modules/platform/types";

interface LocaleContextValue {
  locale: LocaleCode;
  setLocale: (next: LocaleCode) => void;
  copy: LocalizedUiCopy;
}

const LocaleContext = createContext<LocaleContextValue | null>(null);
const STORAGE_KEY = "ycs_locale_v2";
const LOCALE_EVENT = "ycs:locale-change";

function subscribe(callback: () => void) {
  const onStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY) callback();
  };
  window.addEventListener("storage", onStorage);
  window.addEventListener(LOCALE_EVENT, callback);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(LOCALE_EVENT, callback);
  };
}

function getSnapshot(): LocaleCode {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === "en" || saved === "bn" || saved === "hi") {
      return saved;
    }
  } catch {
    // Ignore storage errors
  }
  return "en";
}

function getServerSnapshot(): LocaleCode {
  return "en";
}

export function LocaleProvider({ children }: { children: ReactNode }) {
  const locale = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  const setLocale = useCallback((next: LocaleCode) => {
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Ignore storage write errors
    }
    document.documentElement.lang = next;
    window.dispatchEvent(new Event(LOCALE_EVENT));
  }, []);

  return (
    <LocaleContext.Provider
      value={{
        locale,
        setLocale,
        copy: UI_COPY[locale],
      }}
    >
      {children}
    </LocaleContext.Provider>
  );
}

export function useLocale() {
  const ctx = useContext(LocaleContext);
  if (!ctx) {
    throw new Error("useLocale must be used inside LocaleProvider");
  }
  return ctx;
}
