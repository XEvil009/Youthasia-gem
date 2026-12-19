import "server-only";

import {
  createHash,
  createHmac,
  randomBytes,
  randomInt,
  timingSafeEqual,
} from "node:crypto";
import type { NextRequest } from "next/server";
import {
  isProductionStrictMode,
  ProductionConfigurationError,
} from "@/lib/config/production-guard";
import {
  DatabasePersistenceError,
  dbCheckRateLimit,
  dbRecordRateLimitFailure,
} from "@/lib/database/ycs-repository";

export type PublicFormKey =
  | "enquiry"
  | "application"
  | "training"
  | "employer_requirement"
  | "job_alert"
  | "captcha_mint";

interface MemoryRateBucket {
  count: number;
  windowStartMs: number;
  lockedUntilMs: number | null;
}

const CHALLENGE_TTL_SECONDS = 10 * 60;
const PUBLIC_WINDOW_MS = 15 * 60 * 1000;
const PUBLIC_LOCKOUT_MS = 15 * 60 * 1000;

const FORM_RATE_POLICIES: Record<
  PublicFormKey,
  { maxIpHits: number; maxEmailHits: number; maxCaptchaFailures: number }
> = {
  enquiry: { maxIpHits: 6, maxEmailHits: 4, maxCaptchaFailures: 10 },
  application: { maxIpHits: 8, maxEmailHits: 5, maxCaptchaFailures: 10 },
  training: { maxIpHits: 6, maxEmailHits: 4, maxCaptchaFailures: 10 },
  employer_requirement: { maxIpHits: 6, maxEmailHits: 4, maxCaptchaFailures: 10 },
  job_alert: { maxIpHits: 6, maxEmailHits: 4, maxCaptchaFailures: 10 },
  captcha_mint: { maxIpHits: 40, maxEmailHits: 40, maxCaptchaFailures: 20 },
};

const globalForPublicGuard = globalThis as typeof globalThis & {
  __ycsPublicGuardSecret?: Buffer;
  __ycsPublicRateLimits?: Map<string, MemoryRateBucket>;
  __ycsConsumedCaptchaNonces?: Map<string, number>;
};

function getGuardSecret(): Buffer {
  const envSecret = process.env.YCS_SESSION_SECRET?.trim() ?? "";
  if (isProductionStrictMode()) {
    if (!envSecret) {
      throw new ProductionConfigurationError(["YCS_SESSION_SECRET"], []);
    }
    if (envSecret.length < 32) {
      throw new ProductionConfigurationError(
        [],
        ["YCS_SESSION_SECRET must be at least 32 characters in production."],
      );
    }
    return Buffer.from(`pubguard:${envSecret}`, "utf8");
  }
  if (envSecret.length >= 16) {
    return Buffer.from(`pubguard:${envSecret}`, "utf8");
  }
  if (!globalForPublicGuard.__ycsPublicGuardSecret) {
    globalForPublicGuard.__ycsPublicGuardSecret = randomBytes(32);
  }
  return globalForPublicGuard.__ycsPublicGuardSecret;
}

function getMemoryBuckets(): Map<string, MemoryRateBucket> {
  if (!globalForPublicGuard.__ycsPublicRateLimits) {
    globalForPublicGuard.__ycsPublicRateLimits = new Map<string, MemoryRateBucket>();
  }
  return globalForPublicGuard.__ycsPublicRateLimits;
}

function getConsumedNonces(): Map<string, number> {
  if (!globalForPublicGuard.__ycsConsumedCaptchaNonces) {
    globalForPublicGuard.__ycsConsumedCaptchaNonces = new Map<string, number>();
  }
  const nowSec = Math.floor(Date.now() / 1000);
  if (globalForPublicGuard.__ycsConsumedCaptchaNonces.size > 500) {
    for (const [nonce, exp] of globalForPublicGuard.__ycsConsumedCaptchaNonces.entries()) {
      if (exp < nowSec) {
        globalForPublicGuard.__ycsConsumedCaptchaNonces.delete(nonce);
      }
    }
  }
  return globalForPublicGuard.__ycsConsumedCaptchaNonces;
}

export function extractPublicClientIpKey(request?: NextRequest): string {
  if (!request) return "local";
  const cfIp = request.headers.get("cf-connecting-ip")?.trim();
  const forwardedFor = request.headers
    .get("x-forwarded-for")
    ?.split(",")[0]
    ?.trim();
  const rawIp = cfIp || forwardedFor || "local";
  return createHash("sha256").update(rawIp, "utf8").digest("hex").slice(0, 16);
}

function hashEmailScope(email: string): string {
  return createHash("sha256")
    .update(email.trim().toLowerCase(), "utf8")
    .digest("hex")
    .slice(0, 16);
}

export async function checkPublicRateLimit(
  scopeKey: string,
  nowMs = Date.now(),
): Promise<{ allowed: boolean; retryAfterSeconds: number }> {
  const dbRes = await dbCheckRateLimit(scopeKey, nowMs);
  if (dbRes) {
    return dbRes;
  }
  if (isProductionStrictMode()) {
    throw new DatabasePersistenceError(
      "public_rate_limit_check",
      "PostgreSQL is required for cross-isolate public form rate limiting in production.",
    );
  }

  const store = getMemoryBuckets();
  const bucket = store.get(scopeKey);
  if (!bucket) return { allowed: true, retryAfterSeconds: 0 };

  if (bucket.lockedUntilMs && bucket.lockedUntilMs > nowMs) {
    return {
      allowed: false,
      retryAfterSeconds: Math.max(1, Math.ceil((bucket.lockedUntilMs - nowMs) / 1000)),
    };
  }
  if (nowMs - bucket.windowStartMs > PUBLIC_WINDOW_MS) {
    store.delete(scopeKey);
  }
  return { allowed: true, retryAfterSeconds: 0 };
}

export async function recordPublicRateHit(input: {
  scopeKey: string;
  maxHits: number;
  windowMs?: number;
  lockoutMs?: number;
  nowMs?: number;
}): Promise<{ allowed: boolean; retryAfterSeconds: number }> {
  const windowMs = input.windowMs ?? PUBLIC_WINDOW_MS;
  const lockoutMs = input.lockoutMs ?? PUBLIC_LOCKOUT_MS;
  const nowMs = input.nowMs ?? Date.now();

  const dbRes = await dbRecordRateLimitFailure({
    scopeKey: input.scopeKey,
    windowMs,
    maxAttempts: input.maxHits,
    lockoutMs,
    nowMs,
  });
  if (dbRes) {
    return dbRes;
  }
  if (isProductionStrictMode()) {
    throw new DatabasePersistenceError(
      "public_rate_limit_record",
      "PostgreSQL is required for cross-isolate public form rate limiting in production.",
    );
  }

  const store = getMemoryBuckets();
  const prev = store.get(input.scopeKey);
  const resetNeeded =
    !prev ||
    nowMs - prev.windowStartMs > windowMs ||
    (prev.lockedUntilMs !== null && prev.lockedUntilMs <= nowMs);

  const count = resetNeeded ? 1 : prev.count + 1;
  const windowStartMs = resetNeeded ? nowMs : prev.windowStartMs;
  const lockedUntilMs = count >= input.maxHits ? nowMs + lockoutMs : null;

  store.set(input.scopeKey, { count, windowStartMs, lockedUntilMs });

  if (lockedUntilMs) {
    return {
      allowed: false,
      retryAfterSeconds: Math.max(1, Math.ceil(lockoutMs / 1000)),
    };
  }
  return { allowed: true, retryAfterSeconds: 0 };
}

export function isTurnstileConfigured(): boolean {
  return Boolean(
    process.env.TURNSTILE_SECRET_KEY?.trim() &&
      process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim(),
  );
}

export function getPublicCaptchaConfig(): {
  mode: "turnstile" | "challenge";
  siteKey?: string;
  challengeToken?: string;
  prompt?: string;
} {
  const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim();
  const secretKey = process.env.TURNSTILE_SECRET_KEY?.trim();
  if (siteKey && secretKey) {
    return { mode: "turnstile", siteKey };
  }
  if (isProductionStrictMode()) {
    const missing: string[] = [];
    if (!siteKey) missing.push("NEXT_PUBLIC_TURNSTILE_SITE_KEY");
    if (!secretKey) missing.push("TURNSTILE_SECRET_KEY");
    throw new ProductionConfigurationError(missing, []);
  }
  const challenge = createSignedHumanChallenge();
  return {
    mode: "challenge",
    challengeToken: challenge.challengeToken,
    prompt: challenge.prompt,
  };
}

export function createSignedHumanChallenge(ttlSeconds = CHALLENGE_TTL_SECONDS): {
  challengeToken: string;
  prompt: string;
  expectedAnswerForTest: string;
} {
  const left = randomInt(3, 19);
  const right = randomInt(2, 14);
  const answer = String(left + right);
  const nonce = randomBytes(12).toString("hex");
  const exp = Math.floor(Date.now() / 1000) + ttlSeconds;
  const ansHash = createHmac("sha256", getGuardSecret())
    .update(`cap:${nonce}:${answer}`)
    .digest("hex");

  const payload = Buffer.from(
    JSON.stringify({ n: nonce, h: ansHash, exp }),
    "utf8",
  ).toString("base64url");
  const sig = createHmac("sha256", getGuardSecret())
    .update(`cap-tok:${payload}`)
    .digest("base64url");

  return {
    challengeToken: `${payload}.${sig}`,
    prompt: `Human verification: What is ${left} + ${right}?`,
    expectedAnswerForTest: answer,
  };
}

export function verifySignedHumanChallenge(input: {
  challengeToken: string;
  captchaAnswer: string;
}): { ok: true } | { ok: false; error: string } {
  const token = input.challengeToken.trim();
  const answer = input.captchaAnswer.trim();
  if (!token || !answer) {
    return {
      ok: false,
      error: "Please complete the human verification challenge before submitting.",
    };
  }

  const parts = token.split(".");
  if (parts.length !== 2) {
    return { ok: false, error: "Invalid verification challenge. Please refresh and try again." };
  }
  const [body, sig] = parts;
  if (!body || !sig) {
    return { ok: false, error: "Invalid verification challenge. Please refresh and try again." };
  }

  const expectedSig = createHmac("sha256", getGuardSecret())
    .update(`cap-tok:${body}`)
    .digest("base64url");
  const sigBuf = Buffer.from(sig, "utf8");
  const expectedBuf = Buffer.from(expectedSig, "utf8");
  if (sigBuf.length !== expectedBuf.length || !timingSafeEqual(sigBuf, expectedBuf)) {
    return { ok: false, error: "Invalid verification challenge. Please refresh and try again." };
  }

  let parsed: { n?: unknown; h?: unknown; exp?: unknown };
  try {
    parsed = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as {
      n?: unknown;
      h?: unknown;
      exp?: unknown;
    };
  } catch {
    return { ok: false, error: "Invalid verification challenge. Please refresh and try again." };
  }

  if (
    typeof parsed.n !== "string" ||
    typeof parsed.h !== "string" ||
    typeof parsed.exp !== "number"
  ) {
    return { ok: false, error: "Invalid verification challenge. Please refresh and try again." };
  }

  const nowSec = Math.floor(Date.now() / 1000);
  if (parsed.exp < nowSec) {
    return {
      ok: false,
      error: "Verification challenge has expired. Please answer the new prompt.",
    };
  }

  const consumed = getConsumedNonces();
  if (consumed.has(parsed.n)) {
    return {
      ok: false,
      error: "Verification challenge has already been used. Please answer a fresh prompt.",
    };
  }
  // Consume immediately on verification attempt to prevent brute-forcing or replay
  consumed.set(parsed.n, parsed.exp);

  const candidateHash = createHmac("sha256", getGuardSecret())
    .update(`cap:${parsed.n}:${answer}`)
    .digest("hex");
  const candidateDigest = createHash("sha256").update(candidateHash, "utf8").digest();
  const expectedDigest = createHash("sha256").update(parsed.h, "utf8").digest();
  if (!timingSafeEqual(candidateDigest, expectedDigest)) {
    return {
      ok: false,
      error: "Human verification answer did not match. Please try the updated question.",
    };
  }

  return { ok: true };
}

async function verifyTurnstileToken(input: {
  token: string;
  secretKey: string;
  remoteIp?: string;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  const token = input.token.trim();
  if (!token) {
    return {
      ok: false,
      error: "Please complete the Turnstile verification check before submitting.",
    };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const body = new URLSearchParams({
      secret: input.secretKey,
      response: token,
      ...(input.remoteIp ? { remoteip: input.remoteIp } : {}),
    });

    const response = await fetch(
      "https://challenges.cloudflare.com/turnstile/v0/siteverify",
      {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: body.toString(),
        signal: controller.signal,
      },
    );
    if (!response.ok) {
      return {
        ok: false,
        error: "Unable to verify CAPTCHA response with Cloudflare Turnstile.",
      };
    }
    const payload = (await response.json()) as { success?: boolean };
    if (!payload.success) {
      return {
        ok: false,
        error: "CAPTCHA verification failed. Please complete the check again.",
      };
    }
    return { ok: true };
  } catch {
    return {
      ok: false,
      error: "CAPTCHA verification timed out. Please retry.",
    };
  } finally {
    clearTimeout(timer);
  }
}

export async function guardPublicFormSubmission(input: {
  request: NextRequest;
  formKey: Exclude<PublicFormKey, "captcha_mint">;
  body: Record<string, unknown>;
  submitterEmail?: string;
  sessionVerified?: boolean;
}): Promise<
  | { ok: true }
  | { ok: false; status: 400 | 429 | 503; error: string; retryAfterSeconds?: number }
> {
  if (isProductionStrictMode() && !isTurnstileConfigured()) {
    return {
      ok: false,
      status: 503,
      error:
        "Submission verification is unavailable due to incomplete server security configuration.",
    };
  }

  // 1. Honeypot rejection (silent bot trap)
  const trapA =
    typeof input.body.websiteUrl === "string" ? input.body.websiteUrl.trim() : "";
  const trapB =
    typeof input.body.companyWebsite === "string" ? input.body.companyWebsite.trim() : "";
  if (trapA.length > 0 || trapB.length > 0) {
    return {
      ok: false,
      status: 400,
      error: "Unable to verify submission. Please try again.",
    };
  }

  const policy = FORM_RATE_POLICIES[input.formKey];
  const ipKey = extractPublicClientIpKey(input.request);
  const ipScope = `pub:${input.formKey}:ip:${ipKey}`;
  const abuseScope = `pub:captcha_fail:ip:${ipKey}`;
  const cleanEmail = input.submitterEmail?.trim().toLowerCase() ?? "";
  const emailScope = cleanEmail ? `pub:${input.formKey}:email:${hashEmailScope(cleanEmail)}` : "";

  // 2. Check existing rate-limit locks before performing any CAPTCHA or DB work
  const [ipCheck, abuseCheck, emailCheck] = await Promise.all([
    checkPublicRateLimit(ipScope),
    checkPublicRateLimit(abuseScope),
    emailScope ? checkPublicRateLimit(emailScope) : Promise.resolve({ allowed: true, retryAfterSeconds: 0 }),
  ]);
  if (!ipCheck.allowed || !abuseCheck.allowed || !emailCheck.allowed) {
    const retryAfterSeconds = Math.max(
      ipCheck.retryAfterSeconds,
      abuseCheck.retryAfterSeconds,
      emailCheck.retryAfterSeconds,
    );
    return {
      ok: false,
      status: 429,
      retryAfterSeconds,
      error: "Too many submissions from this connection. Please wait before trying again.",
    };
  }

  // 3. Enforce Turnstile or HMAC-signed Human Verification for unverified/guest callers
  if (!input.sessionVerified) {
    const turnstileSecret = process.env.TURNSTILE_SECRET_KEY?.trim();
    const captchaToken =
      typeof input.body.captchaToken === "string" ? input.body.captchaToken : "";
    const captchaAnswer =
      typeof input.body.captchaAnswer === "string" || typeof input.body.captchaAnswer === "number"
        ? String(input.body.captchaAnswer)
        : "";

    let captchaRes: { ok: true } | { ok: false; error: string };
    if (turnstileSecret) {
      const rawIp =
        input.request.headers.get("cf-connecting-ip")?.trim() ||
        input.request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
        undefined;
      captchaRes = await verifyTurnstileToken({
        token: captchaToken,
        secretKey: turnstileSecret,
        remoteIp: rawIp,
      });
    } else {
      captchaRes = verifySignedHumanChallenge({
        challengeToken: captchaToken,
        captchaAnswer,
      });
    }

    if (!captchaRes.ok) {
      const failHit = await recordPublicRateHit({
        scopeKey: abuseScope,
        maxHits: policy.maxCaptchaFailures,
      });
      if (!failHit.allowed) {
        return {
          ok: false,
          status: 429,
          retryAfterSeconds: failHit.retryAfterSeconds,
          error: "Too many failed verification attempts. Please wait before submitting again.",
        };
      }
      return {
        ok: false,
        status: 400,
        error: captchaRes.error,
      };
    }
  }

  // 4. Consume submission budget in sliding window (persisted across Workers via Postgres)
  const ipHit = await recordPublicRateHit({
    scopeKey: ipScope,
    maxHits: policy.maxIpHits,
  });
  if (!ipHit.allowed) {
    return {
      ok: false,
      status: 429,
      retryAfterSeconds: ipHit.retryAfterSeconds,
      error: "Submission rate limit reached for this address. Please try again later.",
    };
  }

  if (emailScope) {
    const emailHit = await recordPublicRateHit({
      scopeKey: emailScope,
      maxHits: policy.maxEmailHits,
    });
    if (!emailHit.allowed) {
      return {
        ok: false,
        status: 429,
        retryAfterSeconds: emailHit.retryAfterSeconds,
        error: "Too many recent submissions using this email address. Please try again later.",
      };
    }
  }

  return { ok: true };
}
