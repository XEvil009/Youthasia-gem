import { NextRequest, NextResponse } from "next/server";
import {
  createJobApplication,
  listApplications,
  updateApplicationStage,
} from "@/modules/platform/store";
import type { ApplicationStage } from "@/modules/platform/types";

const ALLOWED_STAGES: readonly ApplicationStage[] = [
  "Submitted",
  "Recruiter Screening",
  "Shortlisted",
  "Interview Scheduled",
  "Withdrawn",
];

export async function GET() {
  return NextResponse.json({ applications: listApplications() });
}

export async function POST(request: NextRequest) {
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON payload." },
      { status: 400 },
    );
  }

  const result = createJobApplication(body);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }

  return NextResponse.json({ application: result.record }, { status: 201 });
}

export async function PATCH(request: NextRequest) {
  let body: { id?: unknown; stage?: unknown };
  try {
    body = (await request.json()) as { id?: unknown; stage?: unknown };
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON payload." },
      { status: 400 },
    );
  }

  const id = typeof body.id === "string" ? body.id : "";
  const stage = typeof body.stage === "string" ? (body.stage as ApplicationStage) : null;

  if (!id || !stage || !ALLOWED_STAGES.includes(stage)) {
    return NextResponse.json(
      { error: "Valid application id and stage are required." },
      { status: 400 },
    );
  }

  const updated = updateApplicationStage(id, stage);
  if (!updated) {
    return NextResponse.json(
      { error: "Application not found." },
      { status: 404 },
    );
  }

  return NextResponse.json({ application: updated });
}
