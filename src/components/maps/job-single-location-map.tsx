"use client";

import {
  InfoWindow,
  Map as GoogleMap,
  Pin,
  useMapsLibrary,
} from "@vis.gl/react-google-maps";
import { useCallback, useEffect, useState } from "react";
import type { YcsJob } from "@/modules/platform/types";
import { AdvancedMarkerWithRef } from "./advanced-marker-with-ref";
import { YcsMapsScope } from "./google-maps-provider";
import {
  PlaceLocationInput,
  type SelectedPlaceLocation,
} from "./place-location-input";
import {
  getCachedPlaceHub,
  normalizeLocationQuery,
  resolveHubWithPlacesSdk,
  type ResolvedPlaceHub,
} from "./place-resolution";
import {
  RouteCommuteLayer,
  type RouteSummaryDetails,
} from "./route-commute-layer";

function formatDurationMinutes(durationMillis: number): string {
  const totalMinutes = Math.max(1, Math.round(durationMillis / 60000));
  if (totalMinutes < 60) {
    return `${totalMinutes} min`;
  }
  const hours = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  return mins > 0 ? `${hours} hr ${mins} min` : `${hours} hr`;
}

function JobSingleLocationMapInner({ job }: { job: YcsJob }) {
  const placesLib = useMapsLibrary("places");
  const query = normalizeLocationQuery(job.city, job.state);

  const [resolvedHub, setResolvedHub] = useState<ResolvedPlaceHub | null>(
    () => getCachedPlaceHub(query) ?? null,
  );
  const [selectedMarker, setSelectedMarker] =
    useState<google.maps.marker.AdvancedMarkerElement | null>(null);
  const [infoOpen, setInfoOpen] = useState(false);

  const [originText, setOriginText] = useState("");
  const [originPlace, setOriginPlace] = useState<SelectedPlaceLocation | null>(
    null,
  );
  const [travelMode, setTravelMode] = useState<"DRIVING" | "TRANSIT">(
    "DRIVING",
  );
  const [activeRouteOrigin, setActiveRouteOrigin] = useState<
    string | google.maps.LatLngLiteral | null
  >(null);
  const [computeNonce, setComputeNonce] = useState(0);
  const [routeStatus, setRouteStatus] = useState<{
    loading: boolean;
    details: RouteSummaryDetails | null;
    error: string | null;
  }>({ loading: false, details: null, error: null });

  useEffect(() => {
    if (!placesLib) return;
    let cancelled = false;

    void resolveHubWithPlacesSdk(placesLib, query).then((result) => {
      if (!cancelled && result) {
        setResolvedHub(result);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [placesLib, query]);

  const handleMarkerClick = useCallback(
    (marker: google.maps.marker.AdvancedMarkerElement) => {
      setSelectedMarker(marker);
      setInfoOpen((prev) => !prev);
    },
    [],
  );

  const handleCalculate = () => {
    const trimmed = originText.trim();
    if (!resolvedHub || (!trimmed && !originPlace)) return;
    setActiveRouteOrigin(originPlace?.location ?? `${trimmed}, India`);
    setComputeNonce((n) => n + 1);
  };

  const handleClear = () => {
    setOriginText("");
    setOriginPlace(null);
    setActiveRouteOrigin(null);
    setComputeNonce(0);
    setRouteStatus({ loading: false, details: null, error: null });
  };

  return (
    <section className="mt-8 rounded-[var(--ycs-radius-card)] border border-[var(--ycs-color-border)] bg-white p-6 sm:p-8">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <p className="text-xs font-semibold tracking-wider text-[var(--ycs-color-accent-ink)] uppercase">
            Worksite &amp; Commute Preview
          </p>
          <h2 className="mt-1 font-display text-2xl font-semibold text-[var(--ycs-color-primary)]">
            {job.city}, {job.state}
          </h2>
        </div>
        {resolvedHub && (
          <p className="text-xs text-[var(--ycs-color-muted)]">
            {resolvedHub.formattedAddress}
          </p>
        )}
      </div>

      {/* Commute Estimator */}
      <div className="mt-4 flex flex-col gap-3 rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] p-4 sm:flex-row sm:items-end">
        <div className="flex-1">
          <label
            htmlFor="single-job-commute-origin"
            className="block text-xs font-semibold text-[var(--ycs-color-primary)]"
          >
            Check commute from your area
          </label>
          <div className="mt-1">
            <PlaceLocationInput
              id="single-job-commute-origin"
              value={originText}
              onChange={(val) => {
                setOriginText(val);
                setOriginPlace(null);
              }}
              onPlaceSelect={(place) => {
                setOriginPlace(place);
                setOriginText(place.formattedAddress || place.label);
              }}
              placeholder="Enter starting neighbourhood or station"
              className="w-full rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-white px-3 py-2 text-xs text-[var(--ycs-color-text)] focus:border-[var(--ycs-color-primary)] focus:outline-none"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="Travel mode"
            className="inline-flex rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-white p-0.5"
          >
            {(["DRIVING", "TRANSIT"] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setTravelMode(mode)}
                className={`rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                  travelMode === mode
                    ? "bg-[var(--ycs-color-primary)] text-white"
                    : "text-[var(--ycs-color-muted)] hover:text-[var(--ycs-color-primary)]"
                }`}
              >
                {mode === "DRIVING" ? "Drive" : "Transit"}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleCalculate}
            disabled={!resolvedHub || (!originText.trim() && !originPlace)}
            className="rounded-[var(--ycs-radius-control)] bg-[var(--ycs-color-primary)] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[var(--ycs-color-primary-hover)] disabled:opacity-50 whitespace-nowrap"
          >
            {routeStatus.loading ? "Checking..." : "Check Route"}
          </button>

          {computeNonce > 0 && (
            <button
              type="button"
              onClick={handleClear}
              className="text-xs font-semibold text-[var(--ycs-color-muted)] hover:text-[var(--ycs-color-primary)]"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      {(routeStatus.details || routeStatus.error) && (
        <div className="mt-3 text-xs">
          {routeStatus.error ? (
            <p className="text-[var(--ycs-color-warning)]">
              {routeStatus.error}
            </p>
          ) : (
            routeStatus.details && (
              <p className="font-medium text-[var(--ycs-color-primary)]">
                Commute estimate:{" "}
                <span className="font-mono-tabular font-semibold">
                  {(routeStatus.details.distanceMeters / 1000).toFixed(1)} km
                </span>{" "}
                ·{" "}
                <span className="font-mono-tabular font-semibold">
                  {formatDurationMinutes(routeStatus.details.durationMillis)}
                </span>{" "}
                ({travelMode === "DRIVING" ? "by road" : "via public transit"})
              </p>
            )
          )}
        </div>
      )}

      <div className="mt-4 overflow-hidden rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)]">
        {!resolvedHub ? (
          <div className="flex h-[320px] w-full items-center justify-center bg-[var(--ycs-color-surface)] px-6 text-center text-xs text-[var(--ycs-color-muted)]">
            Resolving workplace corridor on Google Maps...
          </div>
        ) : (
          <div className="h-[320px] w-full">
            <GoogleMap
              mapId="DEMO_MAP_ID"
              defaultCenter={resolvedHub.location}
              defaultZoom={12}
              gestureHandling="greedy"
              mapTypeControl={false}
              streetViewControl={false}
              internalUsageAttributionIds={["gmp_mcp_codeassist_v1_aistudio"]}
              onClick={() => setInfoOpen(false)}
              className="h-full w-full"
            >
              <AdvancedMarkerWithRef
                position={resolvedHub.location}
                title={`${job.employerDisplay} — ${job.city}`}
                onMarkerClick={handleMarkerClick}
              >
                <Pin
                  background="#101d3a"
                  borderColor="#d4af37"
                  glyphColor="#d4af37"
                />
              </AdvancedMarkerWithRef>

              {infoOpen && selectedMarker && (
                <InfoWindow
                  anchor={selectedMarker}
                  pixelOffset={[0, -4]}
                  onCloseClick={() => setInfoOpen(false)}
                >
                  <div className="max-w-[230px] p-1 text-xs">
                    <p className="font-semibold text-[var(--ycs-color-primary)]">
                      {job.title}
                    </p>
                    <p className="mt-0.5 text-[var(--ycs-color-muted)]">
                      {job.employerDisplay}
                    </p>
                    <p className="mt-1 text-[11px] text-[var(--ycs-color-muted)]">
                      {resolvedHub.formattedAddress} · {job.workMode}
                    </p>
                  </div>
                </InfoWindow>
              )}

              <RouteCommuteLayer
                origin={activeRouteOrigin}
                destination={resolvedHub.location}
                travelMode={travelMode}
                computeNonce={computeNonce}
                onStatusChange={setRouteStatus}
              />
            </GoogleMap>
          </div>
        )}
      </div>
    </section>
  );
}

export function JobSingleLocationMap({ job }: { job: YcsJob }) {
  return (
    <YcsMapsScope
      fallback={
        <section className="mt-8 rounded-[var(--ycs-radius-card)] border border-[var(--ycs-color-border)] bg-white p-6 text-xs text-[var(--ycs-color-muted)]">
          Loading interactive workplace map for {job.city}...
        </section>
      }
    >
      <JobSingleLocationMapInner job={job} />
    </YcsMapsScope>
  );
}
