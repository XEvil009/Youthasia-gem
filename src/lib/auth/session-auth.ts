import "server-only";

import {
  createHmac,
  randomBytes,
  scryptSync,
  timingSafeEqual,
} from "node:crypto";
import type { NextRequest } from "next/server";
import { getCurrentUser } from "./get-current-user";

export type AuthRole = "candidate" | "employer" | "staff" | "admin";
export type AccountVerificationState = "active" | "pending_review" | "suspended";

export interface AuthUserRecord {
  id: string;
  email: string;
  fullName: string;
  organizationName: string;
  role: AuthRole;
  accountStatus: AccountVerificationState;
  emailVerified: boolean;
  passwordHash: string;
  verificationCode: string | null;
  createdAt: string;
}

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

const VALID_EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const SESSION_TTL_SECONDS = 60 * 60 * 8; // 8 hours

const globalForAuth = globalThis as typeof globalThis & {
  __ycsAuthSecret?: Buffer;
  __ycsAuthUsers?: AuthUserRecord[];
  __ycsStaffInvites?: StaffInviteRecord[];
  __ycsRevokedSessionIds?: Set<string>;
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

function sha256Hex(raw: string): string {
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

export function getAuthSystemStatus(): {
  supabaseConfigured: boolean;
  envPasscodeConfigured: boolean;
  adminClaimed: boolean;
  requiresAdminBootstrap: boolean;
} {
  const supabaseConfigured = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  );
  const envPasscode = process.env.YCS_ADMIN_PASSCODE?.trim() ?? "";
  const envPasscodeConfigured = envPasscode.length > 0;
  const adminClaimed = getUserStore().some((u) => u.role === "admin");

  return {
    supabaseConfigured,
    envPasscodeConfigured,
    adminClaimed,
    requiresAdminBootstrap: !envPasscodeConfigured && !adminClaimed,
  };
}

export function bootstrapFirstAdmin(input: {
  email?: unknown;
  fullName?: unknown;
  password?: unknown;
}):
  | { ok: true; user: PublicAuthUser; token: string }
  | { ok: false; status: number; error: string } {
  const status = getAuthSystemStatus();
  if (status.envPasscodeConfigured) {
    return {
      ok: false,
      status: 403,
      error:
        "Environment admin passcode is configured. Sign in using the configured administrator passcode.",
    };
  }
  if (status.adminClaimed) {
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

  const users = getUserStore();
  if (users.some((u) => u.email === email)) {
    return {
      ok: false,
      status: 409,
      error: "An account with this email already exists.",
    };
  }

  const record: AuthUserRecord = {
    id: `usr-admin-${Date.now()}`,
    email,
    fullName,
    organizationName: "Youthasia Consultancy Services",
    role: "admin",
    accountStatus: "active",
    emailVerified: true,
    passwordHash: hashPassword(password),
    verificationCode: null,
    createdAt: new Date().toISOString(),
  };

  users.unshift(record);
  const publicUser = toPublicUser(record);
  return {
    ok: true,
    user: publicUser,
    token: signSessionToken(publicUser),
  };
}

export function registerPublicAccount(input: {
  email?: unknown;
  fullName?: unknown;
  password?: unknown;
  accountType?: unknown;
  organizationName?: unknown;
}):
  | {
      ok: true;
      user: PublicAuthUser;
      token: string;
      verificationCodePreview: string;
    }
  | { ok: false; status: number; error: string } {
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

  const users = getUserStore();
  if (users.some((u) => u.email === email)) {
    return {
      ok: false,
      status: 409,
      error: "An account with this email already exists. Please sign in.",
    };
  }

  const verificationCode = String(Math.floor(100000 + Math.random() * 900000));

  const record: AuthUserRecord = {
    id: `usr-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    email,
    fullName,
    organizationName: rawType === "employer" ? organizationName : "",
    role: rawType,
    accountStatus: rawType === "employer" ? "pending_review" : "active",
    emailVerified: false,
    passwordHash: hashPassword(password),
    verificationCode,
    createdAt: new Date().toISOString(),
  };

  users.unshift(record);
  const publicUser = toPublicUser(record);
  return {
    ok: true,
    user: publicUser,
    token: signSessionToken(publicUser),
    verificationCodePreview: verificationCode,
  };
}

export function loginWithCredentials(input: {
  email?: unknown;
  password?: unknown;
}):
  | { ok: true; user: PublicAuthUser; token: string }
  | { ok: false; status: number; error: string } {
  const email =
    typeof input.email === "string" ? input.email.trim().toLowerCase() : "";
  const password = typeof input.password === "string" ? input.password : "";

  if (!VALID_EMAIL_RE.test(email) || !password) {
    return {
      ok: false,
      status: 400,
      error: "Valid email and password are required.",
    };
  }

  // Env passcode always overrides any claimed admin password for administrator sign-in
  const envPasscode = process.env.YCS_ADMIN_PASSCODE?.trim() ?? "";
  if (envPasscode.length > 0) {
    const passBuf = Buffer.from(password, "utf8");
    const envBuf = Buffer.from(envPasscode, "utf8");
    if (passBuf.length === envBuf.length && timingSafeEqual(passBuf, envBuf)) {
      const adminUser: PublicAuthUser = {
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

  const users = getUserStore();
  const user = users.find((u) => u.email === email);
  if (!user || !verifyPassword(password, user.passwordHash)) {
    return { ok: false, status: 401, error: "Invalid email or password." };
  }

  if (user.accountStatus === "suspended") {
    return {
      ok: false,
      status: 403,
      error: "This account is suspended. Contact YCS governance.",
    };
  }

  const publicUser = toPublicUser(user);
  return {
    ok: true,
    user: publicUser,
    token: signSessionToken(publicUser),
  };
}

export function verifyUserEmailCode(
  userId: string,
  code: string,
): { ok: true; user: PublicAuthUser; token: string } | { ok: false; error: string } {
  const user = getUserStore().find((u) => u.id === userId);
  if (!user) {
    return { ok: false, error: "Account not found." };
  }
  if (user.emailVerified) {
    const publicUser = toPublicUser(user);
    return { ok: true, user: publicUser, token: signSessionToken(publicUser) };
  }
  if (!user.verificationCode || user.verificationCode !== code.trim()) {
    return { ok: false, error: "Invalid verification code." };
  }
  user.emailVerified = true;
  user.verificationCode = null;
  const publicUser = toPublicUser(user);
  return { ok: true, user: publicUser, token: signSessionToken(publicUser) };
}

export function createStaffInvitation(input: {
  email?: unknown;
  invitedByEmail: string;
}):
  | { ok: true; invite: Omit<StaffInviteRecord, "tokenHash">; inviteToken: string }
  | { ok: false; error: string } {
  const email =
    typeof input.email === "string" ? input.email.trim().toLowerCase() : "";
  if (!VALID_EMAIL_RE.test(email)) {
    return { ok: false, error: "Valid staff email address is required." };
  }

  const rawToken = randomBytes(20).toString("hex");
  const record: StaffInviteRecord = {
    id: `inv-stf-${Date.now()}`,
    email,
    role: "staff",
    organizationName: "Youthasia Consultancy Services",
    tokenHash: sha256Hex(rawToken),
    createdByEmail: input.invitedByEmail,
    expiresAt: new Date(Date.now() + 7 * 86400000).toISOString(),
    consumedAt: null,
  };

  getInviteStore().unshift(record);
  const { tokenHash: _omit, ...safeInvite } = record;
  void _omit;
  return { ok: true, invite: safeInvite, inviteToken: rawToken };
}

export function listStaffInvitations(): Omit<StaffInviteRecord, "tokenHash">[] {
  return getInviteStore().map(({ tokenHash: _omit, ...rest }) => {
    void _omit;
    return rest;
  });
}

export function acceptStaffInvitation(input: {
  token?: unknown;
  fullName?: unknown;
  password?: unknown;
}):
  | { ok: true; user: PublicAuthUser; token: string }
  | { ok: false; status: number; error: string } {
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

  const tokenHash = sha256Hex(rawToken);
  const invite = getInviteStore().find((item) => item.tokenHash === tokenHash);
  if (!invite) {
    return { ok: false, status: 404, error: "Invitation token not found." };
  }
  if (invite.consumedAt) {
    return { ok: false, status: 409, error: "Invitation has already been used." };
  }
  if (invite.expiresAt < new Date().toISOString()) {
    return { ok: false, status: 410, error: "Invitation token has expired." };
  }

  const users = getUserStore();
  if (users.some((u) => u.email === invite.email)) {
    return {
      ok: false,
      status: 409,
      error: "An account already exists for this invited email.",
    };
  }

  const record: AuthUserRecord = {
    id: `usr-staff-${Date.now()}`,
    email: invite.email,
    fullName,
    organizationName: invite.organizationName,
    role: "staff",
    accountStatus: "active",
    emailVerified: true,
    passwordHash: hashPassword(password),
    verificationCode: null,
    createdAt: new Date().toISOString(),
  };

  invite.consumedAt = new Date().toISOString();
  users.unshift(record);
  const publicUser = toPublicUser(record);
  return {
    ok: true,
    user: publicUser,
    token: signSessionToken(publicUser),
  };
}

export function listRegisteredAccounts(): PublicAuthUser[] {
  return getUserStore().map(toPublicUser);
}

export function updateRegisteredAccountStatus(
  userId: string,
  accountStatus: AccountVerificationState,
): PublicAuthUser | null {
  const user = getUserStore().find((u) => u.id === userId);
  if (!user) return null;
  user.accountStatus = accountStatus;
  return toPublicUser(user);
}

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
      const liveUser = getUserStore().find((u) => u.id === verified.sub);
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
        accountStatus: "active",
        emailVerified: Boolean(sbUser.email_confirmed_at),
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
