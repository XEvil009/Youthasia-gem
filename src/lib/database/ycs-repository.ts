import "server-only";

import { Client, type QueryResultRow } from "pg";
import type {
  DocumentRecord,
  InvoiceRecord,
  OutboxEventRecord,
  PaymentOrderRecord,
} from "@/modules/platform/types";

export interface PersistenceRuntimeStatus {
  postgresMode: "hyperdrive" | "direct_tls" | "preview_memory";
  supabaseConfigured: boolean;
  supabaseServiceConfigured: boolean;
  storageBucketReady: boolean;
  emailProviderReady: boolean;
  razorpayCheckoutReady: boolean;
  razorpayWebhookReady: boolean;
}

async function resolveHyperdriveConnectionString(): Promise<string | null> {
  try {
    const mod = await import("@opennextjs/cloudflare");
    const ctx = mod.getCloudflareContext() as {
      env?: { HYPERDRIVE_PRIVATE?: { connectionString?: string } };
    };
    const conn = ctx?.env?.HYPERDRIVE_PRIVATE?.connectionString?.trim();
    return conn || null;
  } catch {
    return null;
  }
}

function getDirectTlsDatabaseUrl(): string | null {
  const raw = process.env.YCS_DATABASE_URL?.trim();
  if (!raw) return null;
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== "postgres:" && parsed.protocol !== "postgresql:") {
      return null;
    }
    const sslMode = parsed.searchParams.get("sslmode");
    if (!sslMode || !["require", "verify-ca", "verify-full"].includes(sslMode)) {
      return null;
    }
    return raw;
  } catch {
    return null;
  }
}

export async function getPersistenceRuntimeStatus(): Promise<PersistenceRuntimeStatus> {
  const hyperdriveConn = await resolveHyperdriveConnectionString();
  const directTls = getDirectTlsDatabaseUrl();

  const supabaseConfigured = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() &&
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim(),
  );
  const supabaseServiceConfigured = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() &&
      process.env.SUPABASE_SERVICE_ROLE_KEY?.trim(),
  );

  return {
    postgresMode: hyperdriveConn
      ? "hyperdrive"
      : directTls
        ? "direct_tls"
        : "preview_memory",
    supabaseConfigured,
    supabaseServiceConfigured,
    storageBucketReady: supabaseServiceConfigured,
    emailProviderReady: Boolean(process.env.RESEND_API_KEY?.trim()),
    razorpayCheckoutReady: Boolean(
      process.env.RAZORPAY_KEY_ID?.trim() && process.env.RAZORPAY_KEY_SECRET?.trim(),
    ),
    razorpayWebhookReady: Boolean(process.env.RAZORPAY_WEBHOOK_SECRET?.trim()),
  };
}

export async function executeParameterizedSql<Row extends QueryResultRow>(
  sql: string,
  params: readonly unknown[] = [],
): Promise<{ ok: true; rows: Row[] } | { ok: false; skipped: boolean }> {
  const hyperdriveConn = await resolveHyperdriveConnectionString();
  const connectionString = hyperdriveConn ?? getDirectTlsDatabaseUrl();
  if (!connectionString) {
    return { ok: false, skipped: true };
  }

  const client = new Client({
    connectionString,
    application_name: hyperdriveConn ? "ycs-platform-hyperdrive" : "ycs-platform-node",
    connectionTimeoutMillis: 5_000,
    statement_timeout: 10_000,
    query_timeout: 12_000,
  });

  try {
    await client.connect();
    const res = await client.query<Row>(sql, [...params]);
    return { ok: true, rows: res.rows };
  } catch {
    return { ok: false, skipped: false };
  } finally {
    await client.end().catch(() => undefined);
  }
}

export async function syncDocumentMetadataToPostgres(doc: DocumentRecord): Promise<void> {
  await executeParameterizedSql(
    `INSERT INTO private.ycs_documents (
       id, reference_code, bucket, object_key, file_name, mime_type,
       size_bytes, category, owner_email, organization_name, related_ref,
       sha256_checksum, uploaded_at
     ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)
     ON CONFLICT (id) DO NOTHING`,
    [
      doc.id,
      doc.referenceCode,
      doc.bucket,
      doc.objectKey,
      doc.fileName,
      doc.mimeType,
      doc.sizeBytes,
      doc.category,
      doc.ownerEmail,
      doc.organizationName,
      doc.relatedRef,
      doc.sha256Checksum,
      doc.uploadedAt,
    ],
  );
}

export async function syncPaymentEventToPostgres(
  payment: PaymentOrderRecord,
  invoice: InvoiceRecord,
): Promise<void> {
  await executeParameterizedSql(
    `INSERT INTO private.ycs_invoices (
       id, invoice_number, client_organization, service_description,
       subtotal_inr, gst_inr, total_inr, currency, due_date,
       payment_reference, status, issued_at
     ) VALUES ($1,$2,$3,$4,$5,$6,$7,'INR',$8,$9,$10,$11)
     ON CONFLICT (id) DO UPDATE SET
       status = EXCLUDED.status,
       payment_reference = EXCLUDED.payment_reference`,
    [
      invoice.id,
      invoice.invoiceNumber,
      invoice.clientOrganization,
      invoice.serviceDescription,
      invoice.subtotalInr,
      invoice.gstInr,
      invoice.totalInr,
      invoice.dueDate,
      invoice.paymentReference,
      invoice.status,
      invoice.issuedAt,
    ],
  );

  await executeParameterizedSql(
    `INSERT INTO private.ycs_payment_events (
       id, invoice_id, invoice_number, client_organization,
       razorpay_order_id, razorpay_payment_id, webhook_event_id,
       amount_paise, currency, signature_verified, status,
       created_at, settled_at
     ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,'INR',$9,$10,$11,$12)
     ON CONFLICT (id) DO UPDATE SET
       razorpay_payment_id = EXCLUDED.razorpay_payment_id,
       webhook_event_id = EXCLUDED.webhook_event_id,
       signature_verified = EXCLUDED.signature_verified,
       status = EXCLUDED.status,
       settled_at = EXCLUDED.settled_at`,
    [
      payment.id,
      payment.invoiceId,
      payment.invoiceNumber,
      payment.clientOrganization,
      payment.razorpayOrderId,
      payment.razorpayPaymentId ?? null,
      payment.webhookEventId ?? null,
      payment.amountPaise,
      payment.signatureVerified,
      payment.status,
      payment.createdAt,
      payment.settledAt ?? null,
    ],
  );
}

export async function syncOutboxEventToPostgres(evt: OutboxEventRecord): Promise<void> {
  await executeParameterizedSql(
    `INSERT INTO private.ycs_outbox_events (
       id, event_type, category, target_ref, recipient_scope,
       channel, delivery_status, email_delivery_status, provider_message_id,
       summary, created_at
     ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
     ON CONFLICT (id) DO UPDATE SET
       delivery_status = EXCLUDED.delivery_status,
       email_delivery_status = EXCLUDED.email_delivery_status,
       provider_message_id = EXCLUDED.provider_message_id`,
    [
      evt.id,
      evt.eventType,
      evt.category,
      evt.targetRef,
      evt.recipientScope,
      evt.channel,
      evt.deliveryStatus,
      evt.emailDeliveryStatus ?? null,
      evt.providerMessageId ?? null,
      evt.summary,
      evt.createdAt,
    ],
  );
}
