import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import {
  ProductionConfigurationError,
  assertProductionStartupConfig,
  isDemoSeedAllowed,
  isProductionStrictMode,
  isValidTlsDatabaseUrl,
  validateProductionRuntimeConfig,
} from "./production-guard";
import { GET as getHealth } from "@/app/api/health/route";
import { GET as getCaptcha } from "@/app/api/security/captcha/route";
import {
  getPublicCaptchaConfig,
  guardPublicFormSubmission,
} from "@/lib/security/public-form-guard";

const SAVED_ENV = { ...process.env };

function setMinimalValidProdEnv() {
  process.env.YCS_STRICT_PRODUCTION = "true";
  process.env.YCS_SESSION_SECRET = "prod-ycs-session-secret-0123456789abcdef";
  process.env.NEXT_PUBLIC_APP_URL = "https://portal.youthasiaconsultancy.in";
  process.env.NEXT_PUBLIC_SUPABASE_URL = "https://ycsprod.supabase.co";
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = "sb_publishable_prod_key";
  process.env.SUPABASE_SERVICE_ROLE_KEY = "sb_service_role_prod_key";
  process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY = "0x4AAAAAAA_turnstile_site";
  process.env.TURNSTILE_SECRET_KEY = "0x4AAAAAAA_turnstile_secret";
  process.env.RAZORPAY_KEY_ID = "rzp_live_1234567890";
  process.env.RAZORPAY_KEY_SECRET = "rzp_live_secret_1234567890";
  process.env.RAZORPAY_WEBHOOK_SECRET = "rzp_webhook_secret_1234567890";
  process.env.RESEND_API_KEY = "re_live_1234567890";
  process.env.YCS_EMAIL_FROM = "Youthasia Consultancy <noreply@youthasiaconsultancy.in>";
  process.env.YCS_DATABASE_URL =
    "postgres://ycs_app:strongpass@db.ycs.internal:5432/ycs?sslmode=verify-full";
  delete process.env.YCS_ALLOW_DEMO_SEED;
  delete process.env.YCS_ADMIN_PASSCODE;
}

describe("fail-closed production configuration guards", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    process.env = { ...SAVED_ENV };
  });

  afterEach(() => {
    process.env = { ...SAVED_ENV };
  });

  it("blocks demo auto-seeding when strict production or NODE_ENV=production is enabled", () => {
    delete process.env.YCS_STRICT_PRODUCTION;
    expect(isProductionStrictMode()).toBe(false);
    expect(isDemoSeedAllowed()).toBe(true);

    process.env.YCS_STRICT_PRODUCTION = "true";
    expect(isProductionStrictMode()).toBe(true);
    expect(isDemoSeedAllowed()).toBe(false);
  });

  it("validates TLS database URLs strictly", () => {
    expect(
      isValidTlsDatabaseUrl("postgres://u:p@host:5432/db?sslmode=require"),
    ).toBe(true);
    expect(
      isValidTlsDatabaseUrl("postgresql://u:p@host:5432/db?sslmode=verify-full"),
    ).toBe(true);
    expect(
      isValidTlsDatabaseUrl("postgres://u:p@host:5432/db?sslmode=disable"),
    ).toBe(false);
    expect(isValidTlsDatabaseUrl("postgres://u:p@host:5432/db")).toBe(false);
    expect(isValidTlsDatabaseUrl("http://localhost:5432/db")).toBe(false);
  });

  it("passes strict startup validation with complete TLS & non-placeholder config and fails when missing/unsafe", () => {
    setMinimalValidProdEnv();
    const okResult = assertProductionStartupConfig();
    expect(okResult.ok).toBe(true);
    expect(okResult.missingKeys).toHaveLength(0);
    expect(okResult.invalidSettings).toHaveLength(0);

    // Weak session secret + localhost app URL + demo seed + static passcode -> throws 503 error
    process.env.YCS_SESSION_SECRET = "changeme-short";
    process.env.NEXT_PUBLIC_APP_URL = "http://localhost:3000";
    process.env.YCS_DATABASE_URL = "postgres://u:p@host:5432/db";
    process.env.YCS_ALLOW_DEMO_SEED = "true";
    process.env.YCS_ADMIN_PASSCODE = "StaticPasscode123!";
    delete process.env.TURNSTILE_SECRET_KEY;

    const failed = validateProductionRuntimeConfig();
    expect(failed.ok).toBe(false);
    expect(failed.missingKeys).toContain("TURNSTILE_SECRET_KEY");
    expect(
      failed.invalidSettings.some((s) => s.includes("YCS_SESSION_SECRET")),
    ).toBe(true);
    expect(
      failed.invalidSettings.some((s) => s.includes("NEXT_PUBLIC_APP_URL")),
    ).toBe(true);
    expect(
      failed.invalidSettings.some((s) => s.includes("YCS_DATABASE_URL")),
    ).toBe(true);
    expect(
      failed.invalidSettings.some((s) => s.includes("YCS_ALLOW_DEMO_SEED")),
    ).toBe(true);
    expect(
      failed.invalidSettings.some((s) => s.includes("YCS_ADMIN_PASSCODE")),
    ).toBe(true);

    expect(() => assertProductionStartupConfig()).toThrowError(
      ProductionConfigurationError,
    );
  });

  it("fails closed with 503 on /api/health, /api/security/captcha, and public form guards in strict mode when Turnstile or DB is unavailable", async () => {
    setMinimalValidProdEnv();
    delete process.env.TURNSTILE_SECRET_KEY;
    delete process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
    delete process.env.YCS_DATABASE_URL;

    const healthRes = await getHealth();
    expect(healthRes.status).toBe(503);
    const healthJson = (await healthRes.json()) as {
      ready: boolean;
      configReady: boolean;
      databaseConnected: boolean;
    };
    expect(healthJson.ready).toBe(false);
    expect(healthJson.configReady).toBe(false);
    expect(healthJson.databaseConnected).toBe(false);

    expect(() => getPublicCaptchaConfig()).toThrowError(
      ProductionConfigurationError,
    );

    const captchaRes = await getCaptcha(
      new NextRequest("http://localhost:3000/api/security/captcha"),
    );
    expect(captchaRes.status).toBe(503);

    const guardRes = await guardPublicFormSubmission({
      request: new NextRequest("http://localhost:3000/api/enquiries", {
        method: "POST",
      }),
      formKey: "enquiry",
      body: { name: "Test", email: "test@example.org" },
      submitterEmail: "test@example.org",
    });
    expect(guardRes.ok).toBe(false);
    if (!guardRes.ok) {
      expect(guardRes.status).toBe(503);
    }
  });
});
