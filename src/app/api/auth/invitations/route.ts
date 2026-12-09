import { NextRequest, NextResponse } from "next/server";
import {
  createStaffInvitation,
  hasAllowedRole,
  listRegisteredAccounts,
  listStaffInvitations,
  resolveRequestSession,
  updateRegisteredAccountStatus,
  type AccountVerificationState,
} from "@/lib/auth/session-auth";
import { recordAuditEvent } from "@/modules/platform/store";

const ALLOWED_ACCOUNT_STATES: readonly AccountVerificationState[] = [
  "active",
  "pending_review",
  "suspended",
];

export async function GET(request: NextRequest) {
  const session = await resolveRequestSession(request);
  if (!session) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }
  if (!hasAllowedRole(session, ["admin"])) {
    return NextResponse.json(
      { error: "Administrator access required for staff invitations and account governance." },
      { status: 403 },
    );
  }

  return NextResponse.json({
    invites: listStaffInvitations(),
    accounts: listRegisteredAccounts(),
  });
}

export async function POST(request: NextRequest) {
  const session = await resolveRequestSession(request);
  if (!session) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }
  if (!hasAllowedRole(session, ["admin"])) {
    return NextResponse.json(
      { error: "Only administrators may issue internal staff invitations." },
      { status: 403 },
    );
  }

  let body: { email?: unknown };
  try {
    body = (await request.json()) as { email?: unknown };
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const result = createStaffInvitation({
    email: body.email,
    invitedByEmail: session.email,
  });
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }

  recordAuditEvent(
    "admin",
    "STAFF_INVITE_CREATED",
    result.invite.id,
    `Issued single-use staff invitation for ${result.invite.email}.`,
  );

  return NextResponse.json(
    {
      invite: result.invite,
      inviteUrlPath: `/login?invite=${encodeURIComponent(result.inviteToken)}`,
      inviteToken: result.inviteToken,
    },
    { status: 201 },
  );
}

export async function PATCH(request: NextRequest) {
  const session = await resolveRequestSession(request);
  if (!session) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }
  if (!hasAllowedRole(session, ["admin"])) {
    return NextResponse.json(
      { error: "Only administrators may update account verification state." },
      { status: 403 },
    );
  }

  let body: { userId?: unknown; accountStatus?: unknown };
  try {
    body = (await request.json()) as { userId?: unknown; accountStatus?: unknown };
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const userId = typeof body.userId === "string" ? body.userId.trim() : "";
  const accountStatus =
    typeof body.accountStatus === "string"
      ? (body.accountStatus as AccountVerificationState)
      : null;

  if (!userId || !accountStatus || !ALLOWED_ACCOUNT_STATES.includes(accountStatus)) {
    return NextResponse.json(
      { error: "Valid userId and accountStatus are required." },
      { status: 400 },
    );
  }

  if (userId === session.sub && accountStatus === "suspended") {
    return NextResponse.json(
      { error: "Administrators cannot suspend their own active session." },
      { status: 400 },
    );
  }

  const updated = updateRegisteredAccountStatus(userId, accountStatus);
  if (!updated) {
    return NextResponse.json({ error: "Registered account not found." }, { status: 404 });
  }

  recordAuditEvent(
    "admin",
    "ACCOUNT_STATUS_UPDATED",
    updated.id,
    `Updated account ${updated.email} (${updated.role}) to ${updated.accountStatus}.`,
  );

  return NextResponse.json({ account: updated });
}
