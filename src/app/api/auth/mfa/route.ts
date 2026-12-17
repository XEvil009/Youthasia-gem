import { NextRequest, NextResponse } from "next/server";
import {
  beginMfaEnrollment,
  confirmMfaEnrollment,
  disableMfaForAccount,
  extractClientIpKey,
  MFA_PROOF_COOKIE_NAME,
  requireVerifiedSession,
  resolveRequestSession,
  verifyMfaLoginChallenge,
} from "@/lib/auth/session-auth";
import {
  databaseErrorResponse,
  isDatabasePersistenceError,
  syncAuditLogsToPostgres,
} from "@/lib/database/ycs-repository";
import { getLatestAuditLogs, recordAuditEvent } from "@/modules/platform/store";

function applyMfaProofCookie(response: NextResponse, value: string): void {
  response.cookies.set(MFA_PROOF_COOKIE_NAME, value, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 8,
  });
}

export async function GET(request: NextRequest) {
  try {
    const session = await resolveRequestSession(request);
    if (!session) {
      return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    }
    return NextResponse.json({
      mfaEnabled: Boolean(session.mfaEnabled),
      mfaRequiredByRole: session.role === "admin" || session.role === "staff",
      mfaVerified: Boolean(session.mfaVerified ?? !session.mfaEnabled),
    });
  } catch (error) {
    if (isDatabasePersistenceError(error)) {
      return databaseErrorResponse(error);
    }
    throw error;
  }
}

export async function POST(request: NextRequest) {
  let body: {
    action?: unknown;
    setupToken?: unknown;
    mfaChallengeToken?: unknown;
    code?: unknown;
    currentPassword?: unknown;
  };
  try {
    body = (await request.json()) as {
      action?: unknown;
      setupToken?: unknown;
      mfaChallengeToken?: unknown;
      code?: unknown;
      currentPassword?: unknown;
    };
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const clientIpKey = extractClientIpKey(request);
  const action = typeof body.action === "string" ? body.action : "";

  try {
    if (action === "verify_login") {
      const verified = await verifyMfaLoginChallenge({
        mfaChallengeToken: body.mfaChallengeToken,
        code: body.code,
        clientIpKey,
      });
      if (!verified.ok) {
        return NextResponse.json(
          { error: verified.error },
          {
            status: verified.status,
            headers: verified.retryAfterSeconds
              ? { "Retry-After": String(verified.retryAfterSeconds) }
              : undefined,
          },
        );
      }

      recordAuditEvent(
        verified.user.role,
        "MFA_LOGIN_VERIFIED",
        verified.user.id,
        `Completed ${verified.usedRecoveryCode ? "backup recovery code" : "TOTP"} verification for ${verified.user.id}.`,
      );
      await syncAuditLogsToPostgres(getLatestAuditLogs(1));

      const response = NextResponse.json({
        user: verified.user,
        token: verified.token,
        mfaProof: verified.mfaProof,
        usedRecoveryCode: verified.usedRecoveryCode,
      });
      applyMfaProofCookie(response, verified.mfaProof);
      return response;
    }

    const auth = await requireVerifiedSession(request);
    if (!auth.ok) {
      return auth.response;
    }

    if (action === "begin_enroll") {
      const started = await beginMfaEnrollment(auth.session);
      if (!started.ok) {
        return NextResponse.json({ error: started.error }, { status: started.status });
      }
      return NextResponse.json({
        secretBase32: started.secretBase32,
        otpAuthUri: started.otpAuthUri,
        setupToken: started.setupToken,
      });
    }

    if (action === "confirm_enroll") {
      const confirmed = await confirmMfaEnrollment({
        session: auth.session,
        setupToken: body.setupToken,
        code: body.code,
        clientIpKey,
      });
      if (!confirmed.ok) {
        return NextResponse.json(
          { error: confirmed.error },
          {
            status: confirmed.status,
            headers: confirmed.retryAfterSeconds
              ? { "Retry-After": String(confirmed.retryAfterSeconds) }
              : undefined,
          },
        );
      }

      recordAuditEvent(
        confirmed.user.role,
        "MFA_ENROLLED",
        confirmed.user.id,
        `Enabled TOTP multi-factor authentication for ${confirmed.user.id}.`,
      );
      await syncAuditLogsToPostgres(getLatestAuditLogs(1));

      const response = NextResponse.json({
        ok: true,
        mfaEnabled: true,
        user: confirmed.user,
        token: confirmed.token,
        mfaProof: confirmed.mfaProof,
        recoveryCodes: confirmed.recoveryCodes,
      });
      applyMfaProofCookie(response, confirmed.mfaProof);
      return response;
    }

    if (action === "disable") {
      const disabled = await disableMfaForAccount({
        session: auth.session,
        currentPassword: body.currentPassword,
        code: body.code,
        clientIpKey,
      });
      if (!disabled.ok) {
        return NextResponse.json(
          { error: disabled.error },
          {
            status: disabled.status,
            headers: disabled.retryAfterSeconds
              ? { "Retry-After": String(disabled.retryAfterSeconds) }
              : undefined,
          },
        );
      }

      recordAuditEvent(
        disabled.user.role,
        "MFA_DISABLED",
        disabled.user.id,
        `Disabled TOTP multi-factor authentication for ${disabled.user.id}.`,
      );
      await syncAuditLogsToPostgres(getLatestAuditLogs(1));

      const response = NextResponse.json({
        ok: true,
        mfaEnabled: false,
        user: disabled.user,
        token: disabled.token,
      });
      response.cookies.set(MFA_PROOF_COOKIE_NAME, "", {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        maxAge: 0,
      });
      return response;
    }

    return NextResponse.json({ error: "Unsupported MFA action." }, { status: 400 });
  } catch (error) {
    if (isDatabasePersistenceError(error)) {
      return databaseErrorResponse(error);
    }
    throw error;
  }
}
