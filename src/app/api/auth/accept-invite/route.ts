import { NextRequest, NextResponse } from "next/server";
import { acceptStaffInvitation, extractClientIpKey } from "@/lib/auth/session-auth";
import { syncAuditLogsToPostgres } from "@/lib/database/ycs-repository";
import { getLatestAuditLogs, recordAuditEvent } from "@/modules/platform/store";

export async function POST(request: NextRequest) {
  let body: { token?: unknown; fullName?: unknown; password?: unknown };
  try {
    body = (await request.json()) as {
      token?: unknown;
      fullName?: unknown;
      password?: unknown;
    };
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const result = await acceptStaffInvitation({
    ...body,
    clientIpKey: extractClientIpKey(request),
  });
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
    "staff",
    "STAFF_INVITE_ACCEPTED",
    result.user.id,
    `Staff coordinator onboarding completed for ${result.user.email}.`,
  );
  await syncAuditLogsToPostgres(getLatestAuditLogs(1));

  return NextResponse.json(
    {
      user: result.user,
      token: result.token,
    },
    { status: 201 },
  );
}
