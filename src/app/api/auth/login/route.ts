import { NextRequest, NextResponse } from "next/server";
import { extractClientIpKey, loginWithCredentials } from "@/lib/auth/session-auth";
import {
  databaseErrorResponse,
  isDatabasePersistenceError,
  syncAuditLogsToPostgres,
} from "@/lib/database/ycs-repository";
import { getLatestAuditLogs, recordAuditEvent } from "@/modules/platform/store";

export async function POST(request: NextRequest) {
  let body: { email?: unknown; password?: unknown };
  try {
    body = (await request.json()) as { email?: unknown; password?: unknown };
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  let result: Awaited<ReturnType<typeof loginWithCredentials>>;
  try {
    result = await loginWithCredentials({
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
      {
        error: result.error,
        code: result.code,
        email: result.email,
        ...(result.mfaChallengeToken
          ? { mfaChallengeToken: result.mfaChallengeToken }
          : {}),
      },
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
    "AUTH_LOGIN_SUCCESS",
    result.user.id,
    `Authenticated ${result.user.role} session opened for ${result.user.email}.`,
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
