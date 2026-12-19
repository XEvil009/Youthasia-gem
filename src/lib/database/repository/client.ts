import "server-only";

import { NextResponse } from "next/server";
import { Client, type QueryResultRow } from "pg";
import { isProductionStrictMode } from "@/lib/config/production-guard";
import { reportServerError } from "@/lib/observability/error-tracker";
import type { AttendanceLedgerRecord, AuditLogEntry, BlogArticleRecord, DocumentRecord, EmployerRequirementRecord, EnquiryRecord, InAppNotificationRecord, InterviewRecord, InvoiceRecord, JobApplicationRecord, LeaveRequestRecord, NotificationPreferenceRecord, OrganizationMembershipRecord, OrganizationRecord, OutboxEventRecord, PartnerReferralRecord, PaymentOrderRecord, PayrollRecord, StaffingAssignmentRecord, SupportTicketRecord, TrainingRegistrationRecord, YcsJob } from "@/modules/platform/types";
export type RepoDomain =
  | "organizations"
  | "memberships"
  | "jobs"
  | "enquiries"
  | "applications"
  | "requirements"
  | "interviews"
  | "assignments"
  | "attendance"
  | "leave"
  | "payroll"
  | "invoices"
  | "payment_orders"
  | "support"
  | "training"
  | "partners"
  | "audit"
  | "blog"
  | "notifications"
  | "notification_prefs"
  | "outbox"
  | "documents";

export class DatabasePersistenceError extends Error {
  readonly operation: string;
  readonly statusCode = 503;

  constructor(operation: string, message: string, cause?: unknown) {
    super(message, cause !== undefined ? { cause } : undefined);
    this.name = "DatabasePersistenceError";
    this.operation = operation;
  }
}

export function isDatabasePersistenceError(
  error: unknown,
): error is DatabasePersistenceError {
  return error instanceof DatabasePersistenceError;
}

export function databaseErrorResponse(
  error: unknown,
  fallbackMessage = "Database persistence failed. Please retry shortly.",
): NextResponse {
  const detail =
    error instanceof DatabasePersistenceError
      ? error.message
      : fallbackMessage;
  void reportServerError({
    source: "server",
    severity: "error",
    route: "api/database",
    operation:
      error instanceof DatabasePersistenceError ? error.operation : "database_op",
    error,
    statusCode: 503,
  });
  return NextResponse.json(
    {
      error: detail,
      code: "DATABASE_PERSISTENCE_FAILED",
      retryable: true,
    },
    { status: 503 },
  );
}

export interface PersistenceRuntimeStatus {
  postgresMode: "hyperdrive" | "direct_tls" | "preview_memory";
  rateLimitStoreMode: "postgres_hyperdrive" | "postgres_direct_tls" | "preview_memory";
  supabaseConfigured: boolean;
  supabaseServiceConfigured: boolean;
  storageBucketReady: boolean;
  emailProviderReady: boolean;
  razorpayCheckoutReady: boolean;
  razorpayWebhookReady: boolean;
}

export interface PersistedAuthAccount {
  id: string;
  email: string;
  fullName: string;
  organizationId: string;
  organizationName: string;
  role: "candidate" | "employer" | "staff" | "admin";
  accountStatus: "active" | "pending_verification" | "pending_review" | "suspended";
  emailVerified: boolean;
  passwordHash: string;
  verificationCodeHash: string | null;
  verificationExpiresAt: string | null;
  verificationAttempts: number;
  resetTokenHash?: string | null;
  resetExpiresAt?: string | null;
  resetAttempts?: number;
  mfaEnabled?: boolean;
  mfaSecretEncrypted?: string | null;
  mfaRecoveryHashes?: string[];
  mfaLastStep?: number | null;
  tokenVersion?: number;
  createdAt: string;
}

export interface PersistedStaffInvite {
  id: string;
  email: string;
  role: "staff";
  organizationName: string;
  tokenHash: string;
  createdByEmail: string;
  expiresAt: string;
  consumedAt: string | null;
}

export interface MutationSyncBundle {
  organization?: OrganizationRecord | null;
  membership?: OrganizationMembershipRecord | null;
  job?: YcsJob | null;
  enquiry?: EnquiryRecord | null;
  application?: JobApplicationRecord | null;
  requirement?: EmployerRequirementRecord | null;
  interview?: InterviewRecord | null;
  assignment?: StaffingAssignmentRecord | null;
  attendance?: AttendanceLedgerRecord | null;
  leaveRequest?: LeaveRequestRecord | null;
  payroll?: PayrollRecord | null;
  invoice?: InvoiceRecord | null;
  paymentOrder?: PaymentOrderRecord | null;
  supportTicket?: SupportTicketRecord | null;
  trainingRegistration?: TrainingRegistrationRecord | null;
  partner?: PartnerReferralRecord | null;
  blogArticle?: BlogArticleRecord | null;
  document?: DocumentRecord | null;
  deleteDocumentId?: string | null;
  notifications?: readonly InAppNotificationRecord[];
  notificationPrefs?: NotificationPreferenceRecord | null;
  outboxEvents?: readonly OutboxEventRecord[];
  auditLogs?: readonly AuditLogEntry[];
}

export type RazorpayWebhookPostgresResult =
  | {
      ok: true;
      idempotentDuplicate: boolean;
      paymentOrder: PaymentOrderRecord;
      invoice: InvoiceRecord | null;
      clientContactEmail: string | null;
    }
  | {
      ok: false;
      status: 400 | 404 | 409 | 422;
      error: string;
    };

export function generateShortEntropyHex(byteCount = 3): string {
  const bytes = new Uint8Array(byteCount);
  globalThis.crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0"))
    .join("")
    .toUpperCase();
}

export function generateUuidLikeId(prefix: string): string {
  const uuid =
    typeof globalThis.crypto?.randomUUID === "function"
      ? globalThis.crypto.randomUUID().slice(0, 12)
      : generateShortEntropyHex(6).toLowerCase();
  return `${prefix}-${Date.now()}-${uuid}`;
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

async function resolveConnectionString(): Promise<{
  connectionString: string | null;
  isHyperdrive: boolean;
}> {
  const hyperdriveConn = await resolveHyperdriveConnectionString();
  if (hyperdriveConn) {
    return { connectionString: hyperdriveConn, isHyperdrive: true };
  }
  const directTls = getDirectTlsDatabaseUrl();
  return { connectionString: directTls, isHyperdrive: false };
}

export async function isDatabaseConfigured(): Promise<boolean> {
  const resolved = await resolveConnectionString();
  return Boolean(resolved.connectionString);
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

  const postgresMode = hyperdriveConn
    ? "hyperdrive"
    : directTls
      ? "direct_tls"
      : "preview_memory";

  return {
    postgresMode,
    rateLimitStoreMode:
      postgresMode === "hyperdrive"
        ? "postgres_hyperdrive"
        : postgresMode === "direct_tls"
          ? "postgres_direct_tls"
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

export async function withPostgresClient<T>(
  handler: (client: Client) => Promise<T>,
  options: { operation?: string; throwOnError?: boolean } = {},
): Promise<{ ok: true; value: T } | { ok: false; skipped: boolean }> {
  const operation = options.operation ?? "postgres_query";
  const throwOnError = options.throwOnError ?? true;

  const { connectionString, isHyperdrive } = await resolveConnectionString();
  if (!connectionString) {
    if (throwOnError && isProductionStrictMode()) {
      throw new DatabasePersistenceError(
        operation,
        "Database connection (HYPERDRIVE_PRIVATE or TLS YCS_DATABASE_URL) is required in production.",
      );
    }
    return { ok: false, skipped: true };
  }

  const client = new Client({
    connectionString,
    application_name: isHyperdrive ? "ycs-platform-hyperdrive" : "ycs-platform-node",
    connectionTimeoutMillis: 5_000,
    statement_timeout: 10_000,
    query_timeout: 12_000,
  });

  try {
    await client.connect();
    const value = await handler(client);
    return { ok: true, value };
  } catch (error) {
    if (error instanceof DatabasePersistenceError) {
      throw error;
    }
    if (!throwOnError) {
      return { ok: false, skipped: false };
    }
    throw new DatabasePersistenceError(
      operation,
      `PostgreSQL ${operation} failed.`,
      error,
    );
  } finally {
    await client.end().catch(() => undefined);
  }
}

export async function withPostgresTransaction<T>(
  operation: string,
  handler: (client: Client) => Promise<T>,
): Promise<{ ok: true; value: T } | { ok: false; skipped: true }> {
  const result = await withPostgresClient(
    async (client) => {
      await client.query("BEGIN");
      try {
        const value = await handler(client);
        await client.query("COMMIT");
        return value;
      } catch (err) {
        await client.query("ROLLBACK").catch(() => undefined);
        throw err;
      }
    },
    { operation, throwOnError: true },
  );
  if (!result.ok) {
    return { ok: false, skipped: true };
  }
  return result;
}

export async function executeParameterizedSql<Row extends QueryResultRow>(
  sql: string,
  params: readonly unknown[] = [],
  options: { operation?: string; throwOnError?: boolean } = {},
): Promise<{ ok: true; rows: Row[] } | { ok: false; skipped: boolean }> {
  const result = await withPostgresClient(
    async (client) => {
      const res = await client.query<Row>(sql, [...params]);
      return res.rows;
    },
    {
      operation: options.operation ?? "parameterized_sql",
      throwOnError: options.throwOnError ?? true,
    },
  );
  if (!result.ok) {
    return result;
  }
  return { ok: true, rows: result.value };
}

export function toIsoDate(val: unknown): string {
  if (val instanceof Date) return val.toISOString().slice(0, 10);
  return String(val ?? "").slice(0, 10);
}

export function toIsoTimestamp(val: unknown): string {
  if (val instanceof Date) return val.toISOString();
  return String(val ?? "");
}

