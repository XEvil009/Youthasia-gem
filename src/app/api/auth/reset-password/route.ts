import { NextRequest, NextResponse } from "next/server";
import { extractClientIpKey, resetPasswordWithCode } from "@/lib/auth/session-auth";
import {
  databaseErrorResponse,
  isDatabasePersistenceError,
  syncAuditLogsToPostgres,
} from "@/lib/database/ycs-repository";
import { getLatestAuditLogs, recordAuditEvent } from "@/modules/platform/store";

export async function POST(request: NextRequest) {
  let body: { email?: unknown; code?: unknown; newPassword?: unknown };
  try {
    body = (await request.json()) as {
      email?: unknown;
      code?: unknown;
      newPassword?: unknown;
    };
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  let result: Awaited<ReturnType<typeof resetPasswordWithCode>>;
  try {
    result = await resetPasswordWithCode({
      email: body.email,
      code: body.code,
      newPassword: body.newPassword,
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
    result.role,
    "PASSWORD_RESET_COMPLETED",
    result.userId,
    `Password reset completed for ${result.userId}.`,
  );
  try {
    await syncAuditLogsToPostgres(getLatestAuditLogs(1));
  } catch (error) {
    return databaseErrorResponse(error);
  }

  return NextResponse.json({
    ok: true,
    message: "Your password has been updated. Sign in with your new credentials.",
  });
}
