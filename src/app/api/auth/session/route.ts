import { NextRequest, NextResponse } from "next/server";
import {
  extractClientIpKey,
  getAuthSystemStatus,
  resendVerificationCode,
  resolveRequestSession,
  verifyUserEmailCode,
} from "@/lib/auth/session-auth";
import { syncAuditLogsToPostgres } from "@/lib/database/ycs-repository";
import { dispatchTransactionalEmail } from "@/lib/notifications/resend-mailer";
import { getLatestAuditLogs, recordAuditEvent } from "@/modules/platform/store";

export async function GET(request: NextRequest) {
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
      organizationName: session.organizationName,
      role: session.role,
      accountStatus: session.accountStatus,
      emailVerified: session.emailVerified,
    },
    systemStatus,
  });
}

export async function POST(request: NextRequest) {
  const session = await resolveRequestSession(request);
  if (!session) {
    return NextResponse.json(
      { error: "Authentication required to verify email." },
      { status: 401 },
    );
  }
  if (session.accountStatus === "suspended") {
    return NextResponse.json(
      { error: "This account is suspended." },
      { status: 403 },
    );
  }

  let body: { code?: unknown; action?: unknown };
  try {
    body = (await request.json()) as { code?: unknown; action?: unknown };
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const clientIpKey = extractClientIpKey(request);

  if (body.action === "resend") {
    const resend = await resendVerificationCode(session.sub, clientIpKey);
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

    await dispatchTransactionalEmail({
      recipientEmail: resend.email,
      eventType: "ACCOUNT_VERIFICATION_CODE_RESEND",
      category: "SECURITY",
      targetRef: session.sub,
      recipientScope: resend.email,
      outboxSummary: `Resent verification code to ${resend.email}.`,
      template: {
        kind: "account_verification",
        recipientName: resend.fullName,
        verificationCode: resend.otpForMailerOnly,
      },
    });

    recordAuditEvent(
      session.role,
      "EMAIL_VERIFICATION_RESENT",
      session.sub,
      `Dispatched fresh email verification code for ${resend.email}.`,
    );
    await syncAuditLogsToPostgres(getLatestAuditLogs(1));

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

  const result = await verifyUserEmailCode(session.sub, code, clientIpKey);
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
  await syncAuditLogsToPostgres(getLatestAuditLogs(1));

  return NextResponse.json({
    user: result.user,
    token: result.token,
  });
}
