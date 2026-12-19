import { NextRequest } from "next/server";
import { describe, expect, it, vi } from "vitest";
import { POST as postIncident } from "@/app/api/monitoring/incidents/route";
import {
  redactSensitiveText,
  sanitizeErrorTelemetry,
} from "@/lib/observability/error-tracker";
import {
  buildContentSecurityPolicy,
  getSecurityHeaders,
} from "@/lib/security/security-headers";

describe("Security headers & incident observability", () => {
  it("enforces strict framing, HSTS, and upgrade-insecure-requests in production while keeping dev preview iframe-compatible", () => {
    const prodHeaders = getSecurityHeaders(true);
    const prodMap = new Map(prodHeaders.map((h) => [h.key, h.value]));
    expect(prodMap.get("X-Frame-Options")).toBe("DENY");
    expect(prodMap.get("Strict-Transport-Security")).toContain("max-age=31536000");
    expect(buildContentSecurityPolicy(true)).toContain("frame-ancestors 'none'");
    expect(buildContentSecurityPolicy(true)).toContain("upgrade-insecure-requests");
    expect(buildContentSecurityPolicy(true)).not.toContain("'unsafe-eval'");
    expect(buildContentSecurityPolicy(true)).not.toContain("img-src 'self' data: blob: https:;");
    expect(buildContentSecurityPolicy(true)).toContain("media-src 'none'");
    expect(buildContentSecurityPolicy(true)).toContain("worker-src 'self' blob:");

    const devHeaders = getSecurityHeaders(false);
    const devMap = new Map(devHeaders.map((h) => [h.key, h.value]));
    expect(devMap.has("X-Frame-Options")).toBe(false);
    expect(devMap.has("Strict-Transport-Security")).toBe(false);
    expect(devMap.get("X-Content-Type-Options")).toBe("nosniff");
    expect(buildContentSecurityPolicy(false)).not.toContain("frame-ancestors 'none'");
    expect(buildContentSecurityPolicy(false)).toContain("'unsafe-eval'");
  });

  it("redacts connection strings, bearer secrets, provider tokens, and email addresses from incident telemetry", () => {
    const redacted = redactSensitiveText(
      "Failed connecting postgres://user:pass@db.example.com:5432/ycs with Bearer secret_token_1234567890 for candidate@example.org",
    );
    expect(redacted).not.toContain("pass@db.example.com");
    expect(redacted).not.toContain("secret_token_1234567890");
    expect(redacted).not.toContain("candidate@example.org");
    expect(redacted).toContain("postgres://[REDACTED]");
    expect(redacted).toContain("Bearer [REDACTED]");
    expect(redacted).toContain("[REDACTED_EMAIL]");

    const payload = sanitizeErrorTelemetry({
      source: "client",
      severity: "fatal",
      route: "/portal",
      message: "rzp_live_1234567890abcdef failed for ops@youthasia.in",
    });
    expect(payload.severity).toBe("fatal");
    expect(payload.message).not.toContain("rzp_live_1234567890abcdef");
    expect(payload.message).not.toContain("ops@youthasia.in");
  });

  it("accepts sanitized client incidents with 202 and rejects malformed payloads with 400", async () => {
    const consoleErrorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      const badReq = new NextRequest("http://localhost:3000/api/monitoring/incidents", {
        method: "POST",
        body: "{bad-json",
        headers: { "content-type": "application/json" },
      });
      const badRes = await postIncident(badReq);
      expect(badRes.status).toBe(400);

      const goodReq = new NextRequest("http://localhost:3000/api/monitoring/incidents", {
        method: "POST",
        body: JSON.stringify({
          route: "/portal",
          severity: "error",
          message: "Portal render issue for user@example.org",
        }),
        headers: {
          "content-type": "application/json",
          "x-forwarded-for": "198.51.100.44",
        },
      });
      const goodRes = await postIncident(goodReq);
      expect(goodRes.status).toBe(202);
      const json = (await goodRes.json()) as { ok?: boolean };
      expect(json.ok).toBe(true);
    } finally {
      consoleErrorSpy.mockRestore();
    }
  });
});
