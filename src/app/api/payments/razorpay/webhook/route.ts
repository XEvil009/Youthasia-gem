import { NextRequest, NextResponse } from "next/server";
import {
  hydrateStoreFromPostgres,
  syncAuditLogsToPostgres,
  syncNotificationsToPostgres,
  syncOutboxEventsToPostgres,
  syncPaymentEventToPostgres,
} from "@/lib/database/ycs-repository";
import { dispatchTransactionalEmail } from "@/lib/notifications/resend-mailer";
import { verifyRazorpayWebhookSignature } from "@/lib/payments/razorpay";
import {
  getLatestAuditLogs,
  getLatestNotifications,
  getLatestOutboxEvents,
  listEmployerRequirements,
  reconcileRazorpayWebhook,
} from "@/modules/platform/store";

export async function POST(request: NextRequest) {
  await hydrateStoreFromPostgres();

  let rawBody = "";
  try {
    rawBody = await request.text();
  } catch {
    return NextResponse.json({ error: "Unable to read webhook body." }, { status: 400 });
  }

  const signatureCheck = verifyRazorpayWebhookSignature(
    rawBody,
    request.headers.get("x-razorpay-signature"),
  );

  if (!signatureCheck.verified) {
    if (signatureCheck.reason === "missing_secret") {
      return NextResponse.json(
        { error: "Razorpay webhook secret is not configured on this server." },
        { status: 503 },
      );
    }
    return NextResponse.json(
      { error: "Invalid Razorpay webhook signature." },
      { status: 401 },
    );
  }

  let payload: {
    event?: string;
    payload?: {
      payment?: {
        entity?: {
          id?: string;
          order_id?: string;
          amount?: number;
        };
      };
    };
  };
  try {
    payload = JSON.parse(rawBody) as typeof payload;
  } catch {
    return NextResponse.json({ error: "Invalid JSON webhook payload." }, { status: 400 });
  }

  const eventType = payload.event?.trim() ?? "";
  const paymentEntity = payload.payload?.payment?.entity;
  const razorpayOrderId = paymentEntity?.order_id?.trim() ?? "";
  const razorpayPaymentId = paymentEntity?.id?.trim() ?? "";
  const amountPaise =
    typeof paymentEntity?.amount === "number" ? paymentEntity.amount : undefined;

  if (
    !["payment.captured", "order.paid", "payment.failed"].includes(eventType) ||
    !razorpayOrderId
  ) {
    return NextResponse.json({ ignored: true }, { status: 200 });
  }

  const webhookEventId =
    request.headers.get("x-razorpay-event-id")?.trim() ||
    `${eventType}:${razorpayOrderId}:${razorpayPaymentId || "none"}`;

  const result = reconcileRazorpayWebhook({
    eventType,
    webhookEventId,
    razorpayOrderId,
    razorpayPaymentId,
    amountPaise,
  });

  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 404 });
  }

  if (result.paymentOrder && result.invoice) {
    await syncPaymentEventToPostgres(result.paymentOrder, result.invoice);
    await syncAuditLogsToPostgres(getLatestAuditLogs(1));
    await syncNotificationsToPostgres(getLatestNotifications(4));
    await syncOutboxEventsToPostgres(getLatestOutboxEvents(4));

    if (!result.idempotentDuplicate && result.invoice.status === "Paid") {
      const orgContact = listEmployerRequirements().find(
        (req) =>
          req.organizationName.toLowerCase() ===
          result.invoice!.clientOrganization.toLowerCase(),
      )?.contactEmail;

      if (orgContact) {
        await dispatchTransactionalEmail({
          recipientEmail: orgContact,
          eventType: "INVOICE_PAID_WEBHOOK",
          category: "PAYROLL_FINANCE",
          targetRef: result.invoice.invoiceNumber,
          recipientScope: result.invoice.clientOrganization,
          outboxSummary: `Sent payment receipt email for ${result.invoice.invoiceNumber}.`,
          template: {
            kind: "invoice_paid",
            organizationName: result.invoice.clientOrganization,
            invoiceNumber: result.invoice.invoiceNumber,
            totalInr: result.invoice.totalInr,
            paymentReference: result.invoice.paymentReference,
          },
          updateExistingOutboxByTargetRef: true,
        });
      }
    }
  }

  return NextResponse.json(
    {
      received: true,
      idempotentDuplicate: result.idempotentDuplicate,
      invoiceStatus: result.invoice?.status ?? null,
    },
    { status: 200 },
  );
}
