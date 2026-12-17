import { NextRequest, NextResponse } from "next/server";
import {
  extractClientIpKey,
  getAuthSystemStatus,
  resendVerificationCode,
  resolveRequestSession,
  verifyUserEmailCode,
} from "@/lib/auth/session-auth";
import {
  databaseErrorResponse,
  isDatabasePersistenceError,
  syncAuditLogsToPostgres,
} from "@/lib/database/ycs-repository";
import { dispatchTransactionalEmail } from "@/lib/notifications/resend-mailer";
import { isSupabaseAuthConfigured } from "@/lib/supabase/admin";
import { getLatestAuditLogs, recordAuditEvent } from "@/modules/platform/store";

export async function GET(request: NextRequest) {
  try {
    const session = await resolveRequestSession(request);
    const systemStatus = await getAuthSystemStatus();

    if (!session) {
      return NextResponse.json({
        authenticated: false,
        user: null,
        systemStatus,
      });
    }

    return NextResponse.json({
      authenticated: true,
      user: {
        id: session.sub,
        email: session.email,
        fullName: session.fullName,
        organizationId: session.organizationId,
        organizationName: session.organizationName,
        role: session.role,
        accountStatus: session.accountStatus,
        emailVerified: session.emailVerified,
        mfaEnabled: Boolean(session.mfaEnabled),
        mfaRequiredByRole: session.role === "admin" || session.role === "staff",
        mfaVerified: Boolean(session.mfaVerified ?? !session.mfaEnabled),
        ...(session.memberships ? { memberships: session.memberships } : {}),
      },
      systemStatus,
    });
  } catch (error) {
    if (isDatabasePersistenceError(error)) {
      return databaseErrorResponse(error);
    }
    throw error;
  }
}

export async function POST(request: NextRequest) {
  let body: { code?: unknown; action?: unknown; email?: unknown };
  try {
    body = (await request.json()) as {
      code?: unknown;
      action?: unknown;
      email?: unknown;
    };
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  let session: Awaited<ReturnType<typeof resolveRequestSession>>;
  try {
    session = await resolveRequestSession(request);
  } catch (error) {
    if (isDatabasePersistenceError(error)) {
      return databaseErrorResponse(error);
    }
    throw error;
  }
  const providedEmail =
    typeof body.email === "string" ? body.email.trim().toLowerCase() : "";

  if (!session && !(isSupabaseAuthConfigured() && providedEmail)) {
    return NextResponse.json(
      { error: "Authentication required to verify email." },
      { status: 401 },
    );
  }
  if (session?.accountStatus === "suspended") {
    return NextResponse.json(
      { error: "This account is suspended." },
      { status: 403 },
    );
  }

  const clientIpKey = extractClientIpKey(request);
  const targetIdentifier = isSupabaseAuthConfigured()
    ? session?.email || providedEmail
    : session!.sub;
  const auditRole = session?.role ?? "candidate";
  const auditTarget = session?.sub ?? targetIdentifier;

  if (body.action === "resend") {
    let resend: Awaited<ReturnType<typeof resendVerificationCode>>;
    try {
      resend = await resendVerificationCode(targetIdentifier, clientIpKey);
    } catch (error) {
      if (isDatabasePersistenceError(error)) {
        return databaseErrorResponse(error);
      }
      throw error;
    }
    if (!resend.ok) {
      return NextResponse.json(
        { error: resend.error },
        {
          status: resend.status,
          headers: resend.retryAfterSeconds
            ? { "Retry-After": String(resend.retryAfterSeconds) }
            : undefined,
        },
      );
    }

    if (resend.otpForMailerOnly) {
      try {
        await dispatchTransactionalEmail({
          recipientEmail: resend.email,
          eventType: "ACCOUNT_VERIFICATION_CODE_RESEND",
          category: "SECURITY",
          targetRef: auditTarget,
          recipientScope: resend.email,
          outboxSummary: `Resent verification code to ${resend.email}.`,
          template: {
            kind: "account_verification",
            recipientName: resend.fullName,
            verificationCode: resend.otpForMailerOnly,
          },
        });
      } catch (error) {
        if (isDatabasePersistenceError(error)) {
          return databaseErrorResponse(error);
        }
        throw error;
      }
    }

    recordAuditEvent(
      auditRole,
      "EMAIL_VERIFICATION_RESENT",
      auditTarget,
      `Dispatched fresh email verification code for ${resend.email}.`,
    );
    try {
      await syncAuditLogsToPostgres(getLatestAuditLogs(1));
    } catch (error) {
      return databaseErrorResponse(error);
    }

    return NextResponse.json({
      sent: true,
      email: resend.email,
    });
  }

  const code = typeof body.code === "string" ? body.code : "";
  if (!code.trim()) {
    return NextResponse.json(
      { error: "6-digit verification code is required." },
      { status: 400 },
    );
  }

  let result: Awaited<ReturnType<typeof verifyUserEmailCode>>;
  try {
    result = await verifyUserEmailCode(targetIdentifier, code, clientIpKey);
  } catch (error) {
    if (isDatabasePersistenceError(error)) {
      return databaseErrorResponse(error);
    }
    throw error;
  }
  if (!result.ok) {
    return NextResponse.json(
      { error: result.error },
      {
        status: result.status,
        headers: result.retryAfterSeconds
          ? { "Retry-After": String(result.retryAfterSeconds) }
          : undefined,
      },
    );
  }

  recordAuditEvent(
    result.user.role,
    "EMAIL_VERIFIED",
    result.user.id,
    `Email address verified for ${result.user.email}.`,
  );
  try {
    await syncAuditLogsToPostgres(getLatestAuditLogs(1));
  } catch (error) {
    return databaseErrorResponse(error);
  }

  return NextResponse.json({
    user: result.user,
    token: result.token,
  });
}
