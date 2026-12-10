import { NextRequest, NextResponse } from "next/server";
import { hasAllowedRole, requireVerifiedSession } from "@/lib/auth/session-auth";
import {
  hydrateStoreFromPostgres,
  syncAuditLogsToPostgres,
  syncNotificationsToPostgres,
  syncOutboxEventsToPostgres,
  syncSupportTicketToPostgres,
} from "@/lib/database/ycs-repository";
import {
  createSupportTicket,
  getLatestAuditLogs,
  getLatestNotifications,
  getLatestOutboxEvents,
  listSupportTickets,
  updateSupportTicket,
} from "@/modules/platform/store";
import type { SupportTicketStatus } from "@/modules/platform/types";

const ALLOWED_STATUSES: readonly SupportTicketStatus[] = [
  "Open",
  "In Progress",
  "Resolved",
];

export async function GET(request: NextRequest) {
  await hydrateStoreFromPostgres();

  const auth = await requireVerifiedSession(request);
  if (!auth.ok) return auth.response;
  const { session } = auth;

  const allTickets = listSupportTickets();
  if (hasAllowedRole(session, ["staff", "admin"])) {
    return NextResponse.json({ tickets: allTickets });
  }

  return NextResponse.json({
    tickets: allTickets.filter(
      (ticket) => ticket.requesterEmail.toLowerCase() === session.email,
    ),
  });
}

export async function POST(request: NextRequest) {
  await hydrateStoreFromPostgres();

  const auth = await requireVerifiedSession(request);
  if (!auth.ok) return auth.response;
  const { session } = auth;

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const derivedRole =
    session.role === "employer"
      ? "Employer"
      : session.role === "staff" || session.role === "admin"
        ? "Staff"
        : "Candidate";

  const result = createSupportTicket({
    ...body,
    requesterEmail: session.email,
    requesterName:
      typeof body.requesterName === "string" && body.requesterName.trim()
        ? body.requesterName
        : session.fullName,
    requesterRole: derivedRole,
  });
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }

  await syncSupportTicketToPostgres(result.record);
  await syncAuditLogsToPostgres(getLatestAuditLogs(1));

  return NextResponse.json({ ticket: result.record }, { status: 201 });
}

export async function PATCH(request: NextRequest) {
  await hydrateStoreFromPostgres();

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

  const updated = updateSupportTicket(id, { status, staffReply });
  if (!updated) {
    return NextResponse.json({ error: "Support ticket not found." }, { status: 404 });
  }

  await syncSupportTicketToPostgres(updated);
  await syncAuditLogsToPostgres(getLatestAuditLogs(1));
  await syncNotificationsToPostgres(getLatestNotifications(2));
  await syncOutboxEventsToPostgres(getLatestOutboxEvents(2));

  return NextResponse.json({ ticket: updated });
}
