import { NextRequest, NextResponse } from "next/server";
import {
  requireVerifiedSession,
  resolveRequestSession,
} from "@/lib/auth/session-auth";
import {
  dbGetEnquiryById,
  dbListEnquiries,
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
  createEnquiry,
  getLatestAuditLogs,
  getLatestNotifications,
  getLatestOutboxEvents,
  listEnquiries,
  restoreWorkspaceSnapshot,
  updateEnquiryStatus,
} from "@/modules/platform/store";
import type { EnquiryStatus } from "@/modules/platform/types";

const ALLOWED_STATUSES: readonly EnquiryStatus[] = [
  "New",
  "In Review",
  "Responded",
];

export async function GET(request: NextRequest) {
  const auth = await requireVerifiedSession(request, {
    allowedRoles: ["staff", "admin"],
    roleErrorMessage:
      "Staff or administrator access required to view enquiries.",
  });
  if (!auth.ok) return auth.response;

  try {
    const dbRes = await dbListEnquiries();
    if (dbRes.configured) {
      return NextResponse.json({ enquiries: dbRes.enquiries });
    }
  } catch (error) {
    return databaseErrorResponse(error);
  }

  return NextResponse.json({ enquiries: listEnquiries() });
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
      session.emailVerified &&
      session.accountStatus !== "suspended" &&
      session.accountStatus !== "pending_verification",
  );

  let guard: Awaited<ReturnType<typeof guardPublicFormSubmission>>;
  try {
    guard = await guardPublicFormSubmission({
      request,
      formKey: "enquiry",
      body,
      submitterEmail: typeof body.email === "string" ? body.email : undefined,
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

  let dbConfigured = false;
  try {
    dbConfigured = await isDatabaseConfigured();
  } catch (error) {
    return databaseErrorResponse(error);
  }

  const snapshot = captureWorkspaceSnapshot([
    "enquiries",
    "auditLogs",
    "notifications",
    "outboxEvents",
  ]);
  const result = createEnquiry({
    ...body,
    ...(dbConfigured ? { skipStoreInsert: true } : {}),
  });
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }

  try {
    await syncMutationBundleToPostgres({
      enquiry: result.record,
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
      recipientEmail: result.record.email,
      eventType: "ENQUIRY_CONFIRMATION",
      category: "SUPPORT",
      targetRef: result.record.referenceCode,
      recipientScope: result.record.email,
      outboxSummary: `Sent enquiry confirmation for ${result.record.referenceCode}.`,
      locale: resolveEmailLocale(body.locale, request.headers.get("accept-language")),
      template: {
        kind: "enquiry_confirmation",
        recipientName: result.record.name,
        referenceCode: result.record.referenceCode,
        category: result.record.category,
      },
      updateExistingOutboxByTargetRef: true,
    });
  } catch (err) {
    if (!isDatabasePersistenceError(err)) {
      // Email delivery status outbox update is best-effort after enquiry commit
    }
  }

  return NextResponse.json({ enquiry: result.record }, { status: 201 });
}

export async function PATCH(request: NextRequest) {
  const auth = await requireVerifiedSession(request, {
    allowedRoles: ["staff", "admin"],
    roleErrorMessage:
      "Staff or administrator access required to update enquiry status.",
  });
  if (!auth.ok) return auth.response;

  let body: { id?: unknown; status?: unknown; locale?: unknown };
  try {
    body = (await request.json()) as { id?: unknown; status?: unknown; locale?: unknown };
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON payload." },
      { status: 400 },
    );
  }

  const id = typeof body.id === "string" ? body.id : "";
  const status = typeof body.status === "string" ? (body.status as EnquiryStatus) : null;

  if (!id || !status || !ALLOWED_STATUSES.includes(status)) {
    return NextResponse.json(
      { error: "Valid enquiry id and status are required." },
      { status: 400 },
    );
  }

  let dbConfigured = false;
  let existing: Awaited<ReturnType<typeof dbGetEnquiryById>>["enquiry"] = null;
  try {
    dbConfigured = await isDatabaseConfigured();
    existing = dbConfigured
      ? (await dbGetEnquiryById(id)).enquiry
      : listEnquiries().find((item) => item.id === id) ?? null;
  } catch (error) {
    return databaseErrorResponse(error);
  }

  const previousStatus = existing?.status;

  const snapshot = captureWorkspaceSnapshot([
    "enquiries",
    "auditLogs",
    "notifications",
    "outboxEvents",
  ]);
  const updated = updateEnquiryStatus(
    id,
    status,
    dbConfigured ? existing : undefined,
  );
  if (!updated) {
    return NextResponse.json({ error: "Enquiry not found." }, { status: 404 });
  }

  try {
    await syncMutationBundleToPostgres({
      enquiry: updated,
      auditLogs: getLatestAuditLogs(1),
      notifications: getLatestNotifications(2),
      outboxEvents: getLatestOutboxEvents(2),
    });
  } catch (error) {
    restoreWorkspaceSnapshot(snapshot);
    return databaseErrorResponse(error);
  }

  if (previousStatus !== status && (status === "In Review" || status === "Responded")) {
    try {
      await dispatchTransactionalEmail({
        recipientEmail: updated.email,
        eventType: "ENQUIRY_STATUS_UPDATED",
        category: "SUPPORT",
        targetRef: updated.referenceCode,
        recipientScope: updated.email,
        outboxSummary: `Sent enquiry status (${status}) email for ${updated.referenceCode}.`,
        locale: resolveEmailLocale(body.locale, request.headers.get("accept-language")),
        template: {
          kind: "enquiry_status_updated",
          recipientName: updated.name,
          referenceCode: updated.referenceCode,
          category: updated.category,
          status: updated.status,
        },
        updateExistingOutboxByTargetRef: true,
      });
    } catch (err) {
      if (!isDatabasePersistenceError(err)) {
        // Best-effort outbox email update after enquiry status commit
      }
    }
  }

  return NextResponse.json({ enquiry: updated });
}
