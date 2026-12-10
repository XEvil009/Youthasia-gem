import { NextRequest, NextResponse } from "next/server";
import { registerPublicAccount } from "@/lib/auth/session-auth";
import { dispatchTransactionalEmail } from "@/lib/notifications/resend-mailer";
import { recordAuditEvent } from "@/modules/platform/store";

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

  const result = registerPublicAccount(body);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }

  recordAuditEvent(
    result.user.role,
    "ACCOUNT_REGISTERED",
    result.user.id,
    `Registered ${result.user.role} account for ${result.user.email} (${result.user.accountStatus}).`,
  );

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
      verificationCode: result.verificationCodePreview,
    },
  });

  return NextResponse.json(
    {
      user: result.user,
      token: result.token,
      verificationCodePreview: result.verificationCodePreview,
    },
    { status: 201 },
  );
}
