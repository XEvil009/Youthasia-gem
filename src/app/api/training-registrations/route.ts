import { NextRequest, NextResponse } from "next/server";
import { hasAllowedRole, resolveRequestSession } from "@/lib/auth/session-auth";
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

export async function GET(request: NextRequest) {
  const session = await resolveRequestSession(request);
  if (!session) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const allRegs = listTrainingRegistrations();
  if (hasAllowedRole(session, ["staff", "admin"])) {
    return NextResponse.json({ registrations: allRegs });
  }

  if (session.role === "candidate") {
    return NextResponse.json({
      registrations: allRegs.filter(
        (reg) => reg.learnerEmail.toLowerCase() === session.email,
      ),
    });
  }

  return NextResponse.json({ error: "Forbidden." }, { status: 403 });
}

export async function POST(request: NextRequest) {
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const session = await resolveRequestSession(request);
  const payload =
    session && session.role === "candidate"
      ? { ...body, learnerEmail: session.email }
      : body;

  const result = createTrainingRegistration(payload);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }

  return NextResponse.json({ registration: result.record }, { status: 201 });
}

export async function PATCH(request: NextRequest) {
  const session = await resolveRequestSession(request);
  if (!session) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }
  if (!hasAllowedRole(session, ["staff", "admin"])) {
    return NextResponse.json(
      { error: "Only YCS staff or administrators may update cohort registrations." },
      { status: 403 },
    );
  }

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
