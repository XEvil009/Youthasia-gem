import { NextRequest, NextResponse } from "next/server";
import { loginWithCredentials } from "@/lib/auth/session-auth";
import { recordAuditEvent } from "@/modules/platform/store";

export async function POST(request: NextRequest) {
  let body: { email?: unknown; password?: unknown };
  try {
    body = (await request.json()) as { email?: unknown; password?: unknown };
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const result = loginWithCredentials(body);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }

  recordAuditEvent(
    result.user.role,
    "AUTH_LOGIN_SUCCESS",
    result.user.id,
    `Authenticated ${result.user.role} session opened for ${result.user.email}.`,
  );

  return NextResponse.json({
    user: result.user,
    token: result.token,
  });
}
