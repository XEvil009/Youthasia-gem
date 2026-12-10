import { NextRequest, NextResponse } from "next/server";
import {
  hasAllowedRole,
  isEmailRegistered,
  requireVerifiedSession,
  resolveRequestSession,
} from "@/lib/auth/session-auth";
import {
  hydrateStoreFromPostgres,
  syncAuditLogsToPostgres,
  syncNotificationsToPostgres,
  syncOutboxEventsToPostgres,
  syncTrainingRegistrationToPostgres,
} from "@/lib/database/ycs-repository";
import {
  createTrainingRegistration,
  getLatestAuditLogs,
  getLatestNotifications,
  getLatestOutboxEvents,
  listTrainingRegistrations,
  updateTrainingRegistrationStatus,
} from "@/modules/platform/store";
import type { TrainingRegistrationStatus } from "@/modules/platform/types";

const ALLOWED_STATUSES: readonly TrainingRegistrationStatus[] = [
  "Enquiry Logged",
  "Seat Confirmed",
  "Completed",
];

export async function GET(request: NextRequest) {
  await hydrateStoreFromPostgres();

  const auth = await requireVerifiedSession(request);
  if (!auth.ok) return auth.response;
  const { session } = auth;

  const allRegs = listTrainingRegistrations();
  if (hasAllowedRole(session, ["staff", "admin"])) {
    return NextResponse.json({ registrations: allRegs });
  }

  if (session.role === "candidate") {
    return NextResponse.json({
      registrations: allRegs.filter(
        (reg) => reg.learnerEmail.toLowerCase() === session.email,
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
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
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
            "Verify your email address before registering from a signed-in account.",
          code: "EMAIL_VERIFICATION_REQUIRED",
        },
        { status: 403 },
      );
    }
  } else {
    const rawEmail =
      typeof body.learnerEmail === "string"
        ? body.learnerEmail.trim().toLowerCase()
        : "";
    if (rawEmail && (await isEmailRegistered(rawEmail))) {
      return NextResponse.json(
        {
          error:
            "An account already exists for this email address. Please sign in and verify your email first.",
        },
        { status: 409 },
      );
    }
  }

  const payload =
    session && session.role === "candidate"
      ? { ...body, learnerEmail: session.email }
      : body;

  const result = createTrainingRegistration(payload);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }

  await syncTrainingRegistrationToPostgres(result.record);
  await syncAuditLogsToPostgres(getLatestAuditLogs(1));

  return NextResponse.json({ registration: result.record }, { status: 201 });
}

export async function PATCH(request: NextRequest) {
  await hydrateStoreFromPostgres();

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

  const updated = updateTrainingRegistrationStatus(id, status);
  if (!updated) {
    return NextResponse.json(
      { error: "Training registration not found." },
      { status: 404 },
    );
  }

  await syncTrainingRegistrationToPostgres(updated);
  await syncAuditLogsToPostgres(getLatestAuditLogs(1));
  await syncNotificationsToPostgres(getLatestNotifications(2));
  await syncOutboxEventsToPostgres(getLatestOutboxEvents(2));

  return NextResponse.json({ registration: updated });
}
