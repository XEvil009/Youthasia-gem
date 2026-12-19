import "server-only";

import { type QueryResultRow } from "pg";
import { PersistedAuthAccount, generateUuidLikeId, withPostgresTransaction, executeParameterizedSql, toIsoTimestamp } from "./client";
import { upsertAuditLogWithClient } from "./operational-writers";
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

