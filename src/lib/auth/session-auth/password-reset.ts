import "server-only";

import { dbCompletePasswordReset, dbIncrementPasswordResetAttempts, dbSetPasswordResetToken, isDatabaseConfigured } from "@/lib/database/ycs-repository";
import { createSupabaseAdminClient, isSupabaseAuthConfigured } from "@/lib/supabase/admin";
import { createClient as createSupabaseServerClient } from "@/lib/supabase/server";
import { VALID_EMAIL_RE, OTP_TTL_MS, MAX_OTP_ATTEMPTS, MAX_IP_FAILURES, constantTimeEqualText, hashResetOtp, generateSixDigitOtp, getAppOrigin, checkRateLimit, recordRateLimitFailure, clearRateLimit, type AuthRole, type AccountVerificationState, hashPassword, mapSupabaseUserToPublicAuthUser } from "./shared";
import { findFallbackAccountByEmail } from "./accounts-bootstrap";
/* ==================== PASSWORD RESET, MFA (TOTP) & INDIA DPDP ERASURE ==================== */

export async function requestPasswordReset(input: {
  email?: unknown;
  clientIpKey?: string;
}): Promise<
  | {
      ok: true;
      resetForMailer: { userId: string; email: string; fullName: string; code: string } | null;
    }
  | { ok: false; status: number; error: string; retryAfterSeconds?: number }
> {
  const email =
    typeof input.email === "string" ? input.email.trim().toLowerCase() : "";
  if (!VALID_EMAIL_RE.test(email)) {
    return { ok: false, status: 400, error: "Please enter a valid email address." };
  }

  const ipKey = input.clientIpKey || "local";
  const [ipLimit, emailLimit] = await Promise.all([
    checkRateLimit(`pwdreset_req:ip:${ipKey}`),
    checkRateLimit(`pwdreset_req:email:${email}`),
  ]);
  if (!ipLimit.allowed || !emailLimit.allowed) {
    return {
      ok: false,
      status: 429,
      retryAfterSeconds: Math.max(ipLimit.retryAfterSeconds, emailLimit.retryAfterSeconds),
      error: "Too many password reset requests. Please wait before trying again.",
    };
  }

  await Promise.all([
    recordRateLimitFailure(`pwdreset_req:ip:${ipKey}`, MAX_IP_FAILURES),
    recordRateLimitFailure(`pwdreset_req:email:${email}`, 3),
  ]);

  if (isSupabaseAuthConfigured()) {
    try {
      const supabase = await createSupabaseServerClient();
      if (typeof supabase.auth.resetPasswordForEmail === "function") {
        await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: `${getAppOrigin()}/portal?tab=reset`,
        });
      }
    } catch {
      // Never disclose account existence
    }
    return { ok: true, resetForMailer: null };
  }

  const user = await findFallbackAccountByEmail(email);
  if (!user || user.accountStatus === "suspended") {
    return { ok: true, resetForMailer: null };
  }

  const code = generateSixDigitOtp();
  const tokenHash = hashResetOtp(user.id, code);
  const expiresAt = new Date(Date.now() + OTP_TTL_MS).toISOString();

  if (await isDatabaseConfigured()) {
    const updated = await dbSetPasswordResetToken(user.id, tokenHash, expiresAt);
    if (!updated) {
      return { ok: false, status: 500, error: "Unable to initiate password reset." };
    }
  } else {
    user.resetTokenHash = tokenHash;
    user.resetExpiresAt = expiresAt;
    user.resetAttempts = 0;
  }

  return {
    ok: true,
    resetForMailer: {
      userId: user.id,
      email: user.email,
      fullName: user.fullName,
      code,
    },
  };
}

export async function resetPasswordWithCode(input: {
  email?: unknown;
  code?: unknown;
  newPassword?: unknown;
  clientIpKey?: string;
}): Promise<
  | { ok: true; userId: string; role: AuthRole; email: string }
  | { ok: false; status: number; error: string; retryAfterSeconds?: number }
> {
  const email =
    typeof input.email === "string" ? input.email.trim().toLowerCase() : "";
  const cleanCode = typeof input.code === "string" ? input.code.trim() : "";
  const newPassword = typeof input.newPassword === "string" ? input.newPassword : "";
  const ipKey = input.clientIpKey || "local";

  if (!VALID_EMAIL_RE.test(email)) {
    return { ok: false, status: 400, error: "Valid email address is required." };
  }
  if (!/^\d{6}$/.test(cleanCode)) {
    return { ok: false, status: 400, error: "A 6-digit password reset code is required." };
  }
  if (newPassword.length < 8) {
    return { ok: false, status: 400, error: "New password must be at least 8 characters." };
  }

  const [emailLimit, ipLimit] = await Promise.all([
    checkRateLimit(`pwdreset:email:${email}`),
    checkRateLimit(`pwdreset:ip:${ipKey}`),
  ]);
  if (!emailLimit.allowed || !ipLimit.allowed) {
    return {
      ok: false,
      status: 429,
      retryAfterSeconds: Math.max(emailLimit.retryAfterSeconds, ipLimit.retryAfterSeconds),
      error: "Too many failed password reset attempts. Please try again later.",
    };
  }

  if (isSupabaseAuthConfigured()) {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.auth.verifyOtp({
      email,
      token: cleanCode,
      type: "recovery",
    });
    if (error || !data.user) {
      const [failEmail, failIp] = await Promise.all([
        recordRateLimitFailure(`pwdreset:email:${email}`, MAX_OTP_ATTEMPTS),
        recordRateLimitFailure(`pwdreset:ip:${ipKey}`, MAX_IP_FAILURES),
      ]);
      if (!failEmail.allowed || !failIp.allowed) {
        return {
          ok: false,
          status: 429,
          retryAfterSeconds: Math.max(failEmail.retryAfterSeconds, failIp.retryAfterSeconds),
          error: "Too many invalid password reset attempts. Please wait before retrying.",
        };
      }
      return { ok: false, status: 400, error: "Invalid or expired password reset code." };
    }

    const mapped = mapSupabaseUserToPublicAuthUser(data.user);
    if (mapped.accountStatus === "suspended") {
      await supabase.auth.signOut().catch(() => undefined);
      return { ok: false, status: 403, error: "This account is suspended." };
    }

    const admin = createSupabaseAdminClient();
    if (admin) {
      const { error: updateErr } = await admin.auth.admin.updateUserById(data.user.id, {
        password: newPassword,
      });
      if (updateErr) {
        return { ok: false, status: 500, error: "Unable to update account password." };
      }
      if (typeof admin.auth.admin.signOut === "function") {
        await admin.auth.admin.signOut(data.user.id, "global").catch(() => undefined);
      }
    }
    await supabase.auth.signOut().catch(() => undefined);
    await clearRateLimit(`pwdreset:email:${email}`);
    await clearRateLimit(`pwdreset_req:email:${email}`);
    await clearRateLimit(`login:email:${email}`);
    return { ok: true, userId: mapped.id, role: mapped.role, email: mapped.email };
  }

  const user = await findFallbackAccountByEmail(email);
  const isExpired =
    !user?.resetExpiresAt || new Date(user.resetExpiresAt).getTime() < Date.now();
  const attempts = user?.resetAttempts ?? 0;

  if (
    !user ||
    user.accountStatus === "suspended" ||
    !user.resetTokenHash ||
    isExpired ||
    attempts >= MAX_OTP_ATTEMPTS
  ) {
    const [failEmail, failIp] = await Promise.all([
      recordRateLimitFailure(`pwdreset:email:${email}`, MAX_OTP_ATTEMPTS),
      recordRateLimitFailure(`pwdreset:ip:${ipKey}`, MAX_IP_FAILURES),
    ]);
    if (!failEmail.allowed || !failIp.allowed) {
      return {
        ok: false,
        status: 429,
        retryAfterSeconds: Math.max(failEmail.retryAfterSeconds, failIp.retryAfterSeconds),
        error: "Too many invalid password reset attempts. Please try again later.",
      };
    }
    return { ok: false, status: 400, error: "Invalid or expired password reset code." };
  }

  const candidateHash = hashResetOtp(user.id, cleanCode);
  if (!constantTimeEqualText(candidateHash, user.resetTokenHash)) {
    if (await isDatabaseConfigured()) {
      await dbIncrementPasswordResetAttempts(user.id);
    } else {
      user.resetAttempts = (user.resetAttempts ?? 0) + 1;
    }

    const [failEmail, failIp] = await Promise.all([
      recordRateLimitFailure(`pwdreset:email:${email}`, MAX_OTP_ATTEMPTS),
      recordRateLimitFailure(`pwdreset:ip:${ipKey}`, MAX_IP_FAILURES),
    ]);
    if (!failEmail.allowed || !failIp.allowed) {
      return {
        ok: false,
        status: 429,
        retryAfterSeconds: Math.max(failEmail.retryAfterSeconds, failIp.retryAfterSeconds),
        error: "Too many invalid password reset attempts. Please try again later.",
      };
    }
    return { ok: false, status: 400, error: "Invalid or expired password reset code." };
  }

  const newHash = hashPassword(newPassword);
  const nextStatus: AccountVerificationState =
    user.accountStatus === "pending_verification" ? "active" : user.accountStatus;

  if (await isDatabaseConfigured()) {
    const updated = await dbCompletePasswordReset(user.id, newHash, nextStatus);
    if (!updated) {
      return { ok: false, status: 500, error: "Unable to persist updated password." };
    }
  } else {
    user.passwordHash = newHash;
    user.emailVerified = true;
    user.accountStatus = nextStatus;
    user.resetTokenHash = null;
    user.resetExpiresAt = null;
    user.resetAttempts = 0;
    user.tokenVersion = (user.tokenVersion ?? 1) + 1;
  }

  await clearRateLimit(`pwdreset:email:${email}`);
  await clearRateLimit(`pwdreset_req:email:${email}`);
  await clearRateLimit(`login:email:${email}`);

  return { ok: true, userId: user.id, role: user.role, email: user.email };
}

