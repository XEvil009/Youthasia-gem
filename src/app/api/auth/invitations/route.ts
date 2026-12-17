import { NextRequest, NextResponse } from "next/server";
import {
  createStaffInvitation,
  listRegisteredAccounts,
  listStaffInvitations,
  requireVerifiedSession,
  updateRegisteredAccountStatus,
  type AccountVerificationState,
} from "@/lib/auth/session-auth";
import {
  databaseErrorResponse,
  dbListOrganizations,
  isDatabaseConfigured,
  isDatabasePersistenceError,
  syncAuditLogsToPostgres,
} from "@/lib/database/ycs-repository";
import {
  getLatestAuditLogs,
  listOrganizations,
  recordAuditEvent,
} from "@/modules/platform/store";

const ALLOWED_ACCOUNT_STATES: readonly AccountVerificationState[] = [
  "active",
  "pending_verification",
  "pending_review",
  "suspended",
];

export async function GET(request: NextRequest) {
  try {
    const auth = await requireVerifiedSession(request, {
      allowedRoles: ["admin"],
      roleErrorMessage:
        "Administrator access required for staff invitations and account governance.",
    });
    if (!auth.ok) return auth.response;

    const [invites, accounts, dbOrgs] = await Promise.all([
      listStaffInvitations(),
      listRegisteredAccounts(),
      isDatabaseConfigured().then((ok) => (ok ? dbListOrganizations() : undefined)),
    ]);

    return NextResponse.json({
      invites,
      accounts,
      organizations: dbOrgs ?? listOrganizations(),
    });
  } catch (error) {
    if (isDatabasePersistenceError(error)) {
      return databaseErrorResponse(error);
    }
    throw error;
  }
}

export async function POST(request: NextRequest) {
  try {
    const auth = await requireVerifiedSession(request, {
      allowedRoles: ["admin"],
      roleErrorMessage: "Only administrators may issue internal staff invitations.",
    });
    if (!auth.ok) return auth.response;
    const session = auth.session;

    let body: { email?: unknown };
    try {
      body = (await request.json()) as { email?: unknown };
    } catch {
      return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
    }

    const result = await createStaffInvitation({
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
  try {
    await syncAuditLogsToPostgres(getLatestAuditLogs(1));
  } catch (error) {
    return databaseErrorResponse(error);
  }

  return NextResponse.json(
    {
      invite: result.invite,
      inviteUrlPath: `/login?invite=${encodeURIComponent(result.inviteToken)}`,
      inviteToken: result.inviteToken,
    },
    { status: 201 },
  );
  } catch (error) {
    if (isDatabasePersistenceError(error)) {
      return databaseErrorResponse(error);
    }
    throw error;
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const auth = await requireVerifiedSession(request, {
      allowedRoles: ["admin"],
      roleErrorMessage:
        "Only administrators may update account verification state.",
    });
    if (!auth.ok) return auth.response;
    const session = auth.session;

    let body: { userId?: unknown; accountStatus?: unknown; organizationId?: unknown };
    try {
      body = (await request.json()) as {
        userId?: unknown;
        accountStatus?: unknown;
        organizationId?: unknown;
      };
    } catch {
      return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
    }

    const userId = typeof body.userId === "string" ? body.userId.trim() : "";
    const accountStatus =
      typeof body.accountStatus === "string"
        ? (body.accountStatus as AccountVerificationState)
        : null;
    const organizationId =
      typeof body.organizationId === "string" && body.organizationId.trim()
        ? body.organizationId.trim()
        : undefined;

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

    const updated = await updateRegisteredAccountStatus(
      userId,
      accountStatus,
      organizationId,
    );
    if (!updated) {
      return NextResponse.json(
        { error: "Registered account or target organization not found." },
        { status: 404 },
      );
    }

    recordAuditEvent(
      "admin",
      "ACCOUNT_STATUS_UPDATED",
      updated.id,
      `Updated account ${updated.email} (${updated.role}${updated.organizationId ? `, ${updated.organizationId}` : ""}) to ${updated.accountStatus}.`,
    );
    await syncAuditLogsToPostgres(getLatestAuditLogs(1));

    return NextResponse.json({ account: updated });
  } catch (error) {
    if (isDatabasePersistenceError(error)) {
      return databaseErrorResponse(error);
    }
    throw error;
  }
}
