import "server-only";

import {
  createHash,
  createHmac,
  randomBytes,
  randomInt,
  randomUUID,
  scryptSync,
  timingSafeEqual,
} from "node:crypto";
import type { User } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import {
  dbCheckRateLimit,
  dbClearRateLimit,
  dbConsumeStaffInvite,
  dbCreateAuthAccount,
  dbCreateOrganizationWithMembership,
  dbFindAdminAccountEmail,
  dbFindStaffInviteByTokenHash,
  dbGetAuthAccountByEmail,
  dbGetAuthAccountById,
  dbGetOrganizationById,
  dbHasAdminAccount,
  dbIncrementAuthVerificationAttempts,
  dbInsertStaffInvite,
  dbListAuthAccounts,
  dbListMembershipsForUser,
  dbListStaffInvites,
  dbMarkAuthEmailVerified,
  dbRecordRateLimitFailure,
  dbSetUserOrganizationMembership,
  dbUpdateAuthAccountOrganization,
  dbUpdateAuthAccountStatus,
  dbUpdateAuthVerificationCode,
  dbUpdateOrganizationAndMembershipStatus,
  isDatabaseConfigured,
  type PersistedAuthAccount,
} from "@/lib/database/ycs-repository";
import {
  createOrganizationRecord,
  getOrganizationById,
  listOrganizationMemberships,
  setOrganizationMembership,
  updateOrganizationStatus,
} from "@/modules/platform/store";
import type { OrganizationMembershipState } from "@/modules/platform/types";
import {
  createSupabaseAdminClient,
  isSupabaseAdminConfigured,
  isSupabaseAuthConfigured,
  verifySupabaseBearerJwt,
} from "@/lib/supabase/admin";
import { createClient as createSupabaseServerClient } from "@/lib/supabase/server";
import { getCurrentUser } from "./get-current-user";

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
  sub: string;
  email: string;
  fullName: string;
  organizationId: string;
  organizationName: string;
  role: AuthRole;
  accountStatus: AccountVerificationState;
  emailVerified: boolean;
  memberships?: readonly SessionMembershipSummary[];
  exp: number;
}

interface MemoryRateBucket {
  count: number;
  windowStartMs: number;
  lockedUntilMs: number | null;
}

const VALID_EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const SESSION_TTL_SECONDS = 60 * 60 * 8; // 8 hours
const OTP_TTL_MS = 15 * 60 * 1000; // 15 minutes
const MAX_OTP_ATTEMPTS = 5;
const RATE_WINDOW_MS = 15 * 60 * 1000; // 15 minutes
const RATE_LOCKOUT_MS = 15 * 60 * 1000; // 15 minutes
const MAX_EMAIL_FAILURES = 5;
const MAX_IP_FAILURES = 10;

const globalForAuth = globalThis as typeof globalThis & {
  __ycsAuthSecret?: Buffer;
  __ycsAuthUsers?: AuthUserRecord[];
  __ycsStaffInvites?: StaffInviteRecord[];
  __ycsAuthRateLimits?: Map<string, MemoryRateBucket>;
};

function getSigningSecret(): Buffer {
  const envSecret = process.env.YCS_SESSION_SECRET;
  if (envSecret && envSecret.trim().length >= 16) {
    return Buffer.from(envSecret.trim(), "utf8");
  }
  if (!globalForAuth.__ycsAuthSecret) {
    globalForAuth.__ycsAuthSecret = randomBytes(32);
  }
  return globalForAuth.__ycsAuthSecret;
}

function getUserStore(): AuthUserRecord[] {
  if (!globalForAuth.__ycsAuthUsers) {
    globalForAuth.__ycsAuthUsers = [];
  }
  return globalForAuth.__ycsAuthUsers;
}

function getInviteStore(): StaffInviteRecord[] {
  if (!globalForAuth.__ycsStaffInvites) {
    globalForAuth.__ycsStaffInvites = [];
  }
  return globalForAuth.__ycsStaffInvites;
}

function getMemoryRateStore(): Map<string, MemoryRateBucket> {
  if (!globalForAuth.__ycsAuthRateLimits) {
    globalForAuth.__ycsAuthRateLimits = new Map<string, MemoryRateBucket>();
  }
  return globalForAuth.__ycsAuthRateLimits;
}

function sha256Digest(raw: string): Buffer {
  return createHash("sha256").update(raw, "utf8").digest();
}

function constantTimeEqualText(a: string, b: string): boolean {
  return timingSafeEqual(sha256Digest(a), sha256Digest(b));
}

function hashVerificationOtp(userId: string, code: string): string {
  return createHmac("sha256", getSigningSecret())
    .update(`otp:${userId}:${code.trim()}`)
    .digest("hex");
}

function generateSixDigitOtp(): string {
  return String(randomInt(100_000, 1_000_000));
}

function getAppOrigin(): string {
  const configured = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (configured) {
    return configured.replace(/\/+$/, "");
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

function sha256InviteHash(raw: string): string {
  return createHmac("sha256", "ycs-invite-hash").update(raw).digest("hex");
}

function toBase64Url(input: Buffer | string): string {
  return Buffer.from(input)
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
}

function fromBase64Url(input: string): string {
  const padLen = (4 - (input.length % 4)) % 4;
  const base64 = input.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat(padLen);
  return Buffer.from(base64, "base64").toString("utf8");
}

/* ==================== SUPABASE USER MAPPING ==================== */

function isSupabaseUserSuspended(sbUser: User): boolean {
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
    createdAt: sbUser.created_at ?? new Date().toISOString(),
  };
}

function toSessionFromPublicUser(user: PublicAuthUser): SessionPayload {
  return {
    sub: user.id,
    email: user.email,
    fullName: user.fullName,
    organizationId: user.organizationId,
    organizationName: user.organizationName,
    role: user.role,
    accountStatus: user.accountStatus,
    emailVerified: user.emailVerified,
    ...(user.memberships ? { memberships: user.memberships } : {}),
    exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS,
  };
}

async function resolveUserMemberships(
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

async function attachEmployerMemberships(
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

async function listAllSupabaseUsers(): Promise<User[] | null> {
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

async function checkRateLimit(
  scopeKey: string,
  nowMs = Date.now(),
): Promise<{ allowed: boolean; retryAfterSeconds: number }> {
  const dbCheck = await dbCheckRateLimit(scopeKey, nowMs);
  if (dbCheck) {
    return dbCheck;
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

async function recordRateLimitFailure(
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

async function clearRateLimit(scopeKey: string): Promise<void> {
  await dbClearRateLimit(scopeKey);
  getMemoryRateStore().delete(scopeKey);
}

/* ==================== LOCAL FALLBACK SESSION TOKENS ==================== */

export function signSessionToken(user: PublicAuthUser): string {
  const payload: SessionPayload = {
    sub: user.id,
    email: user.email,
    fullName: user.fullName,
    organizationId: user.organizationId,
    organizationName: user.organizationName,
    role: user.role,
    accountStatus: user.accountStatus,
    emailVerified: user.emailVerified,
    ...(user.memberships ? { memberships: user.memberships } : {}),
    exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS,
  };
  const body = toBase64Url(JSON.stringify(payload));
  const sig = toBase64Url(
    createHmac("sha256", getSigningSecret()).update(body).digest(),
  );
  return `${body}.${sig}`;
}

export function verifySessionToken(token: string): SessionPayload | null {
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [body, sig] = parts;
  if (!body || !sig) return null;

  const expectedSig = toBase64Url(
    createHmac("sha256", getSigningSecret()).update(body).digest(),
  );
  const sigBuf = Buffer.from(sig, "utf8");
  const expectedBuf = Buffer.from(expectedSig, "utf8");
  if (
    sigBuf.length !== expectedBuf.length ||
    !timingSafeEqual(sigBuf, expectedBuf)
  ) {
    return null;
  }

  try {
    const parsed = JSON.parse(fromBase64Url(body)) as SessionPayload;
    if (
      !parsed ||
      typeof parsed.sub !== "string" ||
      typeof parsed.email !== "string" ||
      typeof parsed.role !== "string" ||
      typeof parsed.exp !== "number"
    ) {
      return null;
    }
    if (parsed.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    if (parsed.accountStatus === "suspended") {
      return null;
    }
    return {
      ...parsed,
      organizationId:
        typeof parsed.organizationId === "string" ? parsed.organizationId : "",
    };
  } catch {
    return null;
  }
}

export function toPublicUser(
  user: AuthUserRecord,
  memberships?: readonly SessionMembershipSummary[],
): PublicAuthUser {
  return {
    id: user.id,
    email: user.email,
    fullName: user.fullName,
    organizationId: user.organizationId ?? "",
    organizationName: user.organizationName,
    role: user.role,
    accountStatus: user.accountStatus,
    emailVerified: user.emailVerified,
    ...(memberships ? { memberships } : {}),
    createdAt: user.createdAt,
  };
}

/* ==================== ACCOUNT PERSISTENCE HELPERS ==================== */

async function findFallbackAccountByEmail(email: string): Promise<AuthUserRecord | null> {
  const normalized = email.trim().toLowerCase();
  const dbActive = await isDatabaseConfigured();
  if (dbActive) {
    const row = await dbGetAuthAccountByEmail(normalized);
    return row ?? null;
  }
  return getUserStore().find((u) => u.email.toLowerCase() === normalized) ?? null;
}

async function findFallbackAccountById(id: string): Promise<AuthUserRecord | null> {
  const dbActive = await isDatabaseConfigured();
  if (dbActive) {
    const row = await dbGetAuthAccountById(id);
    return row ?? null;
  }
  return getUserStore().find((u) => u.id === id) ?? null;
}

async function hasAnyAdminAccount(): Promise<boolean> {
  if (isSupabaseAuthConfigured()) {
    const users = await listAllSupabaseUsers();
    if (!users) return false;
    return users.some((u) => u.app_metadata?.ycs_role === "admin");
  }

  const dbActive = await isDatabaseConfigured();
  if (dbActive) {
    const hasAdmin = await dbHasAdminAccount();
    return Boolean(hasAdmin);
  }
  return getUserStore().some((u) => u.role === "admin");
}

async function findPersistedAdminEmail(): Promise<string | null> {
  if (isSupabaseAuthConfigured()) {
    const users = await listAllSupabaseUsers();
    const admin = users?.find(
      (u) => u.app_metadata?.ycs_role === "admin" && !isSupabaseUserSuspended(u),
    );
    return admin?.email?.toLowerCase() ?? null;
  }

  const dbActive = await isDatabaseConfigured();
  if (dbActive) {
    const email = await dbFindAdminAccountEmail();
    return email ?? null;
  }
  const found = getUserStore().find(
    (u) => u.role === "admin" && u.accountStatus !== "suspended",
  );
  return found ? found.email.toLowerCase() : null;
}

export async function isEmailRegistered(email: string): Promise<boolean> {
  const normalized = email.trim().toLowerCase();
  if (isSupabaseAuthConfigured()) {
    const users = await listAllSupabaseUsers();
    if (users) {
      return users.some((u) => (u.email ?? "").toLowerCase() === normalized);
    }
    return false;
  }
  const existing = await findFallbackAccountByEmail(normalized);
  return Boolean(existing);
}

/* ==================== AUTH SYSTEM STATUS & ADMIN BOOTSTRAP ==================== */

export async function getAuthSystemStatus(): Promise<{
  authProvider: "supabase" | "local_preview_fallback";
  supabaseConfigured: boolean;
  supabaseAdminConfigured: boolean;
  envPasscodeConfigured: boolean;
  bootstrapTokenConfigured: boolean;
  adminClaimed: boolean;
  requiresAdminBootstrap: boolean;
}> {
  const supabaseConfigured = isSupabaseAuthConfigured();
  const supabaseAdminConfigured = isSupabaseAdminConfigured();
  const envPasscodeConfigured =
    !supabaseConfigured && Boolean(process.env.YCS_ADMIN_PASSCODE?.trim());
  const bootstrapTokenConfigured = Boolean(
    process.env.YCS_ADMIN_BOOTSTRAP_TOKEN?.trim() ||
      (!supabaseConfigured && process.env.YCS_ADMIN_PASSCODE?.trim()),
  );
  const adminClaimed = await hasAnyAdminAccount();

  return {
    authProvider: supabaseConfigured ? "supabase" : "local_preview_fallback",
    supabaseConfigured,
    supabaseAdminConfigured,
    envPasscodeConfigured,
    bootstrapTokenConfigured,
    adminClaimed,
    requiresAdminBootstrap:
      bootstrapTokenConfigured &&
      !adminClaimed &&
      (!supabaseConfigured || supabaseAdminConfigured),
  };
}

export async function bootstrapFirstAdmin(input: {
  email?: unknown;
  fullName?: unknown;
  password?: unknown;
  bootstrapToken?: unknown;
  clientIpKey?: string;
}): Promise<
  | { ok: true; user: PublicAuthUser; token: string | null }
  | { ok: false; status: number; error: string; retryAfterSeconds?: number }
> {
  const ipKey = input.clientIpKey || "local";
  const [ipLimit, globalLimit] = await Promise.all([
    checkRateLimit(`bootstrap:ip:${ipKey}`),
    checkRateLimit("bootstrap:global"),
  ]);
  if (!ipLimit.allowed || !globalLimit.allowed) {
    const retry = Math.max(ipLimit.retryAfterSeconds, globalLimit.retryAfterSeconds);
    return {
      ok: false,
      status: 429,
      retryAfterSeconds: retry,
      error: "Too many failed administrator bootstrap attempts. Please wait before retrying.",
    };
  }

  const configuredSecret =
    process.env.YCS_ADMIN_BOOTSTRAP_TOKEN?.trim() ||
    (!isSupabaseAuthConfigured() ? process.env.YCS_ADMIN_PASSCODE?.trim() ?? "" : "");

  if (!configuredSecret) {
    return {
      ok: false,
      status: 403,
      error:
        "Administrator bootstrap is disabled until YCS_ADMIN_BOOTSTRAP_TOKEN is configured on the server.",
    };
  }

  const providedSecret =
    typeof input.bootstrapToken === "string" ? input.bootstrapToken.trim() : "";

  if (!providedSecret || !constantTimeEqualText(providedSecret, configuredSecret)) {
    const failIp = await recordRateLimitFailure(`bootstrap:ip:${ipKey}`, MAX_EMAIL_FAILURES);
    const failGlobal = await recordRateLimitFailure("bootstrap:global", MAX_EMAIL_FAILURES);
    if (!failIp.allowed || !failGlobal.allowed) {
      return {
        ok: false,
        status: 429,
        retryAfterSeconds: Math.max(failIp.retryAfterSeconds, failGlobal.retryAfterSeconds),
        error: "Too many invalid bootstrap attempts. Administrator setup is temporarily locked.",
      };
    }
    return {
      ok: false,
      status: 403,
      error: "Valid server administrator bootstrap token is required.",
    };
  }

  if (await hasAnyAdminAccount()) {
    return {
      ok: false,
      status: 403,
      error:
        "Administrator access has already been claimed. Sign in with your administrator credentials.",
    };
  }

  const email =
    typeof input.email === "string" ? input.email.trim().toLowerCase() : "";
  const fullName =
    typeof input.fullName === "string" ? input.fullName.trim() : "";
  const password = typeof input.password === "string" ? input.password : "";

  if (!VALID_EMAIL_RE.test(email)) {
    return { ok: false, status: 400, error: "Valid administrator email is required." };
  }
  if (fullName.length < 2) {
    return { ok: false, status: 400, error: "Administrator full name is required." };
  }
  if (password.length < 8) {
    return {
      ok: false,
      status: 400,
      error: "Administrator password must be at least 8 characters.",
    };
  }

  const configuredAdminEmail = process.env.YCS_ADMIN_EMAIL?.trim().toLowerCase();
  if (configuredAdminEmail && email !== configuredAdminEmail) {
    return {
      ok: false,
      status: 403,
      error: "Administrator email must match the configured YCS_ADMIN_EMAIL.",
    };
  }

  if (isSupabaseAuthConfigured()) {
    const admin = createSupabaseAdminClient();
    if (!admin) {
      return {
        ok: false,
        status: 503,
        error: "SUPABASE_SERVICE_ROLE_KEY is required on the server to provision the first administrator.",
      };
    }

    const existingUsers = await listAllSupabaseUsers();
    if (!existingUsers) {
      return {
        ok: false,
        status: 503,
        error: "Unable to query Supabase Auth directory.",
      };
    }
    if (existingUsers.some((u) => u.app_metadata?.ycs_role === "admin")) {
      return {
        ok: false,
        status: 403,
        error:
          "Administrator access has already been claimed. Sign in with your administrator credentials.",
      };
    }
    if (existingUsers.some((u) => (u.email ?? "").toLowerCase() === email)) {
      return {
        ok: false,
        status: 409,
        error: "An account with this email already exists.",
      };
    }

    const { data: created, error: createError } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: {
        full_name: fullName,
        organization_name: "Youthasia Consultancy Services",
      },
      app_metadata: {
        ycs_role: "admin",
        account_status: "active",
        ycs_org_id: "org-ycs-internal",
      },
    });
    if (createError || !created.user) {
      return {
        ok: false,
        status: createError?.message.toLowerCase().includes("already") ? 409 : 500,
        error: createError?.message ?? "Unable to create Supabase administrator account.",
      };
    }

    const supabase = await createSupabaseServerClient();
    const { data: signInData } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    await clearRateLimit(`bootstrap:ip:${ipKey}`);
    await clearRateLimit("bootstrap:global");

    return {
      ok: true,
      user: mapSupabaseUserToPublicAuthUser(signInData.user ?? created.user),
      token: signInData.session?.access_token ?? null,
    };
  }

  if (await findFallbackAccountByEmail(email)) {
    return {
      ok: false,
      status: 409,
      error: "An account with this email already exists.",
    };
  }

  const record: AuthUserRecord = {
    id: `usr-admin-${Date.now()}-${randomInt(100, 999)}`,
    email,
    fullName,
    organizationId: "org-ycs-internal",
    organizationName: "Youthasia Consultancy Services",
    role: "admin",
    accountStatus: "active",
    emailVerified: true,
    passwordHash: hashPassword(password),
    verificationCodeHash: null,
    verificationExpiresAt: null,
    verificationAttempts: 0,
    createdAt: new Date().toISOString(),
  };

  if (await isDatabaseConfigured()) {
    const dbRes = await dbCreateAuthAccount(record);
    if (!dbRes.ok) {
      return {
        ok: false,
        status: dbRes.conflict ? 409 : 500,
        error: dbRes.conflict
          ? "An account with this email already exists."
          : "Unable to persist administrator account.",
      };
    }
  } else {
    getUserStore().unshift(record);
  }

  await clearRateLimit(`bootstrap:ip:${ipKey}`);
  await clearRateLimit("bootstrap:global");

  const publicUser = toPublicUser(record);
  return {
    ok: true,
    user: publicUser,
    token: signSessionToken(publicUser),
  };
}

/* ==================== PUBLIC REGISTRATION & OTP VERIFICATION ==================== */

export async function registerPublicAccount(input: {
  email?: unknown;
  fullName?: unknown;
  password?: unknown;
  accountType?: unknown;
  organizationName?: unknown;
  clientIpKey?: string;
}): Promise<
  | {
      ok: true;
      user: PublicAuthUser;
      token: string | null;
      otpForMailerOnly: string | null;
    }
  | { ok: false; status: number; error: string; retryAfterSeconds?: number }
> {
  const ipKey = input.clientIpKey || "local";
  const ipLimit = await checkRateLimit(`register:ip:${ipKey}`);
  if (!ipLimit.allowed) {
    return {
      ok: false,
      status: 429,
      retryAfterSeconds: ipLimit.retryAfterSeconds,
      error: "Too many registration attempts from this address. Please try again later.",
    };
  }

  const email =
    typeof input.email === "string" ? input.email.trim().toLowerCase() : "";
  const fullName =
    typeof input.fullName === "string" ? input.fullName.trim() : "";
  const password = typeof input.password === "string" ? input.password : "";
  const rawType = typeof input.accountType === "string" ? input.accountType : "";
  const organizationName =
    typeof input.organizationName === "string" ? input.organizationName.trim() : "";

  if (rawType !== "candidate" && rawType !== "employer") {
    return {
      ok: false,
      status: 403,
      error:
        "Public registration is restricted to Candidate and Employer accounts. Internal Staff access requires an administrator invitation.",
    };
  }

  if (!VALID_EMAIL_RE.test(email)) {
    return { ok: false, status: 400, error: "Please enter a valid email address." };
  }
  if (fullName.length < 2) {
    return { ok: false, status: 400, error: "Please enter your full name." };
  }
  if (password.length < 8) {
    return {
      ok: false,
      status: 400,
      error: "Password must be at least 8 characters.",
    };
  }
  if (rawType === "employer" && organizationName.length < 2) {
    return {
      ok: false,
      status: 400,
      error: "Organization name is required for Employer registration.",
    };
  }

  if (isSupabaseAuthConfigured()) {
    const supabase = await createSupabaseServerClient();
    const initialStatus: AccountVerificationState =
      rawType === "employer" ? "pending_review" : "pending_verification";

    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: `${getAppOrigin()}/auth/callback`,
        data: {
          full_name: fullName,
          organization_name: rawType === "employer" ? organizationName : "",
          requested_account_type: rawType,
        },
      },
    });

    if (error) {
      const lowerMsg = error.message.toLowerCase();
      if (lowerMsg.includes("already registered") || lowerMsg.includes("exists")) {
        return {
          ok: false,
          status: 409,
          error: "An account with this email already exists. Please sign in.",
        };
      }
      return {
        ok: false,
        status: error.status && error.status >= 400 ? error.status : 400,
        error: error.message,
      };
    }

    if (!data.user) {
      return {
        ok: false,
        status: 500,
        error: "Unable to create Supabase user account.",
      };
    }

    if (Array.isArray(data.user.identities) && data.user.identities.length === 0) {
      return {
        ok: false,
        status: 409,
        error: "An account with this email already exists. Please sign in.",
      };
    }

    // Always mint a distinct canonical organizationId per employer signup — never reuse by display name
    const mintedOrgId = rawType === "employer" ? `org-${randomUUID()}` : "";

    const admin = createSupabaseAdminClient();
    let finalUser = data.user;
    if (admin) {
      const { data: updated } = await admin.auth.admin.updateUserById(data.user.id, {
        app_metadata: {
          ycs_role: rawType,
          account_status: data.user.email_confirmed_at
            ? rawType === "employer"
              ? "pending_review"
              : "active"
            : initialStatus,
          ...(mintedOrgId ? { ycs_org_id: mintedOrgId } : {}),
        },
      });
      if (updated?.user) {
        finalUser = updated.user;
      }
    }

    if (rawType === "employer" && mintedOrgId) {
      const org = createOrganizationRecord({
        id: mintedOrgId,
        displayName: organizationName,
        legalName: organizationName,
        status: "pending_review",
        verificationStatus: "pending",
        createdByUserId: finalUser.id,
      });
      const membership = setOrganizationMembership({
        organizationId: mintedOrgId,
        userId: finalUser.id,
        memberRole: "employer_admin",
        status: "pending",
      });
      if (await isDatabaseConfigured()) {
        await dbCreateOrganizationWithMembership({
          organization: org,
          membership,
        });
      }
    }

    await recordRateLimitFailure(`register:ip:${ipKey}`, MAX_IP_FAILURES);

    const mappedUser = await attachEmployerMemberships(
      mapSupabaseUserToPublicAuthUser(finalUser),
    );
    return {
      ok: true,
      user: mappedUser,
      token: data.session?.access_token ?? null,
      otpForMailerOnly: null,
    };
  }

  if (await findFallbackAccountByEmail(email)) {
    return {
      ok: false,
      status: 409,
      error: "An account with this email already exists. Please sign in.",
    };
  }

  const id = `usr-${Date.now()}-${randomInt(1000, 9999)}`;
  // Every employer registration gets its own fresh organizationId; duplicate names stay strictly isolated
  const mintedOrgId = rawType === "employer" ? `org-${randomUUID()}` : "";
  const verificationOtp = generateSixDigitOtp();
  const verificationCodeHash = hashVerificationOtp(id, verificationOtp);
  const verificationExpiresAt = new Date(Date.now() + OTP_TTL_MS).toISOString();

  const record: AuthUserRecord = {
    id,
    email,
    fullName,
    organizationId: mintedOrgId,
    organizationName: rawType === "employer" ? organizationName : "",
    role: rawType,
    accountStatus: rawType === "employer" ? "pending_review" : "pending_verification",
    emailVerified: false,
    passwordHash: hashPassword(password),
    verificationCodeHash,
    verificationExpiresAt,
    verificationAttempts: 0,
    createdAt: new Date().toISOString(),
  };

  const dbConfigured = await isDatabaseConfigured();
  if (dbConfigured) {
    const dbRes = await dbCreateAuthAccount(record);
    if (!dbRes.ok) {
      return {
        ok: false,
        status: dbRes.conflict ? 409 : 500,
        error: dbRes.conflict
          ? "An account with this email already exists. Please sign in."
          : "Unable to persist account registration.",
      };
    }
  } else {
    getUserStore().unshift(record);
  }

  let initialMemberships: SessionMembershipSummary[] | undefined;
  if (rawType === "employer" && mintedOrgId) {
    const org = createOrganizationRecord({
      id: mintedOrgId,
      displayName: organizationName,
      legalName: organizationName,
      status: "pending_review",
      verificationStatus: "pending",
      createdByUserId: record.id,
    });
    const membership = setOrganizationMembership({
      organizationId: mintedOrgId,
      userId: record.id,
      memberRole: "employer_admin",
      status: "pending",
    });
    if (dbConfigured) {
      const persistedOrg = await dbCreateOrganizationWithMembership({
        organization: org,
        membership,
      });
      if (!persistedOrg) {
        return {
          ok: false,
          status: 500,
          error: "Unable to persist organization and membership record.",
        };
      }
    }
    initialMemberships = [{ organizationId: mintedOrgId, status: "pending" }];
  }

  await recordRateLimitFailure(`register:ip:${ipKey}`, MAX_IP_FAILURES);

  const publicUser = toPublicUser(record, initialMemberships);
  return {
    ok: true,
    user: publicUser,
    token: signSessionToken(publicUser),
    otpForMailerOnly: verificationOtp,
  };
}

/* ==================== CREDENTIAL SIGN-IN WITH RATE LIMITING ==================== */

export async function loginWithCredentials(input: {
  email?: unknown;
  password?: unknown;
  clientIpKey?: string;
}): Promise<
  | { ok: true; user: PublicAuthUser; token: string | null }
  | {
      ok: false;
      status: number;
      error: string;
      retryAfterSeconds?: number;
      code?: "EMAIL_VERIFICATION_REQUIRED";
      email?: string;
    }
> {
  const email =
    typeof input.email === "string" ? input.email.trim().toLowerCase() : "";
  const password = typeof input.password === "string" ? input.password : "";
  const ipKey = input.clientIpKey || "local";

  if (!VALID_EMAIL_RE.test(email) || !password) {
    return {
      ok: false,
      status: 400,
      error: "Valid email and password are required.",
    };
  }

  const [emailLimit, ipLimit] = await Promise.all([
    checkRateLimit(`login:email:${email}`),
    checkRateLimit(`login:ip:${ipKey}`),
  ]);
  if (!emailLimit.allowed || !ipLimit.allowed) {
    const retry = Math.max(emailLimit.retryAfterSeconds, ipLimit.retryAfterSeconds);
    return {
      ok: false,
      status: 429,
      retryAfterSeconds: retry,
      error: "Too many failed sign-in attempts. Please wait before trying again.",
    };
  }

  if (isSupabaseAuthConfigured()) {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error || !data.user) {
      const msg = error?.message ?? "";
      if (msg.toLowerCase().includes("email not confirmed")) {
        return {
          ok: false,
          status: 403,
          code: "EMAIL_VERIFICATION_REQUIRED",
          email,
          error:
            "Please verify your email address with the 6-digit code sent to your inbox before signing in.",
        };
      }

      const [emailFail, ipFail] = await Promise.all([
        recordRateLimitFailure(`login:email:${email}`, MAX_EMAIL_FAILURES),
        recordRateLimitFailure(`login:ip:${ipKey}`, MAX_IP_FAILURES),
      ]);
      if (!emailFail.allowed || !ipFail.allowed) {
        const retry = Math.max(emailFail.retryAfterSeconds, ipFail.retryAfterSeconds);
        return {
          ok: false,
          status: 429,
          retryAfterSeconds: retry,
          error: "Too many failed sign-in attempts. Account login is temporarily locked.",
        };
      }
      return { ok: false, status: 401, error: "Invalid email or password." };
    }

    const mapped = await attachEmployerMemberships(
      mapSupabaseUserToPublicAuthUser(data.user),
    );
    if (mapped.accountStatus === "suspended") {
      await supabase.auth.signOut().catch(() => undefined);
      return {
        ok: false,
        status: 403,
        error: "This account is suspended. Contact YCS governance.",
      };
    }

    await clearRateLimit(`login:email:${email}`);
    return {
      ok: true,
      user: mapped,
      token: data.session?.access_token ?? null,
    };
  }

  const envPasscode = process.env.YCS_ADMIN_PASSCODE?.trim() ?? "";
  if (envPasscode.length > 0) {
    const configuredAdminEmail = process.env.YCS_ADMIN_EMAIL?.trim().toLowerCase() ?? "";
    const existingAdminEmail = configuredAdminEmail
      ? configuredAdminEmail
      : await findPersistedAdminEmail();

    if (
      existingAdminEmail &&
      email === existingAdminEmail &&
      constantTimeEqualText(password, envPasscode)
    ) {
      await clearRateLimit(`login:email:${email}`);
      const existingAdmin = await findFallbackAccountByEmail(email);
      const adminUser: PublicAuthUser = existingAdmin && existingAdmin.role === "admin"
        ? toPublicUser(existingAdmin)
        : {
            id: "usr-env-admin",
            email,
            fullName: "YCS Administrator",
            organizationId: "org-ycs-internal",
            organizationName: "Youthasia Consultancy Services",
            role: "admin",
            accountStatus: "active",
            emailVerified: true,
            createdAt: new Date().toISOString(),
          };

      return {
        ok: true,
        user: adminUser,
        token: signSessionToken(adminUser),
      };
    }
  }

  const user = await findFallbackAccountByEmail(email);
  if (!user || !verifyPassword(password, user.passwordHash)) {
    const [emailFail, ipFail] = await Promise.all([
      recordRateLimitFailure(`login:email:${email}`, MAX_EMAIL_FAILURES),
      recordRateLimitFailure(`login:ip:${ipKey}`, MAX_IP_FAILURES),
    ]);
    if (!emailFail.allowed || !ipFail.allowed) {
      const retry = Math.max(emailFail.retryAfterSeconds, ipFail.retryAfterSeconds);
      return {
        ok: false,
        status: 429,
        retryAfterSeconds: retry,
        error: "Too many failed sign-in attempts. Account login is temporarily locked.",
      };
    }
    return { ok: false, status: 401, error: "Invalid email or password." };
  }

  if (user.accountStatus === "suspended") {
    return {
      ok: false,
      status: 403,
      error: "This account is suspended. Contact YCS governance.",
    };
  }

  await clearRateLimit(`login:email:${email}`);

  const publicUser = await attachEmployerMemberships(toPublicUser(user));
  return {
    ok: true,
    user: publicUser,
    token: signSessionToken(publicUser),
  };
}

/* ==================== EMAIL OTP VERIFICATION & RESEND ==================== */

export async function verifyUserEmailCode(
  userIdOrEmail: string,
  code: string,
  clientIpKey = "local",
): Promise<
  | { ok: true; user: PublicAuthUser; token: string | null }
  | { ok: false; status: number; error: string; retryAfterSeconds?: number }
> {
  const scopeId = userIdOrEmail.trim().toLowerCase();
  const [userLimit, ipLimit] = await Promise.all([
    checkRateLimit(`otp:user:${scopeId}`),
    checkRateLimit(`otp:ip:${clientIpKey}`),
  ]);
  if (!userLimit.allowed || !ipLimit.allowed) {
    return {
      ok: false,
      status: 429,
      retryAfterSeconds: Math.max(userLimit.retryAfterSeconds, ipLimit.retryAfterSeconds),
      error: "Too many verification attempts. Request a new verification code later.",
    };
  }

  const cleanCode = code.trim();
  if (!/^\d{6}$/.test(cleanCode)) {
    return {
      ok: false,
      status: 400,
      error: "Verification code must be a 6-digit number.",
    };
  }

  if (isSupabaseAuthConfigured()) {
    let targetEmail = VALID_EMAIL_RE.test(scopeId) ? scopeId : "";
    if (!targetEmail) {
      const admin = createSupabaseAdminClient();
      if (admin) {
        const { data } = await admin.auth.admin.getUserById(userIdOrEmail);
        targetEmail = data.user?.email?.toLowerCase() ?? "";
      }
    }
    if (!targetEmail) {
      return {
        ok: false,
        status: 400,
        error: "Email address is required to verify your Supabase verification code.",
      };
    }

    const supabase = await createSupabaseServerClient();
    let verifyRes = await supabase.auth.verifyOtp({
      email: targetEmail,
      token: cleanCode,
      type: "signup",
    });
    if (verifyRes.error || !verifyRes.data.user) {
      verifyRes = await supabase.auth.verifyOtp({
        email: targetEmail,
        token: cleanCode,
        type: "email",
      });
    }

    if (verifyRes.error || !verifyRes.data.user) {
      const [failUser, failIp] = await Promise.all([
        recordRateLimitFailure(`otp:user:${scopeId}`, MAX_OTP_ATTEMPTS),
        recordRateLimitFailure(`otp:ip:${clientIpKey}`, MAX_IP_FAILURES),
      ]);
      if (!failUser.allowed || !failIp.allowed) {
        return {
          ok: false,
          status: 429,
          retryAfterSeconds: Math.max(failUser.retryAfterSeconds, failIp.retryAfterSeconds),
          error: "Too many invalid verification attempts. Please request a new code later.",
        };
      }
      return {
        ok: false,
        status: 400,
        error: "Invalid or expired verification code.",
      };
    }

    let verifiedUser = verifyRes.data.user;
    const mappedBefore = mapSupabaseUserToPublicAuthUser(verifiedUser);
    if (mappedBefore.accountStatus === "suspended") {
      await supabase.auth.signOut().catch(() => undefined);
      return { ok: false, status: 403, error: "This account is suspended." };
    }

    const admin = createSupabaseAdminClient();
    if (admin) {
      const nextStatus: AccountVerificationState =
        mappedBefore.role === "employer" && mappedBefore.accountStatus === "pending_review"
          ? "pending_review"
          : "active";
      const { data: updated } = await admin.auth.admin.updateUserById(verifiedUser.id, {
        app_metadata: {
          ...verifiedUser.app_metadata,
          ycs_role: mappedBefore.role,
          account_status: nextStatus,
        },
      });
      if (updated?.user) {
        verifiedUser = updated.user;
      }
    }

    await clearRateLimit(`otp:user:${scopeId}`);
    return {
      ok: true,
      user: mapSupabaseUserToPublicAuthUser(verifiedUser),
      token: verifyRes.data.session?.access_token ?? null,
    };
  }

  const user = VALID_EMAIL_RE.test(scopeId)
    ? await findFallbackAccountByEmail(scopeId)
    : await findFallbackAccountById(userIdOrEmail);
  if (!user) {
    return { ok: false, status: 404, error: "Account not found." };
  }
  if (user.accountStatus === "suspended") {
    return { ok: false, status: 403, error: "This account is suspended." };
  }
  if (user.emailVerified) {
    const publicUser = toPublicUser(user);
    return { ok: true, user: publicUser, token: signSessionToken(publicUser) };
  }

  const isExpired =
    !user.verificationExpiresAt ||
    new Date(user.verificationExpiresAt).getTime() < Date.now();

  if (
    !user.verificationCodeHash ||
    isExpired ||
    user.verificationAttempts >= MAX_OTP_ATTEMPTS
  ) {
    return {
      ok: false,
      status: 400,
      error: "Verification code is invalid or expired. Please request a fresh code.",
    };
  }

  const candidateHash = hashVerificationOtp(user.id, cleanCode);
  if (!constantTimeEqualText(candidateHash, user.verificationCodeHash)) {
    if (await isDatabaseConfigured()) {
      await dbIncrementAuthVerificationAttempts(user.id);
    } else {
      user.verificationAttempts += 1;
    }

    const [failUser, failIp] = await Promise.all([
      recordRateLimitFailure(`otp:user:${scopeId}`, MAX_OTP_ATTEMPTS),
      recordRateLimitFailure(`otp:ip:${clientIpKey}`, MAX_IP_FAILURES),
    ]);
    if (!failUser.allowed || !failIp.allowed) {
      return {
        ok: false,
        status: 429,
        retryAfterSeconds: Math.max(failUser.retryAfterSeconds, failIp.retryAfterSeconds),
        error: "Too many invalid verification attempts. Please request a new code later.",
      };
    }

    return { ok: false, status: 400, error: "Invalid verification code." };
  }

  const nextStatus: AccountVerificationState =
    user.accountStatus === "pending_verification" ? "active" : user.accountStatus;

  let verifiedRecord: AuthUserRecord = {
    ...user,
    emailVerified: true,
    accountStatus: nextStatus,
    verificationCodeHash: null,
    verificationExpiresAt: null,
    verificationAttempts: 0,
  };

  if (await isDatabaseConfigured()) {
    const updatedDb = await dbMarkAuthEmailVerified(user.id, nextStatus);
    if (!updatedDb) {
      return { ok: false, status: 500, error: "Unable to persist verification state." };
    }
    verifiedRecord = updatedDb;
  } else {
    user.emailVerified = true;
    user.accountStatus = nextStatus;
    user.verificationCodeHash = null;
    user.verificationExpiresAt = null;
    user.verificationAttempts = 0;
  }

  await clearRateLimit(`otp:user:${scopeId}`);

  const publicUser = toPublicUser(verifiedRecord);
  return { ok: true, user: publicUser, token: signSessionToken(publicUser) };
}

export async function resendVerificationCode(
  userIdOrEmail: string,
  clientIpKey = "local",
): Promise<
  | {
      ok: true;
      email: string;
      fullName: string;
      otpForMailerOnly: string | null;
    }
  | { ok: false; status: number; error: string; retryAfterSeconds?: number }
> {
  const scopeId = userIdOrEmail.trim().toLowerCase();
  const userLimit = await checkRateLimit(`resend:user:${scopeId}`);
  const ipLimit = await checkRateLimit(`resend:ip:${clientIpKey}`);
  if (!userLimit.allowed || !ipLimit.allowed) {
    return {
      ok: false,
      status: 429,
      retryAfterSeconds: Math.max(userLimit.retryAfterSeconds, ipLimit.retryAfterSeconds),
      error: "Please wait before requesting another verification email.",
    };
  }

  if (isSupabaseAuthConfigured()) {
    let targetEmail = VALID_EMAIL_RE.test(scopeId) ? scopeId : "";
    let fullName = "";
    if (!targetEmail) {
      const admin = createSupabaseAdminClient();
      if (admin) {
        const { data } = await admin.auth.admin.getUserById(userIdOrEmail);
        if (data.user) {
          if (data.user.email_confirmed_at) {
            return { ok: false, status: 400, error: "Email address is already verified." };
          }
          targetEmail = data.user.email?.toLowerCase() ?? "";
          fullName =
            typeof data.user.user_metadata?.full_name === "string"
              ? data.user.user_metadata.full_name
              : targetEmail;
        }
      }
    }
    if (!targetEmail) {
      return {
        ok: false,
        status: 400,
        error: "Email address is required to resend verification instructions.",
      };
    }

    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.auth.resend({
      type: "signup",
      email: targetEmail,
      options: { emailRedirectTo: `${getAppOrigin()}/auth/callback` },
    });
    if (error) {
      return {
        ok: false,
        status: error.status && error.status >= 400 ? error.status : 400,
        error: error.message,
      };
    }

    await recordRateLimitFailure(`resend:user:${scopeId}`, 3);
    await recordRateLimitFailure(`resend:ip:${clientIpKey}`, 6);

    return {
      ok: true,
      email: targetEmail,
      fullName: fullName || targetEmail,
      otpForMailerOnly: null,
    };
  }

  const user = VALID_EMAIL_RE.test(scopeId)
    ? await findFallbackAccountByEmail(scopeId)
    : await findFallbackAccountById(userIdOrEmail);
  if (!user) {
    return { ok: false, status: 404, error: "Account not found." };
  }
  if (user.emailVerified) {
    return { ok: false, status: 400, error: "Email address is already verified." };
  }

  const freshOtp = generateSixDigitOtp();
  const codeHash = hashVerificationOtp(user.id, freshOtp);
  const expiresAt = new Date(Date.now() + OTP_TTL_MS).toISOString();

  if (await isDatabaseConfigured()) {
    await dbUpdateAuthVerificationCode(user.id, codeHash, expiresAt);
  } else {
    user.verificationCodeHash = codeHash;
    user.verificationExpiresAt = expiresAt;
    user.verificationAttempts = 0;
  }

  await recordRateLimitFailure(`resend:user:${scopeId}`, 3);
  await recordRateLimitFailure(`resend:ip:${clientIpKey}`, 6);

  return {
    ok: true,
    email: user.email,
    fullName: user.fullName,
    otpForMailerOnly: freshOtp,
  };
}

/* ==================== STAFF INVITATIONS & ACCOUNT LIFECYCLE ==================== */

export async function createStaffInvitation(input: {
  email?: unknown;
  invitedByEmail: string;
}): Promise<
  | { ok: true; invite: Omit<StaffInviteRecord, "tokenHash">; inviteToken: string }
  | { ok: false; error: string }
> {
  const email =
    typeof input.email === "string" ? input.email.trim().toLowerCase() : "";
  if (!VALID_EMAIL_RE.test(email)) {
    return { ok: false, error: "Valid staff email address is required." };
  }

  const rawToken = randomBytes(20).toString("hex");
  const record: StaffInviteRecord = {
    id: `inv-stf-${Date.now()}-${randomInt(100, 999)}`,
    email,
    role: "staff",
    organizationName: "Youthasia Consultancy Services",
    tokenHash: sha256InviteHash(rawToken),
    createdByEmail: input.invitedByEmail,
    expiresAt: new Date(Date.now() + 7 * 86400000).toISOString(),
    consumedAt: null,
  };

  if (await isDatabaseConfigured()) {
    const persisted = await dbInsertStaffInvite(record);
    if (!persisted) {
      return { ok: false, error: "Unable to persist staff invitation." };
    }
  } else {
    getInviteStore().unshift(record);
  }

  const { tokenHash: _omit, ...safeInvite } = record;
  void _omit;
  return { ok: true, invite: safeInvite, inviteToken: rawToken };
}

export async function listStaffInvitations(): Promise<
  Omit<StaffInviteRecord, "tokenHash">[]
> {
  const invites = (await isDatabaseConfigured())
    ? ((await dbListStaffInvites()) ?? [])
    : getInviteStore();
  return invites.map(({ tokenHash: _omit, ...rest }) => {
    void _omit;
    return rest;
  });
}

export async function acceptStaffInvitation(input: {
  token?: unknown;
  fullName?: unknown;
  password?: unknown;
  clientIpKey?: string;
}): Promise<
  | { ok: true; user: PublicAuthUser; token: string | null }
  | { ok: false; status: number; error: string; retryAfterSeconds?: number }
> {
  const ipKey = input.clientIpKey || "local";
  const ipLimit = await checkRateLimit(`invite:ip:${ipKey}`);
  if (!ipLimit.allowed) {
    return {
      ok: false,
      status: 429,
      retryAfterSeconds: ipLimit.retryAfterSeconds,
      error: "Too many invitation acceptance attempts. Please try again later.",
    };
  }

  const rawToken = typeof input.token === "string" ? input.token.trim() : "";
  const fullName =
    typeof input.fullName === "string" ? input.fullName.trim() : "";
  const password = typeof input.password === "string" ? input.password : "";

  if (rawToken.length < 16) {
    return { ok: false, status: 400, error: "Valid invitation token is required." };
  }
  if (fullName.length < 2) {
    return { ok: false, status: 400, error: "Full name is required." };
  }
  if (password.length < 8) {
    return {
      ok: false,
      status: 400,
      error: "Staff password must be at least 8 characters.",
    };
  }

  const tokenHash = sha256InviteHash(rawToken);
  const dbActive = await isDatabaseConfigured();
  const invite = dbActive
    ? await dbFindStaffInviteByTokenHash(tokenHash)
    : (getInviteStore().find((item) => item.tokenHash === tokenHash) ?? null);

  if (!invite) {
    await recordRateLimitFailure(`invite:ip:${ipKey}`, MAX_EMAIL_FAILURES);
    return { ok: false, status: 404, error: "Invitation token not found." };
  }
  if (invite.consumedAt) {
    return { ok: false, status: 409, error: "Invitation has already been used." };
  }
  if (invite.expiresAt < new Date().toISOString()) {
    return { ok: false, status: 410, error: "Invitation token has expired." };
  }

  if (isSupabaseAuthConfigured()) {
    const admin = createSupabaseAdminClient();
    if (!admin) {
      return {
        ok: false,
        status: 503,
        error: "SUPABASE_SERVICE_ROLE_KEY is required on the server to activate staff invitations.",
      };
    }

    if (await isEmailRegistered(invite.email)) {
      return {
        ok: false,
        status: 409,
        error: "An account already exists for this invited email.",
      };
    }

    if (dbActive) {
      const consumed = await dbConsumeStaffInvite(invite.id);
      if (!consumed) {
        return {
          ok: false,
          status: 409,
          error: "Invitation has already been used or expired.",
        };
      }
    } else {
      invite.consumedAt = new Date().toISOString();
    }

    const { data: created, error: createError } = await admin.auth.admin.createUser({
      email: invite.email,
      password,
      email_confirm: true,
      user_metadata: {
        full_name: fullName,
        organization_name: invite.organizationName,
      },
      app_metadata: {
        ycs_role: "staff",
        account_status: "active",
        ycs_org_id: "org-ycs-internal",
      },
    });
    if (createError || !created.user) {
      return {
        ok: false,
        status: createError?.message.toLowerCase().includes("already") ? 409 : 500,
        error: createError?.message ?? "Unable to create Supabase staff account.",
      };
    }

    const supabase = await createSupabaseServerClient();
    const { data: signInData } = await supabase.auth.signInWithPassword({
      email: invite.email,
      password,
    });

    await clearRateLimit(`invite:ip:${ipKey}`);
    return {
      ok: true,
      user: mapSupabaseUserToPublicAuthUser(signInData.user ?? created.user),
      token: signInData.session?.access_token ?? null,
    };
  }

  if (await findFallbackAccountByEmail(invite.email)) {
    return {
      ok: false,
      status: 409,
      error: "An account already exists for this invited email.",
    };
  }

  const record: AuthUserRecord = {
    id: `usr-staff-${Date.now()}-${randomInt(100, 999)}`,
    email: invite.email,
    fullName,
    organizationId: "org-ycs-internal",
    organizationName: invite.organizationName,
    role: "staff",
    accountStatus: "active",
    emailVerified: true,
    passwordHash: hashPassword(password),
    verificationCodeHash: null,
    verificationExpiresAt: null,
    verificationAttempts: 0,
    createdAt: new Date().toISOString(),
  };

  if (dbActive) {
    const consumed = await dbConsumeStaffInvite(invite.id);
    if (!consumed) {
      return { ok: false, status: 409, error: "Invitation has already been used or expired." };
    }
    const created = await dbCreateAuthAccount(record);
    if (!created.ok) {
      return {
        ok: false,
        status: created.conflict ? 409 : 500,
        error: created.conflict
          ? "An account already exists for this invited email."
          : "Unable to create staff account.",
      };
    }
  } else {
    invite.consumedAt = new Date().toISOString();
    getUserStore().unshift(record);
  }

  await clearRateLimit(`invite:ip:${ipKey}`);

  const publicUser = toPublicUser(record);
  return {
    ok: true,
    user: publicUser,
    token: signSessionToken(publicUser),
  };
}

export async function listRegisteredAccounts(): Promise<PublicAuthUser[]> {
  if (isSupabaseAuthConfigured()) {
    const users = (await listAllSupabaseUsers()) ?? [];
    const mapped = users
      .map(mapSupabaseUserToPublicAuthUser)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return Promise.all(mapped.map(attachEmployerMemberships));
  }

  if (await isDatabaseConfigured()) {
    const rows = (await dbListAuthAccounts()) ?? [];
    return Promise.all(rows.map((r) => attachEmployerMemberships(toPublicUser(r))));
  }
  return Promise.all(getUserStore().map((r) => attachEmployerMemberships(toPublicUser(r))));
}

export async function assignUserOrganizationMembership(input: {
  organizationId: string;
  userId: string;
  memberRole?: "employer_admin" | "employer_member";
  status: OrganizationMembershipState;
}): Promise<SessionMembershipSummary | null> {
  const orgId = input.organizationId.trim();
  const userId = input.userId.trim();
  if (!orgId || !userId) return null;

  const dbConfigured = await isDatabaseConfigured();
  const org = dbConfigured
    ? ((await dbGetOrganizationById(orgId)) ?? getOrganizationById(orgId))
    : getOrganizationById(orgId);
  if (!org) return null;

  const membership = setOrganizationMembership({
    organizationId: orgId,
    userId,
    memberRole: input.memberRole ?? "employer_member",
    status: input.status,
  });

  if (dbConfigured) {
    const persisted = await dbSetUserOrganizationMembership(membership);
    if (!persisted) return null;
  }

  return {
    organizationId: membership.organizationId,
    status: membership.status,
  };
}

export async function updateRegisteredAccountStatus(
  userId: string,
  accountStatus: AccountVerificationState,
  targetOrganizationId?: string,
): Promise<PublicAuthUser | null> {
  const cleanTargetOrgId = targetOrganizationId?.trim();
  const dbConfigured = await isDatabaseConfigured();

  let targetOrgRecord: ReturnType<typeof getOrganizationById> = null;
  if (cleanTargetOrgId) {
    targetOrgRecord = dbConfigured
      ? ((await dbGetOrganizationById(cleanTargetOrgId)) ?? getOrganizationById(cleanTargetOrgId))
      : getOrganizationById(cleanTargetOrgId);
    if (!targetOrgRecord) {
      return null;
    }
  }

  const membershipStatus: OrganizationMembershipState =
    accountStatus === "active"
      ? "active"
      : accountStatus === "suspended"
        ? "suspended"
        : "pending";
  const orgStatus =
    accountStatus === "active"
      ? "active"
      : accountStatus === "suspended"
        ? "suspended"
        : "pending_review";
  const verificationStatus =
    accountStatus === "active"
      ? "verified"
      : accountStatus === "suspended"
        ? "rejected"
        : "pending";

  if (isSupabaseAuthConfigured()) {
    const admin = createSupabaseAdminClient();
    if (!admin) return null;

    const { data: existing, error: fetchError } = await admin.auth.admin.getUserById(userId);
    if (fetchError || !existing.user) return null;

    const resolvedOrgId =
      cleanTargetOrgId ||
      (typeof existing.user.app_metadata?.ycs_org_id === "string"
        ? existing.user.app_metadata.ycs_org_id.trim()
        : "");

    const { data: updated, error: updateError } = await admin.auth.admin.updateUserById(
      userId,
      {
        ...(targetOrgRecord
          ? {
              user_metadata: {
                ...existing.user.user_metadata,
                organization_name: targetOrgRecord.displayName,
              },
            }
          : {}),
        app_metadata: {
          ...existing.user.app_metadata,
          account_status: accountStatus,
          ...(resolvedOrgId ? { ycs_org_id: resolvedOrgId } : {}),
        },
        ban_duration: accountStatus === "suspended" ? "876000h" : "none",
      },
    );
    if (updateError || !updated.user) return null;

    const mapped = mapSupabaseUserToPublicAuthUser(updated.user);
    if (mapped.role === "employer" && resolvedOrgId) {
      if (cleanTargetOrgId) {
        const mem = setOrganizationMembership({
          organizationId: resolvedOrgId,
          userId,
          memberRole: "employer_member",
          status: membershipStatus,
        });
        if (dbConfigured) await dbSetUserOrganizationMembership(mem);
      } else {
        updateOrganizationStatus(resolvedOrgId, { status: orgStatus, verificationStatus });
        setOrganizationMembership({
          organizationId: resolvedOrgId,
          userId,
          status: membershipStatus,
        });
        if (dbConfigured) {
          await dbUpdateOrganizationAndMembershipStatus({
            organizationId: resolvedOrgId,
            userId,
            organizationStatus: orgStatus,
            verificationStatus,
            membershipStatus,
          });
        }
      }
    }
    return attachEmployerMemberships(mapped);
  }

  let updatedUser: AuthUserRecord | null = null;
  if (dbConfigured) {
    if (cleanTargetOrgId && targetOrgRecord) {
      await dbUpdateAuthAccountOrganization(
        userId,
        cleanTargetOrgId,
        targetOrgRecord.displayName,
      );
    }
    const dbRow = await dbUpdateAuthAccountStatus(userId, accountStatus);
    updatedUser = dbRow ?? null;
  } else {
    const user = getUserStore().find((u) => u.id === userId);
    if (user) {
      if (cleanTargetOrgId && targetOrgRecord) {
        user.organizationId = cleanTargetOrgId;
        user.organizationName = targetOrgRecord.displayName;
      }
      user.accountStatus = accountStatus;
      updatedUser = user;
    }
  }

  if (!updatedUser) return null;

  const effectiveOrgId = cleanTargetOrgId || updatedUser.organizationId;
  if (updatedUser.role === "employer" && effectiveOrgId) {
    if (cleanTargetOrgId) {
      const mem = setOrganizationMembership({
        organizationId: effectiveOrgId,
        userId,
        memberRole: "employer_member",
        status: membershipStatus,
      });
      if (dbConfigured) await dbSetUserOrganizationMembership(mem);
    } else {
      updateOrganizationStatus(effectiveOrgId, { status: orgStatus, verificationStatus });
      setOrganizationMembership({
        organizationId: effectiveOrgId,
        userId,
        status: membershipStatus,
      });
      if (dbConfigured) {
        await dbUpdateOrganizationAndMembershipStatus({
          organizationId: effectiveOrgId,
          userId,
          organizationStatus: orgStatus,
          verificationStatus,
          membershipStatus,
        });
      }
    }
  }

  return attachEmployerMemberships(toPublicUser(updatedUser));
}

/* ==================== REQUEST SESSION & VERIFICATION ENFORCEMENT ==================== */

/**
 * Resolves the verified caller session from:
 * - Supabase Auth SSR cookies (getCurrentUser) or Supabase Bearer JWT when Supabase is active
 * - Local fallback signed HMAC Bearer token ONLY when Supabase env vars are unconfigured
 */
export async function resolveRequestSession(
  request: NextRequest,
): Promise<SessionPayload | null> {
  const authHeader = request.headers.get("authorization") ?? "";

  if (isSupabaseAuthConfigured()) {
    if (authHeader.toLowerCase().startsWith("bearer ")) {
      const jwt = authHeader.slice(7).trim();
      const sbUser = await verifySupabaseBearerJwt(jwt);
      if (sbUser && sbUser.email) {
        const mapped = await attachEmployerMemberships(
          mapSupabaseUserToPublicAuthUser(sbUser),
        );
        if (mapped.accountStatus === "suspended") {
          return null;
        }
        return toSessionFromPublicUser(mapped);
      }
      return null;
    }

    try {
      const sbUser = await getCurrentUser();
      if (sbUser && sbUser.email) {
        const mapped = await attachEmployerMemberships(
          mapSupabaseUserToPublicAuthUser(sbUser),
        );
        if (mapped.accountStatus === "suspended") {
          return null;
        }
        return toSessionFromPublicUser(mapped);
      }
    } catch {
      return null;
    }

    return null;
  }

  if (authHeader.toLowerCase().startsWith("bearer ")) {
    const token = authHeader.slice(7).trim();
    const verified = verifySessionToken(token);
    if (verified) {
      if (verified.sub === "usr-env-admin") {
        return {
          ...verified,
          organizationId: verified.organizationId || "org-ycs-internal",
        };
      }
      const liveUser = await findFallbackAccountById(verified.sub);
      if (liveUser) {
        if (liveUser.accountStatus === "suspended") {
          return null;
        }
        const attached = await attachEmployerMemberships(toPublicUser(liveUser));
        return {
          ...verified,
          email: attached.email,
          fullName: attached.fullName,
          organizationId: attached.organizationId,
          organizationName: attached.organizationName,
          role: attached.role,
          accountStatus: attached.accountStatus,
          emailVerified: attached.emailVerified,
          ...(attached.memberships ? { memberships: attached.memberships } : {}),
        };
      }
      if (verified.role === "employer") {
        const memberships = await resolveUserMemberships(
          verified.sub,
          verified.organizationId,
          verified.accountStatus,
          verified.role,
        );
        const primaryActive = memberships?.find((m) => m.status === "active");
        return {
          ...verified,
          organizationId: primaryActive?.organizationId ?? verified.organizationId,
          ...(memberships ? { memberships } : {}),
        };
      }
      return verified;
    }
  }

  return null;
}

export function hasAllowedRole(
  session: SessionPayload,
  allowedRoles: readonly AuthRole[],
): boolean {
  return allowedRoles.includes(session.role);
}

export async function requireVerifiedSession(
  request: NextRequest,
  options?: {
    allowedRoles?: readonly AuthRole[];
    roleErrorMessage?: string;
  },
): Promise<
  | { ok: true; session: SessionPayload }
  | { ok: false; response: NextResponse }
> {
  const session = await resolveRequestSession(request);
  if (!session) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Authentication required." },
        { status: 401 },
      ),
    };
  }
  if (session.accountStatus === "suspended") {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Account is suspended." },
        { status: 403 },
      ),
    };
  }
  if (!session.emailVerified || session.accountStatus === "pending_verification") {
    return {
      ok: false,
      response: NextResponse.json(
        {
          error:
            "Verify your email address before accessing workspace records.",
          code: "EMAIL_VERIFICATION_REQUIRED",
        },
        { status: 403 },
      ),
    };
  }
  if (options?.allowedRoles && !hasAllowedRole(session, options.allowedRoles)) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: options.roleErrorMessage ?? "Insufficient permissions." },
        { status: 403 },
      ),
    };
  }
  return { ok: true, session };
}
