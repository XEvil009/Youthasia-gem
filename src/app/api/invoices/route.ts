import { NextRequest, NextResponse } from "next/server";
import {
  hasAllowedRole,
  requireVerifiedSession,
  type SessionPayload,
} from "@/lib/auth/session-auth";
import {
  dbFindOrganizationById,
  dbGetInvoiceById,
  dbGetNextInvoiceSequenceHint,
  dbListScopedInvoices,
} from "@/lib/database/scoped-queries";
import {
  databaseErrorResponse,
  dbFindActiveOrganizationContactEmail,
  isDatabaseConfigured,
  isDatabasePersistenceError,
  syncMutationBundleToPostgres,
} from "@/lib/database/ycs-repository";
import { dispatchTransactionalEmail } from "@/lib/notifications/resend-mailer";
import {
  captureWorkspaceSnapshot,
  createInvoice,
  getLatestAuditLogs,
  getLatestNotifications,
  getLatestOutboxEvents,
  hasEmployerOrganizationAccess,
  listEmployerRequirements,
  listInvoices,
  restoreWorkspaceSnapshot,
  updateInvoice,
} from "@/modules/platform/store";
import type { InvoiceStatus, SearchSessionScope } from "@/modules/platform/types";

const ALLOWED_STATUSES: readonly InvoiceStatus[] = [
  "Draft",
  "Issued",
  "Paid",
  "Overdue",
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

  if (!hasAllowedRole(session, ["staff", "admin", "employer"])) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }

  const scope = toSessionScope(session);

  try {
    const dbRes = await dbListScopedInvoices(scope);
    if (dbRes.configured) {
      return NextResponse.json({ invoices: dbRes.invoices });
    }
  } catch (error) {
    return databaseErrorResponse(error);
  }

  const allInvoices = listInvoices();
  if (hasAllowedRole(session, ["staff", "admin"])) {
    return NextResponse.json({ invoices: allInvoices });
  }

  return NextResponse.json({
    invoices: allInvoices.filter((inv) =>
      hasEmployerOrganizationAccess(scope, inv.organizationId),
    ),
  });
}

export async function POST(request: NextRequest) {
  const auth = await requireVerifiedSession(request, {
    allowedRoles: ["staff", "admin"],
    roleErrorMessage: "Only YCS staff or administrators may issue client invoices.",
  });
  if (!auth.ok) return auth.response;

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  let dbConfigured = false;
  let orgOverride: Awaited<ReturnType<typeof dbFindOrganizationById>>["organization"] = null;
  let nextSeqHint: number | undefined;

  try {
    dbConfigured = await isDatabaseConfigured();
    if (dbConfigured) {
      const orgId =
        typeof body.organizationId === "string" && body.organizationId.trim()
          ? body.organizationId.trim()
          : "";
      const [orgRes, seqHint] = await Promise.all([
        orgId ? dbFindOrganizationById(orgId) : Promise.resolve({ configured: true, organization: null }),
        dbGetNextInvoiceSequenceHint(),
      ]);
      orgOverride = orgRes.organization;
      nextSeqHint = seqHint;
    }
  } catch (error) {
    return databaseErrorResponse(error);
  }

  const snapshot = captureWorkspaceSnapshot([
    "invoices",
    "auditLogs",
    "notifications",
    "outboxEvents",
  ]);
  const result = createInvoice({
    ...body,
    ...(dbConfigured
      ? {
          organizationOverride: orgOverride,
          nextSequenceHint: nextSeqHint,
          skipStoreInsert: true,
        }
      : {}),
  });
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }

  try {
    await syncMutationBundleToPostgres({
      invoice: result.record,
      auditLogs: getLatestAuditLogs(1),
      notifications: getLatestNotifications(2),
      outboxEvents: getLatestOutboxEvents(2),
    });
  } catch (error) {
    restoreWorkspaceSnapshot(snapshot);
    return databaseErrorResponse(error);
  }

  let orgContact: string | undefined;
  if (result.record.organizationId) {
    if (dbConfigured) {
      const dbContact = await dbFindActiveOrganizationContactEmail(
        result.record.organizationId,
      );
      if (dbContact) {
        orgContact = dbContact;
      }
    }
    if (!orgContact && !dbConfigured) {
      orgContact = listEmployerRequirements().find(
        (req) => req.organizationId === result.record.organizationId,
      )?.contactEmail;
    }
  }

  if (orgContact) {
    try {
      await dispatchTransactionalEmail({
        recipientEmail: orgContact,
        eventType: "INVOICE_ISSUED",
        category: "PAYROLL_FINANCE",
        targetRef: result.record.invoiceNumber,
        recipientScope: result.record.clientOrganization,
        outboxSummary: `Sent GST invoice notice for ${result.record.invoiceNumber}.`,
        template: {
          kind: "invoice_issued",
          organizationName: result.record.clientOrganization,
          invoiceNumber: result.record.invoiceNumber,
          totalInr: result.record.totalInr,
          dueDate: result.record.dueDate,
          gstRatePct: result.record.gstRatePct,
          taxRegime: result.record.taxRegime,
        },
        updateExistingOutboxByTargetRef: true,
      });
    } catch (err) {
      if (!isDatabasePersistenceError(err)) {
        // Best-effort outbox email update after invoice creation commit
      }
    }
  }

  return NextResponse.json({ invoice: result.record }, { status: 201 });
}

export async function PATCH(request: NextRequest) {
  const auth = await requireVerifiedSession(request, {
    allowedRoles: ["staff", "admin"],
    roleErrorMessage: "Only YCS staff or administrators may reconcile invoices.",
  });
  if (!auth.ok) return auth.response;

  let body: { id?: unknown; status?: unknown; paymentReference?: unknown };
  try {
    body = (await request.json()) as {
      id?: unknown;
      status?: unknown;
      paymentReference?: unknown;
    };
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const id = typeof body.id === "string" ? body.id : "";
  const status =
    typeof body.status === "string" ? (body.status as InvoiceStatus) : undefined;
  const paymentReference =
    typeof body.paymentReference === "string" ? body.paymentReference : undefined;

  if (!id || (status && !ALLOWED_STATUSES.includes(status))) {
    return NextResponse.json(
      { error: "Valid invoice id and status are required." },
      { status: 400 },
    );
  }

  let targetOverride: Awaited<ReturnType<typeof dbGetInvoiceById>>["invoice"] | undefined;
  try {
    if (await isDatabaseConfigured()) {
      targetOverride = (await dbGetInvoiceById(id)).invoice;
    }
  } catch (error) {
    return databaseErrorResponse(error);
  }

  const snapshot = captureWorkspaceSnapshot([
    "invoices",
    "auditLogs",
    "notifications",
    "outboxEvents",
  ]);
  const updated = updateInvoice(id, { status, paymentReference }, targetOverride);
  if (!updated) {
    return NextResponse.json({ error: "Invoice not found." }, { status: 404 });
  }

  try {
    await syncMutationBundleToPostgres({
      invoice: updated,
      auditLogs: getLatestAuditLogs(1),
      notifications: getLatestNotifications(2),
      outboxEvents: getLatestOutboxEvents(2),
    });
  } catch (error) {
    restoreWorkspaceSnapshot(snapshot);
    return databaseErrorResponse(error);
  }

  return NextResponse.json({ invoice: updated });
}
