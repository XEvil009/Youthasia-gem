import "server-only";

import { randomInt, randomUUID } from "node:crypto";
import { dbCreateAuthAccount, dbCreateOrganizationWithMembership, isDatabaseConfigured } from "@/lib/database/ycs-repository";
import { createOrganizationRecord, setOrganizationMembership } from "@/modules/platform/store";
import { createSupabaseAdminClient, isSupabaseAuthConfigured } from "@/lib/supabase/admin";
import { createClient as createSupabaseServerClient } from "@/lib/supabase/server";
import { VALID_EMAIL_RE, OTP_TTL_MS, MAX_IP_FAILURES, getUserStore, hashVerificationOtp, generateSixDigitOtp, getAppOrigin, attachEmployerMemberships, checkRateLimit, recordRateLimitFailure, type AccountVerificationState, type AuthUserRecord, type SessionMembershipSummary, type PublicAuthUser, hashPassword, mapSupabaseUserToPublicAuthUser } from "./shared";
import { signSessionToken, toPublicUser } from "./tokens";
import { findFallbackAccountByEmail } from "./accounts-bootstrap";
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

