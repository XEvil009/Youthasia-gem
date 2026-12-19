import "server-only";

import { createHash, createHmac, randomBytes, randomInt, scryptSync, timingSafeEqual } from "node:crypto";
import type { User } from "@supabase/supabase-js";
import { type NextRequest } from "next/server";
import {
  DatabasePersistenceError,
  dbCheckRateLimit,
  dbClearRateLimit,
  dbIsSingleUseTokenClaimed,
  dbListMembershipsForUser,
  dbRecordRateLimitFailure,
  dbTryClaimSingleUseToken,
  isDatabaseConfigured,
  type PersistedAuthAccount,
} from "@/lib/database/ycs-repository";
import { getOrganizationById, listOrganizationMemberships } from "@/modules/platform/store";
import type { OrganizationMembershipState } from "@/modules/platform/types";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { ProductionConfigurationError, isProductionStrictMode } from "@/lib/config/production-guard";
export type AuthRole = "candidate" | "employer" | "staff" | "admin";
export type AccountVerificationState =
  | "active"
  | "pending_verification"
  | "pending_review"
  | "suspended";

export type AuthUserRecord = PersistedAuthAccount;

export interface SessionMembershipSummary {
  organizationId: string;
  status: OrganizationMembershipState;
}

export interface PublicAuthUser {
  id: string;
  email: string;
  fullName: string;
  organizationId: string;
  organizationName: string;
  role: AuthRole;
  accountStatus: AccountVerificationState;
  emailVerified: boolean;
  mfaEnabled?: boolean;
  mfaRequiredByRole?: boolean;
  tokenVersion?: number;
  memberships?: readonly SessionMembershipSummary[];
  createdAt: string;
}

export interface StaffInviteRecord {
  id: string;
  email: string;
  role: "staff";
  organizationName: string;
  tokenHash: string;
  createdByEmail: string;
  expiresAt: string;
  consumedAt: string | null;
}

export interface SessionPayload {
  tokenType?: "session" | "mfa_challenge";
  sub: string;
  email: string;
  fullName: string;
  organizationId: string;
  organizationName: string;
  role: AuthRole;
  accountStatus: AccountVerificationState;
  emailVerified: boolean;
  mfaEnabled?: boolean;
  mfaVerified?: boolean;
  tv?: number;
  memberships?: readonly SessionMembershipSummary[];
  exp: number;
}

interface MemoryRateBucket {
  count: number;
  windowStartMs: number;
  lockedUntilMs: number | null;
}

export const VALID_EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const SESSION_TTL_SECONDS = 60 * 60 * 8; // 8 hours
export const OTP_TTL_MS = 15 * 60 * 1000; // 15 minutes
export const MAX_OTP_ATTEMPTS = 5;
export const RATE_WINDOW_MS = 15 * 60 * 1000; // 15 minutes
export const RATE_LOCKOUT_MS = 15 * 60 * 1000; // 15 minutes
export const MAX_EMAIL_FAILURES = 5;
export const MAX_IP_FAILURES = 10;

export const globalForAuth = globalThis as typeof globalThis & {
  __ycsAuthSecret?: Buffer;
  __ycsAuthUsers?: AuthUserRecord[];
  __ycsStaffInvites?: StaffInviteRecord[];
  __ycsAuthRateLimits?: Map<string, MemoryRateBucket>;
  __ycsConsumedMfaChallenges?: Map<string, number>;
};

export function getSigningSecret(): Buffer {
  const envSecret = process.env.YCS_SESSION_SECRET?.trim();
  if (envSecret && envSecret.length >= 16) {
    return Buffer.from(envSecret, "utf8");
  }
  if (isProductionStrictMode()) {
    throw new ProductionConfigurationError(["YCS_SESSION_SECRET"], []);
  }
  if (!globalForAuth.__ycsAuthSecret) {
    globalForAuth.__ycsAuthSecret = randomBytes(32);
  }
  return globalForAuth.__ycsAuthSecret;
}

export function getUserStore(): AuthUserRecord[] {
  if (!globalForAuth.__ycsAuthUsers) {
    globalForAuth.__ycsAuthUsers = [];
  }
  return globalForAuth.__ycsAuthUsers;
}

export function getInviteStore(): StaffInviteRecord[] {
  if (!globalForAuth.__ycsStaffInvites) {
    globalForAuth.__ycsStaffInvites = [];
  }
  return globalForAuth.__ycsStaffInvites;
}

export function getMemoryRateStore(): Map<string, MemoryRateBucket> {
  if (!globalForAuth.__ycsAuthRateLimits) {
    globalForAuth.__ycsAuthRateLimits = new Map<string, MemoryRateBucket>();
  }
  return globalForAuth.__ycsAuthRateLimits;
}

export function getConsumedMfaChallengeStore(): Map<string, number> {
  if (!globalForAuth.__ycsConsumedMfaChallenges) {
    globalForAuth.__ycsConsumedMfaChallenges = new Map<string, number>();
  }
  const nowSec = Math.floor(Date.now() / 1000);
  for (const [k, exp] of globalForAuth.__ycsConsumedMfaChallenges.entries()) {
    if (exp < nowSec) {
      globalForAuth.__ycsConsumedMfaChallenges.delete(k);
    }
  }
  return globalForAuth.__ycsConsumedMfaChallenges;
}

export async function isMfaChallengeConsumed(jti: string): Promise<boolean> {
  if (!jti) return false;
  const dbClaimed = await dbIsSingleUseTokenClaimed(`mfa_jti:${jti}`);
  if (typeof dbClaimed === "boolean") {
    return dbClaimed;
  }
  if (isProductionStrictMode()) {
    throw new DatabasePersistenceError(
      "mfa_challenge_lookup",
      "PostgreSQL is required for cross-isolate MFA replay protection in production.",
    );
  }
  return getConsumedMfaChallengeStore().has(jti);
}

export async function tryClaimMfaChallenge(jti: string, expUnix: number): Promise<boolean> {
  if (!jti) return false;
  const dbResult = await dbTryClaimSingleUseToken({
    scopeKey: `mfa_jti:${jti}`,
    expiresAtMs: expUnix * 1000,
  });
  if (dbResult.ok) {
    return dbResult.claimed;
  }
  if (isProductionStrictMode()) {
    throw new DatabasePersistenceError(
      "mfa_challenge_claim",
      "PostgreSQL is required for cross-isolate MFA replay protection in production.",
    );
  }
  const store = getConsumedMfaChallengeStore();
  if (store.has(jti)) {
    return false;
  }
  store.set(jti, expUnix);
  return true;
}

export function sha256Digest(raw: string): Buffer {
  return createHash("sha256").update(raw, "utf8").digest();
}

export function constantTimeEqualText(a: string, b: string): boolean {
  return timingSafeEqual(sha256Digest(a), sha256Digest(b));
}

export function hashVerificationOtp(userId: string, code: string): string {
  return createHmac("sha256", getSigningSecret())
    .update(`otp:${userId}:${code.trim()}`)
    .digest("hex");
}

export function hashResetOtp(userId: string, code: string): string {
  return createHmac("sha256", getSigningSecret())
    .update(`pwdreset:${userId}:${code.trim()}`)
    .digest("hex");
}

export function generateSixDigitOtp(): string {
  return String(randomInt(100_000, 1_000_000));
}

export const MFA_PROOF_COOKIE_NAME = "ycs_mfa_proof";

export function getAppOrigin(): string {
  const configured = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (configured) {
    return configured.replace(/\/+$/, "");
  }
  if (isProductionStrictMode()) {
    throw new ProductionConfigurationError(["NEXT_PUBLIC_APP_URL"], []);
  }
  return "http://localhost:3000";
}

export function extractClientIpKey(request?: NextRequest): string {
  if (!request) return "local";
  const cfIp = request.headers.get("cf-connecting-ip")?.trim();
  const forwardedFor = request.headers
    .get("x-forwarded-for")
    ?.split(",")[0]
    ?.trim();
  const rawIp = cfIp || forwardedFor || "local";
  return createHash("sha256").update(rawIp, "utf8").digest("hex").slice(0, 16);
}

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const derived = scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(":");
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  if (!salt || !keyHex) return false;
  try {
    const keyBuf = Buffer.from(keyHex, "hex");
    const derived = scryptSync(password, salt, 64);
    if (keyBuf.length !== derived.length) return false;
    return timingSafeEqual(keyBuf, derived);
  } catch {
    return false;
  }
}

export function sha256InviteHash(raw: string): string {
  return createHmac("sha256", "ycs-invite-hash").update(raw).digest("hex");
}

export function toBase64Url(input: Buffer | string): string {
  return Buffer.from(input)
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
}

export function fromBase64Url(input: string): string {
  const padLen = (4 - (input.length % 4)) % 4;
  const base64 = input.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat(padLen);
  return Buffer.from(base64, "base64").toString("utf8");
}

/* ==================== SUPABASE USER MAPPING ==================== */

export function isSupabaseUserSuspended(sbUser: User): boolean {
  if (sbUser.app_metadata?.account_status === "suspended") {
    return true;
  }
  const bannedUntilRaw = (sbUser as { banned_until?: string | null }).banned_until;
  if (typeof bannedUntilRaw === "string" && bannedUntilRaw) {
    const bannedUntilMs = new Date(bannedUntilRaw).getTime();
    if (Number.isFinite(bannedUntilMs) && bannedUntilMs > Date.now()) {
      return true;
    }
  }
  return false;
}

export function mapSupabaseUserToPublicAuthUser(sbUser: User): PublicAuthUser {
  const metaRole = sbUser.app_metadata?.ycs_role;
  const requestedPublicRole = sbUser.user_metadata?.requested_account_type;
  const role: AuthRole =
    metaRole === "admin" ||
    metaRole === "staff" ||
    metaRole === "employer" ||
    metaRole === "candidate"
      ? metaRole
      : requestedPublicRole === "employer"
        ? "employer"
        : "candidate";

  const emailVerified = Boolean(sbUser.email_confirmed_at);
  const metaStatus = sbUser.app_metadata?.account_status;

  let accountStatus: AccountVerificationState;
  if (isSupabaseUserSuspended(sbUser)) {
    accountStatus = "suspended";
  } else if (metaStatus === "pending_review") {
    accountStatus = "pending_review";
  } else if (!emailVerified) {
    accountStatus = role === "employer" ? "pending_review" : "pending_verification";
  } else if (metaStatus === "active" || metaStatus === "pending_verification") {
    accountStatus = "active";
  } else {
    accountStatus = "active";
  }

  const metaOrgId =
    typeof sbUser.app_metadata?.ycs_org_id === "string"
      ? sbUser.app_metadata.ycs_org_id.trim()
      : role === "staff" || role === "admin"
        ? "org-ycs-internal"
        : "";

  const mfaEnabled = Boolean(sbUser.app_metadata?.ycs_mfa_enabled);
  const mfaRequiredByRole = role === "admin" || role === "staff";

  return {
    id: sbUser.id,
    email: (sbUser.email ?? "").toLowerCase(),
    fullName:
      typeof sbUser.user_metadata?.full_name === "string" &&
      sbUser.user_metadata.full_name.trim().length > 0
        ? sbUser.user_metadata.full_name.trim()
        : (sbUser.email ?? ""),
    organizationId: metaOrgId,
    organizationName:
      typeof sbUser.user_metadata?.organization_name === "string"
        ? sbUser.user_metadata.organization_name.trim()
        : "",
    role,
    accountStatus,
    emailVerified,
    mfaEnabled,
    mfaRequiredByRole,
    createdAt: sbUser.created_at ?? new Date().toISOString(),
  };
}

export function toSessionFromPublicUser(
  user: PublicAuthUser,
  mfaVerified = !user.mfaEnabled,
): SessionPayload {
  return {
    tokenType: "session",
    sub: user.id,
    email: user.email,
    fullName: user.fullName,
    organizationId: user.organizationId,
    organizationName: user.organizationName,
    role: user.role,
    accountStatus: user.accountStatus,
    emailVerified: user.emailVerified,
    mfaEnabled: Boolean(user.mfaEnabled),
    mfaVerified,
    ...(user.memberships ? { memberships: user.memberships } : {}),
    exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS,
  };
}

export async function resolveUserMemberships(
  userId: string,
  fallbackOrgId: string,
  accountStatus: AccountVerificationState,
  role: AuthRole,
): Promise<SessionMembershipSummary[] | undefined> {
  if (role !== "employer") return undefined;

  if (await isDatabaseConfigured()) {
    const dbRows = await dbListMembershipsForUser(userId);
    if (dbRows && dbRows.length > 0) {
      return dbRows.map((m) => ({
        organizationId: m.organizationId,
        status: m.status,
      }));
    }
  }

  const storeRows = listOrganizationMemberships(userId);
  if (storeRows.length > 0) {
    return storeRows.map((m) => {
      const org = getOrganizationById(m.organizationId);
      const effectiveStatus: OrganizationMembershipState =
        org && org.status === "suspended" ? "suspended" : m.status;
      return {
        organizationId: m.organizationId,
        status: effectiveStatus,
      };
    });
  }

  if (fallbackOrgId.trim()) {
    const org = getOrganizationById(fallbackOrgId.trim());
    if (org && org.status !== "active") {
      return [
        {
          organizationId: fallbackOrgId.trim(),
          status: org.status === "suspended" ? "suspended" : "pending",
        },
      ];
    }
    return [
      {
        organizationId: fallbackOrgId.trim(),
        status: accountStatus === "active" ? "active" : "pending",
      },
    ];
  }

  return [];
}

export async function attachEmployerMemberships(
  user: PublicAuthUser,
): Promise<PublicAuthUser> {
  if (user.role !== "employer") return user;
  const memberships = await resolveUserMemberships(
    user.id,
    user.organizationId,
    user.accountStatus,
    user.role,
  );
  if (!memberships) return user;
  const primaryActive = memberships.find((m) => m.status === "active");
  return {
    ...user,
    organizationId: primaryActive?.organizationId ?? user.organizationId,
    memberships,
  };
}

export async function listAllSupabaseUsers(): Promise<User[] | null> {
  const admin = createSupabaseAdminClient();
  if (!admin) return null;

  const collected: User[] = [];
  let page = 1;
  const perPage = 200;

  while (page <= 10) {
    const { data, error } = await admin.auth.admin.listUsers({
      page,
      perPage,
    });
    if (error) {
      return null;
    }
    const batch = data?.users ?? [];
    collected.push(...batch);
    if (batch.length < perPage) {
      break;
    }
    page += 1;
  }

  return collected;
}

/* ==================== RATE LIMITING (POSTGRES + MEMORY FALLBACK) ==================== */

export async function checkRateLimit(
  scopeKey: string,
  nowMs = Date.now(),
): Promise<{ allowed: boolean; retryAfterSeconds: number }> {
  const dbCheck = await dbCheckRateLimit(scopeKey, nowMs);
  if (dbCheck) {
    return dbCheck;
  }
  if (isProductionStrictMode()) {
    throw new DatabasePersistenceError(
      "rate_limit_check",
      "PostgreSQL is required for cross-isolate rate limiting in production.",
    );
  }

  const store = getMemoryRateStore();
  const bucket = store.get(scopeKey);
  if (!bucket) return { allowed: true, retryAfterSeconds: 0 };

  if (bucket.lockedUntilMs && bucket.lockedUntilMs > nowMs) {
    return {
      allowed: false,
      retryAfterSeconds: Math.max(1, Math.ceil((bucket.lockedUntilMs - nowMs) / 1000)),
    };
  }
  if (nowMs - bucket.windowStartMs > RATE_WINDOW_MS) {
    store.delete(scopeKey);
  }
  return { allowed: true, retryAfterSeconds: 0 };
}

export async function recordRateLimitFailure(
  scopeKey: string,
  maxAttempts: number,
  nowMs = Date.now(),
): Promise<{ allowed: boolean; retryAfterSeconds: number }> {
  const dbRes = await dbRecordRateLimitFailure({
    scopeKey,
    windowMs: RATE_WINDOW_MS,
    maxAttempts,
    lockoutMs: RATE_LOCKOUT_MS,
    nowMs,
  });
  if (dbRes) {
    return dbRes;
  }
  if (isProductionStrictMode()) {
    throw new DatabasePersistenceError(
      "rate_limit_record",
      "PostgreSQL is required for cross-isolate rate limiting in production.",
    );
  }

  const store = getMemoryRateStore();
  const prev = store.get(scopeKey);
  const resetNeeded =
    !prev ||
    nowMs - prev.windowStartMs > RATE_WINDOW_MS ||
    (prev.lockedUntilMs !== null && prev.lockedUntilMs <= nowMs);

  const count = resetNeeded ? 1 : prev.count + 1;
  const windowStartMs = resetNeeded ? nowMs : prev.windowStartMs;
  const lockedUntilMs = count >= maxAttempts ? nowMs + RATE_LOCKOUT_MS : null;

  store.set(scopeKey, { count, windowStartMs, lockedUntilMs });

  if (lockedUntilMs) {
    return {
      allowed: false,
      retryAfterSeconds: Math.max(1, Math.ceil(RATE_LOCKOUT_MS / 1000)),
    };
  }
  return { allowed: true, retryAfterSeconds: 0 };
}

export async function clearRateLimit(scopeKey: string): Promise<void> {
  await dbClearRateLimit(scopeKey);
  getMemoryRateStore().delete(scopeKey);
}

