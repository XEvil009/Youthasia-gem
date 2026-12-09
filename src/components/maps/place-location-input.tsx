"use client";

import { useMapsLibrary } from "@vis.gl/react-google-maps";
import { useCallback, useId, useState } from "react";
import { useLocale } from "../locale-provider";
import { handleMapsApiError } from "./quota-guard";
import { useAutocompleteSuggestions } from "./use-autocomplete-suggestions";

export interface SelectedPlaceLocation {
  label: string;
  formattedAddress: string;
  location: google.maps.LatLngLiteral;
}

interface PlaceLocationInputProps {
  id: string;
  value: string;
  onChange: (value: string) => void;
  onPlaceSelect?: (place: SelectedPlaceLocation) => void;
  placeholder?: string;
  required?: boolean;
  className?: string;
  ariaDescribedBy?: string;
}

export function PlaceLocationInput({
  id,
  value,
  onChange,
  onPlaceSelect,
  placeholder,
  required,
  className,
  ariaDescribedBy,
}: PlaceLocationInputProps) {
  const placesLib = useMapsLibrary("places");
  const { locale } = useLocale();
  const listboxId = useId();
  const [focused, setFocused] = useState(false);

  const { suggestions, isLoading, error, retry, resetSession } =
    useAutocompleteSuggestions(value, {
      includedRegionCodes: ["IN"],
      language: locale,
      region: "IN",
    });

  const handleSelectSuggestion = useCallback(
    async (suggestion: google.maps.places.AutocompleteSuggestion) => {
      const prediction = suggestion.placePrediction;
      if (!prediction) return;

      const labelText = prediction.text.text;
      onChange(labelText);
      setFocused(false);

      if (!placesLib || !onPlaceSelect) {
        resetSession();
        return;
      }

      const place = prediction.toPlace();
      try {
        await place.fetchFields({
          fields: ["displayName", "formattedAddress", "location"],
        });

        const rawLocation = place.location;
        if (rawLocation) {
          const lat =
            typeof rawLocation.lat === "function"
              ? rawLocation.lat()
              : rawLocation.lat;
          const lng =
            typeof rawLocation.lng === "function"
              ? rawLocation.lng()
              : rawLocation.lng;

          if (typeof lat === "number" && typeof lng === "number") {
            onPlaceSelect({
              label: place.displayName ?? labelText,
              formattedAddress: place.formattedAddress ?? labelText,
              location: { lat, lng },
            });
          }
        }
      } catch (err: unknown) {
        handleMapsApiError(err);
        console.error("Place detail fetch halted:", err);
      } finally {
        resetSession();
      }
    },
    [placesLib, onChange, onPlaceSelect, resetSession],
  );

  const showDropdown = focused && (suggestions.length > 0 || error !== null);

  return (
    <div className="relative">
      <input
        id={id}
        type="text"
        role="combobox"
        aria-expanded={showDropdown}
        aria-controls={listboxId}
        aria-autocomplete="list"
        aria-describedby={ariaDescribedBy}
        required={required}
        value={value}
        onFocus={() => setFocused(true)}
        onBlur={() => {
          window.setTimeout(() => setFocused(false), 160);
        }}
        onChange={(e) => {
          onChange(e.target.value);
          setFocused(true);
        }}
        placeholder={placeholder}
        className={className}
      />

      {isLoading && focused && (
        <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-[10px] font-medium text-[var(--ycs-color-muted)]">
          Searching...
        </span>
      )}

      {showDropdown && (
        <div
          id={listboxId}
          role="listbox"
          className="absolute right-0 left-0 z-30 mt-1 max-h-56 overflow-y-auto rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-white shadow-lg"
        >
          {error ? (
            <div className="flex items-center justify-between gap-2 px-3 py-2 text-xs text-[var(--ycs-color-danger)]">
              <span>Location suggestions unavailable.</span>
              <button
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault();
                  retry();
                }}
                className="font-semibold underline"
              >
                Retry
              </button>
            </div>
          ) : (
            suggestions.map((suggestion) => {
              const prediction = suggestion.placePrediction;
              if (!prediction) return null;
              return (
                <button
                  key={prediction.placeId || prediction.text.text}
                  type="button"
                  role="option"
                  aria-selected={false}
                  onMouseDown={(e) => {
                    e.preventDefault();
                    void handleSelectSuggestion(suggestion);
                  }}
                  className="block w-full border-b border-[var(--ycs-color-border)]/60 px-3 py-2 text-left text-xs text-[var(--ycs-color-text)] last:border-b-0 hover:bg-[var(--ycs-color-surface)]"
                >
                  {prediction.text.text}
                </button>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
