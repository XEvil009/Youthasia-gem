import "server-only";

import { NextResponse } from "next/server";
import { Client, type QueryResultRow } from "pg";
import {
  isDemoSeedAllowed,
  isProductionStrictMode,
} from "@/lib/config/production-guard";
import { reportServerError } from "@/lib/observability/error-tracker";
import {
  INITIAL_APPLICATIONS,
  INITIAL_ASSIGNMENTS,
  INITIAL_ATTENDANCE_RECORDS,
  INITIAL_AUDIT_LOGS,
  INITIAL_BLOG_ARTICLES,
  INITIAL_DOCUMENTS,
  INITIAL_EMPLOYER_REQUIREMENTS,
  INITIAL_ENQUIRIES,
  INITIAL_INTERVIEWS,
  INITIAL_INVOICES,
  INITIAL_LEAVE_REQUESTS,
  INITIAL_NOTIFICATIONS,
  INITIAL_ORGANIZATION_MEMBERSHIPS,
  INITIAL_ORGANIZATIONS,
  INITIAL_OUTBOX_EVENTS,
  INITIAL_PARTNERS,
  INITIAL_PAYMENT_ORDERS,
  INITIAL_PAYROLL_RUNS,
  INITIAL_SUPPORT_TICKETS,
  INITIAL_TRAINING_REGISTRATIONS,
  YCS_JOBS,
} from "@/modules/platform/data";
import {
  hydrateWorkspaceSnapshot,
  type WorkspaceSnapshot,
} from "@/modules/platform/store";
import type {
  AttendanceLedgerRecord,
  AuditLogEntry,
  BlogArticleRecord,
  BlogContentBlock,
  DocumentRecord,
  EmployerRequirementRecord,
  EnquiryRecord,
  InAppNotificationRecord,
  InterviewRecord,
  InvoiceRecord,
  JobApplicationRecord,
  LeaveRequestRecord,
  NotificationPreferenceRecord,
  OrganizationMembershipRecord,
  OrganizationMembershipState,
  OrganizationRecord,
  OrganizationStatus,
  OutboxEventRecord,
  PartnerReferralRecord,
  PaymentOrderRecord,
  PayrollRecord,
  StaffingAssignmentRecord,
  SupportTicketRecord,
  TrainingRegistrationRecord,
  YcsJob,
} from "@/modules/platform/types";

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

function generateShortEntropyHex(byteCount = 3): string {
  const bytes = new Uint8Array(byteCount);
  globalThis.crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0"))
    .join("")
    .toUpperCase();
}

function generateUuidLikeId(prefix: string): string {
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

async function withPostgresClient<T>(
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

async function withPostgresTransaction<T>(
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

/* ==================== PERSISTENT AUTH & RATE LIMIT REPOSITORY ==================== */

interface DbAuthRow extends QueryResultRow {
  id: string;
  email: string;
  full_name: string;
  organization_id: string | null;
  organization_name: string;
  role: PersistedAuthAccount["role"];
  account_status: PersistedAuthAccount["accountStatus"];
  email_verified: boolean;
  password_hash: string;
  verification_code_hash: string | null;
  verification_expires_at: Date | string | null;
  verification_attempts: number;
  reset_token_hash: string | null;
  reset_expires_at: Date | string | null;
  reset_attempts: number | null;
  mfa_enabled: boolean | null;
  mfa_secret_encrypted: string | null;
  mfa_recovery_hashes: unknown;
  mfa_last_step: string | number | null;
  token_version?: number | null;
  created_at: Date | string;
}

const AUTH_SELECT_COLUMNS = `id, email, full_name, organization_id, organization_name, role, account_status,
  email_verified, password_hash, verification_code_hash,
  verification_expires_at, verification_attempts,
  reset_token_hash, reset_expires_at, reset_attempts,
  mfa_enabled, mfa_secret_encrypted, mfa_recovery_hashes, mfa_last_step, token_version, created_at`;

function mapAuthRow(row: DbAuthRow): PersistedAuthAccount {
  const rawRecovery = Array.isArray(row.mfa_recovery_hashes)
    ? row.mfa_recovery_hashes.filter((item): item is string => typeof item === "string")
    : [];
  const lastStepNum =
    row.mfa_last_step !== null && row.mfa_last_step !== undefined
      ? Number(row.mfa_last_step)
      : null;
  const rawTokenVersion = Number(row.token_version ?? 1);

  return {
    id: row.id,
    email: row.email.toLowerCase(),
    fullName: row.full_name,
    organizationId: row.organization_id ?? "",
    organizationName: row.organization_name ?? "",
    role: row.role,
    accountStatus: row.account_status,
    emailVerified: Boolean(row.email_verified),
    passwordHash: row.password_hash,
    verificationCodeHash: row.verification_code_hash ?? null,
    verificationExpiresAt: row.verification_expires_at
      ? toIsoTimestamp(row.verification_expires_at)
      : null,
    verificationAttempts: Number(row.verification_attempts ?? 0),
    resetTokenHash: row.reset_token_hash ?? null,
    resetExpiresAt: row.reset_expires_at ? toIsoTimestamp(row.reset_expires_at) : null,
    resetAttempts: Number(row.reset_attempts ?? 0),
    mfaEnabled: Boolean(row.mfa_enabled),
    mfaSecretEncrypted: row.mfa_secret_encrypted ?? null,
    mfaRecoveryHashes: rawRecovery,
    mfaLastStep: Number.isFinite(lastStepNum) ? lastStepNum : null,
    tokenVersion:
      Number.isFinite(rawTokenVersion) && rawTokenVersion > 0 ? rawTokenVersion : 1,
    createdAt: toIsoTimestamp(row.created_at),
  };
}

export async function dbGetAuthAccountByEmail(
  email: string,
): Promise<PersistedAuthAccount | null | undefined> {
  const res = await executeParameterizedSql<DbAuthRow>(
    `SELECT ${AUTH_SELECT_COLUMNS}
     FROM private.ycs_auth_accounts
     WHERE lower(email) = lower($1)
     LIMIT 1`,
    [email.trim().toLowerCase()],
  );
  if (!res.ok) return res.skipped ? undefined : null;
  return res.rows[0] ? mapAuthRow(res.rows[0]) : null;
}

export async function dbGetAuthAccountById(
  id: string,
): Promise<PersistedAuthAccount | null | undefined> {
  const res = await executeParameterizedSql<DbAuthRow>(
    `SELECT ${AUTH_SELECT_COLUMNS}
     FROM private.ycs_auth_accounts
     WHERE id = $1
     LIMIT 1`,
    [id],
  );
  if (!res.ok) return res.skipped ? undefined : null;
  return res.rows[0] ? mapAuthRow(res.rows[0]) : null;
}

export async function dbFindAdminAccountEmail(): Promise<string | null | undefined> {
  const res = await executeParameterizedSql<{ email: string }>(
    `SELECT email FROM private.ycs_auth_accounts
     WHERE role = 'admin' AND account_status <> 'suspended'
     ORDER BY created_at ASC
     LIMIT 1`,
  );
  if (!res.ok) return res.skipped ? undefined : null;
  return res.rows[0]?.email?.toLowerCase() ?? null;
}

export async function dbHasAdminAccount(): Promise<boolean | undefined> {
  const res = await executeParameterizedSql<{ exists_admin: boolean }>(
    `SELECT EXISTS (
       SELECT 1 FROM private.ycs_auth_accounts WHERE role = 'admin'
     ) AS exists_admin`,
  );
  if (!res.ok) return undefined;
  return Boolean(res.rows[0]?.exists_admin);
}

export async function dbCountOtherActiveAdmins(
  excludeUserId: string,
): Promise<number | undefined> {
  const res = await executeParameterizedSql<{ cnt: number }>(
    `SELECT count(*)::int AS cnt
     FROM private.ycs_auth_accounts
     WHERE role = 'admin' AND account_status <> 'suspended' AND id <> $1`,
    [excludeUserId],
  );
  if (!res.ok) return undefined;
  return Number(res.rows[0]?.cnt ?? 0);
}

export async function dbListAuthAccounts(): Promise<PersistedAuthAccount[] | undefined> {
  const res = await executeParameterizedSql<DbAuthRow>(
    `SELECT ${AUTH_SELECT_COLUMNS}
     FROM private.ycs_auth_accounts
     ORDER BY created_at DESC`,
  );
  if (!res.ok) return undefined;
  return res.rows.map(mapAuthRow);
}

export async function dbCreateAuthAccount(
  account: PersistedAuthAccount,
): Promise<{ ok: true; conflict: false } | { ok: false; conflict: boolean; skipped: boolean }> {
  const res = await executeParameterizedSql<{ id: string }>(
    `INSERT INTO private.ycs_auth_accounts (
       id, email, full_name, organization_id, organization_name, role, account_status,
       email_verified, password_hash, verification_code_hash,
       verification_expires_at, verification_attempts, created_at, updated_at
     ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$13)
     ON CONFLICT (email) DO NOTHING
     RETURNING id`,
    [
      account.id,
      account.email.trim().toLowerCase(),
      account.fullName,
      account.organizationId ?? "",
      account.organizationName,
      account.role,
      account.accountStatus,
      account.emailVerified,
      account.passwordHash,
      account.verificationCodeHash,
      account.verificationExpiresAt,
      account.verificationAttempts,
      account.createdAt,
    ],
  );
  if (!res.ok) {
    return { ok: false, conflict: false, skipped: res.skipped };
  }
  if (res.rows.length === 0) {
    return { ok: false, conflict: true, skipped: false };
  }
  return { ok: true, conflict: false };
}

export async function dbUpdateAuthVerificationCode(
  userId: string,
  codeHash: string,
  expiresAt: string,
): Promise<boolean> {
  const res = await executeParameterizedSql(
    `UPDATE private.ycs_auth_accounts
     SET verification_code_hash = $2,
         verification_expires_at = $3,
         verification_attempts = 0,
         updated_at = now()
     WHERE id = $1`,
    [userId, codeHash, expiresAt],
  );
  return res.ok;
}

export async function dbIncrementAuthVerificationAttempts(userId: string): Promise<number | null> {
  const res = await executeParameterizedSql<{ verification_attempts: number }>(
    `UPDATE private.ycs_auth_accounts
     SET verification_attempts = verification_attempts + 1,
         updated_at = now()
     WHERE id = $1
     RETURNING verification_attempts`,
    [userId],
  );
  if (!res.ok || !res.rows[0]) return null;
  return Number(res.rows[0].verification_attempts);
}

export async function dbMarkAuthEmailVerified(
  userId: string,
  nextAccountStatus: PersistedAuthAccount["accountStatus"],
): Promise<PersistedAuthAccount | null | undefined> {
  const res = await executeParameterizedSql<DbAuthRow>(
    `UPDATE private.ycs_auth_accounts
     SET email_verified = true,
         account_status = $2,
         verification_code_hash = NULL,
         verification_expires_at = NULL,
         verification_attempts = 0,
         updated_at = now()
     WHERE id = $1
     RETURNING ${AUTH_SELECT_COLUMNS}`,
    [userId, nextAccountStatus],
  );
  if (!res.ok) return res.skipped ? undefined : null;
  return res.rows[0] ? mapAuthRow(res.rows[0]) : null;
}

export async function dbUpdateAuthAccountStatus(
  userId: string,
  accountStatus: PersistedAuthAccount["accountStatus"],
): Promise<PersistedAuthAccount | null | undefined> {
  const res = await executeParameterizedSql<DbAuthRow>(
    `UPDATE private.ycs_auth_accounts
     SET account_status = $2,
         token_version = CASE WHEN $2 = 'suspended' THEN token_version + 1 ELSE token_version END,
         updated_at = now()
     WHERE id = $1
     RETURNING ${AUTH_SELECT_COLUMNS}`,
    [userId, accountStatus],
  );
  if (!res.ok) return res.skipped ? undefined : null;
  return res.rows[0] ? mapAuthRow(res.rows[0]) : null;
}

export async function dbUpdateAuthAccountOrganization(
  userId: string,
  organizationId: string,
  organizationName: string,
): Promise<PersistedAuthAccount | null | undefined> {
  const res = await executeParameterizedSql<DbAuthRow>(
    `UPDATE private.ycs_auth_accounts
     SET organization_id = $2,
         organization_name = $3,
         updated_at = now()
     WHERE id = $1
     RETURNING ${AUTH_SELECT_COLUMNS}`,
    [userId, organizationId, organizationName],
  );
  if (!res.ok) return res.skipped ? undefined : null;
  return res.rows[0] ? mapAuthRow(res.rows[0]) : null;
}

export async function dbSetPasswordResetToken(
  userId: string,
  resetTokenHash: string,
  resetExpiresAt: string,
): Promise<boolean> {
  const res = await executeParameterizedSql(
    `UPDATE private.ycs_auth_accounts
     SET reset_token_hash = $2,
         reset_expires_at = $3,
         reset_attempts = 0,
         updated_at = now()
     WHERE id = $1`,
    [userId, resetTokenHash, resetExpiresAt],
  );
  return res.ok;
}

export async function dbIncrementPasswordResetAttempts(userId: string): Promise<number | null> {
  const res = await executeParameterizedSql<{ reset_attempts: number }>(
    `UPDATE private.ycs_auth_accounts
     SET reset_attempts = reset_attempts + 1,
         updated_at = now()
     WHERE id = $1
     RETURNING reset_attempts`,
    [userId],
  );
  if (!res.ok || !res.rows[0]) return null;
  return Number(res.rows[0].reset_attempts);
}

export async function dbCompletePasswordReset(
  userId: string,
  newPasswordHash: string,
  nextAccountStatus: PersistedAuthAccount["accountStatus"],
): Promise<PersistedAuthAccount | null | undefined> {
  const res = await executeParameterizedSql<DbAuthRow>(
    `UPDATE private.ycs_auth_accounts
     SET password_hash = $2,
         email_verified = true,
         account_status = $3,
         reset_token_hash = NULL,
         reset_expires_at = NULL,
         reset_attempts = 0,
         token_version = token_version + 1,
         updated_at = now()
     WHERE id = $1
     RETURNING ${AUTH_SELECT_COLUMNS}`,
    [userId, newPasswordHash, nextAccountStatus],
  );
  if (!res.ok) return res.skipped ? undefined : null;
  return res.rows[0] ? mapAuthRow(res.rows[0]) : null;
}

export async function dbSetMfaConfiguration(
  userId: string,
  config: {
    mfaEnabled: boolean;
    mfaSecretEncrypted: string | null;
    mfaRecoveryHashes: readonly string[];
    mfaLastStep: number | null;
  },
): Promise<PersistedAuthAccount | null | undefined> {
  const res = await executeParameterizedSql<DbAuthRow>(
    `UPDATE private.ycs_auth_accounts
     SET mfa_enabled = $2,
         mfa_secret_encrypted = $3,
         mfa_recovery_hashes = $4::jsonb,
         mfa_last_step = $5,
         token_version = CASE WHEN $2 = false THEN token_version + 1 ELSE token_version END,
         updated_at = now()
     WHERE id = $1
     RETURNING ${AUTH_SELECT_COLUMNS}`,
    [
      userId,
      config.mfaEnabled,
      config.mfaSecretEncrypted,
      JSON.stringify(config.mfaRecoveryHashes),
      config.mfaLastStep,
    ],
  );
  if (!res.ok) return res.skipped ? undefined : null;
  return res.rows[0] ? mapAuthRow(res.rows[0]) : null;
}

export async function dbUpdateMfaStepAndRecovery(
  userId: string,
  updates: {
    mfaLastStep?: number | null;
    mfaRecoveryHashes?: readonly string[];
  },
): Promise<boolean> {
  const res = await executeParameterizedSql(
    `UPDATE private.ycs_auth_accounts
     SET mfa_last_step = COALESCE($2, mfa_last_step),
         mfa_recovery_hashes = COALESCE($3::jsonb, mfa_recovery_hashes),
         updated_at = now()
     WHERE id = $1`,
    [
      userId,
      updates.mfaLastStep ?? null,
      updates.mfaRecoveryHashes ? JSON.stringify(updates.mfaRecoveryHashes) : null,
    ],
  );
  return res.ok;
}

export async function dbEraseUserPersonalData(input: {
  userId: string;
  email: string;
}): Promise<{ deletedDocumentKeys: { bucket: string; objectKey: string }[] } | undefined> {
  const cleanEmail = input.email.trim().toLowerCase();
  const shortTag = input.userId.replace(/[^a-zA-Z0-9]/g, "").slice(-8) || "user";
  const redactedEmail = `dpdp-erased-${shortTag}@erased.invalid`;
  const redactedName = "Erased User (DPDP)";
  const redactedPhone = "[ERASED]";

  const txResult = await withPostgresTransaction("dpdp_erase_user_data", async (client) => {
    const docRows = await client.query<{ bucket: string; object_key: string }>(
      `DELETE FROM private.ycs_documents
       WHERE lower(owner_email) = lower($1)
       RETURNING bucket, object_key`,
      [cleanEmail],
    );
    const deletedDocumentKeys = docRows.rows.map((r) => ({
      bucket: String(r.bucket),
      objectKey: String(r.object_key),
    }));

    await client.query(
      `DELETE FROM private.ycs_notifications WHERE lower(recipient_email) = lower($1)`,
      [cleanEmail],
    );
    await client.query(
      `DELETE FROM private.ycs_notification_preferences WHERE lower(email) = lower($1)`,
      [cleanEmail],
    );
    await client.query(
      `DELETE FROM private.ycs_staff_invitations WHERE lower(email) = lower($1)`,
      [cleanEmail],
    );
    await client.query(
      `DELETE FROM private.ycs_organization_memberships WHERE user_id = $1`,
      [input.userId],
    );
    await client.query(
      `DELETE FROM private.ycs_auth_rate_limits
       WHERE scope_key = $1 OR scope_key = $2 OR scope_key = $3 OR scope_key = $4`,
      [
        `login:email:${cleanEmail}`,
        `otp:user:${input.userId}`,
        `otp:user:${cleanEmail}`,
        `pwdreset:email:${cleanEmail}`,
      ],
    );

    const appRows = await client.query<{ id: string }>(
      `UPDATE private.ycs_applications
       SET candidate_name = $3,
           candidate_email = $4,
           candidate_phone = $5,
           cv_summary = 'Personal details erased under India DPDP data deletion request.',
           candidate_user_id = NULL
       WHERE candidate_user_id = $1 OR lower(candidate_email) = lower($2)
       RETURNING id`,
      [input.userId, cleanEmail, redactedName, redactedEmail, redactedPhone],
    );
    const erasedAppIds = appRows.rows.map((r) => r.id);
    if (erasedAppIds.length > 0) {
      await client.query(
        `UPDATE private.ycs_interviews
         SET candidate_name = $2
         WHERE application_id = ANY($1::text[])`,
        [erasedAppIds, redactedName],
      );
    }

    await client.query(
      `UPDATE private.ycs_enquiries
       SET name = $2,
           email = $3,
           phone = $4,
           message = 'Enquiry personal data erased under DPDP compliance.'
       WHERE lower(email) = lower($1)`,
      [cleanEmail, redactedName, redactedEmail, redactedPhone],
    );

    await client.query(
      `UPDATE private.ycs_training_registrations
       SET learner_name = $2,
           learner_email = $3,
           learner_phone = $4
       WHERE lower(learner_email) = lower($1)`,
      [cleanEmail, redactedName, redactedEmail, redactedPhone],
    );

    await client.query(
      `UPDATE private.ycs_support_tickets
       SET requester_name = $2,
           requester_email = $3,
           message = 'Ticket personal data erased under DPDP compliance.'
       WHERE lower(requester_email) = lower($1)`,
      [cleanEmail, redactedName, redactedEmail],
    );

    await client.query(
      `UPDATE private.ycs_employer_requirements
       SET contact_name = $2,
           contact_email = $3,
           contact_phone = $4
       WHERE lower(contact_email) = lower($1)`,
      [cleanEmail, redactedName, redactedEmail, redactedPhone],
    );

    await client.query(
      `UPDATE private.ycs_staffing_assignments
       SET worker_name = $2,
           worker_email = NULL
       WHERE lower(worker_email) = lower($1)`,
      [cleanEmail, redactedName],
    );

    await client.query(
      `UPDATE private.ycs_leave_requests
       SET worker_name = $2,
           requester_email = $3,
           reason_summary = 'Personal details erased under DPDP compliance.'
       WHERE lower(requester_email) = lower($1)`,
      [cleanEmail, redactedName, redactedEmail],
    );

    await client.query(
      `DELETE FROM private.ycs_auth_accounts WHERE id = $1`,
      [input.userId],
    );

    await upsertAuditLogWithClient(client, {
      id: generateUuidLikeId("aud"),
      timestamp: new Date().toISOString(),
      actorRole: "Privacy Governance",
      action: "DPDP_ACCOUNT_DELETED",
      targetRef: input.userId,
      summary: `Completed DPDP personal data erasure and account closure for ${input.userId}.`,
    });

    return { deletedDocumentKeys };
  });

  if (!txResult.ok) return undefined;
  return txResult.value;
}

/* ---------- Persistent Organizations & Verified Memberships ---------- */

interface DbOrgRow extends QueryResultRow {
  id: string;
  display_name: string;
  legal_name: string;
  status: OrganizationStatus;
  verification_status: OrganizationRecord["verificationStatus"];
  created_by_user_id: string | null;
  created_at: Date | string;
}

interface DbMembershipRow extends QueryResultRow {
  id: string;
  organization_id: string;
  user_id: string;
  member_role: OrganizationMembershipRecord["memberRole"];
  status: OrganizationMembershipState;
  created_at: Date | string;
  updated_at: Date | string;
}

function mapOrganizationRow(r: DbOrgRow): OrganizationRecord {
  return {
    id: String(r.id),
    displayName: String(r.display_name),
    legalName: String(r.legal_name),
    status: r.status,
    verificationStatus: r.verification_status,
    ...(r.created_by_user_id ? { createdByUserId: String(r.created_by_user_id) } : {}),
    createdAt: toIsoTimestamp(r.created_at),
  };
}

function mapMembershipRow(r: DbMembershipRow): OrganizationMembershipRecord {
  return {
    id: String(r.id),
    organizationId: String(r.organization_id),
    userId: String(r.user_id),
    memberRole: r.member_role,
    status: r.status,
    createdAt: toIsoTimestamp(r.created_at),
    updatedAt: toIsoTimestamp(r.updated_at),
  };
}

async function upsertOrganizationWithClient(
  client: Client,
  org: OrganizationRecord,
): Promise<void> {
  await client.query(
    `INSERT INTO private.ycs_organizations (
       id, display_name, legal_name, status, verification_status,
       created_by_user_id, created_at, updated_at
     ) VALUES ($1,$2,$3,$4,$5,$6,$7,$7)
     ON CONFLICT (id) DO UPDATE SET
       display_name = EXCLUDED.display_name,
       status = EXCLUDED.status,
       verification_status = EXCLUDED.verification_status,
       updated_at = now()`,
    [
      org.id,
      org.displayName,
      org.legalName,
      org.status,
      org.verificationStatus,
      org.createdByUserId ?? null,
      org.createdAt,
    ],
  );
}

async function upsertMembershipWithClient(
  client: Client,
  mem: OrganizationMembershipRecord,
): Promise<void> {
  await client.query(
    `INSERT INTO private.ycs_organization_memberships (
       id, organization_id, user_id, member_role, status, created_at, updated_at
     ) VALUES ($1,$2,$3,$4,$5,$6,$7)
     ON CONFLICT (organization_id, user_id) DO UPDATE SET
       member_role = EXCLUDED.member_role,
       status = EXCLUDED.status,
       updated_at = now()`,
    [
      mem.id,
      mem.organizationId,
      mem.userId,
      mem.memberRole,
      mem.status,
      mem.createdAt,
      mem.updatedAt,
    ],
  );
}

export async function dbCreateOrganizationWithMembership(input: {
  organization: OrganizationRecord;
  membership: OrganizationMembershipRecord;
}): Promise<boolean> {
  const tx = await withPostgresTransaction("create_org_and_membership", async (client) => {
    await upsertOrganizationWithClient(client, input.organization);
    await upsertMembershipWithClient(client, input.membership);
  });
  return tx.ok;
}

export async function dbListOrganizations(): Promise<OrganizationRecord[] | undefined> {
  const res = await executeParameterizedSql<DbOrgRow>(
    `SELECT id, display_name, legal_name, status, verification_status, created_by_user_id, created_at
     FROM private.ycs_organizations
     ORDER BY created_at DESC`,
  );
  if (!res.ok) return undefined;
  return res.rows.map(mapOrganizationRow);
}

export async function dbGetOrganizationById(
  organizationId: string,
): Promise<OrganizationRecord | null | undefined> {
  const res = await executeParameterizedSql<DbOrgRow>(
    `SELECT id, display_name, legal_name, status, verification_status, created_by_user_id, created_at
     FROM private.ycs_organizations
     WHERE id = $1
     LIMIT 1`,
    [organizationId],
  );
  if (!res.ok) return res.skipped ? undefined : null;
  return res.rows[0] ? mapOrganizationRow(res.rows[0]) : null;
}

export async function dbListMembershipsForUser(
  userId: string,
): Promise<OrganizationMembershipRecord[] | undefined> {
  const res = await executeParameterizedSql<DbMembershipRow>(
    `SELECT m.id, m.organization_id, m.user_id, m.member_role,
            CASE
              WHEN o.status = 'active' THEN m.status
              WHEN o.status = 'suspended' THEN 'suspended'
              ELSE m.status
            END AS status,
            m.created_at, m.updated_at
     FROM private.ycs_organization_memberships m
     JOIN private.ycs_organizations o ON o.id = m.organization_id
     WHERE m.user_id = $1
     ORDER BY m.created_at DESC`,
    [userId],
  );
  if (!res.ok) return undefined;
  return res.rows.map(mapMembershipRow);
}

export async function dbUpdateOrganizationAndMembershipStatus(input: {
  organizationId: string;
  userId: string;
  organizationStatus: OrganizationStatus;
  verificationStatus: OrganizationRecord["verificationStatus"];
  membershipStatus: OrganizationMembershipState;
}): Promise<boolean> {
  const tx = await withPostgresTransaction("update_org_membership_status", async (client) => {
    await client.query(
      `UPDATE private.ycs_organizations
       SET status = $2,
           verification_status = $3,
           updated_at = now()
       WHERE id = $1`,
      [input.organizationId, input.organizationStatus, input.verificationStatus],
    );
    await client.query(
      `UPDATE private.ycs_organization_memberships
       SET status = $3,
           updated_at = now()
       WHERE organization_id = $1 AND user_id = $2`,
      [input.organizationId, input.userId, input.membershipStatus],
    );
  });
  return tx.ok;
}

export async function dbSetUserOrganizationMembership(
  membership: OrganizationMembershipRecord,
): Promise<boolean> {
  const res = await withPostgresTransaction("set_user_org_membership", async (client) => {
    await upsertMembershipWithClient(client, membership);
  });
  return res.ok;
}

export async function dbFindActiveOrganizationContactEmail(
  organizationId: string,
): Promise<string | null | undefined> {
  if (!organizationId.trim()) return null;
  const res = await executeParameterizedSql<{ email: string }>(
    `SELECT a.email
     FROM private.ycs_organization_memberships m
     JOIN private.ycs_auth_accounts a ON a.id = m.user_id
     WHERE m.organization_id = $1
       AND m.status = 'active'
       AND a.account_status = 'active'
     ORDER BY m.created_at ASC
     LIMIT 1`,
    [organizationId.trim()],
  );
  if (!res.ok) return res.skipped ? undefined : null;
  if (res.rows[0]?.email) {
    return res.rows[0].email.toLowerCase();
  }
  const reqRes = await executeParameterizedSql<{ contact_email: string }>(
    `SELECT contact_email
     FROM private.ycs_employer_requirements
     WHERE organization_id = $1
     ORDER BY submitted_at DESC
     LIMIT 1`,
    [organizationId.trim()],
  );
  if (!reqRes.ok) return reqRes.skipped ? undefined : null;
  return reqRes.rows[0]?.contact_email?.toLowerCase() ?? null;
}

/* ---------- Persistent Staff Invitations ---------- */

interface DbInviteRow extends QueryResultRow {
  id: string;
  email: string;
  role: "staff";
  organization_name: string;
  token_hash: string;
  created_by_email: string;
  expires_at: Date | string;
  consumed_at: Date | string | null;
}

function mapInviteRow(row: DbInviteRow): PersistedStaffInvite {
  return {
    id: row.id,
    email: row.email.toLowerCase(),
    role: row.role,
    organizationName: row.organization_name,
    tokenHash: row.token_hash,
    createdByEmail: row.created_by_email,
    expiresAt: toIsoTimestamp(row.expires_at),
    consumedAt: row.consumed_at ? toIsoTimestamp(row.consumed_at) : null,
  };
}

export async function dbInsertStaffInvite(invite: PersistedStaffInvite): Promise<boolean> {
  const res = await executeParameterizedSql(
    `INSERT INTO private.ycs_staff_invitations (
       id, email, role, organization_name, token_hash,
       created_by_email, expires_at, consumed_at
     ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
    [
      invite.id,
      invite.email.toLowerCase(),
      invite.role,
      invite.organizationName,
      invite.tokenHash,
      invite.createdByEmail,
      invite.expiresAt,
      invite.consumedAt,
    ],
  );
  return res.ok;
}

export async function dbListStaffInvites(): Promise<PersistedStaffInvite[] | undefined> {
  const res = await executeParameterizedSql<DbInviteRow>(
    `SELECT id, email, role, organization_name, token_hash,
            created_by_email, expires_at, consumed_at
     FROM private.ycs_staff_invitations
     ORDER BY created_at DESC`,
  );
  if (!res.ok) return undefined;
  return res.rows.map(mapInviteRow);
}

export async function dbFindStaffInviteByTokenHash(
  tokenHash: string,
): Promise<PersistedStaffInvite | null | undefined> {
  const res = await executeParameterizedSql<DbInviteRow>(
    `SELECT id, email, role, organization_name, token_hash,
            created_by_email, expires_at, consumed_at
     FROM private.ycs_staff_invitations
     WHERE token_hash = $1
     LIMIT 1`,
    [tokenHash],
  );
  if (!res.ok) return res.skipped ? undefined : null;
  return res.rows[0] ? mapInviteRow(res.rows[0]) : null;
}

export async function dbConsumeStaffInvite(
  inviteId: string,
): Promise<PersistedStaffInvite | null | undefined> {
  const res = await executeParameterizedSql<DbInviteRow>(
    `UPDATE private.ycs_staff_invitations
     SET consumed_at = now()
     WHERE id = $1
       AND consumed_at IS NULL
       AND expires_at > now()
     RETURNING id, email, role, organization_name, token_hash,
               created_by_email, expires_at, consumed_at`,
    [inviteId],
  );
  if (!res.ok) return res.skipped ? undefined : null;
  return res.rows[0] ? mapInviteRow(res.rows[0]) : null;
}

/* ---------- Persistent Auth Rate Limits ---------- */

interface DbRateLimitRow extends QueryResultRow {
  scope_key: string;
  attempt_count: number;
  window_started_at: Date | string;
  locked_until: Date | string | null;
}

export async function dbCheckRateLimit(
  scopeKey: string,
  nowMs = Date.now(),
): Promise<{ allowed: boolean; retryAfterSeconds: number } | undefined> {
  const res = await executeParameterizedSql<DbRateLimitRow>(
    `SELECT scope_key, attempt_count, window_started_at, locked_until
     FROM private.ycs_auth_rate_limits
     WHERE scope_key = $1
     LIMIT 1`,
    [scopeKey],
  );
  if (!res.ok) return undefined;
  const row = res.rows[0];
  if (!row || !row.locked_until) {
    return { allowed: true, retryAfterSeconds: 0 };
  }
  const lockedMs = new Date(toIsoTimestamp(row.locked_until)).getTime();
  if (lockedMs > nowMs) {
    return {
      allowed: false,
      retryAfterSeconds: Math.max(1, Math.ceil((lockedMs - nowMs) / 1000)),
    };
  }
  return { allowed: true, retryAfterSeconds: 0 };
}

export async function dbRecordRateLimitFailure(input: {
  scopeKey: string;
  windowMs: number;
  maxAttempts: number;
  lockoutMs: number;
  nowMs?: number;
}): Promise<{ allowed: boolean; retryAfterSeconds: number } | undefined> {
  const nowMs = input.nowMs ?? Date.now();
  const nowIso = new Date(nowMs).toISOString();
  const cutoffIso = new Date(nowMs - input.windowMs).toISOString();
  const lockIso = new Date(nowMs + input.lockoutMs).toISOString();

  const res = await executeParameterizedSql<DbRateLimitRow>(
    `INSERT INTO private.ycs_auth_rate_limits (
       scope_key, attempt_count, window_started_at, locked_until, updated_at
     ) VALUES ($1, 1, $2::timestamptz, CASE WHEN 1 >= $3 THEN $4::timestamptz ELSE NULL END, $2::timestamptz)
     ON CONFLICT (scope_key) DO UPDATE SET
       attempt_count = CASE
         WHEN private.ycs_auth_rate_limits.window_started_at < $5::timestamptz
           OR (private.ycs_auth_rate_limits.locked_until IS NOT NULL AND private.ycs_auth_rate_limits.locked_until <= $2::timestamptz)
         THEN 1
         ELSE private.ycs_auth_rate_limits.attempt_count + 1
       END,
       window_started_at = CASE
         WHEN private.ycs_auth_rate_limits.window_started_at < $5::timestamptz
           OR (private.ycs_auth_rate_limits.locked_until IS NOT NULL AND private.ycs_auth_rate_limits.locked_until <= $2::timestamptz)
         THEN $2::timestamptz
         ELSE private.ycs_auth_rate_limits.window_started_at
       END,
       locked_until = CASE
         WHEN (
           CASE
             WHEN private.ycs_auth_rate_limits.window_started_at < $5::timestamptz
               OR (private.ycs_auth_rate_limits.locked_until IS NOT NULL AND private.ycs_auth_rate_limits.locked_until <= $2::timestamptz)
             THEN 1
             ELSE private.ycs_auth_rate_limits.attempt_count + 1
           END
         ) >= $3 THEN $4::timestamptz
         ELSE NULL
       END,
       updated_at = $2::timestamptz
     RETURNING scope_key, attempt_count, window_started_at, locked_until`,
    [input.scopeKey, nowIso, input.maxAttempts, lockIso, cutoffIso],
  );
  if (!res.ok || !res.rows[0]) return undefined;
  const row = res.rows[0];
  if (row.locked_until) {
    const lockedMs = new Date(toIsoTimestamp(row.locked_until)).getTime();
    if (lockedMs > nowMs) {
      return {
        allowed: false,
        retryAfterSeconds: Math.max(1, Math.ceil((lockedMs - nowMs) / 1000)),
      };
    }
  }
  return { allowed: true, retryAfterSeconds: 0 };
}

export async function dbClearRateLimit(scopeKey: string): Promise<void> {
  await executeParameterizedSql(
    `DELETE FROM private.ycs_auth_rate_limits WHERE scope_key = $1`,
    [scopeKey],
  );
}

/* ==================== OPERATIONAL TABLES WRITE-THROUGH & ATOMIC TRANSACTIONS ==================== */

async function upsertJobWithClient(client: Client, job: YcsJob): Promise<void> {
  await client.query(
    `INSERT INTO private.ycs_jobs (
       id, slug, title, organization_id, employer_display, industry, city, state,
       work_mode, employment_type, experience_level, experience_range,
       salary_min_inr, salary_max_inr, compensation_period, salary_disclosed,
       published_at, closing_date, status, summary, responsibilities,
       qualifications, required_documents, featured
     ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21::jsonb,$22::jsonb,$23::jsonb,$24)
     ON CONFLICT (id) DO UPDATE SET
       organization_id = COALESCE(EXCLUDED.organization_id, private.ycs_jobs.organization_id),
       status = EXCLUDED.status,
       updated_at = now()`,
    [
      job.id,
      job.slug,
      job.title,
      job.organizationId ?? null,
      job.employerDisplay,
      job.industry,
      job.city,
      job.state,
      job.workMode,
      job.employmentType,
      job.experienceLevel,
      job.experienceRange,
      job.salaryMinInr,
      job.salaryMaxInr,
      job.compensationPeriod,
      job.salaryDisclosed,
      job.publishedAt,
      job.closingDate,
      job.status,
      job.summary,
      JSON.stringify(job.responsibilities),
      JSON.stringify(job.qualifications),
      JSON.stringify(job.requiredDocuments),
      job.featured,
    ],
  );
}

async function upsertApplicationWithClient(
  client: Client,
  app: JobApplicationRecord,
): Promise<void> {
  await client.query(
    `INSERT INTO private.ycs_applications (
       id, reference_code, job_id, job_slug, job_title, organization_id, employer_display,
       candidate_name, candidate_email, candidate_user_id, candidate_phone,
       current_location, experience_years, notice_period, cv_summary,
       consent_accepted, stage, submitted_at
     ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18)
     ON CONFLICT (id) DO UPDATE SET
       stage = EXCLUDED.stage,
       organization_id = COALESCE(EXCLUDED.organization_id, private.ycs_applications.organization_id),
       candidate_user_id = COALESCE(EXCLUDED.candidate_user_id, private.ycs_applications.candidate_user_id)`,
    [
      app.id,
      app.referenceCode,
      app.jobId,
      app.jobSlug,
      app.jobTitle,
      app.organizationId ?? null,
      app.employerDisplay,
      app.candidateName,
      app.candidateEmail,
      app.candidateUserId ?? null,
      app.candidatePhone,
      app.currentLocation,
      app.experienceYears,
      app.noticePeriod,
      app.cvSummary,
      app.consentAccepted,
      app.stage,
      app.submittedAt,
    ],
  );
}

async function upsertInterviewWithClient(
  client: Client,
  item: InterviewRecord,
): Promise<void> {
  await client.query(
    `INSERT INTO private.ycs_interviews (
       id, reference_code, application_id, candidate_name, job_title,
       organization_id, employer_display, scheduled_at, mode, location_or_link,
       interviewer, status, outcome_notes
     ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)
     ON CONFLICT (id) DO UPDATE SET
       status = EXCLUDED.status,
       outcome_notes = EXCLUDED.outcome_notes,
       organization_id = COALESCE(EXCLUDED.organization_id, private.ycs_interviews.organization_id)`,
    [
      item.id,
      item.referenceCode,
      item.applicationId,
      item.candidateName,
      item.jobTitle,
      item.organizationId ?? null,
      item.employerDisplay,
      item.scheduledAt,
      item.mode,
      item.locationOrLink,
      item.interviewer,
      item.status,
      item.outcomeNotes,
    ],
  );
}

async function upsertRequirementWithClient(
  client: Client,
  req: EmployerRequirementRecord,
): Promise<void> {
  await client.query(
    `INSERT INTO private.ycs_employer_requirements (
       id, reference_code, organization_id, organization_name, contact_name, contact_email,
       contact_phone, role_title, service_model, work_mode, headcount,
       location_city, budget_summary, notes, consent_accepted, status, submitted_at
     ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17)
     ON CONFLICT (id) DO UPDATE SET
       status = EXCLUDED.status,
       organization_id = COALESCE(EXCLUDED.organization_id, private.ycs_employer_requirements.organization_id)`,
    [
      req.id,
      req.referenceCode,
      req.organizationId ?? null,
      req.organizationName,
      req.contactName,
      req.contactEmail,
      req.contactPhone,
      req.roleTitle,
      req.serviceModel,
      req.workMode,
      req.headcount,
      req.locationCity,
      req.budgetSummary,
      req.notes,
      req.consentAccepted,
      req.status,
      req.submittedAt,
    ],
  );
}

async function upsertEnquiryWithClient(
  client: Client,
  enq: EnquiryRecord,
): Promise<void> {
  await client.query(
    `INSERT INTO private.ycs_enquiries (
       id, reference_code, name, email, phone, category, message,
       consent_accepted, status, created_at
     ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
     ON CONFLICT (id) DO UPDATE SET
       status = EXCLUDED.status`,
    [
      enq.id,
      enq.referenceCode,
      enq.name,
      enq.email,
      enq.phone,
      enq.category,
      enq.message,
      enq.consentAccepted,
      enq.status,
      enq.createdAt,
    ],
  );
}

async function upsertAssignmentWithClient(
  client: Client,
  asg: StaffingAssignmentRecord,
): Promise<void> {
  await client.query(
    `INSERT INTO private.ycs_staffing_assignments (
       id, reference_code, worker_name, worker_email, organization_id, client_organization,
       role_title, worksite_city, employer_of_record_note, start_date,
       monthly_gross_inr, status
     ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
     ON CONFLICT (id) DO UPDATE SET
       status = EXCLUDED.status,
       organization_id = COALESCE(EXCLUDED.organization_id, private.ycs_staffing_assignments.organization_id)`,
    [
      asg.id,
      asg.referenceCode,
      asg.workerName,
      asg.workerEmail ?? null,
      asg.organizationId ?? null,
      asg.clientOrganization,
      asg.roleTitle,
      asg.worksiteCity,
      asg.employerOfRecordNote,
      asg.startDate,
      asg.monthlyGrossInr,
      asg.status,
    ],
  );
}

async function upsertAttendanceWithClient(
  client: Client,
  att: AttendanceLedgerRecord,
): Promise<void> {
  await client.query(
    `INSERT INTO private.ycs_attendance_records (
       id, reference_code, assignment_id, worker_name, worker_email,
       organization_id, client_organization, period_label, work_date, status, source,
       note, reviewed_by, updated_at
     ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)
     ON CONFLICT (id) DO UPDATE SET
       status = EXCLUDED.status,
       reviewed_by = EXCLUDED.reviewed_by,
       updated_at = EXCLUDED.updated_at,
       organization_id = COALESCE(EXCLUDED.organization_id, private.ycs_attendance_records.organization_id)`,
    [
      att.id,
      att.referenceCode,
      att.assignmentId,
      att.workerName,
      att.workerEmail ?? null,
      att.organizationId ?? null,
      att.clientOrganization,
      att.periodLabel,
      att.workDate,
      att.status,
      att.source,
      att.note,
      att.reviewedBy,
      att.updatedAt,
    ],
  );
}

async function upsertLeaveWithClient(
  client: Client,
  lev: LeaveRequestRecord,
): Promise<void> {
  await client.query(
    `INSERT INTO private.ycs_leave_requests (
       id, reference_code, assignment_id, requester_email, worker_name,
       organization_id, client_organization, leave_type, start_date, end_date,
       days_requested, reason_summary, status, reviewed_by, reviewed_at, created_at
     ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16)
     ON CONFLICT (id) DO UPDATE SET
       status = EXCLUDED.status,
       reviewed_by = EXCLUDED.reviewed_by,
       reviewed_at = EXCLUDED.reviewed_at,
       organization_id = COALESCE(EXCLUDED.organization_id, private.ycs_leave_requests.organization_id)`,
    [
      lev.id,
      lev.referenceCode,
      lev.assignmentId,
      lev.requesterEmail,
      lev.workerName,
      lev.organizationId ?? null,
      lev.clientOrganization,
      lev.leaveType,
      lev.startDate,
      lev.endDate,
      lev.daysRequested,
      lev.reasonSummary,
      lev.status,
      lev.reviewedBy,
      lev.reviewedAt ? lev.reviewedAt : null,
      lev.createdAt,
    ],
  );
}

async function upsertPayrollWithClient(
  client: Client,
  pay: PayrollRecord,
): Promise<void> {
  await client.query(
    `INSERT INTO private.ycs_payroll_runs (
       id, reference_code, assignment_id, worker_name, organization_id, client_organization,
       period_label, payable_days, present_days, gross_inr,
       deductions_inr, net_payable_inr, status, attendance_source_note, statutory_breakdown
     ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15::jsonb)
     ON CONFLICT (id) DO UPDATE SET
       status = EXCLUDED.status,
       organization_id = COALESCE(EXCLUDED.organization_id, private.ycs_payroll_runs.organization_id),
       statutory_breakdown = COALESCE(EXCLUDED.statutory_breakdown, private.ycs_payroll_runs.statutory_breakdown)`,
    [
      pay.id,
      pay.referenceCode,
      pay.assignmentId,
      pay.workerName,
      pay.organizationId ?? null,
      pay.clientOrganization,
      pay.periodLabel,
      pay.payableDays,
      pay.presentDays,
      pay.grossInr,
      pay.deductionsInr,
      pay.netPayableInr,
      pay.status,
      pay.attendanceSourceNote ?? null,
      pay.statutoryBreakdown ? JSON.stringify(pay.statutoryBreakdown) : null,
    ],
  );
}

async function upsertInvoiceWithClient(
  client: Client,
  inv: InvoiceRecord,
): Promise<void> {
  await client.query(
    `INSERT INTO private.ycs_invoices (
       id, invoice_number, organization_id, client_organization, service_description,
       sac_code, seller_state, place_of_supply_state, buyer_gstin,
       gst_rate_pct, cgst_inr, sgst_inr, igst_inr, tax_regime,
       subtotal_inr, gst_inr, total_inr, currency, due_date,
       payment_reference, status, issued_at
     ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,'INR',$18,$19,$20,$21)
     ON CONFLICT (id) DO UPDATE SET
       status = EXCLUDED.status,
       payment_reference = EXCLUDED.payment_reference,
       organization_id = COALESCE(EXCLUDED.organization_id, private.ycs_invoices.organization_id)`,
    [
      inv.id,
      inv.invoiceNumber,
      inv.organizationId ?? null,
      inv.clientOrganization,
      inv.serviceDescription,
      inv.sacCode ?? "998519",
      inv.sellerState ?? "West Bengal",
      inv.placeOfSupplyState ?? "West Bengal",
      inv.buyerGstin ?? null,
      inv.gstRatePct ?? 18,
      inv.cgstInr ?? Math.round((inv.gstInr / 2) * 100) / 100,
      inv.sgstInr ?? Math.round((inv.gstInr - Math.round((inv.gstInr / 2) * 100) / 100) * 100) / 100,
      inv.igstInr ?? 0,
      inv.taxRegime ?? "INTRA_STATE",
      inv.subtotalInr,
      inv.gstInr,
      inv.totalInr,
      inv.dueDate,
      inv.paymentReference,
      inv.status,
      inv.issuedAt,
    ],
  );
}

async function upsertPaymentOrderWithClient(
  client: Client,
  payment: PaymentOrderRecord,
): Promise<void> {
  await client.query(
    `INSERT INTO private.ycs_payment_events (
       id, invoice_id, invoice_number, organization_id, client_organization,
       razorpay_order_id, razorpay_payment_id, webhook_event_id,
       amount_paise, currency, signature_verified, status,
       created_at, settled_at
     ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,'INR',$10,$11,$12,$13)
     ON CONFLICT (id) DO UPDATE SET
       razorpay_payment_id = EXCLUDED.razorpay_payment_id,
       webhook_event_id = EXCLUDED.webhook_event_id,
       signature_verified = EXCLUDED.signature_verified,
       status = EXCLUDED.status,
       settled_at = EXCLUDED.settled_at,
       organization_id = COALESCE(EXCLUDED.organization_id, private.ycs_payment_events.organization_id)`,
    [
      payment.id,
      payment.invoiceId,
      payment.invoiceNumber,
      payment.organizationId ?? null,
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

async function upsertSupportTicketWithClient(
  client: Client,
  ticket: SupportTicketRecord,
): Promise<void> {
  await client.query(
    `INSERT INTO private.ycs_support_tickets (
       id, ticket_code, requester_name, requester_email, requester_role,
       category, subject, message, staff_reply, status, created_at
     ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
     ON CONFLICT (id) DO UPDATE SET
       staff_reply = EXCLUDED.staff_reply,
       status = EXCLUDED.status`,
    [
      ticket.id,
      ticket.ticketCode,
      ticket.requesterName,
      ticket.requesterEmail,
      ticket.requesterRole,
      ticket.category,
      ticket.subject,
      ticket.message,
      ticket.staffReply,
      ticket.status,
      ticket.createdAt,
    ],
  );
}

async function upsertTrainingRegWithClient(
  client: Client,
  reg: TrainingRegistrationRecord,
): Promise<void> {
  await client.query(
    `INSERT INTO private.ycs_training_registrations (
       id, reference_code, programme_id, programme_title,
       learner_name, learner_email, learner_phone, city, status, submitted_at
     ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
     ON CONFLICT (id) DO UPDATE SET
       status = EXCLUDED.status`,
    [
      reg.id,
      reg.referenceCode,
      reg.programmeId,
      reg.programmeTitle,
      reg.learnerName,
      reg.learnerEmail,
      reg.learnerPhone,
      reg.city,
      reg.status,
      reg.submittedAt,
    ],
  );
}

async function upsertPartnerWithClient(
  client: Client,
  prt: PartnerReferralRecord,
): Promise<void> {
  await client.query(
    `INSERT INTO private.ycs_partner_referrals (
       id, reference_code, partner_name, contact_email, region,
       referred_entity, commission_model, status, created_at
     ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
     ON CONFLICT (id) DO UPDATE SET
       status = EXCLUDED.status`,
    [
      prt.id,
      prt.referenceCode,
      prt.partnerName,
      prt.contactEmail,
      prt.region,
      prt.referredEntity,
      prt.commissionModel,
      prt.status,
      prt.createdAt,
    ],
  );
}

async function upsertBlogWithClient(
  client: Client,
  article: BlogArticleRecord,
): Promise<void> {
  await client.query(
    `INSERT INTO private.ycs_blog_articles (
       id, slug, title, category, summary, author_name, author_role,
       published_at, read_time_label, status, featured, blocks,
       created_at, updated_at
     ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12::jsonb,$13,$14)
     ON CONFLICT (id) DO UPDATE SET
       status = EXCLUDED.status,
       published_at = EXCLUDED.published_at,
       updated_at = EXCLUDED.updated_at`,
    [
      article.id,
      article.slug,
      article.title,
      article.category,
      article.summary,
      article.authorName,
      article.authorRole,
      article.publishedAt,
      article.readTimeLabel,
      article.status,
      article.featured,
      JSON.stringify(article.blocks),
      article.createdAt,
      article.updatedAt,
    ],
  );
}

async function upsertDocumentWithClient(
  client: Client,
  doc: DocumentRecord,
): Promise<void> {
  await client.query(
    `INSERT INTO private.ycs_documents (
       id, reference_code, bucket, object_key, file_name, mime_type,
       size_bytes, category, owner_email, organization_id, organization_name, related_ref,
       sha256_checksum, uploaded_at
     ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)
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
      doc.organizationId ?? null,
      doc.organizationName,
      doc.relatedRef,
      doc.sha256Checksum,
      doc.uploadedAt,
    ],
  );
}

async function upsertNotificationWithClient(
  client: Client,
  ntf: InAppNotificationRecord,
): Promise<void> {
  await client.query(
    `INSERT INTO private.ycs_notifications (
       id, reference_code, recipient_email, recipient_role, recipient_org_id, recipient_org,
       category, priority, title, message, target_href, related_ref,
       is_read, created_at, read_at
     ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)
     ON CONFLICT (id) DO UPDATE SET
       is_read = EXCLUDED.is_read,
       read_at = EXCLUDED.read_at,
       recipient_org_id = COALESCE(EXCLUDED.recipient_org_id, private.ycs_notifications.recipient_org_id)`,
    [
      ntf.id,
      ntf.referenceCode,
      ntf.recipientEmail ?? null,
      ntf.recipientRole ?? null,
      ntf.recipientOrgId ?? null,
      ntf.recipientOrg ?? null,
      ntf.category,
      ntf.priority,
      ntf.title,
      ntf.message,
      ntf.targetHref,
      ntf.relatedRef,
      ntf.isRead,
      ntf.createdAt,
      ntf.readAt ? ntf.readAt : null,
    ],
  );
}

async function upsertNotificationPrefsWithClient(
  client: Client,
  prefs: NotificationPreferenceRecord,
): Promise<void> {
  await client.query(
    `INSERT INTO private.ycs_notification_preferences (
       email, security_alerts, recruitment_updates,
       hr_payroll_updates, billing_notices, training_notices, updated_at
     ) VALUES ($1, true, $2, $3, $4, $5, $6)
     ON CONFLICT (email) DO UPDATE SET
       recruitment_updates = EXCLUDED.recruitment_updates,
       hr_payroll_updates = EXCLUDED.hr_payroll_updates,
       billing_notices = EXCLUDED.billing_notices,
       training_notices = EXCLUDED.training_notices,
       updated_at = EXCLUDED.updated_at`,
    [
      prefs.email.trim().toLowerCase(),
      prefs.recruitmentUpdates,
      prefs.hrPayrollUpdates,
      prefs.billingNotices,
      prefs.trainingNotices,
      prefs.updatedAt,
    ],
  );
}

async function upsertOutboxWithClient(
  client: Client,
  evt: OutboxEventRecord,
): Promise<void> {
  await client.query(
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

async function upsertAuditLogWithClient(
  client: Client,
  entry: AuditLogEntry,
): Promise<void> {
  await client.query(
    `INSERT INTO private.ycs_audit_logs (
       id, timestamp, actor_role, action, target_ref, summary
     ) VALUES ($1,$2,$3,$4,$5,$6)
     ON CONFLICT (id) DO NOTHING`,
    [
      entry.id,
      entry.timestamp,
      entry.actorRole,
      entry.action,
      entry.targetRef,
      entry.summary,
    ],
  );
}

/* ---------- Atomic Bundle & Strict Single-Record Sync Exports ---------- */

export async function syncMutationBundleToPostgres(
  bundle: MutationSyncBundle,
): Promise<void> {
  await withPostgresTransaction("sync_mutation_bundle", async (client) => {
    if (bundle.organization) {
      await upsertOrganizationWithClient(client, bundle.organization);
    }
    if (bundle.membership) {
      await upsertMembershipWithClient(client, bundle.membership);
    }
    if (bundle.job) await upsertJobWithClient(client, bundle.job);
    if (bundle.enquiry) await upsertEnquiryWithClient(client, bundle.enquiry);
    if (bundle.requirement) {
      await upsertRequirementWithClient(client, bundle.requirement);
    }
    if (bundle.application) {
      await upsertApplicationWithClient(client, bundle.application);
    }
    if (bundle.interview) await upsertInterviewWithClient(client, bundle.interview);
    if (bundle.assignment) await upsertAssignmentWithClient(client, bundle.assignment);
    if (bundle.attendance) await upsertAttendanceWithClient(client, bundle.attendance);
    if (bundle.leaveRequest) await upsertLeaveWithClient(client, bundle.leaveRequest);
    if (bundle.payroll) await upsertPayrollWithClient(client, bundle.payroll);
    if (bundle.invoice) await upsertInvoiceWithClient(client, bundle.invoice);
    if (bundle.paymentOrder) {
      await upsertPaymentOrderWithClient(client, bundle.paymentOrder);
    }
    if (bundle.supportTicket) {
      await upsertSupportTicketWithClient(client, bundle.supportTicket);
    }
    if (bundle.trainingRegistration) {
      await upsertTrainingRegWithClient(client, bundle.trainingRegistration);
    }
    if (bundle.partner) await upsertPartnerWithClient(client, bundle.partner);
    if (bundle.blogArticle) await upsertBlogWithClient(client, bundle.blogArticle);
    if (bundle.document) await upsertDocumentWithClient(client, bundle.document);
    if (bundle.deleteDocumentId) {
      await client.query(`DELETE FROM private.ycs_documents WHERE id = $1`, [
        bundle.deleteDocumentId,
      ]);
    }
    if (bundle.notificationPrefs) {
      await upsertNotificationPrefsWithClient(client, bundle.notificationPrefs);
    }
    for (const item of bundle.notifications ?? []) {
      await upsertNotificationWithClient(client, item);
    }
    for (const evt of bundle.outboxEvents ?? []) {
      await upsertOutboxWithClient(client, evt);
    }
    for (const entry of bundle.auditLogs ?? []) {
      await upsertAuditLogWithClient(client, entry);
    }
  });
}

export async function syncJobToPostgres(job: YcsJob): Promise<void> {
  await withPostgresClient((c) => upsertJobWithClient(c, job), { operation: "sync_job" });
}

export async function syncApplicationToPostgres(app: JobApplicationRecord): Promise<void> {
  await withPostgresClient((c) => upsertApplicationWithClient(c, app), {
    operation: "sync_application",
  });
}

export async function syncInterviewToPostgres(item: InterviewRecord): Promise<void> {
  await withPostgresClient((c) => upsertInterviewWithClient(c, item), {
    operation: "sync_interview",
  });
}

export async function syncEmployerRequirementToPostgres(
  req: EmployerRequirementRecord,
): Promise<void> {
  await withPostgresClient((c) => upsertRequirementWithClient(c, req), {
    operation: "sync_requirement",
  });
}

export async function syncEnquiryToPostgres(enq: EnquiryRecord): Promise<void> {
  await withPostgresClient((c) => upsertEnquiryWithClient(c, enq), {
    operation: "sync_enquiry",
  });
}

export async function syncAssignmentToPostgres(
  asg: StaffingAssignmentRecord,
): Promise<void> {
  await withPostgresClient((c) => upsertAssignmentWithClient(c, asg), {
    operation: "sync_assignment",
  });
}

export async function syncAttendanceToPostgres(
  att: AttendanceLedgerRecord,
): Promise<void> {
  await withPostgresClient((c) => upsertAttendanceWithClient(c, att), {
    operation: "sync_attendance",
  });
}

export async function syncLeaveRequestToPostgres(
  lev: LeaveRequestRecord,
): Promise<void> {
  await withPostgresClient((c) => upsertLeaveWithClient(c, lev), {
    operation: "sync_leave_request",
  });
}

export async function syncPayrollToPostgres(pay: PayrollRecord): Promise<void> {
  await withPostgresClient((c) => upsertPayrollWithClient(c, pay), {
    operation: "sync_payroll",
  });
}

export async function syncInvoiceToPostgres(inv: InvoiceRecord): Promise<void> {
  await withPostgresClient((c) => upsertInvoiceWithClient(c, inv), {
    operation: "sync_invoice",
  });
}

export async function syncSupportTicketToPostgres(
  ticket: SupportTicketRecord,
): Promise<void> {
  await withPostgresClient((c) => upsertSupportTicketWithClient(c, ticket), {
    operation: "sync_support_ticket",
  });
}

export async function syncTrainingRegistrationToPostgres(
  reg: TrainingRegistrationRecord,
): Promise<void> {
  await withPostgresClient((c) => upsertTrainingRegWithClient(c, reg), {
    operation: "sync_training_registration",
  });
}

export async function syncPartnerToPostgres(
  prt: PartnerReferralRecord,
): Promise<void> {
  await withPostgresClient((c) => upsertPartnerWithClient(c, prt), {
    operation: "sync_partner",
  });
}

export async function syncBlogArticleToPostgres(
  article: BlogArticleRecord,
): Promise<void> {
  await withPostgresClient((c) => upsertBlogWithClient(c, article), {
    operation: "sync_blog_article",
  });
}

export async function syncDocumentMetadataToPostgres(doc: DocumentRecord): Promise<void> {
  await withPostgresClient((c) => upsertDocumentWithClient(c, doc), {
    operation: "sync_document",
  });
}

export async function deleteDocumentFromPostgres(docId: string): Promise<void> {
  await withPostgresClient(
    async (client) => {
      await client.query(`DELETE FROM private.ycs_documents WHERE id = $1`, [docId]);
    },
    { operation: "delete_document" },
  );
}

export async function syncNotificationsToPostgres(
  items: readonly InAppNotificationRecord[],
): Promise<void> {
  if (items.length === 0) return;
  await withPostgresTransaction("sync_notifications", async (c) => {
    for (const item of items) {
      await upsertNotificationWithClient(c, item);
    }
  });
}

export async function syncNotificationPrefsToPostgres(
  prefs: NotificationPreferenceRecord,
): Promise<void> {
  await withPostgresClient((c) => upsertNotificationPrefsWithClient(c, prefs), {
    operation: "sync_notification_prefs",
  });
}

export async function syncOutboxEventToPostgres(evt: OutboxEventRecord): Promise<void> {
  await withPostgresClient((c) => upsertOutboxWithClient(c, evt), {
    operation: "sync_outbox_event",
  });
}

export async function syncOutboxEventsToPostgres(
  evts: readonly OutboxEventRecord[],
): Promise<void> {
  if (evts.length === 0) return;
  await withPostgresTransaction("sync_outbox_events", async (c) => {
    for (const evt of evts) {
      await upsertOutboxWithClient(c, evt);
    }
  });
}

export async function syncAuditLogsToPostgres(
  entries: readonly AuditLogEntry[],
): Promise<void> {
  if (entries.length === 0) return;
  await withPostgresTransaction("sync_audit_logs", async (c) => {
    for (const entry of entries) {
      await upsertAuditLogWithClient(c, entry);
    }
  });
}

export async function syncPaymentEventToPostgres(
  payment: PaymentOrderRecord,
  invoice: InvoiceRecord,
): Promise<void> {
  await withPostgresTransaction("sync_payment_event", async (c) => {
    await upsertInvoiceWithClient(c, invoice);
    await upsertPaymentOrderWithClient(c, payment);
  });
}

/* ---------- Atomic Single-Transaction Razorpay Webhook Reconciliation ---------- */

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

/* ==================== DOMAIN-SCOPED HYDRATION (ZERO SELECT *, NO AUTO-SEED) ==================== */

export async function seedBaselineDemoDataToPostgres(): Promise<{
  seeded: boolean;
  reason?: string;
}> {
  if (!isDemoSeedAllowed()) {
    return {
      seeded: false,
      reason: "Demo data seeding is permanently disabled in production.",
    };
  }
  if (process.env.YCS_ALLOW_DEMO_SEED !== "true") {
    return {
      seeded: false,
      reason: "Set YCS_ALLOW_DEMO_SEED=true explicitly before running manual demo seeding.",
    };
  }

  const txResult = await withPostgresTransaction("manual_seed_demo_data", async (client) => {
    const countRes = await client.query<{ cnt: number }>(
      `SELECT count(*)::int AS cnt FROM private.ycs_jobs`,
    );
    if ((countRes.rows[0]?.cnt ?? 0) > 0) {
      return { seeded: false, reason: "Database already contains job records." };
    }

    for (const org of INITIAL_ORGANIZATIONS) {
      await upsertOrganizationWithClient(client, org);
    }
    for (const mem of INITIAL_ORGANIZATION_MEMBERSHIPS) {
      await upsertMembershipWithClient(client, mem);
    }
    for (const job of YCS_JOBS) await upsertJobWithClient(client, job);
    for (const req of INITIAL_EMPLOYER_REQUIREMENTS) {
      await upsertRequirementWithClient(client, req);
    }
    for (const app of INITIAL_APPLICATIONS) {
      await upsertApplicationWithClient(client, app);
    }
    for (const intv of INITIAL_INTERVIEWS) {
      await upsertInterviewWithClient(client, intv);
    }
    for (const enq of INITIAL_ENQUIRIES) {
      await upsertEnquiryWithClient(client, enq);
    }
    for (const asg of INITIAL_ASSIGNMENTS) {
      await upsertAssignmentWithClient(client, asg);
    }
    for (const att of INITIAL_ATTENDANCE_RECORDS) {
      await upsertAttendanceWithClient(client, att);
    }
    for (const lev of INITIAL_LEAVE_REQUESTS) {
      await upsertLeaveWithClient(client, lev);
    }
    for (const pay of INITIAL_PAYROLL_RUNS) {
      await upsertPayrollWithClient(client, pay);
    }
    for (const inv of INITIAL_INVOICES) {
      await upsertInvoiceWithClient(client, inv);
    }
    for (const pord of INITIAL_PAYMENT_ORDERS) {
      await upsertPaymentOrderWithClient(client, pord);
    }
    for (const sup of INITIAL_SUPPORT_TICKETS) {
      await upsertSupportTicketWithClient(client, sup);
    }
    for (const treg of INITIAL_TRAINING_REGISTRATIONS) {
      await upsertTrainingRegWithClient(client, treg);
    }
    for (const prt of INITIAL_PARTNERS) {
      await upsertPartnerWithClient(client, prt);
    }
    for (const blog of INITIAL_BLOG_ARTICLES) {
      await upsertBlogWithClient(client, blog);
    }
    for (const doc of INITIAL_DOCUMENTS) {
      await upsertDocumentWithClient(client, doc);
    }
    for (const ntf of INITIAL_NOTIFICATIONS) {
      await upsertNotificationWithClient(client, ntf);
    }
    for (const out of INITIAL_OUTBOX_EVENTS) {
      await upsertOutboxWithClient(client, out);
    }
    for (const aud of INITIAL_AUDIT_LOGS) {
      await upsertAuditLogWithClient(client, aud);
    }
    return { seeded: true };
  });

  if (!txResult.ok) {
    return { seeded: false, reason: "PostgreSQL database is not configured." };
  }
  return txResult.value;
}

export async function hydrateDomainsFromPostgres(
  domains: readonly RepoDomain[],
): Promise<boolean> {
  const uniqueDomains = Array.from(new Set(domains));
  if (uniqueDomains.length === 0) {
    return false;
  }

  const result = await withPostgresClient(
    async (client) => {
      const hasServiceStorage = Boolean(
        process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() &&
          process.env.SUPABASE_SERVICE_ROLE_KEY?.trim(),
      );

      const snapshot: WorkspaceSnapshot = {};

      await Promise.all(
        uniqueDomains.map(async (domain) => {
          switch (domain) {
            case "organizations": {
              const res = await client.query<DbOrgRow>(
                `SELECT id, display_name, legal_name, status, verification_status,
                        created_by_user_id, created_at
                 FROM private.ycs_organizations
                 ORDER BY created_at DESC`,
              );
              snapshot.organizations = res.rows.map(mapOrganizationRow);
              break;
            }
            case "memberships": {
              const res = await client.query<DbMembershipRow>(
                `SELECT id, organization_id, user_id, member_role, status,
                        created_at, updated_at
                 FROM private.ycs_organization_memberships
                 ORDER BY created_at DESC`,
              );
              snapshot.organizationMemberships = res.rows.map(mapMembershipRow);
              break;
            }
            case "jobs": {
              const res = await client.query(
                `SELECT id, slug, title, organization_id, employer_display, industry, city, state,
                        work_mode, employment_type, experience_level, experience_range,
                        salary_min_inr, salary_max_inr, compensation_period, salary_disclosed,
                        published_at, closing_date, status, summary, responsibilities,
                        qualifications, required_documents, featured
                 FROM private.ycs_jobs
                 ORDER BY published_at DESC, id ASC`,
              );
              snapshot.jobs = res.rows.map((r) => ({
                id: String(r.id),
                slug: String(r.slug),
                title: String(r.title),
                ...(r.organization_id ? { organizationId: String(r.organization_id) } : {}),
                employerDisplay: String(r.employer_display),
                industry: String(r.industry),
                city: String(r.city),
                state: String(r.state),
                workMode: r.work_mode as YcsJob["workMode"],
                employmentType: r.employment_type as YcsJob["employmentType"],
                experienceLevel: r.experience_level as YcsJob["experienceLevel"],
                experienceRange: String(r.experience_range),
                salaryMinInr: r.salary_min_inr === null ? null : Number(r.salary_min_inr),
                salaryMaxInr: r.salary_max_inr === null ? null : Number(r.salary_max_inr),
                compensationPeriod: r.compensation_period as YcsJob["compensationPeriod"],
                salaryDisclosed: Boolean(r.salary_disclosed),
                publishedAt: toIsoDate(r.published_at),
                closingDate: toIsoDate(r.closing_date),
                status: r.status as YcsJob["status"],
                summary: String(r.summary),
                responsibilities: Array.isArray(r.responsibilities)
                  ? (r.responsibilities as string[])
                  : [],
                qualifications: Array.isArray(r.qualifications)
                  ? (r.qualifications as string[])
                  : [],
                requiredDocuments: Array.isArray(r.required_documents)
                  ? (r.required_documents as string[])
                  : [],
                featured: Boolean(r.featured),
              }));
              break;
            }
            case "enquiries": {
              const res = await client.query(
                `SELECT id, reference_code, name, email, phone, category, message,
                        consent_accepted, status, created_at
                 FROM private.ycs_enquiries
                 ORDER BY created_at DESC`,
              );
              snapshot.enquiries = res.rows.map((r) => ({
                id: String(r.id),
                referenceCode: String(r.reference_code),
                name: String(r.name),
                email: String(r.email),
                phone: String(r.phone),
                category: r.category as EnquiryRecord["category"],
                message: String(r.message),
                consentAccepted: Boolean(r.consent_accepted),
                status: r.status as EnquiryRecord["status"],
                createdAt: toIsoTimestamp(r.created_at),
              }));
              break;
            }
            case "applications": {
              const res = await client.query(
                `SELECT id, reference_code, job_id, job_slug, job_title, organization_id, employer_display,
                        candidate_name, candidate_email, candidate_user_id, candidate_phone,
                        current_location, experience_years, notice_period, cv_summary,
                        consent_accepted, stage, submitted_at
                 FROM private.ycs_applications
                 ORDER BY submitted_at DESC`,
              );
              snapshot.applications = res.rows.map((r) => ({
                id: String(r.id),
                referenceCode: String(r.reference_code),
                jobId: String(r.job_id),
                jobSlug: String(r.job_slug),
                jobTitle: String(r.job_title),
                ...(r.organization_id ? { organizationId: String(r.organization_id) } : {}),
                employerDisplay: String(r.employer_display),
                candidateName: String(r.candidate_name),
                candidateEmail: String(r.candidate_email),
                ...(r.candidate_user_id ? { candidateUserId: String(r.candidate_user_id) } : {}),
                candidatePhone: String(r.candidate_phone),
                currentLocation: String(r.current_location),
                experienceYears: String(r.experience_years),
                noticePeriod: String(r.notice_period),
                cvSummary: String(r.cv_summary),
                consentAccepted: Boolean(r.consent_accepted),
                stage: r.stage as JobApplicationRecord["stage"],
                submittedAt: toIsoTimestamp(r.submitted_at),
              }));
              break;
            }
            case "requirements": {
              const res = await client.query(
                `SELECT id, reference_code, organization_id, organization_name, contact_name, contact_email,
                        contact_phone, role_title, service_model, work_mode, headcount,
                        location_city, budget_summary, notes, consent_accepted, status, submitted_at
                 FROM private.ycs_employer_requirements
                 ORDER BY submitted_at DESC`,
              );
              snapshot.requirements = res.rows.map((r) => ({
                id: String(r.id),
                referenceCode: String(r.reference_code),
                ...(r.organization_id ? { organizationId: String(r.organization_id) } : {}),
                organizationName: String(r.organization_name),
                contactName: String(r.contact_name),
                contactEmail: String(r.contact_email),
                contactPhone: String(r.contact_phone),
                roleTitle: String(r.role_title),
                serviceModel: String(r.service_model),
                workMode: r.work_mode as EmployerRequirementRecord["workMode"],
                headcount: Number(r.headcount),
                locationCity: String(r.location_city),
                budgetSummary: String(r.budget_summary),
                notes: String(r.notes),
                consentAccepted: Boolean(r.consent_accepted),
                status: r.status as EmployerRequirementRecord["status"],
                submittedAt: toIsoTimestamp(r.submitted_at),
              }));
              break;
            }
            case "interviews": {
              const res = await client.query(
                `SELECT id, reference_code, application_id, candidate_name, job_title,
                        organization_id, employer_display, scheduled_at, mode, location_or_link,
                        interviewer, status, outcome_notes
                 FROM private.ycs_interviews
                 ORDER BY created_at DESC`,
              );
              snapshot.interviews = res.rows.map((r) => ({
                id: String(r.id),
                referenceCode: String(r.reference_code),
                applicationId: String(r.application_id),
                candidateName: String(r.candidate_name),
                jobTitle: String(r.job_title),
                ...(r.organization_id ? { organizationId: String(r.organization_id) } : {}),
                employerDisplay: String(r.employer_display),
                scheduledAt: String(r.scheduled_at),
                mode: r.mode as InterviewRecord["mode"],
                locationOrLink: String(r.location_or_link),
                interviewer: String(r.interviewer),
                status: r.status as InterviewRecord["status"],
                outcomeNotes: String(r.outcome_notes ?? ""),
              }));
              break;
            }
            case "assignments": {
              const res = await client.query(
                `SELECT id, reference_code, worker_name, worker_email, organization_id, client_organization,
                        role_title, worksite_city, employer_of_record_note, start_date,
                        monthly_gross_inr, status
                 FROM private.ycs_staffing_assignments
                 ORDER BY start_date DESC`,
              );
              snapshot.assignments = res.rows.map((r) => ({
                id: String(r.id),
                referenceCode: String(r.reference_code),
                workerName: String(r.worker_name),
                ...(r.worker_email ? { workerEmail: String(r.worker_email) } : {}),
                ...(r.organization_id ? { organizationId: String(r.organization_id) } : {}),
                clientOrganization: String(r.client_organization),
                roleTitle: String(r.role_title),
                worksiteCity: String(r.worksite_city),
                employerOfRecordNote: String(r.employer_of_record_note),
                startDate: toIsoDate(r.start_date),
                monthlyGrossInr: Number(r.monthly_gross_inr),
                status: r.status as StaffingAssignmentRecord["status"],
              }));
              break;
            }
            case "attendance": {
              const res = await client.query(
                `SELECT id, reference_code, assignment_id, worker_name, worker_email,
                        organization_id, client_organization, period_label, work_date, status, source,
                        note, reviewed_by, updated_at
                 FROM private.ycs_attendance_records
                 ORDER BY updated_at DESC`,
              );
              snapshot.attendanceRecords = res.rows.map((r) => ({
                id: String(r.id),
                referenceCode: String(r.reference_code),
                assignmentId: String(r.assignment_id),
                workerName: String(r.worker_name),
                ...(r.worker_email ? { workerEmail: String(r.worker_email) } : {}),
                ...(r.organization_id ? { organizationId: String(r.organization_id) } : {}),
                clientOrganization: String(r.client_organization),
                periodLabel: String(r.period_label),
                workDate: toIsoDate(r.work_date),
                status: r.status as AttendanceLedgerRecord["status"],
                source: r.source as AttendanceLedgerRecord["source"],
                note: String(r.note),
                reviewedBy: String(r.reviewed_by),
                updatedAt: toIsoTimestamp(r.updated_at),
              }));
              break;
            }
            case "leave": {
              const res = await client.query(
                `SELECT id, reference_code, assignment_id, requester_email, worker_name,
                        organization_id, client_organization, leave_type, start_date, end_date,
                        days_requested, reason_summary, status, reviewed_by, reviewed_at, created_at
                 FROM private.ycs_leave_requests
                 ORDER BY created_at DESC`,
              );
              snapshot.leaveRequests = res.rows.map((r) => ({
                id: String(r.id),
                referenceCode: String(r.reference_code),
                assignmentId: String(r.assignment_id),
                requesterEmail: String(r.requester_email),
                workerName: String(r.worker_name),
                ...(r.organization_id ? { organizationId: String(r.organization_id) } : {}),
                clientOrganization: String(r.client_organization),
                leaveType: r.leave_type as LeaveRequestRecord["leaveType"],
                startDate: toIsoDate(r.start_date),
                endDate: toIsoDate(r.end_date),
                daysRequested: Number(r.days_requested),
                reasonSummary: String(r.reason_summary),
                status: r.status as LeaveRequestRecord["status"],
                reviewedBy: String(r.reviewed_by ?? ""),
                reviewedAt: r.reviewed_at ? toIsoTimestamp(r.reviewed_at) : "",
                createdAt: toIsoTimestamp(r.created_at),
              }));
              break;
            }
            case "payroll": {
              const res = await client.query(
                `SELECT id, reference_code, assignment_id, worker_name, organization_id, client_organization,
                        period_label, payable_days, present_days, gross_inr,
                        deductions_inr, net_payable_inr, status, attendance_source_note, statutory_breakdown
                 FROM private.ycs_payroll_runs
                 ORDER BY reference_code DESC`,
              );
              snapshot.payrollRuns = res.rows.map(mapPayrollRow);
              break;
            }
            case "invoices": {
              const res = await client.query(
                `SELECT id, invoice_number, organization_id, client_organization, service_description,
                        sac_code, seller_state, place_of_supply_state, buyer_gstin,
                        gst_rate_pct, cgst_inr, sgst_inr, igst_inr, tax_regime,
                        subtotal_inr, gst_inr, total_inr, due_date,
                        payment_reference, status, issued_at
                 FROM private.ycs_invoices
                 ORDER BY issued_at DESC`,
              );
              snapshot.invoices = res.rows.map(mapInvoiceRow);
              break;
            }
            case "payment_orders": {
              const res = await client.query(
                `SELECT id, invoice_id, invoice_number, organization_id, client_organization,
                        razorpay_order_id, razorpay_payment_id, webhook_event_id,
                        amount_paise, signature_verified, status,
                        created_at, settled_at
                 FROM private.ycs_payment_events
                 ORDER BY created_at DESC`,
              );
              snapshot.paymentOrders = res.rows.map(mapPaymentOrderRow);
              break;
            }
            case "support": {
              const res = await client.query(
                `SELECT id, ticket_code, requester_name, requester_email, requester_role,
                        category, subject, message, staff_reply, status, created_at
                 FROM private.ycs_support_tickets
                 ORDER BY created_at DESC`,
              );
              snapshot.supportTickets = res.rows.map((r) => ({
                id: String(r.id),
                ticketCode: String(r.ticket_code),
                requesterName: String(r.requester_name),
                requesterEmail: String(r.requester_email),
                requesterRole: r.requester_role as SupportTicketRecord["requesterRole"],
                category: r.category as SupportTicketRecord["category"],
                subject: String(r.subject),
                message: String(r.message),
                staffReply: String(r.staff_reply ?? ""),
                status: r.status as SupportTicketRecord["status"],
                createdAt: toIsoTimestamp(r.created_at),
              }));
              break;
            }
            case "training": {
              const res = await client.query(
                `SELECT id, reference_code, programme_id, programme_title,
                        learner_name, learner_email, learner_phone, city, status, submitted_at
                 FROM private.ycs_training_registrations
                 ORDER BY submitted_at DESC`,
              );
              snapshot.trainingRegistrations = res.rows.map((r) => ({
                id: String(r.id),
                referenceCode: String(r.reference_code),
                programmeId: String(r.programme_id),
                programmeTitle: String(r.programme_title),
                learnerName: String(r.learner_name),
                learnerEmail: String(r.learner_email),
                learnerPhone: String(r.learner_phone),
                city: String(r.city),
                status: r.status as TrainingRegistrationRecord["status"],
                submittedAt: toIsoTimestamp(r.submitted_at),
              }));
              break;
            }
            case "partners": {
              const res = await client.query(
                `SELECT id, reference_code, partner_name, contact_email, region,
                        referred_entity, commission_model, status, created_at
                 FROM private.ycs_partner_referrals
                 ORDER BY created_at DESC`,
              );
              snapshot.partners = res.rows.map((r) => ({
                id: String(r.id),
                referenceCode: String(r.reference_code),
                partnerName: String(r.partner_name),
                contactEmail: String(r.contact_email),
                region: String(r.region),
                referredEntity: String(r.referred_entity),
                commissionModel: String(r.commission_model),
                status: r.status as PartnerReferralRecord["status"],
                createdAt: toIsoTimestamp(r.created_at),
              }));
              break;
            }
            case "audit": {
              const res = await client.query(
                `SELECT id, timestamp, actor_role, action, target_ref, summary
                 FROM private.ycs_audit_logs
                 ORDER BY timestamp DESC
                 LIMIT 200`,
              );
              snapshot.auditLogs = res.rows.map((r) => ({
                id: String(r.id),
                timestamp: toIsoTimestamp(r.timestamp),
                actorRole: String(r.actor_role),
                action: String(r.action),
                targetRef: String(r.target_ref),
                summary: String(r.summary),
              }));
              break;
            }
            case "blog": {
              const res = await client.query(
                `SELECT id, slug, title, category, summary, author_name, author_role,
                        published_at, read_time_label, status, featured, blocks,
                        created_at, updated_at
                 FROM private.ycs_blog_articles
                 ORDER BY published_at DESC`,
              );
              snapshot.blogArticles = res.rows.map((r) => ({
                id: String(r.id),
                slug: String(r.slug),
                title: String(r.title),
                category: r.category as BlogArticleRecord["category"],
                summary: String(r.summary),
                authorName: String(r.author_name),
                authorRole: String(r.author_role),
                publishedAt: toIsoDate(r.published_at),
                readTimeLabel: String(r.read_time_label),
                status: r.status as BlogArticleRecord["status"],
                featured: Boolean(r.featured),
                blocks: Array.isArray(r.blocks) ? (r.blocks as BlogContentBlock[]) : [],
                createdAt: toIsoTimestamp(r.created_at),
                updatedAt: toIsoTimestamp(r.updated_at),
              }));
              break;
            }
            case "notifications": {
              const res = await client.query(
                `SELECT id, reference_code, recipient_email, recipient_role, recipient_org_id, recipient_org,
                        category, priority, title, message, target_href, related_ref,
                        is_read, created_at, read_at
                 FROM private.ycs_notifications
                 ORDER BY created_at DESC
                 LIMIT 250`,
              );
              snapshot.notifications = res.rows.map((r) => ({
                id: String(r.id),
                referenceCode: String(r.reference_code),
                ...(r.recipient_email ? { recipientEmail: String(r.recipient_email) } : {}),
                ...(r.recipient_role
                  ? { recipientRole: r.recipient_role as InAppNotificationRecord["recipientRole"] }
                  : {}),
                ...(r.recipient_org_id ? { recipientOrgId: String(r.recipient_org_id) } : {}),
                ...(r.recipient_org ? { recipientOrg: String(r.recipient_org) } : {}),
                category: r.category as InAppNotificationRecord["category"],
                priority: r.priority as InAppNotificationRecord["priority"],
                title: String(r.title),
                message: String(r.message),
                targetHref: String(r.target_href),
                relatedRef: String(r.related_ref),
                isRead: Boolean(r.is_read),
                createdAt: toIsoTimestamp(r.created_at),
                ...(r.read_at ? { readAt: toIsoTimestamp(r.read_at) } : {}),
              }));
              break;
            }
            case "notification_prefs": {
              const res = await client.query(
                `SELECT email, recruitment_updates, hr_payroll_updates,
                        billing_notices, training_notices, updated_at
                 FROM private.ycs_notification_preferences`,
              );
              const notificationPrefs: Record<string, NotificationPreferenceRecord> = {};
              for (const r of res.rows) {
                const email = String(r.email ?? "").toLowerCase();
                if (!email) continue;
                notificationPrefs[email] = {
                  email,
                  securityAlerts: true,
                  recruitmentUpdates: Boolean(r.recruitment_updates),
                  hrPayrollUpdates: Boolean(r.hr_payroll_updates),
                  billingNotices: Boolean(r.billing_notices),
                  trainingNotices: Boolean(r.training_notices),
                  updatedAt: toIsoTimestamp(r.updated_at),
                };
              }
              snapshot.notificationPrefs = notificationPrefs;
              break;
            }
            case "outbox": {
              const res = await client.query(
                `SELECT id, event_type, category, target_ref, recipient_scope,
                        channel, delivery_status, email_delivery_status, provider_message_id,
                        summary, created_at
                 FROM private.ycs_outbox_events
                 ORDER BY created_at DESC
                 LIMIT 200`,
              );
              snapshot.outboxEvents = res.rows.map((r) => ({
                id: String(r.id),
                eventType: String(r.event_type),
                category: r.category as OutboxEventRecord["category"],
                targetRef: String(r.target_ref),
                recipientScope: String(r.recipient_scope),
                channel: r.channel as OutboxEventRecord["channel"],
                deliveryStatus: r.delivery_status as OutboxEventRecord["deliveryStatus"],
                ...(r.email_delivery_status
                  ? {
                      emailDeliveryStatus:
                        r.email_delivery_status as OutboxEventRecord["emailDeliveryStatus"],
                    }
                  : {}),
                ...(r.provider_message_id
                  ? { providerMessageId: String(r.provider_message_id) }
                  : {}),
                summary: String(r.summary),
                createdAt: toIsoTimestamp(r.created_at),
              }));
              break;
            }
            case "documents": {
              const res = await client.query(
                `SELECT id, reference_code, bucket, object_key, file_name, mime_type,
                        size_bytes, category, owner_email, organization_id, organization_name, related_ref,
                        sha256_checksum, uploaded_at
                 FROM private.ycs_documents
                 ORDER BY uploaded_at DESC`,
              );
              snapshot.documents = res.rows.map((r) => ({
                id: String(r.id),
                referenceCode: String(r.reference_code),
                bucket: r.bucket as DocumentRecord["bucket"],
                objectKey: String(r.object_key),
                fileName: String(r.file_name),
                mimeType: String(r.mime_type),
                sizeBytes: Number(r.size_bytes),
                category: r.category as DocumentRecord["category"],
                ownerEmail: String(r.owner_email),
                ...(r.organization_id ? { organizationId: String(r.organization_id) } : {}),
                organizationName: String(r.organization_name ?? ""),
                relatedRef: String(r.related_ref ?? ""),
                sha256Checksum: String(r.sha256_checksum ?? ""),
                storageMode: hasServiceStorage ? "supabase_signed" : "server_verified_vault",
                uploadedAt: toIsoTimestamp(r.uploaded_at),
              }));
              break;
            }
          }
        }),
      );

      hydrateWorkspaceSnapshot(snapshot);
      return true;
    },
    {
      operation: `hydrate_domains(${uniqueDomains.join(",")})`,
      throwOnError: true,
    },
  );

  return result.ok && result.value === true;
}
