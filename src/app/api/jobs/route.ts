import { NextRequest, NextResponse } from "next/server";
import { createJob, listJobs, updateJobStatus } from "@/modules/platform/store";
import type { JobPublicationStatus } from "@/modules/platform/types";

const ALLOWED_JOB_STATUSES: readonly JobPublicationStatus[] = [
  "Published",
  "Pending Review",
  "Paused",
  "Closed",
];

export async function GET() {
  return NextResponse.json({ jobs: listJobs() });
}

export async function POST(request: NextRequest) {
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const result = createJob(body);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }

  return NextResponse.json({ job: result.record }, { status: 201 });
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
    typeof body.status === "string" ? (body.status as JobPublicationStatus) : null;

  if (!id || !status || !ALLOWED_JOB_STATUSES.includes(status)) {
    return NextResponse.json(
      { error: "Valid job id and publication status are required." },
      { status: 400 },
    );
  }

  const updated = updateJobStatus(id, status);
  if (!updated) {
    return NextResponse.json({ error: "Vacancy not found." }, { status: 404 });
  }

  return NextResponse.json({ job: updated });
}
