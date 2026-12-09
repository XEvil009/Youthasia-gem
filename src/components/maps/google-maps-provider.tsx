"use client";

import { APIProvider } from "@vis.gl/react-google-maps";
import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { useLocale } from "../locale-provider";
import {
  GMP_QUOTA_EVENT,
  installMapsQuotaInterceptors,
} from "./quota-guard";

interface GoogleMapsConfigState {
  apiKey: string;
  configLoaded: boolean;
  quotaExceeded: boolean;
}

const DEFAULT_CONFIG: GoogleMapsConfigState = {
  apiKey: process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY?.trim() ?? "",
  configLoaded: Boolean(process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY?.trim()),
  quotaExceeded: false,
};

let cachedClientApiKey: string | null =
  process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY?.trim() || null;

const GoogleMapsConfigContext =
  createContext<GoogleMapsConfigState>(DEFAULT_CONFIG);

export function useGoogleMapsConfig(): GoogleMapsConfigState {
  return useContext(GoogleMapsConfigContext);
}

export function GoogleMapsRootProvider({ children }: { children: ReactNode }) {
  const [apiKey, setApiKey] = useState<string>(cachedClientApiKey ?? "");
  const [configLoaded, setConfigLoaded] = useState<boolean>(
    cachedClientApiKey !== null,
  );
  const [quotaExceeded, setQuotaExceeded] = useState<boolean>(false);

  useEffect(() => {
    installMapsQuotaInterceptors();

    const handleQuotaEvent = () => {
      setQuotaExceeded(true);
    };

    window.addEventListener(GMP_QUOTA_EVENT, handleQuotaEvent);
    return () => {
      window.removeEventListener(GMP_QUOTA_EVENT, handleQuotaEvent);
    };
  }, []);

  useEffect(() => {
    if (cachedClientApiKey !== null) return;

    let cancelled = false;
    fetch("/api/maps-config", { cache: "no-store" })
      .then(async (res) => {
        if (!res.ok) return { apiKey: "" };
        return (await res.json()) as { apiKey?: string };
      })
      .then((data) => {
        if (cancelled) return;
        const resolved = typeof data.apiKey === "string" ? data.apiKey.trim() : "";
        cachedClientApiKey = resolved;
        setApiKey(resolved);
        setConfigLoaded(true);
      })
      .catch(() => {
        if (cancelled) return;
        cachedClientApiKey = "";
        setConfigLoaded(true);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <GoogleMapsConfigContext.Provider
      value={{ apiKey, configLoaded, quotaExceeded }}
    >
      {quotaExceeded && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{" "}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{" "}
            for instructions to update your account.
          </span>
        </div>
      )}
      {children}
    </GoogleMapsConfigContext.Provider>
  );
}

const MAPS_LIBRARIES = ["marker", "places", "routes"];

export function YcsMapsScope({
  children,
  fallback,
}: {
  children: ReactNode;
  fallback?: ReactNode;
}) {
  const { apiKey, configLoaded } = useGoogleMapsConfig();
  const { locale } = useLocale();

  if (!apiKey) {
    if (!configLoaded && fallback) {
      return <>{fallback}</>;
    }
    return <>{fallback ?? children}</>;
  }

  return (
    <APIProvider
      apiKey={apiKey}
      language={locale}
      region="IN"
      libraries={MAPS_LIBRARIES}
    >
      {children}
    </APIProvider>
  );
}
