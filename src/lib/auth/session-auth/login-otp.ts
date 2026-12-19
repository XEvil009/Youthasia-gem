import "server-only";

import { dbIncrementAuthVerificationAttempts, dbMarkAuthEmailVerified, dbUpdateAuthVerificationCode, isDatabaseConfigured } from "@/lib/database/ycs-repository";
import { createSupabaseAdminClient, isSupabaseAuthConfigured } from "@/lib/supabase/admin";
import { createClient as createSupabaseServerClient } from "@/lib/supabase/server";
import { isProductionStrictMode } from "@/lib/config/production-guard";
import { VALID_EMAIL_RE, OTP_TTL_MS, MAX_OTP_ATTEMPTS, MAX_EMAIL_FAILURES, MAX_IP_FAILURES, constantTimeEqualText, hashVerificationOtp, generateSixDigitOtp, getAppOrigin, attachEmployerMemberships, checkRateLimit, recordRateLimitFailure, clearRateLimit, type AccountVerificationState, type AuthUserRecord, type PublicAuthUser, verifyPassword, mapSupabaseUserToPublicAuthUser } from "./shared";
import { signMfaChallengeToken, signSessionToken, toPublicUser } from "./tokens";
import { findFallbackAccountByEmail, findFallbackAccountById, findPersistedAdminEmail } from "./accounts-bootstrap";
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
      code?: "EMAIL_VERIFICATION_REQUIRED" | "MFA_REQUIRED";
      email?: string;
      mfaChallengeToken?: string;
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

    if (mapped.mfaEnabled) {
      const accessToken = data.session?.access_token ?? "";
      await supabase.auth.signOut().catch(() => undefined);
      const mfaChallengeToken = signMfaChallengeToken({
        sub: mapped.id,
        email: mapped.email,
        role: mapped.role,
        supabaseJwt: accessToken,
      });
      return {
        ok: false,
        status: 403,
        code: "MFA_REQUIRED",
        email: mapped.email,
        mfaChallengeToken,
        error: "Enter your 6-digit authenticator code or backup recovery code to complete sign-in.",
      };
    }

    return {
      ok: true,
      user: mapped,
      token: data.session?.access_token ?? null,
    };
  }

  const envPasscode = isProductionStrictMode()
    ? ""
    : (process.env.YCS_ADMIN_PASSCODE?.trim() ?? "");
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
      if (existingAdmin && existingAdmin.role === "admin" && existingAdmin.mfaEnabled) {
        const mfaChallengeToken = signMfaChallengeToken({
          sub: existingAdmin.id,
          email: existingAdmin.email,
          role: existingAdmin.role,
        });
        return {
          ok: false,
          status: 403,
          code: "MFA_REQUIRED",
          email: existingAdmin.email,
          mfaChallengeToken,
          error: "Enter your 6-digit authenticator code or backup recovery code to complete sign-in.",
        };
      }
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
            mfaEnabled: false,
            mfaRequiredByRole: true,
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

  if (user.mfaEnabled) {
    const mfaChallengeToken = signMfaChallengeToken({
      sub: user.id,
      email: user.email,
      role: user.role,
    });
    return {
      ok: false,
      status: 403,
      code: "MFA_REQUIRED",
      email: user.email,
      mfaChallengeToken,
      error: "Enter your 6-digit authenticator code or backup recovery code to complete sign-in.",
    };
  }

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

