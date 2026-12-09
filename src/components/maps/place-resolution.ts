"use client";

import { handleMapsApiError } from "./quota-guard";

export interface ResolvedPlaceHub {
  query: string;
  placeId: string;
  displayName: string;
  formattedAddress: string;
  location: google.maps.LatLngLiteral;
}

// Ephemeral in-memory session cache only (never persisted to localStorage).
const sessionPlaceCache: Record<string, ResolvedPlaceHub> = {};
const inFlightPlaceLookups: Record<string, Promise<ResolvedPlaceHub | null>> = {};

export function normalizeLocationQuery(city: string, state = "West Bengal"): string {
  const cleaned = city.trim();
  const lower = cleaned.toLowerCase();

  if (lower.includes("salt lake") || lower.includes("sector v")) {
    return "Salt Lake Sector V, Kolkata, West Bengal, India";
  }
  if (lower.includes("remote india") && lower.includes("kolkata")) {
    return "Kolkata, West Bengal, India";
  }
  if (lower.includes("india")) {
    return cleaned;
  }
  return `${cleaned}, ${state}, India`;
}

export function getCachedPlaceHub(query: string): ResolvedPlaceHub | undefined {
  return sessionPlaceCache[query];
}

function extractLatLngLiteral(
  location: google.maps.LatLng | google.maps.LatLngLiteral | null | undefined,
): google.maps.LatLngLiteral | null {
  if (!location) return null;
  const lat =
    typeof location.lat === "function" ? location.lat() : location.lat;
  const lng =
    typeof location.lng === "function" ? location.lng() : location.lng;

  if (typeof lat !== "number" || typeof lng !== "number") return null;
  return { lat, lng };
}

export async function resolveHubWithPlacesSdk(
  placesLib: google.maps.PlacesLibrary,
  query: string,
): Promise<ResolvedPlaceHub | null> {
  const normalized = query.trim();
  if (!normalized) return null;

  const cached = sessionPlaceCache[normalized];
  if (cached) return cached;

  const existingPromise = inFlightPlaceLookups[normalized];
  if (existingPromise) {
    return existingPromise;
  }

  const lookupPromise = placesLib.Place.searchByText({
    textQuery: normalized,
    fields: ["id", "displayName", "formattedAddress", "location"],
    region: "IN",
    maxResultCount: 1,
  })
    .then(({ places }) => {
      const firstPlace = places?.[0];
      if (!firstPlace) return null;

      const coords = extractLatLngLiteral(firstPlace.location);
      if (!coords) return null;

      const resolved: ResolvedPlaceHub = {
        query: normalized,
        placeId: firstPlace.id ?? normalized,
        displayName: firstPlace.displayName ?? normalized,
        formattedAddress: firstPlace.formattedAddress ?? normalized,
        location: coords,
      };
      sessionPlaceCache[normalized] = resolved;
      return resolved;
    })
    .catch((err: unknown) => {
      handleMapsApiError(err);
      console.error("Places Text Search halted for query:", normalized, err);
      return null;
    })
    .finally(() => {
      delete inFlightPlaceLookups[normalized];
    });

  inFlightPlaceLookups[normalized] = lookupPromise;
  return lookupPromise;
}
