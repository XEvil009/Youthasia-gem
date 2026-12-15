import { NextRequest, NextResponse } from "next/server";
import {
  hasAllowedRole,
  isEmailRegistered,
  requireVerifiedSession,
  resolveRequestSession,
} from "@/lib/auth/session-auth";
import {
  hydrateStoreFromPostgres,
  syncApplicationToPostgres,
  syncAuditLogsToPostgres,
  syncNotificationsToPostgres,
  syncOutboxEventsToPostgres,
} from "@/lib/database/ycs-repository";
import {
  dispatchTransactionalEmail,
  resolveEmailLocale,
} from "@/lib/notifications/resend-mailer";
import {
  createJobApplication,
  doesCandidateOwnApplication,
  getLatestAuditLogs,
  getLatestNotifications,
  getLatestOutboxEvents,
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

export async function GET(request: NextRequest) {
  await hydrateStoreFromPostgres();

  const auth = await requireVerifiedSession(request);
  if (!auth.ok) return auth.response;
  const { session } = auth;

  const allApplications = listApplications();
  if (hasAllowedRole(session, ["staff", "admin"])) {
    return NextResponse.json({ applications: allApplications });
  }

  if (session.role === "candidate") {
    return NextResponse.json({
      applications: allApplications.filter((app) =>
        doesCandidateOwnApplication(app, { userId: session.sub, email: session.email }),
      ),
    });
  }

  if (session.role === "employer") {
    if (session.accountStatus !== "active" || !session.organizationName) {
      return NextResponse.json({ applications: [] });
    }
    const org = session.organizationName.toLowerCase();
    return NextResponse.json({
      applications: allApplications.filter(
        (app) =>
          (app.stage === "Shortlisted" || app.stage === "Interview Scheduled") &&
          app.employerDisplay.toLowerCase() === org,
      ),
    });
  }

  return NextResponse.json({ error: "Forbidden." }, { status: 403 });
}

export async function POST(request: NextRequest) {
  await hydrateStoreFromPostgres();

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON payload." },
      { status: 400 },
    );
  }

  const session = await resolveRequestSession(request);
  if (session) {
    if (
      session.accountStatus === "suspended" ||
      !session.emailVerified ||
      session.accountStatus === "pending_verification"
    ) {
      return NextResponse.json(
        {
          error:
            "Verify your email address before applying from a signed-in account.",
          code: "EMAIL_VERIFICATION_REQUIRED",
        },
        { status: 403 },
      );
    }
  } else {
    const rawEmail =
      typeof body.candidateEmail === "string"
        ? body.candidateEmail.trim().toLowerCase()
        : "";
    if (rawEmail && (await isEmailRegistered(rawEmail))) {
      return NextResponse.json(
        {
          error:
            "An account already exists for this email address. Please sign in and verify your email to apply.",
        },
        { status: 409 },
      );
    }
  }

  const payload =
    session && session.role === "candidate"
      ? {
          ...body,
          candidateEmail: session.email,
          candidateUserId: session.sub,
        }
      : body;

  const result = createJobApplication(payload);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }

  await syncApplicationToPostgres(result.record);
  await syncAuditLogsToPostgres(getLatestAuditLogs(1));
  await syncNotificationsToPostgres(getLatestNotifications(2));
  await syncOutboxEventsToPostgres(getLatestOutboxEvents(2));

  await dispatchTransactionalEmail({
    recipientEmail: result.record.candidateEmail,
    eventType: "APPLICATION_SUBMITTED",
    category: "RECRUITMENT",
    targetRef: result.record.referenceCode,
    recipientScope: result.record.candidateEmail,
    outboxSummary: `Sent application confirmation for ${result.record.referenceCode}.`,
    locale: resolveEmailLocale(body.locale, request.headers.get("accept-language")),
    template: {
      kind: "application_submitted",
      recipientName: result.record.candidateName,
      referenceCode: result.record.referenceCode,
      jobTitle: result.record.jobTitle,
      employerDisplay: result.record.employerDisplay,
    },
    updateExistingOutboxByTargetRef: true,
  });

  return NextResponse.json({ application: result.record }, { status: 201 });
}

export async function PATCH(request: NextRequest) {
  await hydrateStoreFromPostgres();

  const auth = await requireVerifiedSession(request);
  if (!auth.ok) return auth.response;
  const { session } = auth;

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

  const existing = listApplications().find((item) => item.id === id);
  if (!existing) {
    return NextResponse.json(
      { error: "Application not found." },
      { status: 404 },
    );
  }

  const locale = resolveEmailLocale(
    (body as { locale?: unknown }).locale,
    request.headers.get("accept-language"),
  );

  if (hasAllowedRole(session, ["staff", "admin"])) {
    const updated = updateApplicationStage(id, stage);
    if (updated) {
      await syncApplicationToPostgres(updated);
      await syncAuditLogsToPostgres(getLatestAuditLogs(1));
      await syncNotificationsToPostgres(getLatestNotifications(2));
      await syncOutboxEventsToPostgres(getLatestOutboxEvents(2));

      await dispatchTransactionalEmail({
        recipientEmail: updated.candidateEmail,
        eventType: "APPLICATION_STAGE_UPDATED",
        category: "RECRUITMENT",
        targetRef: updated.referenceCode,
        recipientScope: updated.candidateEmail,
        outboxSummary: `Updated stage ${updated.stage} notice for ${updated.referenceCode}.`,
        locale,
        respectPreference: true,
        template: {
          kind: "application_stage",
          recipientName: updated.candidateName,
          referenceCode: updated.referenceCode,
          jobTitle: updated.jobTitle,
          stage: updated.stage,
          employerDisplay: updated.employerDisplay,
        },
        updateExistingOutboxByTargetRef: true,
      });
    }
    return NextResponse.json({ application: updated });
  }

  if (session.role === "candidate") {
    if (
      !doesCandidateOwnApplication(existing, {
        userId: session.sub,
        email: session.email,
      })
    ) {
      return NextResponse.json(
        { error: "You may only modify your own job applications." },
        { status: 403 },
      );
    }
    if (stage !== "Withdrawn") {
      return NextResponse.json(
        { error: "Candidates may only withdraw their own applications." },
        { status: 403 },
      );
    }
    const updated = updateApplicationStage(id, "Withdrawn");
    if (updated) {
      await syncApplicationToPostgres(updated);
      await syncAuditLogsToPostgres(getLatestAuditLogs(1));
      await syncNotificationsToPostgres(getLatestNotifications(2));
      await syncOutboxEventsToPostgres(getLatestOutboxEvents(2));

      await dispatchTransactionalEmail({
        recipientEmail: updated.candidateEmail,
        eventType: "APPLICATION_STAGE_UPDATED",
        category: "RECRUITMENT",
        targetRef: updated.referenceCode,
        recipientScope: updated.candidateEmail,
        outboxSummary: `Sent withdrawal confirmation for ${updated.referenceCode}.`,
        locale,
        template: {
          kind: "application_stage",
          recipientName: updated.candidateName,
          referenceCode: updated.referenceCode,
          jobTitle: updated.jobTitle,
          stage: updated.stage,
          employerDisplay: updated.employerDisplay,
        },
        updateExistingOutboxByTargetRef: true,
      });
    }
    return NextResponse.json({ application: updated });
  }

  return NextResponse.json(
    { error: "Insufficient permissions to update application stage." },
    { status: 403 },
  );
}
