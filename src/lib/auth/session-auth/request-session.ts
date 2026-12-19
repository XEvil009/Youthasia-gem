import "server-only";

import { NextResponse, type NextRequest } from "next/server";
import { isSupabaseAuthConfigured, verifySupabaseBearerJwt } from "@/lib/supabase/admin";
import { getCurrentUser } from "../get-current-user";
import { toSessionFromPublicUser, attachEmployerMemberships, type AuthRole, type SessionPayload, MFA_PROOF_COOKIE_NAME, mapSupabaseUserToPublicAuthUser } from "./shared";
import { verifySessionToken, verifyMfaProofCookie, toPublicUser } from "./tokens";
import { findFallbackAccountById } from "./accounts-bootstrap";
/* ==================== REQUEST SESSION & VERIFICATION ENFORCEMENT ==================== */

function extractMfaProof(request: NextRequest, expectedSub: string): boolean {
  const cookieVal = request.cookies.get(MFA_PROOF_COOKIE_NAME)?.value?.trim();
  if (cookieVal && verifyMfaProofCookie(cookieVal, expectedSub)) {
    return true;
  }
  const headerVal = request.headers.get("x-ycs-mfa-proof")?.trim();
  if (headerVal && verifyMfaProofCookie(headerVal, expectedSub)) {
    return true;
  }
  return false;
}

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
        const mfaVerified = mapped.mfaEnabled
          ? extractMfaProof(request, mapped.id)
          : true;
        return toSessionFromPublicUser(mapped, mfaVerified);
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
        const mfaVerified = mapped.mfaEnabled
          ? extractMfaProof(request, mapped.id)
          : true;
        return toSessionFromPublicUser(mapped, mfaVerified);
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
      if (!liveUser) {
        return null;
      }
      if (liveUser.accountStatus === "suspended") {
        return null;
      }
      const liveTokenVersion =
        typeof liveUser.tokenVersion === "number" && liveUser.tokenVersion > 0
          ? liveUser.tokenVersion
          : 1;
      const sessionTokenVersion = verified.tv ?? 1;
      if (sessionTokenVersion !== liveTokenVersion) {
        return null;
      }
      const attached = await attachEmployerMemberships(toPublicUser(liveUser));
      const mfaEnabled = Boolean(attached.mfaEnabled);
      const mfaVerified = mfaEnabled
        ? Boolean(verified.mfaVerified || extractMfaProof(request, attached.id))
        : true;
      return {
        ...verified,
        email: attached.email,
        fullName: attached.fullName,
        organizationId: attached.organizationId,
        organizationName: attached.organizationName,
        role: attached.role,
        accountStatus: attached.accountStatus,
        emailVerified: attached.emailVerified,
        mfaEnabled,
        mfaVerified,
        ...(attached.memberships ? { memberships: attached.memberships } : {}),
      };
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
  if (session.mfaEnabled && !session.mfaVerified) {
    return {
      ok: false,
      response: NextResponse.json(
        {
          error: "Multi-factor authentication verification is required.",
          code: "MFA_REQUIRED",
        },
        { status: 403 },
      ),
    };
  }
  if (
    (session.role === "admin" || session.role === "staff") &&
    !session.mfaEnabled &&
    process.env.YCS_REQUIRE_ADMIN_MFA?.trim().toLowerCase() === "true"
  ) {
    return {
      ok: false,
      response: NextResponse.json(
        {
          error:
            "Two-factor authentication must be enabled on administrator and staff accounts before accessing workspace actions.",
          code: "MFA_SETUP_REQUIRED",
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

