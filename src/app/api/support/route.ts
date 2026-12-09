import { NextRequest, NextResponse } from "next/server";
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

export async function GET() {
  return NextResponse.json({ tickets: listSupportTickets() });
}

export async function POST(request: NextRequest) {
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const result = createSupportTicket(body);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }

  return NextResponse.json({ ticket: result.record }, { status: 201 });
}

export async function PATCH(request: NextRequest) {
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
