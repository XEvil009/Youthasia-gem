import { NextRequest, NextResponse } from "next/server";
import { hasAllowedRole, requireVerifiedSession } from "@/lib/auth/session-auth";
import {
  hydrateStoreFromPostgres,
  syncApplicationToPostgres,
  syncAuditLogsToPostgres,
  syncInterviewToPostgres,
  syncNotificationsToPostgres,
  syncOutboxEventsToPostgres,
} from "@/lib/database/ycs-repository";
import {
  dispatchTransactionalEmail,
  resolveEmailLocale,
} from "@/lib/notifications/resend-mailer";
import {
  createInterview,
  doesCandidateOwnApplication,
  getApplicationById,
  getLatestAuditLogs,
  getLatestNotifications,
  getLatestOutboxEvents,
  listApplications,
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

export async function GET(request: NextRequest) {
  await hydrateStoreFromPostgres();

  const auth = await requireVerifiedSession(request);
  if (!auth.ok) return auth.response;
  const { session } = auth;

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

  if (session.role === "employer") {
    if (session.accountStatus !== "active" || !session.organizationName) {
      return NextResponse.json({ interviews: [] });
    }
    const org = session.organizationName.toLowerCase();
    return NextResponse.json({
      interviews: allInterviews.filter(
        (item) => item.employerDisplay.toLowerCase() === org,
      ),
    });
  }

  return NextResponse.json({ error: "Forbidden." }, { status: 403 });
}

export async function POST(request: NextRequest) {
  await hydrateStoreFromPostgres();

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

  const result = createInterview(body);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }

  await syncInterviewToPostgres(result.record);
  const linkedApp = getApplicationById(result.record.applicationId);
  if (linkedApp) {
    await syncApplicationToPostgres(linkedApp);
  }
  await syncAuditLogsToPostgres(getLatestAuditLogs(1));
  await syncNotificationsToPostgres(getLatestNotifications(2));
  await syncOutboxEventsToPostgres(getLatestOutboxEvents(2));

  if (linkedApp?.candidateEmail) {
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
  }

  return NextResponse.json({ interview: result.record }, { status: 201 });
}

export async function PATCH(request: NextRequest) {
  await hydrateStoreFromPostgres();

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

  const updated = updateInterview(id, { status, outcomeNotes });
  if (!updated) {
    return NextResponse.json({ error: "Interview not found." }, { status: 404 });
  }

  await syncInterviewToPostgres(updated);
  await syncAuditLogsToPostgres(getLatestAuditLogs(1));

  return NextResponse.json({ interview: updated });
}
