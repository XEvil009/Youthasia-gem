"use client";

import {
  InfoWindow,
  Map as GoogleMap,
  Pin,
  useMap,
  useMapsLibrary,
} from "@vis.gl/react-google-maps";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { formatJobCompensation } from "@/modules/platform/salary";
import type { YcsJob } from "@/modules/platform/types";
import { ArrowRightIcon } from "../icons";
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

const Z_INDEX_SELECTED = 1000;
const Z_INDEX_HOVER = 999;

interface HubGroup {
  query: string;
  cityLabel: string;
  jobs: YcsJob[];
}

interface ResolvedHubGroup extends HubGroup {
  resolved: ResolvedPlaceHub;
  zIndex: number;
}

function formatDurationMinutes(durationMillis: number): string {
  const totalMinutes = Math.max(1, Math.round(durationMillis / 60000));
  if (totalMinutes < 60) {
    return `${totalMinutes} min`;
  }
  const hours = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  return mins > 0 ? `${hours} hr ${mins} min` : `${hours} hr`;
}

function MapViewportFitter({
  hubs,
  hasActiveRoute,
}: {
  hubs: ResolvedHubGroup[];
  hasActiveRoute: boolean;
}) {
  const map = useMap();
  const lastBoundsKeyRef = useRef<string>("");

  const boundsKey = hubs.map((h) => h.query).join("|");

  useEffect(() => {
    if (!map || hubs.length === 0 || hasActiveRoute) return;
    if (lastBoundsKeyRef.current === boundsKey) return;
    lastBoundsKeyRef.current = boundsKey;

    if (hubs.length === 1) {
      map.panTo(hubs[0].resolved.location);
      map.setZoom(12);
      return;
    }

    const bounds = new google.maps.LatLngBounds();
    hubs.forEach((hub) => {
      bounds.extend(hub.resolved.location);
    });
    map.fitBounds(bounds, 64);
  }, [map, hubs, boundsKey, hasActiveRoute]);

  return null;
}

function JobsLocationMapInner({ jobs }: { jobs: readonly YcsJob[] }) {
  const placesLib = useMapsLibrary("places");

  const [resolvedMap, setResolvedMap] = useState<
    Record<string, ResolvedPlaceHub>
  >({});
  const [selectedQuery, setSelectedQuery] = useState<string | null>(null);
  const [hoveredQuery, setHoveredQuery] = useState<string | null>(null);
  const [selectedMarker, setSelectedMarker] =
    useState<google.maps.marker.AdvancedMarkerElement | null>(null);
  const [infoOpen, setInfoOpen] = useState(false);

  // Commute estimator controls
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

  const hubGroups = useMemo<HubGroup[]>(() => {
    const groupsByQuery: Record<string, HubGroup> = {};
    for (const job of jobs) {
      const query = normalizeLocationQuery(job.city, job.state);
      if (!groupsByQuery[query]) {
        groupsByQuery[query] = {
          query,
          cityLabel: job.city,
          jobs: [],
        };
      }
      groupsByQuery[query].jobs.push(job);
    }
    return Object.values(groupsByQuery);
  }, [jobs]);

  const uniqueQueriesKey = hubGroups.map((g) => g.query).join("|");

  useEffect(() => {
    if (!placesLib || hubGroups.length === 0) return;

    let cancelled = false;
    const queriesToResolve = hubGroups.map((g) => g.query);

    void Promise.all(
      queriesToResolve.map(async (query) => {
        const cached = getCachedPlaceHub(query);
        if (cached) return cached;
        return resolveHubWithPlacesSdk(placesLib, query);
      }),
    ).then((results) => {
      if (cancelled) return;
      setResolvedMap((prev) => {
        const next: Record<string, ResolvedPlaceHub> = { ...prev };
        let changed = false;
        for (const item of results) {
          if (item && !next[item.query]) {
            next[item.query] = item;
            changed = true;
          }
        }
        return changed ? next : prev;
      });
    });

    return () => {
      cancelled = true;
    };
  }, [placesLib, hubGroups, uniqueQueriesKey]);

  const resolvedHubs = useMemo<ResolvedHubGroup[]>(() => {
    const items: Array<HubGroup & { resolved: ResolvedPlaceHub }> = [];
    for (const group of hubGroups) {
      const resolved = resolvedMap[group.query] ?? getCachedPlaceHub(group.query);
      if (resolved) {
        items.push({ ...group, resolved });
      }
    }
    return items
      .sort((a, b) => b.resolved.location.lat - a.resolved.location.lat)
      .map((item, idx) => ({ ...item, zIndex: idx + 1 }));
  }, [hubGroups, resolvedMap]);

  const activeHub = useMemo(() => {
    if (resolvedHubs.length === 0) return null;
    if (selectedQuery) {
      const found = resolvedHubs.find((h) => h.query === selectedQuery);
      if (found) return found;
    }
    return resolvedHubs[0];
  }, [resolvedHubs, selectedQuery]);

  const handleMarkerClick = useCallback(
    (query: string, marker: google.maps.marker.AdvancedMarkerElement) => {
      setSelectedQuery(query);
      setSelectedMarker(marker);
      setInfoOpen(true);
    },
    [],
  );

  const handleComputeCommute = () => {
    if (!activeHub) return;
    const trimmed = originText.trim();
    if (!trimmed && !originPlace) return;
    const originInput = originPlace?.location ?? `${trimmed}, India`;
    setActiveRouteOrigin(originInput);
    setComputeNonce((n) => n + 1);
  };

  const handleClearCommute = () => {
    setOriginText("");
    setOriginPlace(null);
    setActiveRouteOrigin(null);
    setComputeNonce(0);
    setRouteStatus({ loading: false, details: null, error: null });
  };

  return (
    <div className="mt-8 space-y-5">
      {/* Commute Estimator Toolbar */}
      <div className="rounded-[var(--ycs-radius-card)] border border-[var(--ycs-color-border)] bg-white p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end">
          <div className="flex-1">
            <label
              htmlFor="jobs-map-commute-origin"
              className="block text-xs font-semibold text-[var(--ycs-color-primary)]"
            >
              Estimate commute from your locality to{" "}
              <span className="text-[var(--ycs-color-accent-ink)]">
                {activeHub ? activeHub.cityLabel : "selected job hub"}
              </span>
            </label>
            <div className="mt-1.5">
              <PlaceLocationInput
                id="jobs-map-commute-origin"
                value={originText}
                onChange={(val) => {
                  setOriginText(val);
                  setOriginPlace(null);
                }}
                onPlaceSelect={(place) => {
                  setOriginPlace(place);
                  setOriginText(place.formattedAddress || place.label);
                }}
                placeholder="e.g. Sealdah Station, Howrah Maidan, Behala, Salt Lake"
                className="w-full rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-3 py-2 text-sm text-[var(--ycs-color-text)] focus:border-[var(--ycs-color-primary)] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div
              role="group"
              aria-label="Commute travel mode"
              className="inline-flex rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] p-1"
            >
              {(["DRIVING", "TRANSIT"] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setTravelMode(mode)}
                  className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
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
              onClick={handleComputeCommute}
              disabled={!activeHub || (!originText.trim() && !originPlace)}
              className="rounded-[var(--ycs-radius-control)] bg-[var(--ycs-color-primary)] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[var(--ycs-color-primary-hover)] disabled:opacity-50 whitespace-nowrap"
            >
              {routeStatus.loading ? "Calculating..." : "Calculate Commute"}
            </button>

            {computeNonce > 0 && (
              <button
                type="button"
                onClick={handleClearCommute}
                className="rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-white px-3 py-2 text-xs font-semibold text-[var(--ycs-color-muted)] hover:text-[var(--ycs-color-primary)] whitespace-nowrap"
              >
                Clear route
              </button>
            )}
          </div>
        </div>

        {(routeStatus.details || routeStatus.error) && (
          <div className="mt-3 border-t border-[var(--ycs-color-border)] pt-3 text-xs">
            {routeStatus.error ? (
              <p className="text-[var(--ycs-color-warning)]">
                {routeStatus.error}
              </p>
            ) : (
              routeStatus.details && (
                <div className="flex flex-wrap items-center gap-4 text-[var(--ycs-color-primary)]">
                  <span>
                    Estimated distance:{" "}
                    <strong className="font-mono-tabular">
                      {(routeStatus.details.distanceMeters / 1000).toFixed(1)} km
                    </strong>
                  </span>
                  <span>
                    Estimated travel time (
                    {travelMode === "DRIVING" ? "Drive" : "Transit"}):{" "}
                    <strong className="font-mono-tabular">
                      {formatDurationMinutes(routeStatus.details.durationMillis)}
                    </strong>
                  </span>
                </div>
              )
            )}
          </div>
        )}
      </div>

      {/* Interactive Map + Active Hub Sidebar */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="overflow-hidden rounded-[var(--ycs-radius-card)] border border-[var(--ycs-color-border)] bg-white lg:col-span-8">
          {resolvedHubs.length === 0 ? (
            <div className="flex h-[460px] w-full flex-col items-center justify-center bg-[var(--ycs-color-surface)] px-6 text-center">
              <p className="text-sm font-semibold text-[var(--ycs-color-primary)]">
                {jobs.length === 0
                  ? "No matching vacancies to map"
                  : "Resolving verified job hub locations via Google Maps..."}
              </p>
              <p className="mt-1 text-xs text-[var(--ycs-color-muted)]">
                {jobs.length === 0
                  ? "Reset your filters above to view approved openings across West Bengal and India."
                  : "Coordinates are fetched dynamically from Google Places for each active hiring corridor."}
              </p>
            </div>
          ) : (
            <div className="h-[460px] w-full">
              <GoogleMap
                mapId="DEMO_MAP_ID"
                defaultCenter={resolvedHubs[0].resolved.location}
                defaultZoom={7}
                gestureHandling="greedy"
                mapTypeControl={false}
                streetViewControl={false}
                internalUsageAttributionIds={["gmp_mcp_codeassist_v1_aistudio"]}
                onClick={() => setInfoOpen(false)}
                className="h-full w-full"
              >
                <MapViewportFitter
                  hubs={resolvedHubs}
                  hasActiveRoute={computeNonce > 0}
                />

                {resolvedHubs.map((hub) => {
                  const isSelected = activeHub?.query === hub.query;
                  const isHovered = hoveredQuery === hub.query;
                  const zIndex = isSelected
                    ? Z_INDEX_SELECTED
                    : isHovered
                      ? Z_INDEX_HOVER
                      : hub.zIndex;

                  return (
                    <AdvancedMarkerWithRef
                      key={hub.query}
                      position={hub.resolved.location}
                      zIndex={zIndex}
                      title={`${hub.cityLabel} (${hub.jobs.length} ${hub.jobs.length === 1 ? "role" : "roles"})`}
                      onMouseEnter={() => setHoveredQuery(hub.query)}
                      onMouseLeave={() => setHoveredQuery(null)}
                      onMarkerClick={(marker) =>
                        handleMarkerClick(hub.query, marker)
                      }
                    >
                      <Pin
                        background={isSelected ? "#d4af37" : "#101d3a"}
                        borderColor={isSelected ? "#101d3a" : "#d4af37"}
                        glyphColor={isSelected ? "#101d3a" : "#ffffff"}
                        glyphText={String(hub.jobs.length)}
                      />
                    </AdvancedMarkerWithRef>
                  );
                })}

                {infoOpen && selectedMarker && activeHub && (
                  <InfoWindow
                    anchor={selectedMarker}
                    pixelOffset={[0, -4]}
                    onCloseClick={() => setInfoOpen(false)}
                  >
                    <div className="max-w-[260px] p-1 text-[var(--ycs-color-text)]">
                      <p className="text-[11px] font-semibold text-[var(--ycs-color-muted)]">
                        {activeHub.resolved.formattedAddress}
                      </p>
                      <p className="mt-1 text-sm font-semibold text-[var(--ycs-color-primary)]">
                        {activeHub.jobs.length}{" "}
                        {activeHub.jobs.length === 1
                          ? "approved vacancy"
                          : "approved vacancies"}
                      </p>
                      <ul className="mt-2 space-y-1.5 border-t border-[var(--ycs-color-border)] pt-2">
                        {activeHub.jobs.map((job) => (
                          <li key={job.id} className="text-xs">
                            <Link
                              href={`/jobs/${job.slug}`}
                              className="font-semibold text-[var(--ycs-color-info)] hover:underline"
                            >
                              {job.title}
                            </Link>
                            <span className="block text-[11px] text-[var(--ycs-color-muted)]">
                              {job.workMode} · {formatJobCompensation(job)}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </InfoWindow>
                )}

                <RouteCommuteLayer
                  origin={activeRouteOrigin}
                  destination={activeHub?.resolved.location ?? null}
                  travelMode={travelMode}
                  computeNonce={computeNonce}
                  onStatusChange={setRouteStatus}
                />
              </GoogleMap>
            </div>
          )}
        </div>

        {/* Hub List Drawer */}
        <div className="space-y-3 lg:col-span-4">
          <div className="rounded-[var(--ycs-radius-card)] border border-[var(--ycs-color-border)] bg-white p-5">
            <h2 className="font-display text-xl font-semibold text-[var(--ycs-color-primary)]">
              Hiring Locations ({resolvedHubs.length})
            </h2>
            <p className="mt-1 text-xs text-[var(--ycs-color-muted)]">
              Select a hub to inspect open vacancies or calculate commute time from your neighbourhood.
            </p>

            <div className="mt-4 max-h-[345px] space-y-3 overflow-y-auto pr-1">
              {hubGroups.map((group) => {
                const resolved =
                  resolvedMap[group.query] ?? getCachedPlaceHub(group.query);
                const isSelected = activeHub?.query === group.query;
                return (
                  <div
                    key={group.query}
                    className={`rounded-[var(--ycs-radius-control)] border p-3.5 transition-colors ${
                      isSelected
                        ? "border-[var(--ycs-color-primary)] bg-[var(--ycs-color-ivory)]/60"
                        : "border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)]"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedQuery(group.query);
                        setInfoOpen(false);
                      }}
                      className="flex w-full items-start justify-between gap-2 text-left"
                    >
                      <div>
                        <p className="text-sm font-semibold text-[var(--ycs-color-primary)]">
                          {group.cityLabel}
                        </p>
                        <p className="mt-0.5 text-[11px] text-[var(--ycs-color-muted)]">
                          {resolved
                            ? resolved.formattedAddress
                            : "Locating area..."}
                        </p>
                      </div>
                      <span className="font-mono-tabular shrink-0 text-xs font-semibold text-[var(--ycs-color-accent-ink)]">
                        {group.jobs.length}{" "}
                        {group.jobs.length === 1 ? "job" : "jobs"}
                      </span>
                    </button>

                    <div className="mt-2.5 space-y-1.5 border-t border-[var(--ycs-color-border)] pt-2.5">
                      {group.jobs.map((job) => (
                        <Link
                          key={job.id}
                          href={`/jobs/${job.slug}`}
                          className="flex items-center justify-between gap-2 text-xs font-medium text-[var(--ycs-color-primary)] hover:underline underline-offset-4"
                        >
                          <span className="truncate">{job.title}</span>
                          <ArrowRightIcon className="h-3.5 w-3.5 shrink-0 text-[var(--ycs-color-muted)]" />
                        </Link>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function JobsLocationMap({ jobs }: { jobs: readonly YcsJob[] }) {
  return (
    <YcsMapsScope
      fallback={
        <div className="mt-8 flex h-[460px] w-full items-center justify-center rounded-[var(--ycs-radius-card)] border border-[var(--ycs-color-border)] bg-white px-6 text-center text-sm text-[var(--ycs-color-muted)]">
          Initializing interactive Google Maps explorer...
        </div>
      }
    >
      <JobsLocationMapInner jobs={jobs} />
    </YcsMapsScope>
  );
}
