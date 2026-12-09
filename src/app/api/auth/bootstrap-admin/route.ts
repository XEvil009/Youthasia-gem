import { NextRequest, NextResponse } from "next/server";
import { bootstrapFirstAdmin } from "@/lib/auth/session-auth";
import { recordAuditEvent } from "@/modules/platform/store";

export async function POST(request: NextRequest) {
  let body: { email?: unknown; fullName?: unknown; password?: unknown };
  try {
    body = (await request.json()) as {
      email?: unknown;
      fullName?: unknown;
      password?: unknown;
    };
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const result = bootstrapFirstAdmin(body);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }

  recordAuditEvent(
    "admin",
    "ADMIN_BOOTSTRAP_CLAIMED",
    result.user.id,
    `Initial administrator account claimed for ${result.user.email}.`,
  );

  return NextResponse.json(
    {
      user: result.user,
      token: result.token,
    },
    { status: 201 },
  );
}
