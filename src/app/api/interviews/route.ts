import { NextRequest, NextResponse } from "next/server";
import {
  hasAllowedRole,
  requireVerifiedSession,
  type SessionPayload,
} from "@/lib/auth/session-auth";
import {
  dbGetApplicationById,
  dbGetInterviewById,
  dbListScopedInterviews,
} from "@/lib/database/scoped-queries";
import {
  databaseErrorResponse,
  isDatabaseConfigured,
  isDatabasePersistenceError,
  syncMutationBundleToPostgres,
} from "@/lib/database/ycs-repository";
import {
  dispatchTransactionalEmail,
  resolveEmailLocale,
} from "@/lib/notifications/resend-mailer";
import {
  captureWorkspaceSnapshot,
  createInterview,
  doesCandidateOwnApplication,
  getLatestAuditLogs,
  getLatestNotifications,
  getLatestOutboxEvents,
  hasEmployerOrganizationAccess,
  listApplications,
  listInterviews,
  restoreWorkspaceSnapshot,
  updateInterview,
} from "@/modules/platform/store";
import type { InterviewStatus, SearchSessionScope } from "@/modules/platform/types";

function toSessionScope(session: SessionPayload): SearchSessionScope {
  return {
    userId: session.sub,
    email: session.email,
    role: session.role,
    accountStatus: session.accountStatus,
    emailVerified: session.emailVerified,
    organizationId: session.organizationId,
    organizationName: session.organizationName,
    ...(session.memberships ? { organizationMemberships: session.memberships } : {}),
  };
}

const ALLOWED_STATUSES: readonly InterviewStatus[] = [
  "Scheduled",
  "Completed",
  "Rescheduled",
  "Cancelled",
];

export async function GET(request: NextRequest) {
  const auth = await requireVerifiedSession(request);
  if (!auth.ok) return auth.response;
  const { session } = auth;

  if (!hasAllowedRole(session, ["staff", "admin", "candidate", "employer"])) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }

  const scope = toSessionScope(session);

  try {
    const dbRes = await dbListScopedInterviews(scope);
    if (dbRes.configured) {
      return NextResponse.json({ interviews: dbRes.interviews });
    }
  } catch (error) {
    return databaseErrorResponse(error);
  }

  const allInterviews = listInterviews();
  if (hasAllowedRole(session, ["staff", "admin"])) {
    return NextResponse.json({ interviews: allInterviews });
  }

  if (session.role === "candidate") {
    const ownedAppIds = new Set(
      listApplications()
        .filter((app) =>
          doesCandidateOwnApplication(app, { userId: session.sub, email: session.email }),
        )
        .map((app) => app.id),
    );
    return NextResponse.json({
      interviews: allInterviews.filter((item) => ownedAppIds.has(item.applicationId)),
    });
  }

  return NextResponse.json({
    interviews: allInterviews.filter((item) =>
      hasEmployerOrganizationAccess(scope, item.organizationId),
    ),
  });
}

export async function POST(request: NextRequest) {
  const auth = await requireVerifiedSession(request, {
    allowedRoles: ["staff", "admin"],
    roleErrorMessage: "Only YCS staff or administrators may schedule interviews.",
  });
  if (!auth.ok) return auth.response;

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  let dbConfigured = false;
  let applicationOverride:
    | Awaited<ReturnType<typeof dbGetApplicationById>>["application"]
    | undefined;

  try {
    dbConfigured = await isDatabaseConfigured();
    if (dbConfigured) {
      const appId =
        typeof body.applicationId === "string" ? body.applicationId.trim() : "";
      applicationOverride = appId
        ? (await dbGetApplicationById(appId)).application
        : null;
    }
  } catch (error) {
    return databaseErrorResponse(error);
  }

  const snapshot = captureWorkspaceSnapshot([
    "interviews",
    "applications",
    "auditLogs",
    "notifications",
    "outboxEvents",
  ]);
  const result = createInterview({
    ...body,
    ...(dbConfigured
      ? { applicationOverride: applicationOverride ?? null, skipStoreInsert: true }
      : {}),
  });
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }

  const linkedApp = result.updatedApplication;

  try {
    await syncMutationBundleToPostgres({
      interview: result.record,
      application: linkedApp,
      auditLogs: getLatestAuditLogs(1),
      notifications: getLatestNotifications(2),
      outboxEvents: getLatestOutboxEvents(2),
    });
  } catch (error) {
    restoreWorkspaceSnapshot(snapshot);
    return databaseErrorResponse(error);
  }

  if (linkedApp?.candidateEmail) {
    try {
      await dispatchTransactionalEmail({
        recipientEmail: linkedApp.candidateEmail,
        eventType: "INTERVIEW_SCHEDULED",
        category: "RECRUITMENT",
        targetRef: result.record.referenceCode,
        recipientScope: linkedApp.candidateEmail,
        outboxSummary: `Sent interview invite notice for ${result.record.referenceCode}.`,
        locale: resolveEmailLocale(body.locale, request.headers.get("accept-language")),
        respectPreference: true,
        template: {
          kind: "interview_scheduled",
          recipientName: result.record.candidateName,
          referenceCode: result.record.referenceCode,
          jobTitle: result.record.jobTitle,
          scheduledAt: result.record.scheduledAt,
          mode: result.record.mode,
        },
        updateExistingOutboxByTargetRef: true,
      });
    } catch (err) {
      if (!isDatabasePersistenceError(err)) {
        // Best-effort outbox email update after interview scheduling commit
      }
    }
  }

  return NextResponse.json({ interview: result.record }, { status: 201 });
}

export async function PATCH(request: NextRequest) {
  const auth = await requireVerifiedSession(request, {
    allowedRoles: ["staff", "admin"],
    roleErrorMessage:
      "Only YCS staff or administrators may update interview status.",
  });
  if (!auth.ok) return auth.response;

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

  let targetOverride:
    | Awaited<ReturnType<typeof dbGetInterviewById>>["interview"]
    | undefined;
  try {
    if (await isDatabaseConfigured()) {
      targetOverride = (await dbGetInterviewById(id)).interview;
    }
  } catch (error) {
    return databaseErrorResponse(error);
  }

  const snapshot = captureWorkspaceSnapshot(["interviews", "auditLogs"]);
  const updated = updateInterview(id, { status, outcomeNotes }, targetOverride);
  if (!updated) {
    return NextResponse.json({ error: "Interview not found." }, { status: 404 });
  }

  try {
    await syncMutationBundleToPostgres({
      interview: updated,
      auditLogs: getLatestAuditLogs(1),
    });
  } catch (error) {
    restoreWorkspaceSnapshot(snapshot);
    return databaseErrorResponse(error);
  }

  return NextResponse.json({ interview: updated });
}
