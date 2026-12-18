export type ErrorSeverity = "error" | "warn" | "fatal";

export interface ErrorReportPayload {
  source: "server" | "client";
  severity: ErrorSeverity;
  route: string;
  operation?: string;
  message: string;
  digest?: string;
  statusCode?: number;
  timestamp: string;
}

const SECRET_PATTERNS: readonly [RegExp, string][] = [
  [/postgres(?:ql)?:\/\/[^\s"'`]+/gi, "postgres://[REDACTED]"],
  [/Bearer\s+[A-Za-z0-9\-._~+/]+=*/gi, "Bearer [REDACTED]"],
  [/(?:re|rzp_live|rzp_test|sb_secret|eyJ)[A-Za-z0-9_.\-]{12,}/g, "[REDACTED_TOKEN]"],
  [/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, "[REDACTED_EMAIL]"],
  [/(?:password|secret|token|signature|gstin)=([^&\s]+)/gi, "secret=[REDACTED]"],
];

export function redactSensitiveText(raw: string, maxLength = 320): string {
  let clean = raw.replace(/[\r\n]+/g, " ").trim();
  for (const [pattern, replacement] of SECRET_PATTERNS) {
    clean = clean.replace(pattern, replacement);
  }
  if (clean.length > maxLength) {
    return `${clean.slice(0, maxLength - 3)}...`;
  }
  return clean;
}

export function sanitizeErrorTelemetry(input: {
  source?: unknown;
  severity?: unknown;
  route?: unknown;
  operation?: unknown;
  error?: unknown;
  message?: unknown;
  digest?: unknown;
  statusCode?: unknown;
}): ErrorReportPayload {
  const rawMessage =
    input.error instanceof Error
      ? input.error.message
      : typeof input.message === "string"
        ? input.message
        : typeof input.error === "string"
          ? input.error
          : "Unexpected runtime error.";

  const severity: ErrorSeverity =
    input.severity === "warn" || input.severity === "fatal"
      ? input.severity
      : "error";
  const source: "server" | "client" =
    input.source === "client" ? "client" : "server";

  const route =
    typeof input.route === "string" && input.route.trim()
      ? redactSensitiveText(input.route.trim(), 160)
      : "/";
  const operation =
    typeof input.operation === "string" && input.operation.trim()
      ? redactSensitiveText(input.operation.trim(), 80)
      : undefined;
  const digest =
    typeof input.digest === "string" && input.digest.trim()
      ? redactSensitiveText(input.digest.trim(), 64)
      : undefined;
  const statusCode =
    typeof input.statusCode === "number" && Number.isFinite(input.statusCode)
      ? Math.round(input.statusCode)
      : undefined;

  return {
    source,
    severity,
    route,
    ...(operation ? { operation } : {}),
    message: redactSensitiveText(rawMessage, 320),
    ...(digest ? { digest } : {}),
    ...(statusCode ? { statusCode } : {}),
    timestamp: new Date().toISOString(),
  };
}

export async function reportServerError(input: {
  source?: "server" | "client";
  severity?: ErrorSeverity;
  route: string;
  operation?: string;
  error?: unknown;
  message?: string;
  digest?: string;
  statusCode?: number;
}): Promise<ErrorReportPayload> {
  const payload = sanitizeErrorTelemetry(input);

  console.error(
    JSON.stringify({
      type: "ycs_error_telemetry",
      ...payload,
    }),
  );

  const webhookUrl = process.env.YCS_ERROR_WEBHOOK_URL?.trim();
  if (webhookUrl && /^https:\/\//i.test(webhookUrl)) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3000);
    try {
      await fetch(webhookUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });
    } catch {
      // Telemetry delivery failure must never crash request handling
    } finally {
      clearTimeout(timer);
    }
  }

  return payload;
}
