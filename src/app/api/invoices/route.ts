import { NextRequest, NextResponse } from "next/server";
import { hasAllowedRole, requireVerifiedSession } from "@/lib/auth/session-auth";
import {
  hydrateStoreFromPostgres,
  syncAuditLogsToPostgres,
  syncInvoiceToPostgres,
  syncNotificationsToPostgres,
  syncOutboxEventsToPostgres,
} from "@/lib/database/ycs-repository";
import { dispatchTransactionalEmail } from "@/lib/notifications/resend-mailer";
import {
  createInvoice,
  getLatestAuditLogs,
  getLatestNotifications,
  getLatestOutboxEvents,
  listEmployerRequirements,
  listInvoices,
  updateInvoice,
} from "@/modules/platform/store";
import type { InvoiceStatus } from "@/modules/platform/types";

const ALLOWED_STATUSES: readonly InvoiceStatus[] = [
  "Draft",
  "Issued",
  "Paid",
  "Overdue",
];

export async function GET(request: NextRequest) {
  await hydrateStoreFromPostgres();

  const auth = await requireVerifiedSession(request);
  if (!auth.ok) return auth.response;
  const { session } = auth;

  const allInvoices = listInvoices();
  if (hasAllowedRole(session, ["staff", "admin"])) {
    return NextResponse.json({ invoices: allInvoices });
  }

  if (session.role === "employer") {
    if (session.accountStatus !== "active" || !session.organizationName) {
      return NextResponse.json({ invoices: [] });
    }
    const org = session.organizationName.toLowerCase();
    return NextResponse.json({
      invoices: allInvoices.filter(
        (inv) => inv.clientOrganization.toLowerCase() === org,
      ),
    });
  }

  return NextResponse.json({ error: "Forbidden." }, { status: 403 });
}

export async function POST(request: NextRequest) {
  await hydrateStoreFromPostgres();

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

  const result = createInvoice(body);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }

  await syncInvoiceToPostgres(result.record);
  await syncAuditLogsToPostgres(getLatestAuditLogs(1));
  await syncNotificationsToPostgres(getLatestNotifications(2));
  await syncOutboxEventsToPostgres(getLatestOutboxEvents(2));

  const orgContact = listEmployerRequirements().find(
    (req) =>
      req.organizationName.toLowerCase() ===
      result.record.clientOrganization.toLowerCase(),
  )?.contactEmail;

  if (orgContact) {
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
      },
      updateExistingOutboxByTargetRef: true,
    });
  }

  return NextResponse.json({ invoice: result.record }, { status: 201 });
}

export async function PATCH(request: NextRequest) {
  await hydrateStoreFromPostgres();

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

  const updated = updateInvoice(id, { status, paymentReference });
  if (!updated) {
    return NextResponse.json({ error: "Invoice not found." }, { status: 404 });
  }

  await syncInvoiceToPostgres(updated);
  await syncAuditLogsToPostgres(getLatestAuditLogs(1));
  await syncNotificationsToPostgres(getLatestNotifications(2));
  await syncOutboxEventsToPostgres(getLatestOutboxEvents(2));

  return NextResponse.json({ invoice: updated });
}
