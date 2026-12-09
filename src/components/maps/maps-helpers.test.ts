import { describe, expect, it, vi } from "vitest";
import { normalizeLocationQuery } from "./place-resolution";
import {
  GMP_QUOTA_EVENT,
  handleMapsApiError,
  isMapsQuotaError,
} from "./quota-guard";

describe("normalizeLocationQuery", () => {
  it("normalizes Salt Lake Sector V queries to Kolkata West Bengal", () => {
    expect(normalizeLocationQuery("Kolkata (Salt Lake Sector V)")).toBe(
      "Salt Lake Sector V, Kolkata, West Bengal, India",
    );
  });

  it("normalizes Remote Kolkata entries cleanly", () => {
    expect(normalizeLocationQuery("Kolkata / Remote India")).toBe(
      "Kolkata, West Bengal, India",
    );
  });

  it("appends state and India for regional towns", () => {
    expect(normalizeLocationQuery("Howrah", "West Bengal")).toBe(
      "Howrah, West Bengal, India",
    );
    expect(normalizeLocationQuery("Durgapur", "West Bengal")).toBe(
      "Durgapur, West Bengal, India",
    );
  });
});

describe("quota-guard", () => {
  it("identifies quota exhaustion payloads and errors", () => {
    expect(isMapsQuotaError({ status: 429 })).toBe(true);
    expect(isMapsQuotaError({ status: "RESOURCE_EXHAUSTED" })).toBe(true);
    expect(isMapsQuotaError({ error: { status: "RESOURCE_EXHAUSTED" } })).toBe(
      true,
    );
    expect(isMapsQuotaError(new Error("OVER_QUERY_LIMIT"))).toBe(true);
    expect(isMapsQuotaError("OverQuotaMapError encountered")).toBe(true);
  });

  it("does not trigger false positives on standard non-quota errors", () => {
    expect(isMapsQuotaError(null)).toBe(false);
    expect(isMapsQuotaError(new Error("ZERO_RESULTS"))).toBe(false);
    expect(isMapsQuotaError({ status: 404 })).toBe(false);
  });

  it("dispatches gmp-quota-exceeded event when quota error occurs", () => {
    const listener = vi.fn();
    window.addEventListener(GMP_QUOTA_EVENT, listener);
    const triggered = handleMapsApiError({ status: "RESOURCE_EXHAUSTED" });
    window.removeEventListener(GMP_QUOTA_EVENT, listener);

    expect(triggered).toBe(true);
    expect(listener).toHaveBeenCalledTimes(1);
  });
});
