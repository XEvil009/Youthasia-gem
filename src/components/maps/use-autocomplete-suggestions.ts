"use client";

import { useMapsLibrary } from "@vis.gl/react-google-maps";
import { useCallback, useEffect, useRef, useState } from "react";
import { handleMapsApiError } from "./quota-guard";

export interface UseAutocompleteSuggestionsReturn {
  suggestions: google.maps.places.AutocompleteSuggestion[];
  isLoading: boolean;
  error: Error | null;
  retry: () => void;
  resetSession: () => void;
  placesReady: boolean;
}

interface SettledAutocompleteState {
  key: string;
  suggestions: google.maps.places.AutocompleteSuggestion[];
  error: Error | null;
}

function serializeLatLngVal(
  pt: google.maps.LatLng | google.maps.LatLngLiteral | null | undefined,
): string {
  if (!pt) return "";
  const lat = typeof pt.lat === "function" ? pt.lat() : pt.lat;
  const lng = typeof pt.lng === "function" ? pt.lng() : pt.lng;
  return `${lat},${lng}`;
}

function serializeAutocompleteOptions(
  opts: Partial<google.maps.places.AutocompleteRequest>,
): string {
  return [
    opts.language ?? "",
    opts.region ?? "",
    String(opts.inputOffset ?? ""),
    opts.includedPrimaryTypes?.join(",") ?? "",
    opts.includedRegionCodes?.join(",") ?? "",
    serializeLatLngVal(opts.origin),
  ].join("|");
}

export function useAutocompleteSuggestions(
  inputString: string,
  requestOptions: Partial<google.maps.places.AutocompleteRequest> = {},
): UseAutocompleteSuggestionsReturn {
  const placesLib = useMapsLibrary("places");

  const sessionTokenRef =
    useRef<google.maps.places.AutocompleteSessionToken | null>(null);
  const lastFetchedKeyRef = useRef<string | null>(null);
  const requestOptionsRef = useRef(requestOptions);

  useEffect(() => {
    requestOptionsRef.current = requestOptions;
  });

  const [settled, setSettled] = useState<SettledAutocompleteState | null>(null);
  const [retryCount, setRetryCount] = useState(0);

  const trimmed = inputString.trim();
  const optionsKey = serializeAutocompleteOptions(requestOptions);
  const requestKey =
    trimmed.length >= 2 ? `${trimmed}::${optionsKey}::${retryCount}` : "";

  useEffect(() => {
    if (!placesLib || !requestKey) {
      if (!requestKey) {
        lastFetchedKeyRef.current = null;
      }
      return;
    }

    if (lastFetchedKeyRef.current === requestKey) return;

    let cancelled = false;
    let completed = false;

    const timerId = window.setTimeout(() => {
      if (cancelled) return;
      lastFetchedKeyRef.current = requestKey;

      const { AutocompleteSessionToken, AutocompleteSuggestion } = placesLib;
      if (!sessionTokenRef.current) {
        sessionTokenRef.current = new AutocompleteSessionToken();
      }

      const request: google.maps.places.AutocompleteRequest = {
        ...requestOptionsRef.current,
        input: trimmed,
        sessionToken: sessionTokenRef.current,
      };

      AutocompleteSuggestion.fetchAutocompleteSuggestions(request)
        .then((res) => {
          if (cancelled) return;
          completed = true;
          setSettled({
            key: requestKey,
            suggestions: res.suggestions ?? [],
            error: null,
          });
        })
        .catch((err: unknown) => {
          if (cancelled) return;
          completed = true;
          handleMapsApiError(err);
          console.error("Autocomplete request failed:", err);
          setSettled({
            key: requestKey,
            suggestions: [],
            error: err instanceof Error ? err : new Error(String(err)),
          });
        });
    }, 260);

    return () => {
      cancelled = true;
      window.clearTimeout(timerId);
      if (!completed && lastFetchedKeyRef.current === requestKey) {
        lastFetchedKeyRef.current = null;
      }
    };
  }, [placesLib, trimmed, requestKey]);

  const retry = useCallback(() => {
    lastFetchedKeyRef.current = null;
    setRetryCount((count) => count + 1);
  }, []);

  const resetSession = useCallback(() => {
    sessionTokenRef.current = null;
    lastFetchedKeyRef.current = null;
    setSettled(null);
  }, []);

  const isCurrentSettled = settled?.key === requestKey;

  return {
    suggestions: requestKey && isCurrentSettled ? settled.suggestions : [],
    isLoading: Boolean(placesLib && requestKey && !isCurrentSettled),
    error: requestKey && isCurrentSettled ? settled.error : null,
    retry,
    resetSession,
    placesReady: Boolean(placesLib),
  };
}
