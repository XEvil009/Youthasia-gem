import "server-only";

import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import { decryptMfaSecret, encryptMfaSecret } from "@/lib/auth/totp";
import { SESSION_TTL_SECONDS, getSigningSecret, toBase64Url, fromBase64Url, type AuthRole, type AuthUserRecord, type SessionMembershipSummary, type PublicAuthUser, type SessionPayload } from "./shared";
/* ==================== LOCAL FALLBACK SESSION TOKENS ==================== */

export function signSessionToken(
  user: PublicAuthUser,
  options?: { mfaVerified?: boolean },
): string {
  const payload: SessionPayload = {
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
    mfaVerified: options?.mfaVerified ?? !user.mfaEnabled,
    tv:
      typeof user.tokenVersion === "number" && user.tokenVersion > 0
        ? user.tokenVersion
        : 1,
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
    if (parsed.tokenType && parsed.tokenType !== "session") {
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
      tokenType: "session",
      organizationId:
        typeof parsed.organizationId === "string" ? parsed.organizationId : "",
      mfaEnabled: Boolean(parsed.mfaEnabled),
      mfaVerified:
        typeof parsed.mfaVerified === "boolean"
          ? parsed.mfaVerified
          : !parsed.mfaEnabled,
    };
  } catch {
    return null;
  }
}

export function signHmacTokenPayload(payload: Record<string, unknown>): string {
  const body = toBase64Url(JSON.stringify(payload));
  const sig = toBase64Url(
    createHmac("sha256", getSigningSecret()).update(body).digest(),
  );
  return `${body}.${sig}`;
}

export function verifyHmacTokenPayload<T extends { tokenType?: string; exp?: number }>(
  token: string,
  expectedType: string,
): T | null {
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [body, sig] = parts;
  if (!body || !sig) return null;
  const expectedSig = toBase64Url(
    createHmac("sha256", getSigningSecret()).update(body).digest(),
  );
  const sigBuf = Buffer.from(sig, "utf8");
  const expectedBuf = Buffer.from(expectedSig, "utf8");
  if (sigBuf.length !== expectedBuf.length || !timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(fromBase64Url(body)) as T;
    if (
      !parsed ||
      parsed.tokenType !== expectedType ||
      typeof parsed.exp !== "number" ||
      parsed.exp < Math.floor(Date.now() / 1000)
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function signMfaChallengeToken(input: {
  sub: string;
  email: string;
  role: AuthRole;
  supabaseJwt?: string | null;
}): string {
  return signHmacTokenPayload({
    tokenType: "mfa_challenge",
    jti: randomUUID(),
    sub: input.sub,
    email: input.email,
    role: input.role,
    ...(input.supabaseJwt
      ? { sealedJwt: encryptMfaSecret(input.supabaseJwt, getSigningSecret()) }
      : {}),
    exp: Math.floor(Date.now() / 1000) + 5 * 60,
  });
}

export function verifyMfaChallengeToken(token: string): {
  jti: string;
  sub: string;
  email: string;
  role: AuthRole;
  supabaseJwt: string | null;
  exp: number;
} | null {
  const parsed = verifyHmacTokenPayload<{
    tokenType: "mfa_challenge";
    jti?: string;
    sub: string;
    email: string;
    role: AuthRole;
    sealedJwt?: string;
    exp: number;
  }>(token, "mfa_challenge");
  if (
    !parsed ||
    typeof parsed.sub !== "string" ||
    typeof parsed.email !== "string" ||
    typeof parsed.jti !== "string" ||
    !parsed.jti
  ) {
    return null;
  }
  const supabaseJwt =
    typeof parsed.sealedJwt === "string" && parsed.sealedJwt
      ? decryptMfaSecret(parsed.sealedJwt, getSigningSecret())
      : null;
  return {
    jti: parsed.jti,
    sub: parsed.sub,
    email: parsed.email,
    role: parsed.role,
    supabaseJwt,
    exp: parsed.exp,
  };
}

export function signMfaSetupToken(input: { sub: string; secretEncrypted: string }): string {
  return signHmacTokenPayload({
    tokenType: "mfa_setup",
    sub: input.sub,
    secretEncrypted: input.secretEncrypted,
    exp: Math.floor(Date.now() / 1000) + 10 * 60,
  });
}

export function verifyMfaSetupToken(
  token: string,
  expectedSub: string,
): { secretEncrypted: string } | null {
  const parsed = verifyHmacTokenPayload<{
    tokenType: "mfa_setup";
    sub: string;
    secretEncrypted: string;
    exp: number;
  }>(token, "mfa_setup");
  if (!parsed || parsed.sub !== expectedSub || typeof parsed.secretEncrypted !== "string") {
    return null;
  }
  return { secretEncrypted: parsed.secretEncrypted };
}

export function signMfaProofCookie(sub: string): string {
  return signHmacTokenPayload({
    tokenType: "mfa_proof",
    sub,
    exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS,
  });
}

export function verifyMfaProofCookie(cookieVal: string, expectedSub: string): boolean {
  const parsed = verifyHmacTokenPayload<{
    tokenType: "mfa_proof";
    sub: string;
    exp: number;
  }>(cookieVal, "mfa_proof");
  return Boolean(parsed && parsed.sub === expectedSub);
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
    mfaEnabled: Boolean(user.mfaEnabled),
    mfaRequiredByRole: user.role === "admin" || user.role === "staff",
    tokenVersion:
      typeof user.tokenVersion === "number" && user.tokenVersion > 0
        ? user.tokenVersion
        : 1,
    ...(memberships ? { memberships } : {}),
    createdAt: user.createdAt,
  };
}

