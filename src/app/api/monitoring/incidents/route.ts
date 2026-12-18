import { NextRequest, NextResponse } from "next/server";
import { reportServerError } from "@/lib/observability/error-tracker";
import {
  extractPublicClientIpKey,
  recordPublicRateHit,
} from "@/lib/security/public-form-guard";

export async function POST(request: NextRequest) {
  const ipKey = extractPublicClientIpKey(request);

  try {
    const limit = await recordPublicRateHit({
      scopeKey: `mon:incidents:ip:${ipKey}`,
      maxHits: 25,
    });
    if (!limit.allowed) {
      return NextResponse.json(
        { ok: false, error: "Telemetry rate limit reached." },
        {
          status: 429,
          headers: { "Retry-After": String(limit.retryAfterSeconds) },
        },
      );
    }
  } catch {
    // Allow sanitized incident telemetry to log to stdout/webhook even if DB is temporarily degraded
  }

  let body: {
    message?: unknown;
    route?: unknown;
    digest?: unknown;
    severity?: unknown;
  };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const route =
    typeof body.route === "string" && body.route.trim()
      ? body.route.trim()
      : "/";
  const message =
    typeof body.message === "string" && body.message.trim()
      ? body.message.trim()
      : "Unhandled application runtime boundary incident.";
  const digest =
    typeof body.digest === "string" && body.digest.trim()
      ? body.digest.trim()
      : undefined;
  const severity =
    body.severity === "fatal" || body.severity === "warn" ? body.severity : "error";

  await reportServerError({
    source: "client",
    severity,
    route,
    message,
    digest,
    operation: "client_error_boundary",
  });

  return NextResponse.json({ ok: true }, { status: 202 });
}
