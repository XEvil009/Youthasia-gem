import { NextRequest, NextResponse } from "next/server";
import { bootstrapFirstAdmin, extractClientIpKey } from "@/lib/auth/session-auth";
import {
  databaseErrorResponse,
  isDatabasePersistenceError,
  syncAuditLogsToPostgres,
} from "@/lib/database/ycs-repository";
import { getLatestAuditLogs, recordAuditEvent } from "@/modules/platform/store";

export async function POST(request: NextRequest) {
  let body: {
    email?: unknown;
    fullName?: unknown;
    password?: unknown;
    bootstrapToken?: unknown;
  };
  try {
    body = (await request.json()) as {
      email?: unknown;
      fullName?: unknown;
      password?: unknown;
      bootstrapToken?: unknown;
    };
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  let result: Awaited<ReturnType<typeof bootstrapFirstAdmin>>;
  try {
    result = await bootstrapFirstAdmin({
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
    "admin",
    "ADMIN_BOOTSTRAP_CLAIMED",
    result.user.id,
    `Initial administrator account claimed for ${result.user.email}.`,
  );
  try {
    await syncAuditLogsToPostgres(getLatestAuditLogs(1));
  } catch (error) {
    return databaseErrorResponse(error);
  }

  return NextResponse.json(
    {
      user: result.user,
      token: result.token,
    },
    { status: 201 },
  );
}
