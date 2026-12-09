"use client";

import { useMap, useMapsLibrary } from "@vis.gl/react-google-maps";
import { useEffect, useRef, useState } from "react";
import { handleMapsApiError } from "./quota-guard";

export interface RouteSummaryDetails {
  distanceMeters: number;
  durationMillis: number;
}

interface RouteCommuteLayerProps {
  origin: string | google.maps.LatLngLiteral | null;
  destination: string | google.maps.LatLngLiteral | null;
  travelMode: "DRIVING" | "TRANSIT";
  computeNonce: number;
  onStatusChange?: (state: {
    loading: boolean;
    details: RouteSummaryDetails | null;
    error: string | null;
  }) => void;
}

type ComputeRoutesPromise = ReturnType<
  typeof google.maps.routes.Route.computeRoutes
>;

function serializeEndpoint(
  endpoint: string | google.maps.LatLngLiteral | null,
): string {
  if (!endpoint) return "";
  if (typeof endpoint === "string") return endpoint.trim();
  return `${endpoint.lat},${endpoint.lng}`;
}

export function RouteCommuteLayer({
  origin,
  destination,
  travelMode,
  computeNonce,
  onStatusChange,
}: RouteCommuteLayerProps) {
  const map = useMap();
  const routesLib = useMapsLibrary("routes");

  const polylinesRef = useRef<google.maps.Polyline[]>([]);
  const lastFetchedKeyRef = useRef<string | null>(null);
  const inFlightRef = useRef<{
    key: string;
    promise: ComputeRoutesPromise;
  } | null>(null);

  const originRef = useRef(origin);
  const destinationRef = useRef(destination);
  const onStatusChangeRef = useRef(onStatusChange);

  useEffect(() => {
    originRef.current = origin;
    destinationRef.current = destination;
    onStatusChangeRef.current = onStatusChange;
  });

  const [settled, setSettled] = useState<{
    key: string;
    details: RouteSummaryDetails | null;
    error: string | null;
  } | null>(null);

  const originKey = serializeEndpoint(origin);
  const destKey = serializeEndpoint(destination);
  const requestKey =
    originKey && destKey && computeNonce > 0
      ? `${originKey}->${destKey}:${travelMode}:${computeNonce}`
      : "";

  const isLoading = Boolean(
    routesLib && map && requestKey && settled?.key !== requestKey,
  );

  useEffect(() => {
    if (!requestKey) {
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
      lastFetchedKeyRef.current = null;
      inFlightRef.current = null;
      onStatusChangeRef.current?.({
        loading: false,
        details: null,
        error: null,
      });
      return;
    }

    if (!routesLib || !map) {
      polylinesRef.current.forEach((p) => p.setMap(null));
      return;
    }

    if (lastFetchedKeyRef.current === requestKey) {
      polylinesRef.current.forEach((p) => {
        if (p.getMap() !== map) p.setMap(map);
      });
      return;
    }

    let cancelled = false;
    const reusesInFlight = inFlightRef.current?.key === requestKey;
    let activePromise: ComputeRoutesPromise;

    onStatusChangeRef.current?.({
      loading: true,
      details: null,
      error: null,
    });

    if (reusesInFlight && inFlightRef.current) {
      activePromise = inFlightRef.current.promise;
    } else {
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
      lastFetchedKeyRef.current = null;

      const request: google.maps.routes.ComputeRoutesRequest = {
        origin: originRef.current as string | google.maps.LatLngLiteral,
        destination: destinationRef.current as string | google.maps.LatLngLiteral,
        travelMode,
        fields:
          travelMode === "TRANSIT"
            ? ["path", "distanceMeters", "durationMillis", "viewport", "legs"]
            : ["path", "distanceMeters", "durationMillis", "viewport"],
      };

      activePromise = routesLib.Route.computeRoutes(request);
      inFlightRef.current = { key: requestKey, promise: activePromise };
    }

    activePromise
      .then(({ routes }) => {
        if (cancelled) return;
        if (inFlightRef.current?.key === requestKey) {
          inFlightRef.current = null;
        }
        lastFetchedKeyRef.current = requestKey;

        const primaryRoute = routes?.[0];
        if (!primaryRoute) {
          const message =
            travelMode === "TRANSIT"
              ? "Transit schedule routing is unavailable for this corridor. Try Drive mode."
              : "No drivable route found between these locations.";
          setSettled({ key: requestKey, details: null, error: message });
          onStatusChangeRef.current?.({
            loading: false,
            details: null,
            error: message,
          });
          return;
        }

        const newPolylines = primaryRoute.createPolylines();
        newPolylines.forEach((polyline: google.maps.Polyline) => {
          if (travelMode !== "TRANSIT") {
            polyline.setOptions({
              strokeColor: "#101d3a",
              strokeOpacity: 0.9,
              strokeWeight: 5,
            });
          }
          polyline.setMap(map);
        });
        polylinesRef.current = newPolylines;

        if (primaryRoute.viewport) {
          map.fitBounds(primaryRoute.viewport);
        }

        const details: RouteSummaryDetails = {
          distanceMeters: primaryRoute.distanceMeters ?? 0,
          durationMillis: primaryRoute.durationMillis ?? 0,
        };
        setSettled({ key: requestKey, details, error: null });
        onStatusChangeRef.current?.({
          loading: false,
          details,
          error: null,
        });
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        if (inFlightRef.current?.key === requestKey) {
          inFlightRef.current = null;
        }
        lastFetchedKeyRef.current = requestKey;
        handleMapsApiError(err);
        console.error("Error computing commute route:", err);
        const message =
          "Unable to calculate route right now. Verify the origin locality and try again.";
        setSettled({ key: requestKey, details: null, error: message });
        onStatusChangeRef.current?.({
          loading: false,
          details: null,
          error: message,
        });
      });

    return () => {
      cancelled = true;
    };
  }, [routesLib, map, requestKey, travelMode]);

  useEffect(() => {
    return () => {
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
    };
  }, []);

  if (isLoading) {
    return null;
  }

  return null;
}
