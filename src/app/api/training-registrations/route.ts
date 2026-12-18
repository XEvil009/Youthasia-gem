import { NextRequest, NextResponse } from "next/server";
import {
  hasAllowedRole,
  isEmailRegistered,
  requireVerifiedSession,
  resolveRequestSession,
  type SessionPayload,
} from "@/lib/auth/session-auth";
import {
  dbGetTrainingRegistrationById,
  dbListScopedTrainingRegistrations,
} from "@/lib/database/scoped-queries";
import {
  databaseErrorResponse,
  isDatabaseConfigured,
  isDatabasePersistenceError,
  syncMutationBundleToPostgres,
} from "@/lib/database/ycs-repository";
import { guardPublicFormSubmission } from "@/lib/security/public-form-guard";
import {
  captureWorkspaceSnapshot,
  createTrainingRegistration,
  getLatestAuditLogs,
  getLatestNotifications,
  getLatestOutboxEvents,
  listTrainingRegistrations,
  restoreWorkspaceSnapshot,
  updateTrainingRegistrationStatus,
} from "@/modules/platform/store";
import type {
  SearchSessionScope,
  TrainingRegistrationStatus,
} from "@/modules/platform/types";

const ALLOWED_STATUSES: readonly TrainingRegistrationStatus[] = [
  "Enquiry Logged",
  "Seat Confirmed",
  "Completed",
];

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

export async function GET(request: NextRequest) {
  const auth = await requireVerifiedSession(request);
  if (!auth.ok) return auth.response;
  const { session } = auth;

  if (!hasAllowedRole(session, ["staff", "admin", "candidate"])) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }

  try {
    const dbRes = await dbListScopedTrainingRegistrations(toSessionScope(session));
    if (dbRes.configured) {
      return NextResponse.json({ registrations: dbRes.registrations });
    }
  } catch (error) {
    return databaseErrorResponse(error);
  }

  const allRegs = listTrainingRegistrations();
  if (hasAllowedRole(session, ["staff", "admin"])) {
    return NextResponse.json({ registrations: allRegs });
  }

  return NextResponse.json({
    registrations: allRegs.filter(
      (reg) => reg.learnerEmail.toLowerCase() === session.email.toLowerCase(),
    ),
  });
}

export async function POST(request: NextRequest) {
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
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
          "Verify your email address before registering from a signed-in account.",
        code: "EMAIL_VERIFICATION_REQUIRED",
      },
      { status: 403 },
    );
  }

  const rawEmail =
    session && session.role === "candidate"
      ? session.email
      : typeof body.learnerEmail === "string"
        ? body.learnerEmail.trim().toLowerCase()
        : "";

  let guard: Awaited<ReturnType<typeof guardPublicFormSubmission>>;
  try {
    guard = await guardPublicFormSubmission({
      request,
      formKey: "training",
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
          "An account already exists for this email address. Please sign in and verify your email first.",
      },
      { status: 409 },
    );
  }

  let dbConfigured = false;
  try {
    dbConfigured = await isDatabaseConfigured();
  } catch (error) {
    return databaseErrorResponse(error);
  }

  const payload =
    session && session.role === "candidate"
      ? { ...body, learnerEmail: session.email }
      : body;

  const snapshot = captureWorkspaceSnapshot(["trainingRegistrations", "auditLogs"]);
  const result = createTrainingRegistration({
    ...payload,
    ...(dbConfigured ? { skipStoreInsert: true } : {}),
  });
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }

  try {
    await syncMutationBundleToPostgres({
      trainingRegistration: result.record,
      auditLogs: getLatestAuditLogs(1),
    });
  } catch (error) {
    restoreWorkspaceSnapshot(snapshot);
    return databaseErrorResponse(error);
  }

  return NextResponse.json({ registration: result.record }, { status: 201 });
}

export async function PATCH(request: NextRequest) {
  const auth = await requireVerifiedSession(request, {
    allowedRoles: ["staff", "admin"],
    roleErrorMessage:
      "Only YCS staff or administrators may update cohort registrations.",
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
    typeof body.status === "string"
      ? (body.status as TrainingRegistrationStatus)
      : null;

  if (!id || !status || !ALLOWED_STATUSES.includes(status)) {
    return NextResponse.json(
      { error: "Valid registration id and status are required." },
      { status: 400 },
    );
  }

  let targetOverride:
    | Awaited<ReturnType<typeof dbGetTrainingRegistrationById>>["registration"]
    | undefined;
  try {
    if (await isDatabaseConfigured()) {
      targetOverride = (await dbGetTrainingRegistrationById(id)).registration;
    }
  } catch (error) {
    return databaseErrorResponse(error);
  }

  const snapshot = captureWorkspaceSnapshot([
    "trainingRegistrations",
    "auditLogs",
    "notifications",
    "outboxEvents",
  ]);
  const updated = updateTrainingRegistrationStatus(id, status, targetOverride);
  if (!updated) {
    return NextResponse.json(
      { error: "Training registration not found." },
      { status: 404 },
    );
  }

  try {
    await syncMutationBundleToPostgres({
      trainingRegistration: updated,
      auditLogs: getLatestAuditLogs(1),
      notifications: getLatestNotifications(2),
      outboxEvents: getLatestOutboxEvents(2),
    });
  } catch (error) {
    restoreWorkspaceSnapshot(snapshot);
    return databaseErrorResponse(error);
  }

  return NextResponse.json({ registration: updated });
}
