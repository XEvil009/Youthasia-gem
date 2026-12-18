import { NextRequest, NextResponse } from "next/server";
import {
  hasAllowedRole,
  requireVerifiedSession,
  type SessionPayload,
} from "@/lib/auth/session-auth";
import {
  dbGetSupportTicketById,
  dbListScopedSupportTickets,
} from "@/lib/database/scoped-queries";
import {
  databaseErrorResponse,
  isDatabaseConfigured,
  syncMutationBundleToPostgres,
} from "@/lib/database/ycs-repository";
import {
  captureWorkspaceSnapshot,
  createSupportTicket,
  getLatestAuditLogs,
  getLatestNotifications,
  getLatestOutboxEvents,
  listSupportTickets,
  restoreWorkspaceSnapshot,
  updateSupportTicket,
} from "@/modules/platform/store";
import type {
  SearchSessionScope,
  SupportTicketStatus,
} from "@/modules/platform/types";

const ALLOWED_STATUSES: readonly SupportTicketStatus[] = [
  "Open",
  "In Progress",
  "Resolved",
];

function toSessionScope(session: SessionPayload): SearchSessionScope {
  return {
    userId: session.sub,
    email: session.email,
    role: session.role,
    accountStatus: session.accountStatus,
    emailVerified: session.emailVerified,
    organizationId: session.organizationId,
    organizationName: session.organizationName,
    ...(session.memberships ? { organizationMemberships: session.memberships } : {}),
  };
}

export async function GET(request: NextRequest) {
  const auth = await requireVerifiedSession(request);
  if (!auth.ok) return auth.response;
  const { session } = auth;

  try {
    const dbRes = await dbListScopedSupportTickets(toSessionScope(session));
    if (dbRes.configured) {
      return NextResponse.json({ tickets: dbRes.tickets });
    }
  } catch (error) {
    return databaseErrorResponse(error);
  }

  const allTickets = listSupportTickets();
  if (hasAllowedRole(session, ["staff", "admin"])) {
    return NextResponse.json({ tickets: allTickets });
  }

  return NextResponse.json({
    tickets: allTickets.filter(
      (ticket) => ticket.requesterEmail.toLowerCase() === session.email.toLowerCase(),
    ),
  });
}

export async function POST(request: NextRequest) {
  const auth = await requireVerifiedSession(request);
  if (!auth.ok) return auth.response;
  const { session } = auth;

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  let dbConfigured = false;
  try {
    dbConfigured = await isDatabaseConfigured();
  } catch (error) {
    return databaseErrorResponse(error);
  }

  const derivedRole =
    session.role === "employer"
      ? "Employer"
      : session.role === "staff" || session.role === "admin"
        ? "Staff"
        : "Candidate";

  const snapshot = captureWorkspaceSnapshot(["supportTickets", "auditLogs"]);
  const result = createSupportTicket({
    ...body,
    requesterEmail: session.email,
    requesterName:
      typeof body.requesterName === "string" && body.requesterName.trim()
        ? body.requesterName
        : session.fullName,
    requesterRole: derivedRole,
    ...(dbConfigured ? { skipStoreInsert: true } : {}),
  });
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }

  try {
    await syncMutationBundleToPostgres({
      supportTicket: result.record,
      auditLogs: getLatestAuditLogs(1),
    });
  } catch (error) {
    restoreWorkspaceSnapshot(snapshot);
    return databaseErrorResponse(error);
  }

  return NextResponse.json({ ticket: result.record }, { status: 201 });
}

export async function PATCH(request: NextRequest) {
  const auth = await requireVerifiedSession(request, {
    allowedRoles: ["staff", "admin"],
    roleErrorMessage:
      "Only YCS staff or administrators may respond to support tickets.",
  });
  if (!auth.ok) return auth.response;

  let body: { id?: unknown; status?: unknown; staffReply?: unknown };
  try {
    body = (await request.json()) as {
      id?: unknown;
      status?: unknown;
      staffReply?: unknown;
    };
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const id = typeof body.id === "string" ? body.id : "";
  const status =
    typeof body.status === "string" ? (body.status as SupportTicketStatus) : undefined;
  const staffReply =
    typeof body.staffReply === "string" ? body.staffReply : undefined;

  if (!id || (status && !ALLOWED_STATUSES.includes(status))) {
    return NextResponse.json(
      { error: "Valid ticket id and status are required." },
      { status: 400 },
    );
  }

  let targetOverride:
    | Awaited<ReturnType<typeof dbGetSupportTicketById>>["ticket"]
    | undefined;
  try {
    if (await isDatabaseConfigured()) {
      targetOverride = (await dbGetSupportTicketById(id)).ticket;
    }
  } catch (error) {
    return databaseErrorResponse(error);
  }

  const snapshot = captureWorkspaceSnapshot([
    "supportTickets",
    "auditLogs",
    "notifications",
    "outboxEvents",
  ]);
  const updated = updateSupportTicket(id, { status, staffReply }, targetOverride);
  if (!updated) {
    return NextResponse.json({ error: "Support ticket not found." }, { status: 404 });
  }

  try {
    await syncMutationBundleToPostgres({
      supportTicket: updated,
      auditLogs: getLatestAuditLogs(1),
      notifications: getLatestNotifications(2),
      outboxEvents: getLatestOutboxEvents(2),
    });
  } catch (error) {
    restoreWorkspaceSnapshot(snapshot);
    return databaseErrorResponse(error);
  }

  return NextResponse.json({ ticket: updated });
}
