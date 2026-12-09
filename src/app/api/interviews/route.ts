import { NextRequest, NextResponse } from "next/server";
import {
  createInterview,
  listInterviews,
  updateInterview,
} from "@/modules/platform/store";
import type { InterviewStatus } from "@/modules/platform/types";

const ALLOWED_STATUSES: readonly InterviewStatus[] = [
  "Scheduled",
  "Completed",
  "Rescheduled",
  "Cancelled",
];

export async function GET() {
  return NextResponse.json({ interviews: listInterviews() });
}

export async function POST(request: NextRequest) {
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const result = createInterview(body);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }

  return NextResponse.json({ interview: result.record }, { status: 201 });
}

export async function PATCH(request: NextRequest) {
  let body: { id?: unknown; status?: unknown; outcomeNotes?: unknown };
  try {
    body = (await request.json()) as {
      id?: unknown;
      status?: unknown;
      outcomeNotes?: unknown;
    };
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const id = typeof body.id === "string" ? body.id : "";
  const status =
    typeof body.status === "string" ? (body.status as InterviewStatus) : undefined;
  const outcomeNotes =
    typeof body.outcomeNotes === "string" ? body.outcomeNotes : undefined;

  if (!id || (status && !ALLOWED_STATUSES.includes(status))) {
    return NextResponse.json(
      { error: "Valid interview id and status are required." },
      { status: 400 },
    );
  }

  const updated = updateInterview(id, { status, outcomeNotes });
  if (!updated) {
    return NextResponse.json({ error: "Interview not found." }, { status: 404 });
  }

  return NextResponse.json({ interview: updated });
}
