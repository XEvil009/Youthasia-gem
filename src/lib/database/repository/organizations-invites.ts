import "server-only";

import { Client, type QueryResultRow } from "pg";
import { PersistedStaffInvite, withPostgresTransaction, executeParameterizedSql, toIsoTimestamp } from "./client";
import type { OrganizationMembershipRecord, OrganizationMembershipState, OrganizationRecord, OrganizationStatus } from "@/modules/platform/types";
export interface DbOrgRow extends QueryResultRow {
  id: string;
  display_name: string;
  legal_name: string;
  status: OrganizationStatus;
  verification_status: OrganizationRecord["verificationStatus"];
  created_by_user_id: string | null;
  created_at: Date | string;
}

export interface DbMembershipRow extends QueryResultRow {
  id: string;
  organization_id: string;
  user_id: string;
  member_role: OrganizationMembershipRecord["memberRole"];
  status: OrganizationMembershipState;
  created_at: Date | string;
  updated_at: Date | string;
}

export function mapOrganizationRow(r: DbOrgRow): OrganizationRecord {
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

export function mapMembershipRow(r: DbMembershipRow): OrganizationMembershipRecord {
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

export async function upsertOrganizationWithClient(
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

export async function upsertMembershipWithClient(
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

/**
 * Atomically claims a single-use token (e.g., MFA challenge JTI) across all
 * Cloudflare Worker isolates using a single conditional UPSERT.
 * Returns { ok: true, claimed: true } only to the single winning caller.
 * In strict production, throws DatabasePersistenceError if Postgres is unavailable.
 */
export async function dbTryClaimSingleUseToken(input: {
  scopeKey: string;
  expiresAtMs: number;
  nowMs?: number;
}): Promise<{ ok: true; claimed: boolean } | { ok: false }> {
  const nowMs = input.nowMs ?? Date.now();
  const nowIso = new Date(nowMs).toISOString();
  const expiresIso = new Date(Math.max(input.expiresAtMs, nowMs + 1000)).toISOString();

  const res = await executeParameterizedSql<{ scope_key: string }>(
    `INSERT INTO private.ycs_auth_rate_limits (
       scope_key, attempt_count, window_started_at, locked_until, updated_at
     ) VALUES ($1, 1, $2::timestamptz, $3::timestamptz, $2::timestamptz)
     ON CONFLICT (scope_key) DO UPDATE SET
       attempt_count = 1,
       window_started_at = $2::timestamptz,
       locked_until = $3::timestamptz,
       updated_at = $2::timestamptz
     WHERE private.ycs_auth_rate_limits.locked_until IS NULL
        OR private.ycs_auth_rate_limits.locked_until <= $2::timestamptz
     RETURNING scope_key`,
    [input.scopeKey, nowIso, expiresIso],
    { operation: "single_use_token_claim", throwOnError: true },
  );
  if (!res.ok) {
    return { ok: false };
  }
  return { ok: true, claimed: res.rows.length === 1 };
}

export async function dbIsSingleUseTokenClaimed(
  scopeKey: string,
  nowMs = Date.now(),
): Promise<boolean | undefined> {
  const res = await executeParameterizedSql<{ locked_until: Date | string | null }>(
    `SELECT locked_until
     FROM private.ycs_auth_rate_limits
     WHERE scope_key = $1
     LIMIT 1`,
    [scopeKey],
    { operation: "single_use_token_lookup", throwOnError: true },
  );
  if (!res.ok) return undefined;
  const row = res.rows[0];
  if (!row || !row.locked_until) return false;
  return new Date(toIsoTimestamp(row.locked_until)).getTime() > nowMs;
}

export async function dbVerifyRateLimitTableReady(): Promise<boolean> {
  const res = await executeParameterizedSql<{ scope_key: string }>(
    `SELECT scope_key FROM private.ycs_auth_rate_limits LIMIT 0`,
    [],
    { operation: "health_rate_limit_table", throwOnError: false },
  );
  return res.ok;
}


