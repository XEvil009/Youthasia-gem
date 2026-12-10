import "server-only";

import {
  createHash,
  createHmac,
  randomBytes,
  randomInt,
  scryptSync,
  timingSafeEqual,
} from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import {
  dbCheckRateLimit,
  dbClearRateLimit,
  dbConsumeStaffInvite,
  dbCreateAuthAccount,
  dbFindAdminAccountEmail,
  dbFindStaffInviteByTokenHash,
  dbGetAuthAccountByEmail,
  dbGetAuthAccountById,
  dbHasAdminAccount,
  dbIncrementAuthVerificationAttempts,
  dbInsertStaffInvite,
  dbListAuthAccounts,
  dbListStaffInvites,
  dbMarkAuthEmailVerified,
  dbRecordRateLimitFailure,
  dbUpdateAuthAccountStatus,
  dbUpdateAuthVerificationCode,
  isDatabaseConfigured,
  type PersistedAuthAccount,
} from "@/lib/database/ycs-repository";
import { getCurrentUser } from "./get-current-user";

export type AuthRole = "candidate" | "employer" | "staff" | "admin";
export type AccountVerificationState =
  | "active"
  | "pending_verification"
  | "pending_review"
  | "suspended";

export type AuthUserRecord = PersistedAuthAccount;

export interface PublicAuthUser {
  id: string;
  email: string;
  fullName: string;
  organizationName: string;
  role: AuthRole;
  accountStatus: AccountVerificationState;
  emailVerified: boolean;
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
  organizationName: string;
  role: AuthRole;
  accountStatus: AccountVerificationState;
  emailVerified: boolean;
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

/* ==================== SESSION TOKENS ==================== */

export function signSessionToken(user: PublicAuthUser): string {
  const payload: SessionPayload = {
    sub: user.id,
    email: user.email,
    fullName: user.fullName,
    organizationName: user.organizationName,
    role: user.role,
    accountStatus: user.accountStatus,
    emailVerified: user.emailVerified,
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
    return parsed;
  } catch {
    return null;
  }
}

export function toPublicUser(user: AuthUserRecord): PublicAuthUser {
  return {
    id: user.id,
    email: user.email,
    fullName: user.fullName,
    organizationName: user.organizationName,
    role: user.role,
    accountStatus: user.accountStatus,
    emailVerified: user.emailVerified,
    createdAt: user.createdAt,
  };
}

/* ==================== ACCOUNT PERSISTENCE HELPERS ==================== */

async function findAccountByEmail(email: string): Promise<AuthUserRecord | null> {
  const normalized = email.trim().toLowerCase();
  const dbActive = await isDatabaseConfigured();
  if (dbActive) {
    const row = await dbGetAuthAccountByEmail(normalized);
    return row ?? null;
  }
  return getUserStore().find((u) => u.email.toLowerCase() === normalized) ?? null;
}

async function findAccountById(id: string): Promise<AuthUserRecord | null> {
  const dbActive = await isDatabaseConfigured();
  if (dbActive) {
    const row = await dbGetAuthAccountById(id);
    return row ?? null;
  }
  return getUserStore().find((u) => u.id === id) ?? null;
}

async function hasAnyAdminAccount(): Promise<boolean> {
  const dbActive = await isDatabaseConfigured();
  if (dbActive) {
    const hasAdmin = await dbHasAdminAccount();
    return Boolean(hasAdmin);
  }
  return getUserStore().some((u) => u.role === "admin");
}

async function findPersistedAdminEmail(): Promise<string | null> {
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
  const existing = await findAccountByEmail(email);
  return Boolean(existing);
}

/* ==================== AUTH SYSTEM STATUS & ADMIN BOOTSTRAP ==================== */

export async function getAuthSystemStatus(): Promise<{
  supabaseConfigured: boolean;
  envPasscodeConfigured: boolean;
  bootstrapTokenConfigured: boolean;
  adminClaimed: boolean;
  requiresAdminBootstrap: boolean;
}> {
  const supabaseConfigured = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  );
  const envPasscodeConfigured = Boolean(process.env.YCS_ADMIN_PASSCODE?.trim());
  const bootstrapTokenConfigured = Boolean(
    process.env.YCS_ADMIN_BOOTSTRAP_TOKEN?.trim(),
  );
  const adminClaimed = await hasAnyAdminAccount();

  return {
    supabaseConfigured,
    envPasscodeConfigured,
    bootstrapTokenConfigured,
    adminClaimed,
    requiresAdminBootstrap: bootstrapTokenConfigured && !adminClaimed,
  };
}

export async function bootstrapFirstAdmin(input: {
  email?: unknown;
  fullName?: unknown;
  password?: unknown;
  bootstrapToken?: unknown;
  clientIpKey?: string;
}): Promise<
  | { ok: true; user: PublicAuthUser; token: string }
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
    process.env.YCS_ADMIN_PASSCODE?.trim() ||
    "";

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

  if (await findAccountByEmail(email)) {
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
      token: string;
      otpForMailerOnly: string;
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

  // Strictly block public registration for staff or admin privileges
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

  if (await findAccountByEmail(email)) {
    return {
      ok: false,
      status: 409,
      error: "An account with this email already exists. Please sign in.",
    };
  }

  const id = `usr-${Date.now()}-${randomInt(1000, 9999)}`;
  const verificationOtp = generateSixDigitOtp();
  const verificationCodeHash = hashVerificationOtp(id, verificationOtp);
  const verificationExpiresAt = new Date(Date.now() + OTP_TTL_MS).toISOString();

  const record: AuthUserRecord = {
    id,
    email,
    fullName,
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

  if (await isDatabaseConfigured()) {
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

  await recordRateLimitFailure(`register:ip:${ipKey}`, MAX_IP_FAILURES);

  const publicUser = toPublicUser(record);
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
  | { ok: true; user: PublicAuthUser; token: string }
  | { ok: false; status: number; error: string; retryAfterSeconds?: number }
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

  // Env passcode is strictly bound to YCS_ADMIN_EMAIL or an existing persisted admin account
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
      const existingAdmin = await findAccountByEmail(email);
      const adminUser: PublicAuthUser = existingAdmin && existingAdmin.role === "admin"
        ? toPublicUser(existingAdmin)
        : {
            id: "usr-env-admin",
            email,
            fullName: "YCS Administrator",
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

  const user = await findAccountByEmail(email);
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

  const publicUser = toPublicUser(user);
  return {
    ok: true,
    user: publicUser,
    token: signSessionToken(publicUser),
  };
}

/* ==================== EMAIL OTP VERIFICATION & RESEND ==================== */

export async function verifyUserEmailCode(
  userId: string,
  code: string,
  clientIpKey = "local",
): Promise<
  | { ok: true; user: PublicAuthUser; token: string }
  | { ok: false; status: number; error: string; retryAfterSeconds?: number }
> {
  const [userLimit, ipLimit] = await Promise.all([
    checkRateLimit(`otp:user:${userId}`),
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

  const user = await findAccountById(userId);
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

  const cleanCode = code.trim();
  const isExpired =
    !user.verificationExpiresAt ||
    new Date(user.verificationExpiresAt).getTime() < Date.now();

  if (
    !user.verificationCodeHash ||
    isExpired ||
    user.verificationAttempts >= MAX_OTP_ATTEMPTS ||
    !/^\d{6}$/.test(cleanCode)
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
      recordRateLimitFailure(`otp:user:${userId}`, MAX_OTP_ATTEMPTS),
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

  await clearRateLimit(`otp:user:${userId}`);

  const publicUser = toPublicUser(verifiedRecord);
  return { ok: true, user: publicUser, token: signSessionToken(publicUser) };
}

export async function resendVerificationCode(
  userId: string,
  clientIpKey = "local",
): Promise<
  | {
      ok: true;
      email: string;
      fullName: string;
      otpForMailerOnly: string;
    }
  | { ok: false; status: number; error: string; retryAfterSeconds?: number }
> {
  const userLimit = await checkRateLimit(`resend:user:${userId}`);
  const ipLimit = await checkRateLimit(`resend:ip:${clientIpKey}`);
  if (!userLimit.allowed || !ipLimit.allowed) {
    return {
      ok: false,
      status: 429,
      retryAfterSeconds: Math.max(userLimit.retryAfterSeconds, ipLimit.retryAfterSeconds),
      error: "Please wait before requesting another verification email.",
    };
  }

  const user = await findAccountById(userId);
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

  await recordRateLimitFailure(`resend:user:${userId}`, 3);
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
  | { ok: true; user: PublicAuthUser; token: string }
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

  if (await findAccountByEmail(invite.email)) {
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
  if (await isDatabaseConfigured()) {
    const rows = (await dbListAuthAccounts()) ?? [];
    return rows.map(toPublicUser);
  }
  return getUserStore().map(toPublicUser);
}

export async function updateRegisteredAccountStatus(
  userId: string,
  accountStatus: AccountVerificationState,
): Promise<PublicAuthUser | null> {
  if (await isDatabaseConfigured()) {
    const updated = await dbUpdateAuthAccountStatus(userId, accountStatus);
    return updated ? toPublicUser(updated) : null;
  }
  const user = getUserStore().find((u) => u.id === userId);
  if (!user) return null;
  user.accountStatus = accountStatus;
  return toPublicUser(user);
}

/* ==================== REQUEST SESSION & VERIFICATION ENFORCEMENT ==================== */

/**
 * Resolves the verified caller session from either:
 * 1) `Authorization: Bearer <token>` signed session header, OR
 * 2) Verified Supabase SSR user via getCurrentUser() when Supabase env is active.
 */
export async function resolveRequestSession(
  request: NextRequest,
): Promise<SessionPayload | null> {
  const authHeader = request.headers.get("authorization") ?? "";
  if (authHeader.toLowerCase().startsWith("bearer ")) {
    const token = authHeader.slice(7).trim();
    const verified = verifySessionToken(token);
    if (verified) {
      if (verified.sub === "usr-env-admin") {
        return verified;
      }
      const liveUser = await findAccountById(verified.sub);
      if (liveUser) {
        if (liveUser.accountStatus === "suspended") {
          return null;
        }
        return {
          ...verified,
          email: liveUser.email,
          fullName: liveUser.fullName,
          organizationName: liveUser.organizationName,
          role: liveUser.role,
          accountStatus: liveUser.accountStatus,
          emailVerified: liveUser.emailVerified,
        };
      }
      return verified;
    }
  }

  try {
    const sbUser = await getCurrentUser();
    if (sbUser && sbUser.email) {
      const metaRole = sbUser.app_metadata?.ycs_role;
      const role: AuthRole =
        metaRole === "admin" || metaRole === "staff" || metaRole === "employer"
          ? metaRole
          : "candidate";
      const emailVerified = Boolean(sbUser.email_confirmed_at);
      return {
        sub: sbUser.id,
        email: sbUser.email.toLowerCase(),
        fullName:
          typeof sbUser.user_metadata?.full_name === "string"
            ? sbUser.user_metadata.full_name
            : sbUser.email,
        organizationName:
          typeof sbUser.user_metadata?.organization_name === "string"
            ? sbUser.user_metadata.organization_name
            : "",
        role,
        accountStatus: emailVerified ? "active" : "pending_verification",
        emailVerified,
        exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS,
      };
    }
  } catch {
    // Fall through cleanly as unauthenticated when Supabase is unavailable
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
