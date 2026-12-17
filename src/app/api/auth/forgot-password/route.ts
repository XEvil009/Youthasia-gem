import { NextRequest, NextResponse } from "next/server";
import { extractClientIpKey, requestPasswordReset } from "@/lib/auth/session-auth";
import {
  databaseErrorResponse,
  isDatabasePersistenceError,
  syncAuditLogsToPostgres,
} from "@/lib/database/ycs-repository";
import { dispatchTransactionalEmail } from "@/lib/notifications/resend-mailer";
import { getLatestAuditLogs, recordAuditEvent } from "@/modules/platform/store";

export async function POST(request: NextRequest) {
  let body: { email?: unknown };
  try {
    body = (await request.json()) as { email?: unknown };
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  let result: Awaited<ReturnType<typeof requestPasswordReset>>;
  try {
    result = await requestPasswordReset({
      email: body.email,
      clientIpKey: extractClientIpKey(request),
    });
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

  if (result.resetForMailer) {
    try {
      await dispatchTransactionalEmail({
        recipientEmail: result.resetForMailer.email,
        eventType: "PASSWORD_RESET_REQUESTED",
        category: "SECURITY",
        targetRef: result.resetForMailer.userId,
        recipientScope: result.resetForMailer.email,
        outboxSummary: `Dispatched password reset code to ${result.resetForMailer.email}.`,
        template: {
          kind: "password_reset",
          recipientName: result.resetForMailer.fullName,
          resetCode: result.resetForMailer.code,
        },
      });
    } catch (error) {
      if (isDatabasePersistenceError(error)) {
        return databaseErrorResponse(error);
      }
      throw error;
    }

    recordAuditEvent(
      "Security Governance",
      "PASSWORD_RESET_REQUESTED",
      result.resetForMailer.userId,
      `Password reset code issued for ${result.resetForMailer.userId}.`,
    );
    try {
      await syncAuditLogsToPostgres(getLatestAuditLogs(1));
    } catch (error) {
      return databaseErrorResponse(error);
    }
  }

  return NextResponse.json({
    ok: true,
    message:
      "If an active account matches this email, a 6-digit password reset code has been dispatched.",
  });
}
