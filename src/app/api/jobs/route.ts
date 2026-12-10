import { NextRequest, NextResponse } from "next/server";
import {
  hasAllowedRole,
  requireVerifiedSession,
  resolveRequestSession,
} from "@/lib/auth/session-auth";
import {
  hydrateStoreFromPostgres,
  syncAuditLogsToPostgres,
  syncJobToPostgres,
} from "@/lib/database/ycs-repository";
import {
  createJob,
  getLatestAuditLogs,
  listJobs,
  updateJobStatus,
} from "@/modules/platform/store";
import type { JobPublicationStatus } from "@/modules/platform/types";

const ALLOWED_JOB_STATUSES: readonly JobPublicationStatus[] = [
  "Published",
  "Pending Review",
  "Paused",
  "Closed",
];

export async function GET(request: NextRequest) {
  await hydrateStoreFromPostgres();

  const session = await resolveRequestSession(request);
  const allJobs = listJobs();
  if (
    session &&
    session.emailVerified &&
    session.accountStatus === "active" &&
    hasAllowedRole(session, ["staff", "admin"])
  ) {
    return NextResponse.json({ jobs: allJobs });
  }
  return NextResponse.json({
    jobs: allJobs.filter((job) => job.status === "Published"),
  });
}

export async function POST(request: NextRequest) {
  await hydrateStoreFromPostgres();

  const auth = await requireVerifiedSession(request, {
    allowedRoles: ["staff", "admin"],
    roleErrorMessage: "Only YCS staff or administrators may publish vacancies.",
  });
  if (!auth.ok) return auth.response;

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

  await syncJobToPostgres(result.record);
  await syncAuditLogsToPostgres(getLatestAuditLogs(1));

  return NextResponse.json({ job: result.record }, { status: 201 });
}

export async function PATCH(request: NextRequest) {
  await hydrateStoreFromPostgres();

  const auth = await requireVerifiedSession(request, {
    allowedRoles: ["staff", "admin"],
    roleErrorMessage: "Only YCS staff or administrators may update vacancy status.",
  });
  if (!auth.ok) return auth.response;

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

  await syncJobToPostgres(updated);
  await syncAuditLogsToPostgres(getLatestAuditLogs(1));

  return NextResponse.json({ job: updated });
}
