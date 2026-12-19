import { NextRequest, NextResponse } from "next/server";
import { isProductionStrictMode } from "@/lib/config/production-guard";
import {
  databaseErrorResponse,
  isDatabaseConfigured,
  isDatabasePersistenceError,
  reconcileRazorpayWebhookInPostgres,
} from "@/lib/database/ycs-repository";
import { dispatchTransactionalEmail } from "@/lib/notifications/resend-mailer";
import { verifyRazorpayWebhookSignature } from "@/lib/payments/razorpay";
import {
  listEmployerRequirements,
  reconcileRazorpayWebhook,
} from "@/modules/platform/store";

export async function POST(request: NextRequest) {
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
          currency?: string;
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
  const currency =
    typeof paymentEntity?.currency === "string"
      ? paymentEntity.currency.trim().toUpperCase()
      : undefined;

  if (
    !["payment.captured", "order.paid", "payment.failed"].includes(eventType) ||
    !razorpayOrderId
  ) {
    return NextResponse.json({ ignored: true }, { status: 200 });
  }

  const webhookEventId =
    request.headers.get("x-razorpay-event-id")?.trim() ||
    `${eventType}:${razorpayOrderId}:${razorpayPaymentId || "none"}`;

  let dbConfigured = false;
  try {
    dbConfigured = await isDatabaseConfigured();
  } catch (error) {
    return databaseErrorResponse(error);
  }

  if (dbConfigured) {
    let dbResult: Awaited<ReturnType<typeof reconcileRazorpayWebhookInPostgres>>;
    try {
      dbResult = await reconcileRazorpayWebhookInPostgres({
        eventType,
        webhookEventId,
        razorpayOrderId,
        razorpayPaymentId,
        amountPaise,
        currency,
      });
    } catch (error) {
      return databaseErrorResponse(
        error,
        "Database write failed during Razorpay webhook reconciliation.",
      );
    }

    if (!dbResult) {
      return NextResponse.json(
        { error: "Database connection unavailable for webhook reconciliation.", retryable: true },
        { status: 503 },
      );
    }

    if (!dbResult.ok) {
      return NextResponse.json({ error: dbResult.error }, { status: dbResult.status });
    }

    if (
      !dbResult.idempotentDuplicate &&
      dbResult.invoice?.status === "Paid" &&
      dbResult.clientContactEmail
    ) {
      try {
        await dispatchTransactionalEmail({
          recipientEmail: dbResult.clientContactEmail,
          eventType: "INVOICE_PAID_WEBHOOK",
          category: "PAYROLL_FINANCE",
          targetRef: dbResult.invoice.invoiceNumber,
          recipientScope: dbResult.invoice.clientOrganization,
          outboxSummary: `Sent payment receipt email for ${dbResult.invoice.invoiceNumber}.`,
          template: {
            kind: "invoice_paid",
            organizationName: dbResult.invoice.clientOrganization,
            invoiceNumber: dbResult.invoice.invoiceNumber,
            totalInr: dbResult.invoice.totalInr,
            paymentReference: dbResult.invoice.paymentReference,
          },
          updateExistingOutboxByTargetRef: true,
        });
      } catch (err) {
        if (!isDatabasePersistenceError(err)) {
          // Email receipt outbox update is best-effort after durable payment COMMIT
        }
      }
    }

    return NextResponse.json(
      {
        received: true,
        idempotentDuplicate: dbResult.idempotentDuplicate,
        invoiceStatus: dbResult.invoice?.status ?? null,
      },
      { status: 200 },
    );
  }

  if (isProductionStrictMode()) {
    return NextResponse.json(
      {
        error: "Database persistence is required for Razorpay webhook reconciliation.",
        retryable: true,
      },
      { status: 503 },
    );
  }

  // Offline / preview mode fallback (no Postgres configured)
  const result = reconcileRazorpayWebhook({
    eventType,
    webhookEventId,
    razorpayOrderId,
    razorpayPaymentId,
    amountPaise,
    currency,
  });

  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }

  if (result.paymentOrder && result.invoice) {
    if (!result.idempotentDuplicate && result.invoice.status === "Paid") {
      const orgContact = result.invoice.organizationId
        ? listEmployerRequirements().find(
            (req) => req.organizationId === result.invoice!.organizationId,
          )?.contactEmail
        : undefined;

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
