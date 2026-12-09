import { NextRequest, NextResponse } from "next/server";
import { hasAllowedRole, resolveRequestSession } from "@/lib/auth/session-auth";
import {
  createSupportTicket,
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
  const session = await resolveRequestSession(request);
  if (!session) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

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
  const session = await resolveRequestSession(request);
  if (!session) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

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

  return NextResponse.json({ ticket: result.record }, { status: 201 });
}

export async function PATCH(request: NextRequest) {
  const session = await resolveRequestSession(request);
  if (!session) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }
  if (!hasAllowedRole(session, ["staff", "admin"])) {
    return NextResponse.json(
      { error: "Only YCS staff or administrators may respond to support tickets." },
      { status: 403 },
    );
  }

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

  return NextResponse.json({ ticket: updated });
}
