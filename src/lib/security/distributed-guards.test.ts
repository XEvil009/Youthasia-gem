import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  DatabasePersistenceError,
  dbIsSingleUseTokenClaimed,
  dbRecordRateLimitFailure,
  dbTryClaimSingleUseToken,
} from "@/lib/database/ycs-repository";
import * as ycsRepo from "@/lib/database/ycs-repository";
import {
  checkRateLimit,
  isMfaChallengeConsumed,
  recordRateLimitFailure,
  tryClaimMfaChallenge,
} from "@/lib/auth/session-auth/shared";
import {
  checkPublicRateLimit,
  recordPublicRateHit,
} from "@/lib/security/public-form-guard";
import { enforceRecipientEmailRateLimit } from "@/lib/notifications/resend-mailer";
import { GET as getHealth } from "@/app/api/health/route";

const SAVED_ENV = { ...process.env };

function setStrictProdWithoutDb() {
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
  delete process.env.YCS_DATABASE_URL;
}

describe("cross-isolate rate limit and MFA replay protection", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    process.env = { ...SAVED_ENV };
    const g = globalThis as typeof globalThis & {
      __ycsAuthRateLimits?: Map<string, unknown>;
      __ycsConsumedMfaChallenges?: Map<string, number>;
      __ycsPublicRateLimits?: Map<string, unknown>;
      __ycsMailRateWindows?: Map<string, number[]>;
    };
    g.__ycsAuthRateLimits = new Map();
    g.__ycsConsumedMfaChallenges = new Map();
    g.__ycsPublicRateLimits = new Map();
    g.__ycsMailRateWindows = new Map();
  });

  afterEach(() => {
    process.env = { ...SAVED_ENV };
  });

  it("fails closed with DatabasePersistenceError in strict production when Postgres is absent", async () => {
    setStrictProdWithoutDb();
    const expUnix = Math.floor(Date.now() / 1000) + 300;

    await expect(checkRateLimit("login:email:test@example.org")).rejects.toBeInstanceOf(
      DatabasePersistenceError,
    );
    await expect(
      recordRateLimitFailure("login:email:test@example.org", 5),
    ).rejects.toBeInstanceOf(DatabasePersistenceError);
    await expect(isMfaChallengeConsumed("jti-strict-1")).rejects.toBeInstanceOf(
      DatabasePersistenceError,
    );
    await expect(tryClaimMfaChallenge("jti-strict-1", expUnix)).rejects.toBeInstanceOf(
      DatabasePersistenceError,
    );
    await expect(checkPublicRateLimit("pub:enquiry:ip:abc")).rejects.toBeInstanceOf(
      DatabasePersistenceError,
    );
    await expect(
      recordPublicRateHit({ scopeKey: "pub:enquiry:ip:abc", maxHits: 5 }),
    ).rejects.toBeInstanceOf(DatabasePersistenceError);
    await expect(
      enforceRecipientEmailRateLimit("candidate@example.org"),
    ).rejects.toBeInstanceOf(DatabasePersistenceError);
  });

  it("never falls back to an in-memory Map in strict production even if a DB helper returns skipped", async () => {
    setStrictProdWithoutDb();
    const expUnix = Math.floor(Date.now() / 1000) + 300;

    vi.spyOn(ycsRepo, "dbCheckRateLimit").mockResolvedValue(undefined);
    vi.spyOn(ycsRepo, "dbRecordRateLimitFailure").mockResolvedValue(undefined);
    vi.spyOn(ycsRepo, "dbIsSingleUseTokenClaimed").mockResolvedValue(undefined);
    vi.spyOn(ycsRepo, "dbTryClaimSingleUseToken").mockResolvedValue({ ok: false });

    await expect(checkRateLimit("mfa:user:u1")).rejects.toBeInstanceOf(
      DatabasePersistenceError,
    );
    await expect(recordRateLimitFailure("mfa:user:u1", 5)).rejects.toBeInstanceOf(
      DatabasePersistenceError,
    );
    await expect(isMfaChallengeConsumed("jti-skipped")).rejects.toBeInstanceOf(
      DatabasePersistenceError,
    );
    await expect(tryClaimMfaChallenge("jti-skipped", expUnix)).rejects.toBeInstanceOf(
      DatabasePersistenceError,
    );
    await expect(checkPublicRateLimit("pub:job_alert:ip:1")).rejects.toBeInstanceOf(
      DatabasePersistenceError,
    );
    await expect(
      recordPublicRateHit({ scopeKey: "pub:job_alert:ip:1", maxHits: 5 }),
    ).rejects.toBeInstanceOf(DatabasePersistenceError);
    await expect(
      enforceRecipientEmailRateLimit("user@example.org"),
    ).rejects.toBeInstanceOf(DatabasePersistenceError);
  });

  it("uses atomic Postgres claim so only one concurrent isolate can consume an MFA challenge", async () => {
    const claimedKeys = new Set<string>();
    const claimSpy = vi
      .spyOn(ycsRepo, "dbTryClaimSingleUseToken")
      .mockImplementation(async ({ scopeKey }) => {
        if (claimedKeys.has(scopeKey)) {
          return { ok: true, claimed: false };
        }
        claimedKeys.add(scopeKey);
        return { ok: true, claimed: true };
      });
    vi.spyOn(ycsRepo, "dbIsSingleUseTokenClaimed").mockImplementation(async (scopeKey) =>
      claimedKeys.has(scopeKey),
    );

    const expUnix = Math.floor(Date.now() / 1000) + 300;
    const [first, second] = await Promise.all([
      tryClaimMfaChallenge("jti-race-1", expUnix),
      tryClaimMfaChallenge("jti-race-1", expUnix),
    ]);

    expect(claimSpy).toHaveBeenCalledTimes(2);
    expect([first, second].sort()).toEqual([false, true]);
    expect(await isMfaChallengeConsumed("jti-race-1")).toBe(true);
    expect(await isMfaChallengeConsumed("jti-unseen")).toBe(false);
  });

  it("hashes recipient email before writing email rate-limit buckets to Postgres", async () => {
    const recordSpy = vi
      .spyOn(ycsRepo, "dbRecordRateLimitFailure")
      .mockResolvedValue({ allowed: true, retryAfterSeconds: 0 });

    const res = await enforceRecipientEmailRateLimit("Private.User@Example.org", 1_000_000);
    expect(res.allowed).toBe(true);
    expect(recordSpy).toHaveBeenCalledTimes(1);
    const call = recordSpy.mock.calls[0]?.[0];
    expect(call?.scopeKey).toMatch(/^mail:recipient:[a-f0-9]{24}$/);
    expect(call?.scopeKey).not.toContain("private.user");
    expect(call?.maxAttempts).toBe(6);
  });

  it("skips direct SQL helpers safely only outside strict production", async () => {
    delete process.env.YCS_STRICT_PRODUCTION;
    delete process.env.YCS_DATABASE_URL;

    expect(await dbTryClaimSingleUseToken({ scopeKey: "k", expiresAtMs: Date.now() + 60_000 })).toEqual({
      ok: false,
    });
    expect(await dbIsSingleUseTokenClaimed("k")).toBeUndefined();
    expect(await dbRecordRateLimitFailure({
      scopeKey: "k",
      windowMs: 60_000,
      maxAttempts: 5,
      lockoutMs: 60_000,
    })).toBeUndefined();
  });

  it("reports rateLimitStoreReady=false and HTTP 503 on /api/health in strict production when DB is down", async () => {
    setStrictProdWithoutDb();
    const res = await getHealth();
    expect(res.status).toBe(503);
    const body = (await res.json()) as {
      ready: boolean;
      databaseConnected: boolean;
      rateLimitStoreReady: boolean;
      rateLimitStoreMode: string;
    };
    expect(body.ready).toBe(false);
    expect(body.databaseConnected).toBe(false);
    expect(body.rateLimitStoreReady).toBe(false);
    expect(body.rateLimitStoreMode).toBe("unavailable");
  });
});
