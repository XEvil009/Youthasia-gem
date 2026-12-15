import { NextRequest, NextResponse } from "next/server";
import { extractClientIpKey, registerPublicAccount } from "@/lib/auth/session-auth";
import {
  databaseErrorResponse,
  isDatabasePersistenceError,
  syncAuditLogsToPostgres,
} from "@/lib/database/ycs-repository";
import { dispatchTransactionalEmail } from "@/lib/notifications/resend-mailer";
import { getLatestAuditLogs, recordAuditEvent } from "@/modules/platform/store";

export async function POST(request: NextRequest) {
  let body: {
    email?: unknown;
    fullName?: unknown;
    password?: unknown;
    accountType?: unknown;
    organizationName?: unknown;
  };
  try {
    body = (await request.json()) as {
      email?: unknown;
      fullName?: unknown;
      password?: unknown;
      accountType?: unknown;
      organizationName?: unknown;
    };
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  let result: Awaited<ReturnType<typeof registerPublicAccount>>;
  try {
    result = await registerPublicAccount({
      ...body,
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

  recordAuditEvent(
    result.user.role,
    "ACCOUNT_REGISTERED",
    result.user.id,
    `Registered ${result.user.role} account for ${result.user.email} (${result.user.accountStatus}).`,
  );
  try {
    await syncAuditLogsToPostgres(getLatestAuditLogs(1));
  } catch (error) {
    return databaseErrorResponse(error);
  }

  if (result.otpForMailerOnly) {
    try {
      await dispatchTransactionalEmail({
        recipientEmail: result.user.email,
        eventType: "ACCOUNT_VERIFICATION_CODE",
        category: "SECURITY",
        targetRef: result.user.id,
        recipientScope: result.user.email,
        outboxSummary: `Dispatched verification code notice for ${result.user.email}.`,
        template: {
          kind: "account_verification",
          recipientName: result.user.fullName,
          verificationCode: result.otpForMailerOnly,
        },
      });
    } catch (error) {
      if (isDatabasePersistenceError(error)) {
        return databaseErrorResponse(error);
      }
      throw error;
    }
  }

  return NextResponse.json(
    {
      user: result.user,
      token: result.token,
      verificationRequired: !result.user.emailVerified,
    },
    { status: 201 },
  );
}
