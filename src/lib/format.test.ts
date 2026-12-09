import { describe, expect, it } from "vitest";
import { formatIndianCurrency } from "./format";

describe("formatIndianCurrency", () => {
  it("formats INR using the Indian locale", () => {
    expect(formatIndianCurrency(125000)).toContain("1,25,000");
  });

  it("rejects non-finite values", () => {
    expect(() => formatIndianCurrency(Number.NaN)).toThrow(TypeError);
  });
});
