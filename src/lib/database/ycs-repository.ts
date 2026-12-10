import "server-only";

import { Client, type QueryResultRow } from "pg";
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
  INITIAL_OUTBOX_EVENTS,
  INITIAL_PARTNERS,
  INITIAL_PAYMENT_ORDERS,
  INITIAL_PAYROLL_RUNS,
  INITIAL_SUPPORT_TICKETS,
  INITIAL_TRAINING_REGISTRATIONS,
  YCS_JOBS,
} from "@/modules/platform/data";
import { hydrateWorkspaceSnapshot } from "@/modules/platform/store";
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
  OutboxEventRecord,
  PartnerReferralRecord,
  PaymentOrderRecord,
  PayrollRecord,
  StaffingAssignmentRecord,
  SupportTicketRecord,
  TrainingRegistrationRecord,
  YcsJob,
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

export interface PersistedAuthAccount {
  id: string;
  email: string;
  fullName: string;
  organizationName: string;
  role: "candidate" | "employer" | "staff" | "admin";
  accountStatus: "active" | "pending_verification" | "pending_review" | "suspended";
  emailVerified: boolean;
  passwordHash: string;
  verificationCodeHash: string | null;
  verificationExpiresAt: string | null;
  verificationAttempts: number;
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
): Promise<{ ok: true; value: T } | { ok: false; skipped: boolean }> {
  const { connectionString, isHyperdrive } = await resolveConnectionString();
  if (!connectionString) {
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
  } catch {
    return { ok: false, skipped: false };
  } finally {
    await client.end().catch(() => undefined);
  }
}

export async function executeParameterizedSql<Row extends QueryResultRow>(
  sql: string,
  params: readonly unknown[] = [],
): Promise<{ ok: true; rows: Row[] } | { ok: false; skipped: boolean }> {
  const result = await withPostgresClient(async (client) => {
    const res = await client.query<Row>(sql, [...params]);
    return res.rows;
  });
  if (!result.ok) {
    return result;
  }
  return { ok: true, rows: result.value };
}

function toIsoDate(val: unknown): string {
  if (val instanceof Date) return val.toISOString().slice(0, 10);
  return String(val ?? "").slice(0, 10);
}

function toIsoTimestamp(val: unknown): string {
  if (val instanceof Date) return val.toISOString();
  return String(val ?? "");
}

/* ==================== PERSISTENT AUTH & RATE LIMIT REPOSITORY ==================== */

interface DbAuthRow extends QueryResultRow {
  id: string;
  email: string;
  full_name: string;
  organization_name: string;
  role: PersistedAuthAccount["role"];
  account_status: PersistedAuthAccount["accountStatus"];
  email_verified: boolean;
  password_hash: string;
  verification_code_hash: string | null;
  verification_expires_at: Date | string | null;
  verification_attempts: number;
  created_at: Date | string;
}

function mapAuthRow(row: DbAuthRow): PersistedAuthAccount {
  return {
    id: row.id,
    email: row.email.toLowerCase(),
    fullName: row.full_name,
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
    createdAt: toIsoTimestamp(row.created_at),
  };
}

export async function dbGetAuthAccountByEmail(
  email: string,
): Promise<PersistedAuthAccount | null | undefined> {
  const res = await executeParameterizedSql<DbAuthRow>(
    `SELECT id, email, full_name, organization_name, role, account_status,
            email_verified, password_hash, verification_code_hash,
            verification_expires_at, verification_attempts, created_at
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
    `SELECT id, email, full_name, organization_name, role, account_status,
            email_verified, password_hash, verification_code_hash,
            verification_expires_at, verification_attempts, created_at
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

export async function dbListAuthAccounts(): Promise<PersistedAuthAccount[] | undefined> {
  const res = await executeParameterizedSql<DbAuthRow>(
    `SELECT id, email, full_name, organization_name, role, account_status,
            email_verified, password_hash, verification_code_hash,
            verification_expires_at, verification_attempts, created_at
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
       id, email, full_name, organization_name, role, account_status,
       email_verified, password_hash, verification_code_hash,
       verification_expires_at, verification_attempts, created_at, updated_at
     ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$12)
     ON CONFLICT (email) DO NOTHING
     RETURNING id`,
    [
      account.id,
      account.email.trim().toLowerCase(),
      account.fullName,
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
     RETURNING id, email, full_name, organization_name, role, account_status,
               email_verified, password_hash, verification_code_hash,
               verification_expires_at, verification_attempts, created_at`,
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
         updated_at = now()
     WHERE id = $1
     RETURNING id, email, full_name, organization_name, role, account_status,
               email_verified, password_hash, verification_code_hash,
               verification_expires_at, verification_attempts, created_at`,
    [userId, accountStatus],
  );
  if (!res.ok) return res.skipped ? undefined : null;
  return res.rows[0] ? mapAuthRow(res.rows[0]) : null;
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

/* ==================== OPERATIONAL TABLES WRITE-THROUGH SYNC ==================== */

async function upsertJobWithClient(client: Client, job: YcsJob): Promise<void> {
  await client.query(
    `INSERT INTO private.ycs_jobs (
       id, slug, title, employer_display, industry, city, state,
       work_mode, employment_type, experience_level, experience_range,
       salary_min_inr, salary_max_inr, compensation_period, salary_disclosed,
       published_at, closing_date, status, summary, responsibilities,
       qualifications, required_documents, featured
     ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20::jsonb,$21::jsonb,$22::jsonb,$23)
     ON CONFLICT (id) DO UPDATE SET
       status = EXCLUDED.status,
       updated_at = now()`,
    [
      job.id,
      job.slug,
      job.title,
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
       id, reference_code, job_id, job_slug, job_title, employer_display,
       candidate_name, candidate_email, candidate_user_id, candidate_phone,
       current_location, experience_years, notice_period, cv_summary,
       consent_accepted, stage, submitted_at
     ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17)
     ON CONFLICT (id) DO UPDATE SET
       stage = EXCLUDED.stage,
       candidate_user_id = COALESCE(EXCLUDED.candidate_user_id, private.ycs_applications.candidate_user_id)`,
    [
      app.id,
      app.referenceCode,
      app.jobId,
      app.jobSlug,
      app.jobTitle,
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
       employer_display, scheduled_at, mode, location_or_link,
       interviewer, status, outcome_notes
     ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
     ON CONFLICT (id) DO UPDATE SET
       status = EXCLUDED.status,
       outcome_notes = EXCLUDED.outcome_notes`,
    [
      item.id,
      item.referenceCode,
      item.applicationId,
      item.candidateName,
      item.jobTitle,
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
       id, reference_code, organization_name, contact_name, contact_email,
       contact_phone, role_title, service_model, work_mode, headcount,
       location_city, budget_summary, notes, consent_accepted, status, submitted_at
     ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16)
     ON CONFLICT (id) DO UPDATE SET
       status = EXCLUDED.status`,
    [
      req.id,
      req.referenceCode,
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
       id, reference_code, worker_name, worker_email, client_organization,
       role_title, worksite_city, employer_of_record_note, start_date,
       monthly_gross_inr, status
     ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
     ON CONFLICT (id) DO UPDATE SET
       status = EXCLUDED.status`,
    [
      asg.id,
      asg.referenceCode,
      asg.workerName,
      asg.workerEmail ?? null,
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
       client_organization, period_label, work_date, status, source,
       note, reviewed_by, updated_at
     ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)
     ON CONFLICT (id) DO UPDATE SET
       status = EXCLUDED.status,
       reviewed_by = EXCLUDED.reviewed_by,
       updated_at = EXCLUDED.updated_at`,
    [
      att.id,
      att.referenceCode,
      att.assignmentId,
      att.workerName,
      att.workerEmail ?? null,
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
       client_organization, leave_type, start_date, end_date,
       days_requested, reason_summary, status, reviewed_by, reviewed_at, created_at
     ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)
     ON CONFLICT (id) DO UPDATE SET
       status = EXCLUDED.status,
       reviewed_by = EXCLUDED.reviewed_by,
       reviewed_at = EXCLUDED.reviewed_at`,
    [
      lev.id,
      lev.referenceCode,
      lev.assignmentId,
      lev.requesterEmail,
      lev.workerName,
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
       id, reference_code, assignment_id, worker_name, client_organization,
       period_label, payable_days, present_days, gross_inr,
       deductions_inr, net_payable_inr, status, attendance_source_note
     ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)
     ON CONFLICT (id) DO UPDATE SET
       status = EXCLUDED.status`,
    [
      pay.id,
      pay.referenceCode,
      pay.assignmentId,
      pay.workerName,
      pay.clientOrganization,
      pay.periodLabel,
      pay.payableDays,
      pay.presentDays,
      pay.grossInr,
      pay.deductionsInr,
      pay.netPayableInr,
      pay.status,
      pay.attendanceSourceNote ?? null,
    ],
  );
}

async function upsertInvoiceWithClient(
  client: Client,
  inv: InvoiceRecord,
): Promise<void> {
  await client.query(
    `INSERT INTO private.ycs_invoices (
       id, invoice_number, client_organization, service_description,
       subtotal_inr, gst_inr, total_inr, currency, due_date,
       payment_reference, status, issued_at
     ) VALUES ($1,$2,$3,$4,$5,$6,$7,'INR',$8,$9,$10,$11)
     ON CONFLICT (id) DO UPDATE SET
       status = EXCLUDED.status,
       payment_reference = EXCLUDED.payment_reference`,
    [
      inv.id,
      inv.invoiceNumber,
      inv.clientOrganization,
      inv.serviceDescription,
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

async function upsertNotificationWithClient(
  client: Client,
  ntf: InAppNotificationRecord,
): Promise<void> {
  await client.query(
    `INSERT INTO private.ycs_notifications (
       id, reference_code, recipient_email, recipient_role, recipient_org,
       category, priority, title, message, target_href, related_ref,
       is_read, created_at, read_at
     ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)
     ON CONFLICT (id) DO UPDATE SET
       is_read = EXCLUDED.is_read,
       read_at = EXCLUDED.read_at`,
    [
      ntf.id,
      ntf.referenceCode,
      ntf.recipientEmail ?? null,
      ntf.recipientRole ?? null,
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

/* ---------- Public Single-Record Sync Exports ---------- */

export async function syncJobToPostgres(job: YcsJob): Promise<void> {
  await withPostgresClient((c) => upsertJobWithClient(c, job));
}

export async function syncApplicationToPostgres(app: JobApplicationRecord): Promise<void> {
  await withPostgresClient((c) => upsertApplicationWithClient(c, app));
}

export async function syncInterviewToPostgres(item: InterviewRecord): Promise<void> {
  await withPostgresClient((c) => upsertInterviewWithClient(c, item));
}

export async function syncEmployerRequirementToPostgres(
  req: EmployerRequirementRecord,
): Promise<void> {
  await withPostgresClient((c) => upsertRequirementWithClient(c, req));
}

export async function syncEnquiryToPostgres(enq: EnquiryRecord): Promise<void> {
  await withPostgresClient((c) => upsertEnquiryWithClient(c, enq));
}

export async function syncAssignmentToPostgres(
  asg: StaffingAssignmentRecord,
): Promise<void> {
  await withPostgresClient((c) => upsertAssignmentWithClient(c, asg));
}

export async function syncAttendanceToPostgres(
  att: AttendanceLedgerRecord,
): Promise<void> {
  await withPostgresClient((c) => upsertAttendanceWithClient(c, att));
}

export async function syncLeaveRequestToPostgres(
  lev: LeaveRequestRecord,
): Promise<void> {
  await withPostgresClient((c) => upsertLeaveWithClient(c, lev));
}

export async function syncPayrollToPostgres(pay: PayrollRecord): Promise<void> {
  await withPostgresClient((c) => upsertPayrollWithClient(c, pay));
}

export async function syncInvoiceToPostgres(inv: InvoiceRecord): Promise<void> {
  await withPostgresClient((c) => upsertInvoiceWithClient(c, inv));
}

export async function syncSupportTicketToPostgres(
  ticket: SupportTicketRecord,
): Promise<void> {
  await withPostgresClient((c) => upsertSupportTicketWithClient(c, ticket));
}

export async function syncTrainingRegistrationToPostgres(
  reg: TrainingRegistrationRecord,
): Promise<void> {
  await withPostgresClient((c) => upsertTrainingRegWithClient(c, reg));
}

export async function syncPartnerToPostgres(
  prt: PartnerReferralRecord,
): Promise<void> {
  await withPostgresClient((c) => upsertPartnerWithClient(c, prt));
}

export async function syncBlogArticleToPostgres(
  article: BlogArticleRecord,
): Promise<void> {
  await withPostgresClient((c) => upsertBlogWithClient(c, article));
}

export async function syncDocumentMetadataToPostgres(doc: DocumentRecord): Promise<void> {
  await withPostgresClient((c) => upsertDocumentWithClient(c, doc));
}

export async function deleteDocumentFromPostgres(docId: string): Promise<void> {
  await executeParameterizedSql(
    `DELETE FROM private.ycs_documents WHERE id = $1`,
    [docId],
  );
}

export async function syncNotificationsToPostgres(
  items: readonly InAppNotificationRecord[],
): Promise<void> {
  if (items.length === 0) return;
  await withPostgresClient(async (c) => {
    for (const item of items) {
      await upsertNotificationWithClient(c, item);
    }
  });
}

export async function syncNotificationPrefsToPostgres(
  prefs: NotificationPreferenceRecord,
): Promise<void> {
  await executeParameterizedSql(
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

export async function syncOutboxEventToPostgres(evt: OutboxEventRecord): Promise<void> {
  await withPostgresClient((c) => upsertOutboxWithClient(c, evt));
}

export async function syncOutboxEventsToPostgres(
  evts: readonly OutboxEventRecord[],
): Promise<void> {
  if (evts.length === 0) return;
  await withPostgresClient(async (c) => {
    for (const evt of evts) {
      await upsertOutboxWithClient(c, evt);
    }
  });
}

export async function syncAuditLogsToPostgres(
  entries: readonly AuditLogEntry[],
): Promise<void> {
  if (entries.length === 0) return;
  await withPostgresClient(async (c) => {
    for (const entry of entries) {
      await upsertAuditLogWithClient(c, entry);
    }
  });
}

export async function syncPaymentEventToPostgres(
  payment: PaymentOrderRecord,
  invoice: InvoiceRecord,
): Promise<void> {
  await withPostgresClient(async (c) => {
    await upsertInvoiceWithClient(c, invoice);
    await upsertPaymentOrderWithClient(c, payment);
  });
}

/* ==================== FULL MULTI-INSTANCE WORKSPACE HYDRATION ==================== */

async function seedBaselineIfEmpty(client: Client): Promise<void> {
  const countRes = await client.query<{ cnt: number }>(
    `SELECT count(*)::int AS cnt FROM private.ycs_jobs`,
  );
  if ((countRes.rows[0]?.cnt ?? 0) > 0) {
    return;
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
}

export async function hydrateStoreFromPostgres(): Promise<boolean> {
  const result = await withPostgresClient(async (client) => {
    await seedBaselineIfEmpty(client);

    const hasServiceStorage = Boolean(
      process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() &&
        process.env.SUPABASE_SERVICE_ROLE_KEY?.trim(),
    );

    const [
      jobsRes,
      enquiriesRes,
      appsRes,
      reqsRes,
      interviewsRes,
      assignmentsRes,
      attendanceRes,
      leaveRes,
      payrollRes,
      invoicesRes,
      paymentsRes,
      supportRes,
      trainingRes,
      partnersRes,
      auditRes,
      blogRes,
      notifRes,
      prefsRes,
      outboxRes,
      docsRes,
    ] = await Promise.all([
      client.query(`SELECT * FROM private.ycs_jobs ORDER BY published_at DESC, id ASC`),
      client.query(`SELECT * FROM private.ycs_enquiries ORDER BY created_at DESC`),
      client.query(`SELECT * FROM private.ycs_applications ORDER BY submitted_at DESC`),
      client.query(
        `SELECT * FROM private.ycs_employer_requirements ORDER BY submitted_at DESC`,
      ),
      client.query(`SELECT * FROM private.ycs_interviews ORDER BY created_at DESC`),
      client.query(`SELECT * FROM private.ycs_staffing_assignments ORDER BY start_date DESC`),
      client.query(`SELECT * FROM private.ycs_attendance_records ORDER BY updated_at DESC`),
      client.query(`SELECT * FROM private.ycs_leave_requests ORDER BY created_at DESC`),
      client.query(`SELECT * FROM private.ycs_payroll_runs ORDER BY reference_code DESC`),
      client.query(`SELECT * FROM private.ycs_invoices ORDER BY issued_at DESC`),
      client.query(`SELECT * FROM private.ycs_payment_events ORDER BY created_at DESC`),
      client.query(`SELECT * FROM private.ycs_support_tickets ORDER BY created_at DESC`),
      client.query(
        `SELECT * FROM private.ycs_training_registrations ORDER BY submitted_at DESC`,
      ),
      client.query(`SELECT * FROM private.ycs_partner_referrals ORDER BY created_at DESC`),
      client.query(`SELECT * FROM private.ycs_audit_logs ORDER BY timestamp DESC LIMIT 200`),
      client.query(`SELECT * FROM private.ycs_blog_articles ORDER BY published_at DESC`),
      client.query(`SELECT * FROM private.ycs_notifications ORDER BY created_at DESC LIMIT 250`),
      client.query(`SELECT * FROM private.ycs_notification_preferences`),
      client.query(`SELECT * FROM private.ycs_outbox_events ORDER BY created_at DESC LIMIT 200`),
      client.query(`SELECT * FROM private.ycs_documents ORDER BY uploaded_at DESC`),
    ]);

    const notificationPrefs: Record<string, NotificationPreferenceRecord> = {};
    for (const r of prefsRes.rows) {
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

    hydrateWorkspaceSnapshot({
      jobs: jobsRes.rows.map((r) => ({
        id: String(r.id),
        slug: String(r.slug),
        title: String(r.title),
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
      })),
      enquiries: enquiriesRes.rows.map((r) => ({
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
      })),
      applications: appsRes.rows.map((r) => ({
        id: String(r.id),
        referenceCode: String(r.reference_code),
        jobId: String(r.job_id),
        jobSlug: String(r.job_slug),
        jobTitle: String(r.job_title),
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
      })),
      requirements: reqsRes.rows.map((r) => ({
        id: String(r.id),
        referenceCode: String(r.reference_code),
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
      })),
      interviews: interviewsRes.rows.map((r) => ({
        id: String(r.id),
        referenceCode: String(r.reference_code),
        applicationId: String(r.application_id),
        candidateName: String(r.candidate_name),
        jobTitle: String(r.job_title),
        employerDisplay: String(r.employer_display),
        scheduledAt: String(r.scheduled_at),
        mode: r.mode as InterviewRecord["mode"],
        locationOrLink: String(r.location_or_link),
        interviewer: String(r.interviewer),
        status: r.status as InterviewRecord["status"],
        outcomeNotes: String(r.outcome_notes ?? ""),
      })),
      assignments: assignmentsRes.rows.map((r) => ({
        id: String(r.id),
        referenceCode: String(r.reference_code),
        workerName: String(r.worker_name),
        ...(r.worker_email ? { workerEmail: String(r.worker_email) } : {}),
        clientOrganization: String(r.client_organization),
        roleTitle: String(r.role_title),
        worksiteCity: String(r.worksite_city),
        employerOfRecordNote: String(r.employer_of_record_note),
        startDate: toIsoDate(r.start_date),
        monthlyGrossInr: Number(r.monthly_gross_inr),
        status: r.status as StaffingAssignmentRecord["status"],
      })),
      attendanceRecords: attendanceRes.rows.map((r) => ({
        id: String(r.id),
        referenceCode: String(r.reference_code),
        assignmentId: String(r.assignment_id),
        workerName: String(r.worker_name),
        ...(r.worker_email ? { workerEmail: String(r.worker_email) } : {}),
        clientOrganization: String(r.client_organization),
        periodLabel: String(r.period_label),
        workDate: toIsoDate(r.work_date),
        status: r.status as AttendanceLedgerRecord["status"],
        source: r.source as AttendanceLedgerRecord["source"],
        note: String(r.note),
        reviewedBy: String(r.reviewed_by),
        updatedAt: toIsoTimestamp(r.updated_at),
      })),
      leaveRequests: leaveRes.rows.map((r) => ({
        id: String(r.id),
        referenceCode: String(r.reference_code),
        assignmentId: String(r.assignment_id),
        requesterEmail: String(r.requester_email),
        workerName: String(r.worker_name),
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
      })),
      payrollRuns: payrollRes.rows.map((r) => ({
        id: String(r.id),
        referenceCode: String(r.reference_code),
        assignmentId: String(r.assignment_id),
        workerName: String(r.worker_name),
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
      })),
      invoices: invoicesRes.rows.map((r) => ({
        id: String(r.id),
        invoiceNumber: String(r.invoice_number),
        clientOrganization: String(r.client_organization),
        serviceDescription: String(r.service_description),
        subtotalInr: Number(r.subtotal_inr),
        gstInr: Number(r.gst_inr),
        totalInr: Number(r.total_inr),
        dueDate: toIsoDate(r.due_date),
        paymentReference: String(r.payment_reference ?? ""),
        status: r.status as InvoiceRecord["status"],
        issuedAt: toIsoDate(r.issued_at),
      })),
      paymentOrders: paymentsRes.rows.map((r) => ({
        id: String(r.id),
        invoiceId: String(r.invoice_id),
        invoiceNumber: String(r.invoice_number),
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
      })),
      supportTickets: supportRes.rows.map((r) => ({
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
      })),
      trainingRegistrations: trainingRes.rows.map((r) => ({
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
      })),
      partners: partnersRes.rows.map((r) => ({
        id: String(r.id),
        referenceCode: String(r.reference_code),
        partnerName: String(r.partner_name),
        contactEmail: String(r.contact_email),
        region: String(r.region),
        referredEntity: String(r.referred_entity),
        commissionModel: String(r.commission_model),
        status: r.status as PartnerReferralRecord["status"],
        createdAt: toIsoTimestamp(r.created_at),
      })),
      auditLogs: auditRes.rows.map((r) => ({
        id: String(r.id),
        timestamp: toIsoTimestamp(r.timestamp),
        actorRole: String(r.actor_role),
        action: String(r.action),
        targetRef: String(r.target_ref),
        summary: String(r.summary),
      })),
      blogArticles: blogRes.rows.map((r) => ({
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
      })),
      notifications: notifRes.rows.map((r) => ({
        id: String(r.id),
        referenceCode: String(r.reference_code),
        ...(r.recipient_email ? { recipientEmail: String(r.recipient_email) } : {}),
        ...(r.recipient_role
          ? { recipientRole: r.recipient_role as InAppNotificationRecord["recipientRole"] }
          : {}),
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
      })),
      notificationPrefs,
      outboxEvents: outboxRes.rows.map((r) => ({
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
      })),
      documents: docsRes.rows.map((r) => ({
        id: String(r.id),
        referenceCode: String(r.reference_code),
        bucket: r.bucket as DocumentRecord["bucket"],
        objectKey: String(r.object_key),
        fileName: String(r.file_name),
        mimeType: String(r.mime_type),
        sizeBytes: Number(r.size_bytes),
        category: r.category as DocumentRecord["category"],
        ownerEmail: String(r.owner_email),
        organizationName: String(r.organization_name ?? ""),
        relatedRef: String(r.related_ref ?? ""),
        sha256Checksum: String(r.sha256_checksum ?? ""),
        storageMode: hasServiceStorage ? "supabase_signed" : "server_verified_vault",
        uploadedAt: toIsoTimestamp(r.uploaded_at),
      })),
    });

    return true;
  });

  return result.ok && result.value === true;
}
