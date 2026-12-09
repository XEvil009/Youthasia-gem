"use client";

import {
  InfoWindow,
  Map as GoogleMap,
  Pin,
  useMap,
  useMapsLibrary,
} from "@vis.gl/react-google-maps";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { ArrowRightIcon } from "../icons";
import { AdvancedMarkerWithRef } from "./advanced-marker-with-ref";
import { YcsMapsScope } from "./google-maps-provider";
import {
  getCachedPlaceHub,
  resolveHubWithPlacesSdk,
  type ResolvedPlaceHub,
} from "./place-resolution";

interface CorridorPreset {
  id: string;
  label: string;
  query: string;
  focus: string;
}

const YCS_CORRIDORS: readonly CorridorPreset[] = [
  {
    id: "kolkata-hq",
    label: "Kolkata Regional Hub",
    query: "Kolkata, West Bengal, India",
    focus: "Executive search, BFSI, HR advisory & corporate intake",
  },
  {
    id: "sector-v",
    label: "Salt Lake Sector V",
    query: "Salt Lake Sector V, Kolkata, West Bengal, India",
    focus: "IT, software engineering & SaaS support hiring",
  },
  {
    id: "howrah",
    label: "Howrah Industrial",
    query: "Howrah, West Bengal, India",
    focus: "Precision manufacturing, accounts & plant staffing",
  },
  {
    id: "durgapur",
    label: "Durgapur Belt",
    query: "Durgapur, West Bengal, India",
    focus: "Industrial QA, safety & engineering operations",
  },
  {
    id: "dankuni",
    label: "Dankuni Logistics",
    query: "Dankuni, West Bengal, India",
    focus: "Warehousing, dispatch & regional supply chain",
  },
];

function CorridorMapCamera({ center }: { center: google.maps.LatLngLiteral }) {
  const map = useMap();
  const lat = center.lat;
  const lng = center.lng;

  useEffect(() => {
    if (!map) return;
    map.panTo({ lat, lng });
    map.setZoom(11);
  }, [map, lat, lng]);

  return null;
}

function OfficeCoverageMapInner() {
  const placesLib = useMapsLibrary("places");
  const [selectedCorridorId, setSelectedCorridorId] =
    useState<string>("kolkata-hq");
  const [resolvedById, setResolvedById] = useState<
    Record<string, ResolvedPlaceHub>
  >(() => {
    const initial: Record<string, ResolvedPlaceHub> = {};
    for (const item of YCS_CORRIDORS) {
      const cached = getCachedPlaceHub(item.query);
      if (cached) initial[item.id] = cached;
    }
    return initial;
  });
  const [selectedMarker, setSelectedMarker] =
    useState<google.maps.marker.AdvancedMarkerElement | null>(null);
  const [infoOpen, setInfoOpen] = useState(false);

  const selectedCorridor =
    YCS_CORRIDORS.find((c) => c.id === selectedCorridorId) ?? YCS_CORRIDORS[0];

  useEffect(() => {
    if (!placesLib) return;
    const cached = getCachedPlaceHub(selectedCorridor.query);
    if (cached) return;

    let cancelled = false;
    void resolveHubWithPlacesSdk(placesLib, selectedCorridor.query).then(
      (result) => {
        if (cancelled || !result) return;
        setResolvedById((prev) => ({
          ...prev,
          [selectedCorridor.id]: result,
        }));
      },
    );

    return () => {
      cancelled = true;
    };
  }, [placesLib, selectedCorridor.id, selectedCorridor.query]);

  const activeHub =
    resolvedById[selectedCorridor.id] ??
    getCachedPlaceHub(selectedCorridor.query) ??
    null;

  const fallbackHub =
    activeHub ??
    Object.values(resolvedById)[0] ??
    getCachedPlaceHub(YCS_CORRIDORS[0].query) ??
    null;

  const handleMarkerClick = useCallback(
    (id: string, marker: google.maps.marker.AdvancedMarkerElement) => {
      setSelectedCorridorId(id);
      setSelectedMarker(marker);
      setInfoOpen(true);
    },
    [],
  );

  return (
    <div className="rounded-[var(--ycs-radius-card)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-ivory)]/50 p-6 sm:p-8">
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <p className="text-xs font-semibold tracking-wider text-[var(--ycs-color-accent-ink)] uppercase">
            Regional Coverage Map
          </p>
          <h3 className="mt-1 font-display text-2xl font-semibold text-[var(--ycs-color-primary)]">
            Active Hiring Corridors Across West Bengal &amp; India
          </h3>
        </div>
        <Link
          href="/jobs?view=map"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--ycs-color-primary)] hover:underline underline-offset-4 whitespace-nowrap shrink-0"
        >
          <span>Open full Job Locations &amp; Commute Map</span>
          <ArrowRightIcon className="h-3.5 w-3.5" />
        </Link>
      </div>

      <div
        role="tablist"
        aria-label="YCS regional hiring corridors"
        className="mt-5 flex flex-wrap gap-2"
      >
        {YCS_CORRIDORS.map((corridor) => {
          const isSelected = corridor.id === selectedCorridorId;
          return (
            <button
              key={corridor.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => {
                setSelectedCorridorId(corridor.id);
                setInfoOpen(false);
              }}
              className={`rounded-[var(--ycs-radius-control)] border px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                isSelected
                  ? "border-[var(--ycs-color-primary)] bg-[var(--ycs-color-primary)] text-white"
                  : "border-[var(--ycs-color-border)] bg-white text-[var(--ycs-color-primary)] hover:border-[var(--ycs-color-primary)]/50"
              }`}
            >
              {corridor.label}
            </button>
          );
        })}
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-12">
        <div className="overflow-hidden rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-white lg:col-span-8">
          {!fallbackHub ? (
            <div className="flex h-[300px] w-full items-center justify-center bg-[var(--ycs-color-surface)] px-6 text-center text-xs text-[var(--ycs-color-muted)]">
              Loading YCS regional operations map...
            </div>
          ) : (
            <div className="h-[300px] w-full">
              <GoogleMap
                mapId="DEMO_MAP_ID"
                defaultCenter={fallbackHub.location}
                defaultZoom={11}
                gestureHandling="greedy"
                mapTypeControl={false}
                streetViewControl={false}
                internalUsageAttributionIds={["gmp_mcp_codeassist_v1_aistudio"]}
                onClick={() => setInfoOpen(false)}
                className="h-full w-full"
              >
                {activeHub && <CorridorMapCamera center={activeHub.location} />}

                {YCS_CORRIDORS.map((corridor) => {
                  const hub =
                    resolvedById[corridor.id] ??
                    getCachedPlaceHub(corridor.query);
                  if (!hub) return null;
                  const isSelected = corridor.id === selectedCorridor.id;

                  return (
                    <AdvancedMarkerWithRef
                      key={corridor.id}
                      position={hub.location}
                      title={corridor.label}
                      zIndex={isSelected ? 100 : 10}
                      onMarkerClick={(marker) =>
                        handleMarkerClick(corridor.id, marker)
                      }
                    >
                      <Pin
                        background={isSelected ? "#d4af37" : "#101d3a"}
                        borderColor={isSelected ? "#101d3a" : "#d4af37"}
                        glyphColor={isSelected ? "#101d3a" : "#ffffff"}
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
                    <div className="max-w-[230px] p-1 text-xs">
                      <p className="font-semibold text-[var(--ycs-color-primary)]">
                        {selectedCorridor.label}
                      </p>
                      <p className="mt-0.5 text-[11px] text-[var(--ycs-color-muted)]">
                        {activeHub.formattedAddress}
                      </p>
                      <p className="mt-1 text-[var(--ycs-color-text)]">
                        {selectedCorridor.focus}
                      </p>
                    </div>
                  </InfoWindow>
                )}
              </GoogleMap>
            </div>
          )}
        </div>

        <div className="flex flex-col justify-between rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-white p-5 lg:col-span-4">
          <div>
            <p className="text-xs font-semibold text-[var(--ycs-color-accent-ink)]">
              Selected Corridor
            </p>
            <h4 className="mt-1 font-display text-xl font-semibold text-[var(--ycs-color-primary)]">
              {selectedCorridor.label}
            </h4>
            <p className="mt-2 text-xs leading-relaxed text-[var(--ycs-color-muted)]">
              {selectedCorridor.focus}
            </p>
            {activeHub && (
              <p className="mt-3 border-t border-[var(--ycs-color-border)] pt-3 text-xs text-[var(--ycs-color-primary)]">
                {activeHub.formattedAddress}
              </p>
            )}
          </div>

          <div className="mt-5 flex flex-wrap gap-2">
            <Link
              href="/jobs?view=map"
              className="rounded-[var(--ycs-radius-control)] bg-[var(--ycs-color-primary)] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[var(--ycs-color-primary-hover)] whitespace-nowrap"
            >
              View Jobs on Map
            </Link>
            <Link
              href="/for-employers"
              className="rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-3.5 py-2 text-xs font-semibold text-[var(--ycs-color-primary)] whitespace-nowrap"
            >
              Submit Mandate
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export function OfficeCoverageMap() {
  return (
    <YcsMapsScope
      fallback={
        <div className="rounded-[var(--ycs-radius-card)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-ivory)]/50 p-6 text-xs text-[var(--ycs-color-muted)]">
          Loading regional West Bengal &amp; India operations map...
        </div>
      }
    >
      <OfficeCoverageMapInner />
    </YcsMapsScope>
  );
}
