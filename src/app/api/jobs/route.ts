import { NextRequest, NextResponse } from "next/server";
import { hasAllowedRole, resolveRequestSession } from "@/lib/auth/session-auth";
import { createJob, listJobs, updateJobStatus } from "@/modules/platform/store";
import type { JobPublicationStatus } from "@/modules/platform/types";

const ALLOWED_JOB_STATUSES: readonly JobPublicationStatus[] = [
  "Published",
  "Pending Review",
  "Paused",
  "Closed",
];

export async function GET(request: NextRequest) {
  const session = await resolveRequestSession(request);
  const allJobs = listJobs();
  if (session && hasAllowedRole(session, ["staff", "admin"])) {
    return NextResponse.json({ jobs: allJobs });
  }
  return NextResponse.json({
    jobs: allJobs.filter((job) => job.status === "Published"),
  });
}

export async function POST(request: NextRequest) {
  const session = await resolveRequestSession(request);
  if (!session) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }
  if (!hasAllowedRole(session, ["staff", "admin"])) {
    return NextResponse.json(
      { error: "Only YCS staff or administrators may publish vacancies." },
      { status: 403 },
    );
  }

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
  const session = await resolveRequestSession(request);
  if (!session) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }
  if (!hasAllowedRole(session, ["staff", "admin"])) {
    return NextResponse.json(
      { error: "Only YCS staff or administrators may update vacancy status." },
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
