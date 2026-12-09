import { NextRequest, NextResponse } from "next/server";
import {
  createTrainingRegistration,
  listTrainingRegistrations,
  updateTrainingRegistrationStatus,
} from "@/modules/platform/store";
import type { TrainingRegistrationStatus } from "@/modules/platform/types";

const ALLOWED_STATUSES: readonly TrainingRegistrationStatus[] = [
  "Enquiry Logged",
  "Seat Confirmed",
  "Completed",
];

export async function GET() {
  return NextResponse.json({ registrations: listTrainingRegistrations() });
}

export async function POST(request: NextRequest) {
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const result = createTrainingRegistration(body);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }

  return NextResponse.json({ registration: result.record }, { status: 201 });
}

export async function PATCH(request: NextRequest) {
  let body: { id?: unknown; status?: unknown };
  try {
    body = (await request.json()) as { id?: unknown; status?: unknown };
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const id = typeof body.id === "string" ? body.id : "";
  const status =
    typeof body.status === "string"
      ? (body.status as TrainingRegistrationStatus)
      : null;

  if (!id || !status || !ALLOWED_STATUSES.includes(status)) {
    return NextResponse.json(
      { error: "Valid registration id and status are required." },
      { status: 400 },
    );
  }

  const updated = updateTrainingRegistrationStatus(id, status);
  if (!updated) {
    return NextResponse.json(
      { error: "Training registration not found." },
      { status: 404 },
    );
  }

  return NextResponse.json({ registration: updated });
}
