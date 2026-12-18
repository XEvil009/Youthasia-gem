import { NextRequest, NextResponse } from "next/server";
import {
  hasAllowedRole,
  isEmailRegistered,
  requireVerifiedSession,
  resolveRequestSession,
  type SessionPayload,
} from "@/lib/auth/session-auth";
import {
  dbFindDuplicateApplication,
  dbGetApplicationById,
  dbGetJobById,
  dbListScopedApplications,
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
import { guardPublicFormSubmission } from "@/lib/security/public-form-guard";
import {
  captureWorkspaceSnapshot,
  createJobApplication,
  doesCandidateOwnApplication,
  getLatestAuditLogs,
  getLatestNotifications,
  getLatestOutboxEvents,
  hasEmployerOrganizationAccess,
  listApplications,
  restoreWorkspaceSnapshot,
  updateApplicationStage,
} from "@/modules/platform/store";
import type { ApplicationStage, SearchSessionScope } from "@/modules/platform/types";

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

const ALLOWED_STAGES: readonly ApplicationStage[] = [
  "Submitted",
  "Recruiter Screening",
  "Shortlisted",
  "Interview Scheduled",
  "Withdrawn",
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
    const dbRes = await dbListScopedApplications(scope);
    if (dbRes.configured) {
      return NextResponse.json({ applications: dbRes.applications });
    }
  } catch (error) {
    return databaseErrorResponse(error);
  }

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

  return NextResponse.json({
    applications: allApplications.filter(
      (app) =>
        (app.stage === "Shortlisted" || app.stage === "Interview Scheduled") &&
        hasEmployerOrganizationAccess(scope, app.organizationId),
    ),
  });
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

  const session = await resolveRequestSession(request);
  const sessionVerified = Boolean(
    session &&
      session.accountStatus !== "suspended" &&
      session.emailVerified &&
      session.accountStatus !== "pending_verification",
  );

  if (session && !sessionVerified) {
    return NextResponse.json(
      {
        error:
          "Verify your email address before applying from a signed-in account.",
        code: "EMAIL_VERIFICATION_REQUIRED",
      },
      { status: 403 },
    );
  }

  const rawEmail =
    session && session.role === "candidate"
      ? session.email
      : typeof body.candidateEmail === "string"
        ? body.candidateEmail.trim().toLowerCase()
        : "";

  let guard: Awaited<ReturnType<typeof guardPublicFormSubmission>>;
  try {
    guard = await guardPublicFormSubmission({
      request,
      formKey: "application",
      body,
      submitterEmail: rawEmail || undefined,
      sessionVerified,
    });
  } catch (error) {
    if (isDatabasePersistenceError(error)) {
      return databaseErrorResponse(error);
    }
    throw error;
  }
  if (!guard.ok) {
    return NextResponse.json(
      { error: guard.error },
      {
        status: guard.status,
        headers: guard.retryAfterSeconds
          ? { "Retry-After": String(guard.retryAfterSeconds) }
          : undefined,
      },
    );
  }

  if (!session && rawEmail && (await isEmailRegistered(rawEmail))) {
    return NextResponse.json(
      {
        error:
          "An account already exists for this email address. Please sign in and verify your email to apply.",
      },
      { status: 409 },
    );
  }

  let dbConfigured = false;
  let jobOverride: Awaited<ReturnType<typeof dbGetJobById>>["job"] | undefined;
  let duplicateOverride:
    | Awaited<ReturnType<typeof dbFindDuplicateApplication>>["duplicate"]
    | undefined;

  try {
    dbConfigured = await isDatabaseConfigured();
    if (dbConfigured) {
      const jobId = typeof body.jobId === "string" ? body.jobId.trim() : "";
      const [jobRes, dupRes] = await Promise.all([
        jobId ? dbGetJobById(jobId) : Promise.resolve({ configured: true, job: null }),
        jobId && rawEmail
          ? dbFindDuplicateApplication(jobId, rawEmail)
          : Promise.resolve({ configured: true, duplicate: null }),
      ]);
      jobOverride = jobRes.job;
      duplicateOverride = dupRes.duplicate;
    }
  } catch (error) {
    return databaseErrorResponse(error);
  }

  const payload =
    session && session.role === "candidate"
      ? {
          ...body,
          candidateEmail: session.email,
          candidateUserId: session.sub,
        }
      : body;

  const snapshot = captureWorkspaceSnapshot([
    "applications",
    "auditLogs",
    "notifications",
    "outboxEvents",
  ]);
  const result = createJobApplication({
    ...payload,
    ...(dbConfigured
      ? {
          jobOverride: jobOverride ?? null,
          duplicateOverride: duplicateOverride ?? null,
          skipStoreInsert: true,
        }
      : {}),
  });
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }

  try {
    await syncMutationBundleToPostgres({
      application: result.record,
      auditLogs: getLatestAuditLogs(1),
      notifications: getLatestNotifications(2),
      outboxEvents: getLatestOutboxEvents(2),
    });
  } catch (error) {
    restoreWorkspaceSnapshot(snapshot);
    return databaseErrorResponse(error);
  }

  try {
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
  } catch (err) {
    if (!isDatabasePersistenceError(err)) {
      // Email outbox tracking failure does not undo committed application
    }
  }

  return NextResponse.json({ application: result.record }, { status: 201 });
}

export async function PATCH(request: NextRequest) {
  const auth = await requireVerifiedSession(request);
  if (!auth.ok) return auth.response;
  const { session } = auth;

  let body: { id?: unknown; stage?: unknown; locale?: unknown };
  try {
    body = (await request.json()) as { id?: unknown; stage?: unknown; locale?: unknown };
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

  let dbConfigured = false;
  let existing: Awaited<ReturnType<typeof dbGetApplicationById>>["application"] = null;
  try {
    dbConfigured = await isDatabaseConfigured();
    if (dbConfigured) {
      existing = (await dbGetApplicationById(id)).application;
    } else {
      existing = listApplications().find((item) => item.id === id) ?? null;
    }
  } catch (error) {
    return databaseErrorResponse(error);
  }

  if (!existing) {
    return NextResponse.json(
      { error: "Application not found." },
      { status: 404 },
    );
  }

  const locale = resolveEmailLocale(
    body.locale,
    request.headers.get("accept-language"),
  );

  if (hasAllowedRole(session, ["staff", "admin"])) {
    const snapshot = captureWorkspaceSnapshot([
      "applications",
      "auditLogs",
      "notifications",
      "outboxEvents",
    ]);
    const updated = updateApplicationStage(
      id,
      stage,
      dbConfigured ? existing : undefined,
    );
    if (updated) {
      try {
        await syncMutationBundleToPostgres({
          application: updated,
          auditLogs: getLatestAuditLogs(1),
          notifications: getLatestNotifications(2),
          outboxEvents: getLatestOutboxEvents(2),
        });
      } catch (error) {
        restoreWorkspaceSnapshot(snapshot);
        return databaseErrorResponse(error);
      }

      try {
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
      } catch (err) {
        if (!isDatabasePersistenceError(err)) {
          // Email dispatch outbox update is best-effort after stage commit
        }
      }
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
    const snapshot = captureWorkspaceSnapshot([
      "applications",
      "auditLogs",
      "notifications",
      "outboxEvents",
    ]);
    const updated = updateApplicationStage(
      id,
      "Withdrawn",
      dbConfigured ? existing : undefined,
    );
    if (updated) {
      try {
        await syncMutationBundleToPostgres({
          application: updated,
          auditLogs: getLatestAuditLogs(1),
          notifications: getLatestNotifications(2),
          outboxEvents: getLatestOutboxEvents(2),
        });
      } catch (error) {
        restoreWorkspaceSnapshot(snapshot);
        return databaseErrorResponse(error);
      }

      try {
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
      } catch (err) {
        if (!isDatabasePersistenceError(err)) {
          // Email dispatch outbox update is best-effort after withdrawal commit
        }
      }
    }
    return NextResponse.json({ application: updated });
  }

  return NextResponse.json(
    { error: "Insufficient permissions to update application stage." },
    { status: 403 },
  );
}
