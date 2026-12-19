import "server-only";

import { executeParameterizedSql, isDatabaseConfigured, mapInvoiceRow, mapPaymentOrderRow } from "@/lib/database/ycs-repository";
import { dbResolveActiveEmployerOrgIds } from "./organizations";
import type { InvoiceRecord, PaymentOrderRecord, SearchSessionScope } from "@/modules/platform/types";
/* ==================== INVOICES & PAYMENT ORDERS ==================== */

export async function dbListScopedInvoices(
  scope: SearchSessionScope,
): Promise<{ configured: boolean; invoices: InvoiceRecord[] }> {
  if (!(await isDatabaseConfigured())) {
    return { configured: false, invoices: [] };
  }

  if (scope.role === "staff" || scope.role === "admin") {
    const res = await executeParameterizedSql(
      `SELECT id, invoice_number, organization_id, client_organization, service_description,
              sac_code, seller_state, place_of_supply_state, buyer_gstin,
              gst_rate_pct, cgst_inr, sgst_inr, igst_inr, tax_regime,
              subtotal_inr, gst_inr, total_inr, due_date,
              payment_reference, status, issued_at
       FROM private.ycs_invoices
       ORDER BY issued_at DESC`,
      [],
      { operation: "list_all_invoices" },
    );
    return {
      configured: true,
      invoices: res.ok ? res.rows.map(mapInvoiceRow) : [],
    };
  }

  if (scope.role === "employer") {
    const orgIds = await dbResolveActiveEmployerOrgIds(scope);
    if (orgIds.length === 0) {
      return { configured: true, invoices: [] };
    }
    const res = await executeParameterizedSql(
      `SELECT id, invoice_number, organization_id, client_organization, service_description,
              sac_code, seller_state, place_of_supply_state, buyer_gstin,
              gst_rate_pct, cgst_inr, sgst_inr, igst_inr, tax_regime,
              subtotal_inr, gst_inr, total_inr, due_date,
              payment_reference, status, issued_at
       FROM private.ycs_invoices
       WHERE organization_id = ANY($1::text[])
       ORDER BY issued_at DESC`,
      [orgIds],
      { operation: "list_employer_invoices" },
    );
    return {
      configured: true,
      invoices: res.ok ? res.rows.map(mapInvoiceRow) : [],
    };
  }

  return { configured: true, invoices: [] };
}

export async function dbGetInvoiceById(
  id: string,
): Promise<{ configured: boolean; invoice: InvoiceRecord | null }> {
  if (!(await isDatabaseConfigured())) {
    return { configured: false, invoice: null };
  }
  const res = await executeParameterizedSql(
    `SELECT id, invoice_number, organization_id, client_organization, service_description,
            sac_code, seller_state, place_of_supply_state, buyer_gstin,
            gst_rate_pct, cgst_inr, sgst_inr, igst_inr, tax_regime,
            subtotal_inr, gst_inr, total_inr, due_date,
            payment_reference, status, issued_at
     FROM private.ycs_invoices
     WHERE id = $1
     LIMIT 1`,
    [id],
    { operation: "get_invoice_by_id" },
  );
  return {
    configured: true,
    invoice: res.ok && res.rows[0] ? mapInvoiceRow(res.rows[0]) : null,
  };
}

export async function dbGetNextInvoiceSequenceHint(): Promise<number> {
  const res = await executeParameterizedSql<{ cnt: number }>(
    `SELECT count(*)::int AS cnt FROM private.ycs_invoices`,
    [],
    { operation: "count_invoices", throwOnError: false },
  );
  if (!res.ok) return 20;
  return (res.rows[0]?.cnt ?? 0) + 20;
}

export async function dbListScopedPaymentOrders(
  scope: SearchSessionScope,
): Promise<{ configured: boolean; paymentOrders: PaymentOrderRecord[] }> {
  if (!(await isDatabaseConfigured())) {
    return { configured: false, paymentOrders: [] };
  }

  if (scope.role === "staff" || scope.role === "admin") {
    const res = await executeParameterizedSql(
      `SELECT id, invoice_id, invoice_number, organization_id, client_organization,
              razorpay_order_id, razorpay_payment_id, webhook_event_id,
              amount_paise, signature_verified, status, created_at, settled_at
       FROM private.ycs_payment_events
       ORDER BY created_at DESC`,
      [],
      { operation: "list_all_payment_orders" },
    );
    return {
      configured: true,
      paymentOrders: res.ok ? res.rows.map(mapPaymentOrderRow) : [],
    };
  }

  if (scope.role === "employer") {
    const orgIds = await dbResolveActiveEmployerOrgIds(scope);
    if (orgIds.length === 0) {
      return { configured: true, paymentOrders: [] };
    }
    const res = await executeParameterizedSql(
      `SELECT id, invoice_id, invoice_number, organization_id, client_organization,
              razorpay_order_id, razorpay_payment_id, webhook_event_id,
              amount_paise, signature_verified, status, created_at, settled_at
       FROM private.ycs_payment_events
       WHERE organization_id = ANY($1::text[])
       ORDER BY created_at DESC`,
      [orgIds],
      { operation: "list_employer_payment_orders" },
    );
    return {
      configured: true,
      paymentOrders: res.ok ? res.rows.map(mapPaymentOrderRow) : [],
    };
  }

  return { configured: true, paymentOrders: [] };
}

