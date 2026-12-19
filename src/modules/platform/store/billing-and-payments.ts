import {
  calculateIndiaGstBreakdown,
} from "../compliance";
import type {
  InvoiceRecord,
  InvoiceStatus,
  OrganizationRecord,
  PaymentOrderRecord,
  SearchSessionScope,
} from "../types";
import {
  getOrganizationStore,
  getInvoiceStore,
  getPaymentOrderStore,
  randomHexUpper,
  nextEntityId,
  appendAuditLog,
  dispatchNotificationEvent,
} from "./state";
import {
  getActiveEmployerOrganizationIds,
} from "./organizations";

export function listInvoices(): InvoiceRecord[] {
  return [...getInvoiceStore()];
}

export function createInvoice(input: {
  organizationId?: unknown;
  clientOrganization?: unknown;
  serviceDescription?: unknown;
  subtotalInr?: unknown;
  dueDate?: unknown;
  sacCode?: unknown;
  placeOfSupplyState?: unknown;
  buyerGstin?: unknown;
  gstRatePct?: unknown;
  organizationOverride?: OrganizationRecord | null;
  nextSequenceHint?: number;
  skipStoreInsert?: boolean;
}): { ok: true; record: InvoiceRecord } | { ok: false; error: string } {
  const organizationId =
    typeof input.organizationId === "string" && input.organizationId.trim()
      ? input.organizationId.trim()
      : undefined;
  let clientOrganization =
    typeof input.clientOrganization === "string" ? input.clientOrganization.trim() : "";
  if (!clientOrganization && organizationId) {
    clientOrganization =
      input.organizationOverride?.displayName ??
      getOrganizationStore().find((org) => org.id === organizationId)?.displayName ??
      "";
  }
  const serviceDescription =
    typeof input.serviceDescription === "string" ? input.serviceDescription.trim() : "";
  const subtotalInr = Number(input.subtotalInr);
  const dueDate =
    typeof input.dueDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(input.dueDate)
      ? input.dueDate
      : new Date(Date.now() + 15 * 86400000).toISOString().slice(0, 10);

  if (clientOrganization.length < 2) {
    return { ok: false, error: "Client organization is required." };
  }
  if (serviceDescription.length < 5) {
    return { ok: false, error: "Service description is required." };
  }
  if (!Number.isFinite(subtotalInr) || subtotalInr < 100) {
    return { ok: false, error: "Subtotal INR must be at least 100." };
  }

  const gstRatePct =
    input.gstRatePct !== undefined && input.gstRatePct !== null && String(input.gstRatePct).trim() !== ""
      ? Number(input.gstRatePct)
      : 18;
  const gstCalc = calculateIndiaGstBreakdown({
    subtotalInr: Math.round(subtotalInr),
    gstRatePct,
    placeOfSupplyState:
      typeof input.placeOfSupplyState === "string" ? input.placeOfSupplyState : undefined,
    buyerGstin:
      typeof input.buyerGstin === "string" ? input.buyerGstin : undefined,
    sacCode: typeof input.sacCode === "string" ? input.sacCode : undefined,
  });
  if (!gstCalc.ok) {
    return gstCalc;
  }

  const maxSeq =
    typeof input.nextSequenceHint === "number" && input.nextSequenceHint > 0
      ? input.nextSequenceHint
      : getInvoiceStore().reduce((max, item) => {
          const match = /\/(\d+)/.exec(item.invoiceNumber);
          return match ? Math.max(max, Number(match[1])) : max;
        }, 19) + 1;
  const seq = String(Math.max(maxSeq, getInvoiceStore().length + 20)).padStart(3, "0");

  const record: InvoiceRecord = {
    id: nextEntityId("inv"),
    invoiceNumber: `YCS/2026-27/${seq}-${randomHexUpper(2)}`,
    ...(organizationId ? { organizationId } : {}),
    clientOrganization,
    serviceDescription,
    sacCode: gstCalc.data.sacCode,
    sellerState: gstCalc.data.sellerState,
    placeOfSupplyState: gstCalc.data.placeOfSupplyState,
    ...(gstCalc.data.buyerGstin ? { buyerGstin: gstCalc.data.buyerGstin } : {}),
    gstRatePct: gstCalc.data.gstRatePct,
    cgstInr: gstCalc.data.cgstInr,
    sgstInr: gstCalc.data.sgstInr,
    igstInr: gstCalc.data.igstInr,
    taxRegime: gstCalc.data.taxRegime,
    subtotalInr: gstCalc.data.subtotalInr,
    gstInr: gstCalc.data.gstInr,
    totalInr: gstCalc.data.totalInr,
    dueDate,
    paymentReference: "",
    status: "Issued",
    issuedAt: new Date().toISOString().slice(0, 10),
  };

  if (!input.skipStoreInsert) {
    getInvoiceStore().unshift(record);
  }
  appendAuditLog(
    "Admin Governance",
    "INVOICE_ISSUED",
    record.invoiceNumber,
    `Issued GST (${record.taxRegime === "INTER_STATE" ? `IGST ${record.gstRatePct}%` : `CGST+SGST ${record.gstRatePct}%`}) invoice INR ${record.totalInr} to ${record.clientOrganization}.`,
  );
  dispatchNotificationEvent({
    eventType: "INVOICE_ISSUED",
    category: "PAYROLL_FINANCE",
    priority: "high",
    title: `GST Invoice ${record.invoiceNumber} Issued`,
    message: `INR ${record.totalInr.toLocaleString("en-IN")} (incl. ${record.gstRatePct}% GST · ${record.taxRegime === "INTER_STATE" ? "IGST" : "CGST+SGST"}) due on ${record.dueDate}.`,
    relatedRef: record.invoiceNumber,
    recipientRole: "employer",
    ...(record.organizationId ? { recipientOrgId: record.organizationId } : {}),
    recipientOrg: record.clientOrganization,
    recipientScopeLabel: "Client Organization",
    outboxSummary: `Issued billing alert for GST invoice ${record.invoiceNumber}.`,
  });

  return { ok: true, record };
}

export function updateInvoice(
  id: string,
  updates: { status?: InvoiceStatus; paymentReference?: string },
  targetOverride?: InvoiceRecord | null,
): InvoiceRecord | null {
  const target =
    targetOverride !== undefined
      ? targetOverride
        ? { ...targetOverride }
        : null
      : getInvoiceStore().find((item) => item.id === id) ?? null;
  if (!target) return null;
  if (updates.status) target.status = updates.status;
  if (typeof updates.paymentReference === "string") {
    target.paymentReference = updates.paymentReference.trim();
  }
  appendAuditLog(
    "Admin Governance",
    "INVOICE_UPDATED",
    target.invoiceNumber,
    `Updated invoice ${target.invoiceNumber} to ${target.status}${
      target.paymentReference ? ` (Ref: ${target.paymentReference})` : ""
    }.`,
  );
  if (updates.status === "Paid" || updates.status === "Overdue") {
    dispatchNotificationEvent({
      eventType: updates.status === "Paid" ? "INVOICE_PAID" : "INVOICE_OVERDUE",
      category: "PAYROLL_FINANCE",
      priority: updates.status === "Overdue" ? "urgent" : "normal",
      title: `Invoice ${target.invoiceNumber} — ${target.status}`,
      message: `Invoice ${target.invoiceNumber} for ${target.clientOrganization} is marked ${target.status}.`,
      relatedRef: target.invoiceNumber,
      recipientRole: "employer",
      ...(target.organizationId ? { recipientOrgId: target.organizationId } : {}),
      recipientOrg: target.clientOrganization,
      recipientScopeLabel: "Client Organization",
      outboxSummary: `Dispatched invoice ${updates.status.toLowerCase()} notice for ${target.invoiceNumber}.`,
    });
  }
  return target;
}

/* ==================== SUPPORT HELPDESK ==================== */

export function getInvoiceById(invoiceId: string): InvoiceRecord | null {
  const inv = getInvoiceStore().find((item) => item.id === invoiceId);
  return inv ? { ...inv } : null;
}

export function listScopedPaymentOrders(scope: SearchSessionScope): PaymentOrderRecord[] {
  if (
    scope.accountStatus === "suspended" ||
    scope.accountStatus === "pending_verification" ||
    scope.emailVerified === false
  ) {
    return [];
  }
  const orders = getPaymentOrderStore();
  if (scope.role === "staff" || scope.role === "admin") {
    return orders.map((item) => ({ ...item }));
  }
  if (scope.role === "employer" && scope.accountStatus === "active") {
    const activeOrgIds = getActiveEmployerOrganizationIds(scope);
    return orders
      .filter((item) => Boolean(item.organizationId && activeOrgIds.has(item.organizationId)))
      .map((item) => ({ ...item }));
  }
  return [];
}

export function createPaymentOrderForInvoice(input: {
  invoice: InvoiceRecord;
  razorpayOrderId: string;
  amountPaise: number;
  receipt: string;
  mode: "live_api" | "sandbox_preview";
  skipStoreInsert?: boolean;
}): PaymentOrderRecord {
  const record: PaymentOrderRecord = {
    id: nextEntityId("payord"),
    invoiceId: input.invoice.id,
    invoiceNumber: input.invoice.invoiceNumber,
    ...(input.invoice.organizationId ? { organizationId: input.invoice.organizationId } : {}),
    clientOrganization: input.invoice.clientOrganization,
    razorpayOrderId: input.razorpayOrderId,
    amountPaise: input.amountPaise,
    currency: "INR",
    receipt: input.receipt,
    signatureVerified: false,
    status: "created",
    mode: input.mode,
    createdAt: new Date().toISOString(),
  };

  if (!input.skipStoreInsert) {
    getPaymentOrderStore().unshift(record);
  }

  appendAuditLog(
    "Employer / Billing",
    "RAZORPAY_ORDER_CREATED",
    input.invoice.invoiceNumber,
    `Created Razorpay INR order ${input.razorpayOrderId} for INR ${input.invoice.totalInr.toLocaleString("en-IN")} (${input.mode}).`,
  );

  return { ...record };
}

export function findOpenPaymentOrderForInvoice(
  invoiceId: string,
  amountPaise: number,
): PaymentOrderRecord | null {
  const existing = getPaymentOrderStore().find(
    (item) =>
      item.invoiceId === invoiceId &&
      item.amountPaise === amountPaise &&
      item.status === "created",
  );
  return existing ? { ...existing } : null;
}

export function reconcileRazorpayWebhook(input: {
  eventType: string;
  webhookEventId: string;
  razorpayOrderId: string;
  razorpayPaymentId: string;
  amountPaise?: number;
  currency?: string;
}): {
  ok: true;
  idempotentDuplicate: boolean;
  paymentOrder?: PaymentOrderRecord;
  invoice?: InvoiceRecord;
} | {
  ok: false;
  status: 400 | 404 | 409 | 422;
  error: string;
} {
  const cleanPaymentId = input.razorpayPaymentId.trim();
  const cleanCurrency = input.currency?.trim().toUpperCase() ?? "";
  const orders = getPaymentOrderStore();
  const duplicateByEvent = orders.find(
    (item) =>
      (input.webhookEventId && item.webhookEventId === input.webhookEventId) ||
      (cleanPaymentId &&
        item.razorpayPaymentId === cleanPaymentId &&
        item.status === "paid"),
  );
  if (duplicateByEvent) {
    const inv = getInvoiceStore().find((i) => i.id === duplicateByEvent.invoiceId);
    return {
      ok: true,
      idempotentDuplicate: true,
      paymentOrder: { ...duplicateByEvent },
      ...(inv ? { invoice: { ...inv } } : {}),
    };
  }

  const order = orders.find((item) => item.razorpayOrderId === input.razorpayOrderId);
  if (!order) {
    return {
      ok: false,
      status: 404,
      error: "Matching Razorpay order was not found in YCS billing ledger.",
    };
  }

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

  const invoice = getInvoiceStore().find((i) => i.id === order.invoiceId);
  if (!invoice) {
    return {
      ok: false,
      status: 404,
      error: "Referenced GST invoice was not found.",
    };
  }

  const nowIso = new Date().toISOString();

  if (input.eventType === "payment.failed") {
    order.status = "failed";
    order.webhookEventId = input.webhookEventId;
    order.razorpayPaymentId = cleanPaymentId || order.razorpayPaymentId;
    order.signatureVerified = true;

    appendAuditLog(
      "Razorpay Webhook",
      "RAZORPAY_PAYMENT_FAILED",
      invoice.invoiceNumber,
      `Recorded failed Razorpay payment attempt for order ${order.razorpayOrderId}.`,
    );

    return {
      ok: true,
      idempotentDuplicate: false,
      paymentOrder: { ...order },
      invoice: { ...invoice },
    };
  }

  if (invoice.status === "Paid" || order.status === "paid") {
    return {
      ok: false,
      status: 409,
      error: "Invoice has already been settled and cannot be overwritten by a duplicate order.",
    };
  }

  order.status = "paid";
  order.signatureVerified = true;
  order.webhookEventId = input.webhookEventId;
  order.razorpayPaymentId = cleanPaymentId;
  order.settledAt = nowIso;

  invoice.status = "Paid";
  invoice.paymentReference = cleanPaymentId || order.razorpayOrderId;

  appendAuditLog(
    "Razorpay Webhook",
    "INVOICE_PAID_WEBHOOK",
    invoice.invoiceNumber,
    `Verified HMAC-SHA256 webhook settled INR ${invoice.totalInr.toLocaleString("en-IN")} (${invoice.paymentReference}).`,
  );

  dispatchNotificationEvent({
    eventType: "INVOICE_PAID_WEBHOOK",
    category: "PAYROLL_FINANCE",
    priority: "high",
    title: `Payment Settled — GST Invoice ${invoice.invoiceNumber}`,
    message: `INR ${invoice.totalInr.toLocaleString("en-IN")} settled via Razorpay (${invoice.paymentReference}). Tax receipt ready in Billing.`,
    relatedRef: invoice.invoiceNumber,
    recipientRole: "employer",
    ...(invoice.organizationId ? { recipientOrgId: invoice.organizationId } : {}),
    recipientOrg: invoice.clientOrganization,
    recipientScopeLabel: invoice.clientOrganization,
    outboxSummary: `Confirmed Razorpay INR settlement for ${invoice.invoiceNumber}.`,
  });

  dispatchNotificationEvent({
    eventType: "INVOICE_PAID_ADMIN_COPY",
    category: "PAYROLL_FINANCE",
    priority: "normal",
    title: `Billing Settled — ${invoice.clientOrganization}`,
    message: `Invoice ${invoice.invoiceNumber} marked Paid via webhook (${invoice.paymentReference}).`,
    relatedRef: invoice.invoiceNumber,
    recipientRole: "admin",
    recipientScopeLabel: "Admin Finance Governance",
    outboxSummary: `Recorded webhook settlement ledger entry for ${invoice.invoiceNumber}.`,
  });

  return {
    ok: true,
    idempotentDuplicate: false,
    paymentOrder: { ...order },
    invoice: { ...invoice },
  };
}

/* ==================== MULTI-INSTANCE HYDRATION & WRITE-THROUGH HELPERS ==================== */
