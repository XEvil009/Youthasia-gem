import { NextResponse } from "next/server";

export interface ProductionConfigValidationResult {
  ok: boolean;
  strictMode: boolean;
  missingKeys: string[];
  invalidSettings: string[];
  warnings: string[];
}

export class ProductionConfigurationError extends Error {
  readonly statusCode = 503;
  readonly missingKeys: string[];
  readonly invalidSettings: string[];

  constructor(missingKeys: string[], invalidSettings: string[]) {
    const parts: string[] = [];
    if (missingKeys.length > 0) {
      parts.push(`missing required keys (${missingKeys.join(", ")})`);
    }
    if (invalidSettings.length > 0) {
      parts.push(`invalid production settings (${invalidSettings.join("; ")})`);
    }
    super(
      `Production startup blocked due to configuration failure: ${parts.join(" and ")}.`,
    );
    this.name = "ProductionConfigurationError";
    this.missingKeys = missingKeys;
    this.invalidSettings = invalidSettings;
  }
}

export function isProductionStrictMode(): boolean {
  const explicit = process.env.YCS_STRICT_PRODUCTION?.trim().toLowerCase();
  if (explicit === "true") {
    return true;
  }
  if (explicit === "false" && process.env.VITEST === "true") {
    return false;
  }

  // Never trigger strict production errors during Next.js build-time static analysis or Vitest
  if (process.env.NEXT_PHASE === "phase-production-build") {
    return false;
  }
  if (process.env.VITEST === "true" || process.env.NODE_ENV === "test") {
    return false;
  }

  return process.env.NODE_ENV === "production";
}

export function isDemoSeedAllowed(): boolean {
  if (process.env.NODE_ENV === "production" || isProductionStrictMode()) {
    return false;
  }
  if (process.env.YCS_ALLOW_DEMO_SEED?.trim().toLowerCase() === "false") {
    return false;
  }
  return true;
}

function isValidHttpsUrl(raw: string, allowLocalhost: boolean): boolean {
  try {
    const parsed = new URL(raw);
    if (parsed.protocol === "https:") {
      if (
        !allowLocalhost &&
        (parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1")
      ) {
        return false;
      }
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

export function isValidTlsDatabaseUrl(raw: string | undefined): boolean {
  const trimmed = raw?.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "postgres:" && parsed.protocol !== "postgresql:") {
      return false;
    }
    const sslMode = parsed.searchParams.get("sslmode");
    return Boolean(
      sslMode && ["require", "verify-ca", "verify-full"].includes(sslMode),
    );
  } catch {
    return false;
  }
}

export function validateProductionRuntimeConfig(options?: {
  hasHyperdrive?: boolean;
}): ProductionConfigValidationResult {
  const strictMode = isProductionStrictMode();
  const missingKeys: string[] = [];
  const invalidSettings: string[] = [];
  const warnings: string[] = [];

  const requiredNonEmpty = [
    "YCS_SESSION_SECRET",
    "NEXT_PUBLIC_APP_URL",
    "NEXT_PUBLIC_SUPABASE_URL",
    "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
    "SUPABASE_SERVICE_ROLE_KEY",
    "NEXT_PUBLIC_TURNSTILE_SITE_KEY",
    "TURNSTILE_SECRET_KEY",
    "RAZORPAY_KEY_ID",
    "RAZORPAY_KEY_SECRET",
    "RAZORPAY_WEBHOOK_SECRET",
    "RESEND_API_KEY",
    "YCS_EMAIL_FROM",
  ] as const;

  for (const key of requiredNonEmpty) {
    if (!process.env[key]?.trim()) {
      missingKeys.push(key);
    }
  }

  const sessionSecret = process.env.YCS_SESSION_SECRET?.trim() ?? "";
  if (sessionSecret && sessionSecret.length < 32) {
    invalidSettings.push(
      "YCS_SESSION_SECRET must be at least 32 characters in production.",
    );
  }
  if (
    sessionSecret &&
    /^(changeme|secret|default|replace|test)/i.test(sessionSecret)
  ) {
    invalidSettings.push(
      "YCS_SESSION_SECRET appears to use a placeholder value.",
    );
  }

  const appUrl = process.env.NEXT_PUBLIC_APP_URL?.trim() ?? "";
  if (appUrl && !isValidHttpsUrl(appUrl, false)) {
    invalidSettings.push(
      "NEXT_PUBLIC_APP_URL must be an HTTPS non-localhost origin in production.",
    );
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() ?? "";
  if (supabaseUrl && !isValidHttpsUrl(supabaseUrl, false)) {
    invalidSettings.push(
      "NEXT_PUBLIC_SUPABASE_URL must be a valid HTTPS origin in production.",
    );
  }

  const hasHyperdrive = Boolean(options?.hasHyperdrive);
  const rawDbUrl = process.env.YCS_DATABASE_URL?.trim() ?? "";
  if (!hasHyperdrive && !rawDbUrl) {
    missingKeys.push("YCS_DATABASE_URL (or HYPERDRIVE_PRIVATE binding)");
  } else if (!hasHyperdrive && rawDbUrl && !isValidTlsDatabaseUrl(rawDbUrl)) {
    invalidSettings.push(
      "YCS_DATABASE_URL must use postgres:// or postgresql:// with sslmode=require|verify-ca|verify-full.",
    );
  }

  const rzpKey = process.env.RAZORPAY_KEY_ID?.trim() ?? "";
  if (rzpKey.startsWith("rzp_test_")) {
    warnings.push(
      "RAZORPAY_KEY_ID uses a test-mode key prefix (rzp_test_). Confirm intentional staging vs live deployment.",
    );
  }

  if (process.env.YCS_ALLOW_DEMO_SEED?.trim().toLowerCase() === "true") {
    invalidSettings.push(
      "YCS_ALLOW_DEMO_SEED=true is strictly forbidden in production.",
    );
  }

  if (process.env.YCS_ADMIN_PASSCODE?.trim()) {
    invalidSettings.push(
      "Static YCS_ADMIN_PASSCODE must not be configured in production.",
    );
  }

  return {
    ok: missingKeys.length === 0 && invalidSettings.length === 0,
    strictMode,
    missingKeys,
    invalidSettings,
    warnings,
  };
}

export function assertProductionStartupConfig(options?: {
  hasHyperdrive?: boolean;
}): ProductionConfigValidationResult {
  const result = validateProductionRuntimeConfig(options);
  if (result.strictMode && !result.ok) {
    throw new ProductionConfigurationError(
      result.missingKeys,
      result.invalidSettings,
    );
  }
  return result;
}

export function productionMisconfiguredResponse(
  error: unknown,
): NextResponse {
  if (error instanceof ProductionConfigurationError) {
    return NextResponse.json(
      {
        error:
          "Service is unavailable due to incomplete server security configuration.",
        code: "PRODUCTION_MISCONFIGURED",
        missingCount: error.missingKeys.length,
        invalidCount: error.invalidSettings.length,
      },
      { status: 503 },
    );
  }

  const message =
    error instanceof Error
      ? error.message
      : "Service unavailable due to server configuration error.";
  return NextResponse.json(
    {
      error: message,
      code: "PRODUCTION_MISCONFIGURED",
    },
    { status: 503 },
  );
}
