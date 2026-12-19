import "server-only";

import { dbSetMfaConfiguration, dbUpdateMfaStepAndRecovery, isDatabaseConfigured } from "@/lib/database/ycs-repository";
import { buildOtpAuthUri, consumeRecoveryCode, decryptMfaSecret, encryptMfaSecret, generateBase32Secret, generateRecoveryCodes, hashRecoveryCode, verifyTotpCode } from "@/lib/auth/totp";
import { createSupabaseAdminClient, isSupabaseAuthConfigured } from "@/lib/supabase/admin";
import { createClient as createSupabaseServerClient } from "@/lib/supabase/server";
import { MAX_EMAIL_FAILURES, MAX_IP_FAILURES, getSigningSecret, isMfaChallengeConsumed, tryClaimMfaChallenge, isSupabaseUserSuspended, attachEmployerMemberships, checkRateLimit, recordRateLimitFailure, clearRateLimit, type AuthUserRecord, type PublicAuthUser, type SessionPayload, verifyPassword, mapSupabaseUserToPublicAuthUser } from "./shared";
import { verifyMfaChallengeToken, signMfaSetupToken, verifyMfaSetupToken, signSessionToken, signMfaProofCookie, toPublicUser } from "./tokens";
import { findFallbackAccountById } from "./accounts-bootstrap";
export async function beginMfaEnrollment(session: SessionPayload): Promise<
  | { ok: true; secretBase32: string; otpAuthUri: string; setupToken: string }
  | { ok: false; status: number; error: string }
> {
  if (session.role !== "admin" && session.role !== "staff") {
    return {
      ok: false,
      status: 403,
      error: "Multi-factor authentication enrollment is reserved for YCS admin and staff accounts.",
    };
  }
  if (session.sub === "usr-env-admin") {
    return {
      ok: false,
      status: 400,
      error: "Create or sign in with a persistent administrator account to store MFA secrets.",
    };
  }

  const secretBase32 = generateBase32Secret(20);
  const secretEncrypted = encryptMfaSecret(secretBase32, getSigningSecret());
  const otpAuthUri = buildOtpAuthUri({
    secretBase32,
    email: session.email,
    issuer: "Youthasia Consultancy Services",
  });
  const setupToken = signMfaSetupToken({ sub: session.sub, secretEncrypted });

  return { ok: true, secretBase32, otpAuthUri, setupToken };
}

export async function confirmMfaEnrollment(input: {
  session: SessionPayload;
  setupToken?: unknown;
  code?: unknown;
  clientIpKey?: string;
}): Promise<
  | {
      ok: true;
      user: PublicAuthUser;
      token: string | null;
      mfaProof: string;
      recoveryCodes: string[];
    }
  | { ok: false; status: number; error: string; retryAfterSeconds?: number }
> {
  const { session } = input;
  if (session.role !== "admin" && session.role !== "staff") {
    return { ok: false, status: 403, error: "MFA is restricted to admin and staff accounts." };
  }
  const ipKey = input.clientIpKey || "local";
  const [userLimit, ipLimit] = await Promise.all([
    checkRateLimit(`mfa:user:${session.sub}`),
    checkRateLimit(`mfa:ip:${ipKey}`),
  ]);
  if (!userLimit.allowed || !ipLimit.allowed) {
    return {
      ok: false,
      status: 429,
      retryAfterSeconds: Math.max(userLimit.retryAfterSeconds, ipLimit.retryAfterSeconds),
      error: "Too many MFA verification attempts. Please wait before trying again.",
    };
  }

  const setupToken = typeof input.setupToken === "string" ? input.setupToken.trim() : "";
  const code = typeof input.code === "string" ? input.code.trim() : "";
  const verifiedSetup = verifyMfaSetupToken(setupToken, session.sub);
  if (!verifiedSetup) {
    return {
      ok: false,
      status: 400,
      error: "MFA enrollment session expired or invalid. Generate a fresh setup key.",
    };
  }

  const secretBase32 = decryptMfaSecret(verifiedSetup.secretEncrypted, getSigningSecret());
  if (!secretBase32) {
    return { ok: false, status: 400, error: "Unable to decrypt MFA enrollment secret." };
  }

  const totpCheck = verifyTotpCode({ secretBase32, code });
  if (!totpCheck.valid) {
    const [uFail, iFail] = await Promise.all([
      recordRateLimitFailure(`mfa:user:${session.sub}`, MAX_EMAIL_FAILURES),
      recordRateLimitFailure(`mfa:ip:${ipKey}`, MAX_IP_FAILURES),
    ]);
    if (!uFail.allowed || !iFail.allowed) {
      return {
        ok: false,
        status: 429,
        retryAfterSeconds: Math.max(uFail.retryAfterSeconds, iFail.retryAfterSeconds),
        error: "Too many invalid MFA verification attempts. Account temporarily locked.",
      };
    }
    return { ok: false, status: 400, error: "Invalid 6-digit authenticator code." };
  }

  const rawRecoveryCodes = generateRecoveryCodes(8);
  const recoveryHashes = rawRecoveryCodes.map((c) =>
    hashRecoveryCode(c, session.sub, getSigningSecret()),
  );

  let updatedPublicUser: PublicAuthUser;
  let token: string | null = null;

  if (isSupabaseAuthConfigured()) {
    const admin = createSupabaseAdminClient();
    if (!admin) {
      return {
        ok: false,
        status: 503,
        error: "SUPABASE_SERVICE_ROLE_KEY is required to persist MFA configuration.",
      };
    }
    const { data: existing, error: fetchErr } = await admin.auth.admin.getUserById(session.sub);
    if (fetchErr || !existing.user) {
      return { ok: false, status: 404, error: "Account not found." };
    }
    const { data: updated, error: updateErr } = await admin.auth.admin.updateUserById(session.sub, {
      app_metadata: {
        ...existing.user.app_metadata,
        ycs_mfa_enabled: true,
        ycs_mfa_secret_enc: verifiedSetup.secretEncrypted,
        ycs_mfa_recovery_hashes: recoveryHashes,
        ycs_mfa_last_step: totpCheck.step,
      },
    });
    if (updateErr || !updated.user) {
      return { ok: false, status: 500, error: "Unable to save MFA configuration." };
    }
    updatedPublicUser = mapSupabaseUserToPublicAuthUser(updated.user);
  } else {
    if (await isDatabaseConfigured()) {
      const updatedDb = await dbSetMfaConfiguration(session.sub, {
        mfaEnabled: true,
        mfaSecretEncrypted: verifiedSetup.secretEncrypted,
        mfaRecoveryHashes: recoveryHashes,
        mfaLastStep: totpCheck.step,
      });
      if (!updatedDb) {
        return { ok: false, status: 500, error: "Unable to save MFA configuration." };
      }
      updatedPublicUser = toPublicUser(updatedDb);
    } else {
      const user = await findFallbackAccountById(session.sub);
      if (!user) {
        return { ok: false, status: 404, error: "Account not found." };
      }
      user.mfaEnabled = true;
      user.mfaSecretEncrypted = verifiedSetup.secretEncrypted;
      user.mfaRecoveryHashes = recoveryHashes;
      user.mfaLastStep = totpCheck.step;
      updatedPublicUser = toPublicUser(user);
    }
    token = signSessionToken(updatedPublicUser, { mfaVerified: true });
  }

  await clearRateLimit(`mfa:user:${session.sub}`);
  const mfaProof = signMfaProofCookie(session.sub);

  return {
    ok: true,
    user: updatedPublicUser,
    token,
    mfaProof,
    recoveryCodes: rawRecoveryCodes,
  };
}

export async function verifyMfaLoginChallenge(input: {
  mfaChallengeToken?: unknown;
  code?: unknown;
  clientIpKey?: string;
}): Promise<
  | {
      ok: true;
      user: PublicAuthUser;
      token: string | null;
      mfaProof: string;
      usedRecoveryCode: boolean;
    }
  | { ok: false; status: number; error: string; retryAfterSeconds?: number }
> {
  const challengeRaw =
    typeof input.mfaChallengeToken === "string" ? input.mfaChallengeToken.trim() : "";
  const code = typeof input.code === "string" ? input.code.trim() : "";
  const ipKey = input.clientIpKey || "local";

  const parsedChallenge = verifyMfaChallengeToken(challengeRaw);
  if (!parsedChallenge || (await isMfaChallengeConsumed(parsedChallenge.jti))) {
    return {
      ok: false,
      status: 401,
      error: "MFA sign-in session expired, invalid, or already used. Please sign in again.",
    };
  }

  const [userLimit, ipLimit] = await Promise.all([
    checkRateLimit(`mfa:user:${parsedChallenge.sub}`),
    checkRateLimit(`mfa:ip:${ipKey}`),
  ]);
  if (!userLimit.allowed || !ipLimit.allowed) {
    return {
      ok: false,
      status: 429,
      retryAfterSeconds: Math.max(userLimit.retryAfterSeconds, ipLimit.retryAfterSeconds),
      error: "Too many invalid MFA codes. Please wait before trying again.",
    };
  }

  if (!code) {
    return { ok: false, status: 400, error: "Authenticator or backup recovery code is required." };
  }

  if (isSupabaseAuthConfigured()) {
    const admin = createSupabaseAdminClient();
    if (!admin) {
      return { ok: false, status: 503, error: "Supabase admin client required for MFA verification." };
    }
    const { data, error } = await admin.auth.admin.getUserById(parsedChallenge.sub);
    if (error || !data.user) {
      return { ok: false, status: 404, error: "Account not found." };
    }
    const sbUser = data.user;
    if (isSupabaseUserSuspended(sbUser)) {
      return { ok: false, status: 403, error: "This account is suspended." };
    }
    const secretEnc =
      typeof sbUser.app_metadata?.ycs_mfa_secret_enc === "string"
        ? sbUser.app_metadata.ycs_mfa_secret_enc
        : "";
    const secretBase32 = secretEnc ? decryptMfaSecret(secretEnc, getSigningSecret()) : null;
    const storedHashes = Array.isArray(sbUser.app_metadata?.ycs_mfa_recovery_hashes)
      ? (sbUser.app_metadata.ycs_mfa_recovery_hashes as string[])
      : [];
    const lastStep =
      typeof sbUser.app_metadata?.ycs_mfa_last_step === "number"
        ? sbUser.app_metadata.ycs_mfa_last_step
        : null;

    if (!sbUser.app_metadata?.ycs_mfa_enabled || !secretBase32) {
      return { ok: false, status: 400, error: "MFA is not configured on this account." };
    }

    const totpCheck = verifyTotpCode({ secretBase32, code, lastAcceptedStep: lastStep });
    let usedRecoveryCode = false;
    let nextHashes = storedHashes;
    let nextStep = lastStep;

    if (totpCheck.valid) {
      nextStep = totpCheck.step;
    } else {
      const recCheck = consumeRecoveryCode({
        code,
        userId: parsedChallenge.sub,
        keyMaterial: getSigningSecret(),
        storedHashes,
      });
      if (!recCheck.matched) {
        const [uFail, iFail] = await Promise.all([
          recordRateLimitFailure(`mfa:user:${parsedChallenge.sub}`, MAX_EMAIL_FAILURES),
          recordRateLimitFailure(`mfa:ip:${ipKey}`, MAX_IP_FAILURES),
        ]);
        if (!uFail.allowed || !iFail.allowed) {
          return {
            ok: false,
            status: 429,
            retryAfterSeconds: Math.max(uFail.retryAfterSeconds, iFail.retryAfterSeconds),
            error: "Too many invalid MFA attempts. Account verification temporarily locked.",
          };
        }
        return { ok: false, status: 401, error: "Invalid authenticator or backup recovery code." };
      }
      usedRecoveryCode = true;
      nextHashes = recCheck.remainingHashes;
    }

    const claimed = await tryClaimMfaChallenge(parsedChallenge.jti, parsedChallenge.exp);
    if (!claimed) {
      return {
        ok: false,
        status: 401,
        error: "MFA sign-in session has already been used. Please sign in again.",
      };
    }

    await admin.auth.admin.updateUserById(parsedChallenge.sub, {
      app_metadata: {
        ...sbUser.app_metadata,
        ycs_mfa_last_step: nextStep,
        ycs_mfa_recovery_hashes: nextHashes,
      },
    });
    await clearRateLimit(`mfa:user:${parsedChallenge.sub}`);
    await clearRateLimit(`login:email:${parsedChallenge.email}`);

    const mapped = await attachEmployerMemberships(mapSupabaseUserToPublicAuthUser(sbUser));
    return {
      ok: true,
      user: mapped,
      token: parsedChallenge.supabaseJwt,
      mfaProof: signMfaProofCookie(parsedChallenge.sub),
      usedRecoveryCode,
    };
  }

  const user = await findFallbackAccountById(parsedChallenge.sub);
  if (!user || user.accountStatus === "suspended") {
    return { ok: false, status: 403, error: "Account not found or suspended." };
  }
  if (!user.mfaEnabled || !user.mfaSecretEncrypted) {
    return { ok: false, status: 400, error: "MFA is not enabled on this account." };
  }
  const secretBase32 = decryptMfaSecret(user.mfaSecretEncrypted, getSigningSecret());
  if (!secretBase32) {
    return { ok: false, status: 500, error: "Unable to read MFA configuration." };
  }

  const totpCheck = verifyTotpCode({
    secretBase32,
    code,
    lastAcceptedStep: user.mfaLastStep ?? null,
  });
  let usedRecoveryCode = false;
  let nextStep = user.mfaLastStep ?? null;
  let nextHashes = user.mfaRecoveryHashes ?? [];

  if (totpCheck.valid) {
    nextStep = totpCheck.step;
  } else {
    const recCheck = consumeRecoveryCode({
      code,
      userId: user.id,
      keyMaterial: getSigningSecret(),
      storedHashes: nextHashes,
    });
    if (!recCheck.matched) {
      const [uFail, iFail] = await Promise.all([
        recordRateLimitFailure(`mfa:user:${parsedChallenge.sub}`, MAX_EMAIL_FAILURES),
        recordRateLimitFailure(`mfa:ip:${ipKey}`, MAX_IP_FAILURES),
      ]);
      if (!uFail.allowed || !iFail.allowed) {
        return {
          ok: false,
          status: 429,
          retryAfterSeconds: Math.max(uFail.retryAfterSeconds, iFail.retryAfterSeconds),
          error: "Too many invalid MFA attempts. Account verification temporarily locked.",
        };
      }
      return { ok: false, status: 401, error: "Invalid authenticator or backup recovery code." };
    }
    usedRecoveryCode = true;
    nextHashes = recCheck.remainingHashes;
  }

  const claimed = await tryClaimMfaChallenge(parsedChallenge.jti, parsedChallenge.exp);
  if (!claimed) {
    return {
      ok: false,
      status: 401,
      error: "MFA sign-in session has already been used. Please sign in again.",
    };
  }

  if (await isDatabaseConfigured()) {
    await dbUpdateMfaStepAndRecovery(user.id, {
      mfaLastStep: nextStep,
      mfaRecoveryHashes: nextHashes,
    });
  } else {
    user.mfaLastStep = nextStep;
    user.mfaRecoveryHashes = nextHashes;
  }

  await clearRateLimit(`mfa:user:${parsedChallenge.sub}`);
  await clearRateLimit(`login:email:${user.email}`);

  const publicUser = await attachEmployerMemberships(toPublicUser(user));
  return {
    ok: true,
    user: publicUser,
    token: signSessionToken(publicUser, { mfaVerified: true }),
    mfaProof: signMfaProofCookie(user.id),
    usedRecoveryCode,
  };
}

export async function disableMfaForAccount(input: {
  session: SessionPayload;
  currentPassword?: unknown;
  code?: unknown;
  clientIpKey?: string;
}): Promise<
  | { ok: true; user: PublicAuthUser; token: string | null }
  | { ok: false; status: number; error: string; retryAfterSeconds?: number }
> {
  const { session } = input;
  const currentPassword = typeof input.currentPassword === "string" ? input.currentPassword : "";
  const code = typeof input.code === "string" ? input.code.trim() : "";
  const ipKey = input.clientIpKey || "local";

  if (!currentPassword || !code) {
    return {
      ok: false,
      status: 400,
      error: "Current password and a valid authenticator or recovery code are required to disable MFA.",
    };
  }

  const [userLimit, ipLimit] = await Promise.all([
    checkRateLimit(`mfa:user:${session.sub}`),
    checkRateLimit(`mfa:ip:${ipKey}`),
  ]);
  if (!userLimit.allowed || !ipLimit.allowed) {
    return {
      ok: false,
      status: 429,
      retryAfterSeconds: Math.max(userLimit.retryAfterSeconds, ipLimit.retryAfterSeconds),
      error: "Too many invalid security attempts. Please wait before trying again.",
    };
  }

  if (isSupabaseAuthConfigured()) {
    const supabase = await createSupabaseServerClient();
    const { data: pwCheck, error: pwErr } = await supabase.auth.signInWithPassword({
      email: session.email,
      password: currentPassword,
    });
    if (pwErr || !pwCheck.user) {
      await recordRateLimitFailure(`mfa:user:${session.sub}`, MAX_EMAIL_FAILURES);
      return { ok: false, status: 401, error: "Current password is incorrect." };
    }
    const admin = createSupabaseAdminClient();
    if (!admin) {
      return { ok: false, status: 503, error: "Supabase service key required to update MFA." };
    }
    const sbUser = pwCheck.user;
    const secretEnc =
      typeof sbUser.app_metadata?.ycs_mfa_secret_enc === "string"
        ? sbUser.app_metadata.ycs_mfa_secret_enc
        : "";
    const secretBase32 = secretEnc ? decryptMfaSecret(secretEnc, getSigningSecret()) : null;
    const storedHashes = Array.isArray(sbUser.app_metadata?.ycs_mfa_recovery_hashes)
      ? (sbUser.app_metadata.ycs_mfa_recovery_hashes as string[])
      : [];
    const lastStep =
      typeof sbUser.app_metadata?.ycs_mfa_last_step === "number"
        ? sbUser.app_metadata.ycs_mfa_last_step
        : null;

    if (!secretBase32) {
      return { ok: false, status: 400, error: "MFA is not currently enabled." };
    }
    const totpCheck = verifyTotpCode({ secretBase32, code, lastAcceptedStep: lastStep });
    const recCheck = totpCheck.valid
      ? { matched: false }
      : consumeRecoveryCode({
          code,
          userId: session.sub,
          keyMaterial: getSigningSecret(),
          storedHashes,
        });
    if (!totpCheck.valid && !recCheck.matched) {
      await recordRateLimitFailure(`mfa:user:${session.sub}`, MAX_EMAIL_FAILURES);
      return { ok: false, status: 401, error: "Invalid authenticator or recovery code." };
    }

    const { data: updated, error: updateErr } = await admin.auth.admin.updateUserById(session.sub, {
      app_metadata: {
        ...sbUser.app_metadata,
        ycs_mfa_enabled: false,
        ycs_mfa_secret_enc: null,
        ycs_mfa_recovery_hashes: [],
        ycs_mfa_last_step: null,
      },
    });
    if (updateErr || !updated.user) {
      return { ok: false, status: 500, error: "Unable to disable MFA." };
    }
    if (typeof admin.auth.admin.signOut === "function") {
      await admin.auth.admin.signOut(session.sub, "global").catch(() => undefined);
    }
    await clearRateLimit(`mfa:user:${session.sub}`);
    return { ok: true, user: mapSupabaseUserToPublicAuthUser(updated.user), token: null };
  }

  const user = await findFallbackAccountById(session.sub);
  if (!user) {
    return { ok: false, status: 404, error: "Account not found." };
  }
  if (!verifyPassword(currentPassword, user.passwordHash)) {
    await recordRateLimitFailure(`mfa:user:${session.sub}`, MAX_EMAIL_FAILURES);
    return { ok: false, status: 401, error: "Current password is incorrect." };
  }
  if (!user.mfaEnabled || !user.mfaSecretEncrypted) {
    return { ok: false, status: 400, error: "MFA is not currently enabled." };
  }
  const secretBase32 = decryptMfaSecret(user.mfaSecretEncrypted, getSigningSecret());
  if (!secretBase32) {
    return { ok: false, status: 500, error: "Unable to verify current MFA secret." };
  }

  const totpCheck = verifyTotpCode({
    secretBase32,
    code,
    lastAcceptedStep: user.mfaLastStep ?? null,
  });
  const recCheck = totpCheck.valid
    ? { matched: false }
    : consumeRecoveryCode({
        code,
        userId: user.id,
        keyMaterial: getSigningSecret(),
        storedHashes: user.mfaRecoveryHashes ?? [],
      });
  if (!totpCheck.valid && !recCheck.matched) {
    await recordRateLimitFailure(`mfa:user:${session.sub}`, MAX_EMAIL_FAILURES);
    return { ok: false, status: 401, error: "Invalid authenticator or recovery code." };
  }

  let updatedUser: AuthUserRecord = user;
  if (await isDatabaseConfigured()) {
    const updatedDb = await dbSetMfaConfiguration(user.id, {
      mfaEnabled: false,
      mfaSecretEncrypted: null,
      mfaRecoveryHashes: [],
      mfaLastStep: null,
    });
    if (!updatedDb) {
      return { ok: false, status: 500, error: "Unable to disable MFA." };
    }
    updatedUser = updatedDb;
  } else {
    user.mfaEnabled = false;
    user.mfaSecretEncrypted = null;
    user.mfaRecoveryHashes = [];
    user.mfaLastStep = null;
    user.tokenVersion = (user.tokenVersion ?? 1) + 1;
  }

  await clearRateLimit(`mfa:user:${session.sub}`);
  const publicUser = toPublicUser(updatedUser);
  return { ok: true, user: publicUser, token: signSessionToken(publicUser) };
}

