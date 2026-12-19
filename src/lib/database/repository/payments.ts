import "server-only";

import { type QueryResultRow } from "pg";
import { RazorpayWebhookPostgresResult, generateShortEntropyHex, generateUuidLikeId, withPostgresTransaction, executeParameterizedSql, toIsoDate, toIsoTimestamp } from "./client";
import { upsertInvoiceWithClient, upsertPaymentOrderWithClient, upsertNotificationWithClient, upsertOutboxWithClient, upsertAuditLogWithClient } from "./operational-writers";
import type { InAppNotificationRecord, InvoiceRecord, PaymentOrderRecord, PayrollRecord } from "@/modules/platform/types";
export function mapPaymentOrderRow(r: QueryResultRow): PaymentOrderRecord {
  return {
    id: String(r.id),
    invoiceId: String(r.invoice_id),
    invoiceNumber: String(r.invoice_number),
    ...(r.organization_id ? { organizationId: String(r.organization_id) } : {}),
    clientOrganization: String(r.client_organization),
    razorpayOrderId: String(r.razorpay_order_id),
    ...(r.razorpay_payment_id ? { razorpayPaymentId: String(r.razorpay_payment_id) } : {}),
    ...(r.webhook_event_id ? { webhookEventId: String(r.webhook_event_id) } : {}),
    amountPaise: Number(r.amount_paise),
    currency: "INR",
    receipt: String(r.invoice_number),
    signatureVerified: Boolean(r.signature_verified),
    status: r.status as PaymentOrderRecord["status"],
    mode: process.env.RAZORPAY_KEY_ID?.trim() ? "live_api" : "sandbox_preview",
    createdAt: toIsoTimestamp(r.created_at),
    ...(r.settled_at ? { settledAt: toIsoTimestamp(r.settled_at) } : {}),
  };
}

export function mapPayrollRow(r: QueryResultRow): PayrollRecord {
  const breakdownRaw =
    r.statutory_breakdown && typeof r.statutory_breakdown === "object"
      ? (r.statutory_breakdown as PayrollRecord["statutoryBreakdown"])
      : undefined;

  return {
    id: String(r.id),
    referenceCode: String(r.reference_code),
    assignmentId: String(r.assignment_id),
    workerName: String(r.worker_name),
    ...(r.organization_id ? { organizationId: String(r.organization_id) } : {}),
    clientOrganization: String(r.client_organization),
    periodLabel: String(r.period_label),
    payableDays: Number(r.payable_days),
    presentDays: Number(r.present_days),
    grossInr: Number(r.gross_inr),
    deductionsInr: Number(r.deductions_inr),
    netPayableInr: Number(r.net_payable_inr),
    status: r.status as PayrollRecord["status"],
    ...(r.attendance_source_note
      ? { attendanceSourceNote: String(r.attendance_source_note) }
      : {}),
    ...(breakdownRaw ? { statutoryBreakdown: breakdownRaw } : {}),
  };
}

export function mapInvoiceRow(r: QueryResultRow): InvoiceRecord {
  const gstInr = Number(r.gst_inr);
  const taxRegime =
    r.tax_regime === "INTER_STATE" || r.tax_regime === "INTRA_STATE"
      ? r.tax_regime
      : "INTRA_STATE";
  const cgstDefault = taxRegime === "INTRA_STATE" ? Math.round((gstInr / 2) * 100) / 100 : 0;
  const sgstDefault = taxRegime === "INTRA_STATE" ? Math.round((gstInr - cgstDefault) * 100) / 100 : 0;
  const igstDefault = taxRegime === "INTER_STATE" ? gstInr : 0;

  return {
    id: String(r.id),
    invoiceNumber: String(r.invoice_number),
    ...(r.organization_id ? { organizationId: String(r.organization_id) } : {}),
    clientOrganization: String(r.client_organization),
    serviceDescription: String(r.service_description),
    sacCode: r.sac_code ? String(r.sac_code) : "998519",
    sellerState: r.seller_state ? String(r.seller_state) : "West Bengal",
    placeOfSupplyState: r.place_of_supply_state
      ? String(r.place_of_supply_state)
      : "West Bengal",
    ...(r.buyer_gstin ? { buyerGstin: String(r.buyer_gstin) } : {}),
    gstRatePct:
      r.gst_rate_pct !== undefined && r.gst_rate_pct !== null
        ? Number(r.gst_rate_pct)
        : 18,
    cgstInr:
      r.cgst_inr !== undefined && r.cgst_inr !== null
        ? Number(r.cgst_inr)
        : cgstDefault,
    sgstInr:
      r.sgst_inr !== undefined && r.sgst_inr !== null
        ? Number(r.sgst_inr)
        : sgstDefault,
    igstInr:
      r.igst_inr !== undefined && r.igst_inr !== null
        ? Number(r.igst_inr)
        : igstDefault,
    taxRegime,
    subtotalInr: Number(r.subtotal_inr),
    gstInr,
    totalInr: Number(r.total_inr),
    dueDate: toIsoDate(r.due_date),
    paymentReference: String(r.payment_reference ?? ""),
    status: r.status as InvoiceRecord["status"],
    issuedAt: toIsoDate(r.issued_at),
  };
}

export async function dbFindOpenPaymentOrderForInvoice(
  invoiceId: string,
  amountPaise: number,
): Promise<PaymentOrderRecord | null | undefined> {
  const res = await executeParameterizedSql(
    `SELECT id, invoice_id, invoice_number, organization_id, client_organization,
            razorpay_order_id, razorpay_payment_id, webhook_event_id,
            amount_paise, currency, signature_verified, status,
            created_at, settled_at
     FROM private.ycs_payment_events
     WHERE invoice_id = $1
       AND amount_paise = $2
       AND status = 'created'
     ORDER BY created_at DESC
     LIMIT 1`,
    [invoiceId, amountPaise],
    { operation: "find_open_payment_order" },
  );
  if (!res.ok) return res.skipped ? undefined : null;
  return res.rows[0] ? mapPaymentOrderRow(res.rows[0]) : null;
}

export async function reconcileRazorpayWebhookInPostgres(input: {
  eventType: string;
  webhookEventId: string;
  razorpayOrderId: string;
  razorpayPaymentId: string;
  amountPaise?: number;
  currency?: string;
}): Promise<RazorpayWebhookPostgresResult | null> {
  try {
    const txResult = await withPostgresTransaction(
      "reconcile_razorpay_webhook",
      async (client): Promise<RazorpayWebhookPostgresResult> => {
        const cleanPaymentId = input.razorpayPaymentId.trim();
        const cleanCurrency = input.currency?.trim().toUpperCase() ?? "";

        const duplicateRes = await client.query(
          `SELECT id, invoice_id, invoice_number, organization_id, client_organization,
                  razorpay_order_id, razorpay_payment_id, webhook_event_id,
                  amount_paise, currency, signature_verified, status,
                  created_at, settled_at
           FROM private.ycs_payment_events
           WHERE ($1 <> '' AND webhook_event_id = $1)
              OR ($2 <> '' AND razorpay_payment_id = $2 AND status = 'paid')
           LIMIT 1
           FOR UPDATE`,
          [input.webhookEventId, cleanPaymentId],
        );

        if (duplicateRes.rows[0]) {
          const dupOrder = mapPaymentOrderRow(duplicateRes.rows[0]);
          const dupInvRes = await client.query(
            `SELECT id, invoice_number, organization_id, client_organization, service_description,
                    sac_code, seller_state, place_of_supply_state, buyer_gstin,
                    gst_rate_pct, cgst_inr, sgst_inr, igst_inr, tax_regime,
                    subtotal_inr, gst_inr, total_inr, currency, due_date,
                    payment_reference, status, issued_at
             FROM private.ycs_invoices
             WHERE id = $1
             LIMIT 1`,
            [dupOrder.invoiceId],
          );
          return {
            ok: true,
            idempotentDuplicate: true,
            paymentOrder: dupOrder,
            invoice: dupInvRes.rows[0] ? mapInvoiceRow(dupInvRes.rows[0]) : null,
            clientContactEmail: null,
          };
        }

        const orderRes = await client.query(
          `SELECT id, invoice_id, invoice_number, organization_id, client_organization,
                  razorpay_order_id, razorpay_payment_id, webhook_event_id,
                  amount_paise, currency, signature_verified, status,
                  created_at, settled_at
           FROM private.ycs_payment_events
           WHERE razorpay_order_id = $1
           LIMIT 1
           FOR UPDATE`,
          [input.razorpayOrderId],
        );

        if (!orderRes.rows[0]) {
          return {
            ok: false,
            status: 404,
            error: "Matching Razorpay order was not found in YCS billing ledger.",
          };
        }

        const order = mapPaymentOrderRow(orderRes.rows[0]);
        const isSuccessEvent = input.eventType !== "payment.failed";

        if (isSuccessEvent) {
          if (!cleanPaymentId) {
            return {
              ok: false,
              status: 422,
              error: "Webhook payment event is missing razorpay_payment_id.",
            };
          }
          if (cleanCurrency !== "INR") {
            return {
              ok: false,
              status: 422,
              error: "Webhook payment currency must be INR for YCS settlement.",
            };
          }
          if (
            typeof input.amountPaise !== "number" ||
            !Number.isInteger(input.amountPaise) ||
            input.amountPaise <= 0 ||
            input.amountPaise !== order.amountPaise
          ) {
            return {
              ok: false,
              status: 422,
              error: "Webhook payment amount missing or mismatched against server order amount.",
            };
          }
        } else {
          if (cleanCurrency && cleanCurrency !== "INR") {
            return {
              ok: false,
              status: 422,
              error: "Webhook payment currency must be INR.",
            };
          }
          if (
            typeof input.amountPaise === "number" &&
            Number.isFinite(input.amountPaise) &&
            input.amountPaise !== order.amountPaise
          ) {
            return {
              ok: false,
              status: 422,
              error: "Webhook payment amount mismatch against server order amount.",
            };
          }
        }

        const invRes = await client.query(
          `SELECT id, invoice_number, organization_id, client_organization, service_description,
                  sac_code, seller_state, place_of_supply_state, buyer_gstin,
                  gst_rate_pct, cgst_inr, sgst_inr, igst_inr, tax_regime,
                  subtotal_inr, gst_inr, total_inr, currency, due_date,
                  payment_reference, status, issued_at
           FROM private.ycs_invoices
           WHERE id = $1
           LIMIT 1
           FOR UPDATE`,
          [order.invoiceId],
        );

        if (!invRes.rows[0]) {
          return {
            ok: false,
            status: 404,
            error: "Referenced GST invoice was not found.",
          };
        }

        const invoice = mapInvoiceRow(invRes.rows[0]);
        const nowIso = new Date().toISOString();
        const year = new Date().getFullYear();

        if (input.eventType === "payment.failed") {
          const failedOrder: PaymentOrderRecord = {
            ...order,
            status: "failed",
            webhookEventId: input.webhookEventId,
            razorpayPaymentId: cleanPaymentId || order.razorpayPaymentId,
            signatureVerified: true,
          };
          await upsertPaymentOrderWithClient(client, failedOrder);
          await upsertAuditLogWithClient(client, {
            id: generateUuidLikeId("aud"),
            timestamp: nowIso,
            actorRole: "Razorpay Webhook",
            action: "RAZORPAY_PAYMENT_FAILED",
            targetRef: invoice.invoiceNumber,
            summary: `Recorded failed Razorpay payment attempt for order ${order.razorpayOrderId}.`,
          });
          return {
            ok: true,
            idempotentDuplicate: false,
            paymentOrder: failedOrder,
            invoice,
            clientContactEmail: null,
          };
        }

        if (invoice.status === "Paid" || order.status === "paid") {
          return {
            ok: false,
            status: 409,
            error: "Invoice has already been settled and cannot be overwritten by a duplicate order.",
          };
        }

        const paidOrder: PaymentOrderRecord = {
          ...order,
          status: "paid",
          signatureVerified: true,
          webhookEventId: input.webhookEventId,
          razorpayPaymentId: cleanPaymentId,
          settledAt: nowIso,
        };
        const paidInvoice: InvoiceRecord = {
          ...invoice,
          status: "Paid",
          paymentReference: cleanPaymentId || order.razorpayOrderId,
        };

        await upsertInvoiceWithClient(client, paidInvoice);
        await upsertPaymentOrderWithClient(client, paidOrder);

      await upsertAuditLogWithClient(client, {
        id: generateUuidLikeId("aud"),
        timestamp: nowIso,
        actorRole: "Razorpay Webhook",
        action: "INVOICE_PAID_WEBHOOK",
        targetRef: paidInvoice.invoiceNumber,
        summary: `Verified HMAC-SHA256 webhook settled INR ${paidInvoice.totalInr.toLocaleString("en-IN")} (${paidInvoice.paymentReference}).`,
      });

      const employerNotif: InAppNotificationRecord = {
        id: generateUuidLikeId("ntf"),
        referenceCode: `YCS-NTF-${year}-${generateShortEntropyHex(3)}`,
        recipientRole: "employer",
        ...(paidInvoice.organizationId ? { recipientOrgId: paidInvoice.organizationId } : {}),
        recipientOrg: paidInvoice.clientOrganization,
        category: "PAYROLL_FINANCE",
        priority: "high",
        title: `Payment Settled — GST Invoice ${paidInvoice.invoiceNumber}`,
        message: `INR ${paidInvoice.totalInr.toLocaleString("en-IN")} settled via Razorpay (${paidInvoice.paymentReference}). Tax receipt ready in Billing.`,
        targetHref: "/portal",
        relatedRef: paidInvoice.invoiceNumber,
        isRead: false,
        createdAt: nowIso,
      };
      const adminNotif: InAppNotificationRecord = {
        id: generateUuidLikeId("ntf"),
        referenceCode: `YCS-NTF-${year}-${generateShortEntropyHex(3)}`,
        recipientRole: "admin",
        category: "PAYROLL_FINANCE",
        priority: "normal",
        title: `Billing Settled — ${paidInvoice.clientOrganization}`,
        message: `Invoice ${paidInvoice.invoiceNumber} marked Paid via webhook (${paidInvoice.paymentReference}).`,
        targetHref: "/portal",
        relatedRef: paidInvoice.invoiceNumber,
        isRead: false,
        createdAt: nowIso,
      };
      await upsertNotificationWithClient(client, employerNotif);
      await upsertNotificationWithClient(client, adminNotif);

      await upsertOutboxWithClient(client, {
        id: generateUuidLikeId("out"),
        eventType: "INVOICE_PAID_WEBHOOK",
        category: "PAYROLL_FINANCE",
        targetRef: paidInvoice.invoiceNumber,
        recipientScope: paidInvoice.clientOrganization,
        channel: "in_app",
        deliveryStatus: "DELIVERED_IN_APP",
        summary: `Confirmed Razorpay INR settlement for ${paidInvoice.invoiceNumber}.`,
        createdAt: nowIso,
      });
      await upsertOutboxWithClient(client, {
        id: generateUuidLikeId("out"),
        eventType: "INVOICE_PAID_ADMIN_COPY",
        category: "PAYROLL_FINANCE",
        targetRef: paidInvoice.invoiceNumber,
        recipientScope: "Admin Finance Governance",
        channel: "in_app",
        deliveryStatus: "DELIVERED_IN_APP",
        summary: `Recorded webhook settlement ledger entry for ${paidInvoice.invoiceNumber}.`,
        createdAt: nowIso,
      });

      const resolvedOrgId = paidInvoice.organizationId ?? paidOrder.organizationId ?? "";
      let clientContactEmail: string | null = null;
      if (resolvedOrgId) {
        const reqContactRes = await client.query<{ contact_email: string }>(
          `SELECT contact_email
           FROM private.ycs_employer_requirements
           WHERE organization_id = $1
           ORDER BY submitted_at DESC
           LIMIT 1`,
          [resolvedOrgId],
        );
        clientContactEmail = reqContactRes.rows[0]?.contact_email?.toLowerCase() ?? null;
        if (!clientContactEmail) {
          const memberContactRes = await client.query<{ email: string }>(
            `SELECT a.email
             FROM private.ycs_organization_memberships m
             JOIN private.ycs_auth_accounts a ON a.id = m.user_id
             WHERE m.organization_id = $1
               AND m.status = 'active'
               AND a.account_status = 'active'
             ORDER BY m.created_at ASC
             LIMIT 1`,
            [resolvedOrgId],
          );
          clientContactEmail = memberContactRes.rows[0]?.email?.toLowerCase() ?? null;
        }
      }

      return {
        ok: true,
        idempotentDuplicate: false,
        paymentOrder: paidOrder,
        invoice: paidInvoice,
        clientContactEmail,
      };
    },
    );

    if (!txResult.ok) {
      return null;
    }
    return txResult.value;
  } catch (err) {
    const pgErr = err as { code?: string; cause?: { code?: string } };
    const pgCode = pgErr?.code || pgErr?.cause?.code;
    if (pgCode === "23505") {
      return {
        ok: false,
        status: 409,
        error: "Invoice has already been settled by a concurrent payment.",
      };
    }
    throw err;
  }
}

