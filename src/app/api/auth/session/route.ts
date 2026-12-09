import { NextRequest, NextResponse } from "next/server";
import {
  getAuthSystemStatus,
  resolveRequestSession,
  verifyUserEmailCode,
} from "@/lib/auth/session-auth";
import { recordAuditEvent } from "@/modules/platform/store";

export async function GET(request: NextRequest) {
  const session = await resolveRequestSession(request);
  const systemStatus = getAuthSystemStatus();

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

  let body: { code?: unknown };
  try {
    body = (await request.json()) as { code?: unknown };
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const code = typeof body.code === "string" ? body.code : "";
  if (!code.trim()) {
    return NextResponse.json(
      { error: "6-digit verification code is required." },
      { status: 400 },
    );
  }

  const result = verifyUserEmailCode(session.sub, code);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }

  recordAuditEvent(
    result.user.role,
    "EMAIL_VERIFIED",
    result.user.id,
    `Email address verified for ${result.user.email}.`,
  );

  return NextResponse.json({
    user: result.user,
    token: result.token,
  });
}
