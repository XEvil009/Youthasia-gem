import "server-only";

import { randomInt } from "node:crypto";
import { dbCreateAuthAccount, dbFindAdminAccountEmail, dbGetAuthAccountByEmail, dbGetAuthAccountById, dbHasAdminAccount, isDatabaseConfigured } from "@/lib/database/ycs-repository";
import { createSupabaseAdminClient, isSupabaseAdminConfigured, isSupabaseAuthConfigured } from "@/lib/supabase/admin";
import { createClient as createSupabaseServerClient } from "@/lib/supabase/server";
import { isProductionStrictMode } from "@/lib/config/production-guard";
import { VALID_EMAIL_RE, MAX_EMAIL_FAILURES, getUserStore, constantTimeEqualText, isSupabaseUserSuspended, listAllSupabaseUsers, checkRateLimit, recordRateLimitFailure, clearRateLimit, type AuthUserRecord, type PublicAuthUser, hashPassword, mapSupabaseUserToPublicAuthUser } from "./shared";
import { signSessionToken, toPublicUser } from "./tokens";
/* ==================== ACCOUNT PERSISTENCE HELPERS ==================== */

export async function findFallbackAccountByEmail(email: string): Promise<AuthUserRecord | null> {
  const normalized = email.trim().toLowerCase();
  const dbActive = await isDatabaseConfigured();
  if (dbActive) {
    const row = await dbGetAuthAccountByEmail(normalized);
    return row ?? null;
  }
  return getUserStore().find((u) => u.email.toLowerCase() === normalized) ?? null;
}

export async function findFallbackAccountById(id: string): Promise<AuthUserRecord | null> {
  const dbActive = await isDatabaseConfigured();
  if (dbActive) {
    const row = await dbGetAuthAccountById(id);
    return row ?? null;
  }
  return getUserStore().find((u) => u.id === id) ?? null;
}

export async function hasAnyAdminAccount(): Promise<boolean> {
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

export async function findPersistedAdminEmail(): Promise<string | null> {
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
  const strictProd = isProductionStrictMode();
  const envPasscodeConfigured =
    !strictProd && !supabaseConfigured && Boolean(process.env.YCS_ADMIN_PASSCODE?.trim());
  const bootstrapTokenConfigured = Boolean(
    process.env.YCS_ADMIN_BOOTSTRAP_TOKEN?.trim() ||
      (!strictProd && !supabaseConfigured && process.env.YCS_ADMIN_PASSCODE?.trim()),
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

  const strictProd = isProductionStrictMode();
  const configuredSecret =
    process.env.YCS_ADMIN_BOOTSTRAP_TOKEN?.trim() ||
    (!strictProd && !isSupabaseAuthConfigured()
      ? (process.env.YCS_ADMIN_PASSCODE?.trim() ?? "")
      : "");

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

