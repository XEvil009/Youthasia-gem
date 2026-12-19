import { NextRequest, NextResponse } from "next/server";
import {
  hasAllowedRole,
  requireVerifiedSession,
  resolveRequestSession,
} from "@/lib/auth/session-auth";
import {
  dbFindOrganizationById,
  dbGetJobById,
  dbGetRequirementById,
  dbListJobs,
} from "@/lib/database/scoped-queries";
import { notifyJobAlertSubscribersForJob } from "@/lib/database/job-alerts";
import {
  databaseErrorResponse,
  isDatabaseConfigured,
  syncMutationBundleToPostgres,
} from "@/lib/database/ycs-repository";
import {
  captureWorkspaceSnapshot,
  createJob,
  getLatestAuditLogs,
  listJobs,
  restoreWorkspaceSnapshot,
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
  const session = await resolveRequestSession(request);
  const canViewAll = Boolean(
    session &&
      session.emailVerified &&
      session.accountStatus === "active" &&
      hasAllowedRole(session, ["staff", "admin"]),
  );

  try {
    const dbRes = await dbListJobs({ includeUnpublished: canViewAll });
    if (dbRes.configured) {
      return NextResponse.json({ jobs: dbRes.jobs });
    }
  } catch (error) {
    return databaseErrorResponse(error);
  }

  const allJobs = listJobs();
  if (canViewAll) {
    return NextResponse.json({ jobs: allJobs });
  }
  return NextResponse.json({
    jobs: allJobs.filter((job) => job.status === "Published"),
  });
}

export async function POST(request: NextRequest) {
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

  const reqId =
    typeof body.sourceRequirementId === "string" && body.sourceRequirementId.trim()
      ? body.sourceRequirementId.trim()
      : "";
  const orgIdInput =
    typeof body.organizationId === "string" && body.organizationId.trim()
      ? body.organizationId.trim()
      : "";

  let dbConfigured = false;
  let sourceRequirementOverride:
    | Awaited<ReturnType<typeof dbGetRequirementById>>["requirement"]
    | undefined;
  let organizationOverride:
    | Awaited<ReturnType<typeof dbFindOrganizationById>>["organization"]
    | undefined;
  let existingSlugsOverride: string[] | undefined;

  try {
    dbConfigured = await isDatabaseConfigured();
    if (dbConfigured) {
      const [jobsRes, reqRes] = await Promise.all([
        dbListJobs({ includeUnpublished: true }),
        reqId ? dbGetRequirementById(reqId) : Promise.resolve({ configured: true, requirement: null }),
      ]);
      existingSlugsOverride = jobsRes.jobs.map((j) => j.slug);
      sourceRequirementOverride = reqRes.requirement;
      const targetOrgId = orgIdInput || sourceRequirementOverride?.organizationId || "";
      if (targetOrgId) {
        organizationOverride = (await dbFindOrganizationById(targetOrgId)).organization;
      }
    }
  } catch (error) {
    return databaseErrorResponse(error);
  }

  const snapshot = captureWorkspaceSnapshot(["jobs", "requirements", "auditLogs"]);
  const result = createJob({
    ...body,
    ...(dbConfigured
      ? {
          sourceRequirementOverride: sourceRequirementOverride ?? null,
          organizationOverride: organizationOverride ?? null,
          existingSlugsOverride,
          skipStoreInsert: true,
        }
      : {}),
  });
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }

  try {
    await syncMutationBundleToPostgres({
      job: result.record,
      requirement: result.updatedRequirement ?? null,
      auditLogs: getLatestAuditLogs(1),
    });
  } catch (error) {
    restoreWorkspaceSnapshot(snapshot);
    return databaseErrorResponse(error);
  }

  if (result.record.status === "Published") {
    try {
      await notifyJobAlertSubscribersForJob(result.record, request.nextUrl.origin);
    } catch {
      // Alert notifications are best-effort after vacancy commit
    }
  }

  return NextResponse.json({ job: result.record }, { status: 201 });
}

export async function PATCH(request: NextRequest) {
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

  let targetOverride: Awaited<ReturnType<typeof dbGetJobById>>["job"] | undefined;
  try {
    if (await isDatabaseConfigured()) {
      targetOverride = (await dbGetJobById(id)).job;
    }
  } catch (error) {
    return databaseErrorResponse(error);
  }

  const previousStatus =
    targetOverride !== undefined
      ? targetOverride?.status
      : listJobs().find((j) => j.id === id)?.status;
  const snapshot = captureWorkspaceSnapshot(["jobs", "auditLogs"]);
  const updated = updateJobStatus(id, status, targetOverride);
  if (!updated) {
    return NextResponse.json({ error: "Vacancy not found." }, { status: 404 });
  }

  try {
    await syncMutationBundleToPostgres({
      job: updated,
      auditLogs: getLatestAuditLogs(1),
    });
  } catch (error) {
    restoreWorkspaceSnapshot(snapshot);
    return databaseErrorResponse(error);
  }

  if (previousStatus !== "Published" && updated.status === "Published") {
    try {
      await notifyJobAlertSubscribersForJob(updated, request.nextUrl.origin);
    } catch {
      // Alert notifications are best-effort after vacancy commit
    }
  }

  return NextResponse.json({ job: updated });
}
