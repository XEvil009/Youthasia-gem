import 'server-only';

import { getCurrentUser } from '@/lib/auth/get-current-user';
import {
  type AccountContext,
  type AccountStatus,
  type AccountTypeCode,
  type OrganizationMembershipStatus,
  type VerificationStatus,
  type VerificationType,
} from '@/lib/auth/account-context';
import { callPrivateFunction } from '@/lib/database/private-functions';

interface AccountContextRow {
  user_id: string;
  profile: unknown;
  account_types: unknown;
  memberships: unknown;
  verification: unknown;
}

const ACCOUNT_STATUSES = [
  'pending_verification',
  'pending_review',
  'active',
  'restricted',
  'suspended',
  'closed',
  'deleted',
] as const satisfies readonly AccountStatus[];

const ACCOUNT_TYPE_CODES = [
  'candidate',
  'employer',
  'corporate_client',
  'international_employer',
  'recruitment_partner',
  'training_institution',
  'ycs_staff',
  'administrator',
] as const satisfies readonly AccountTypeCode[];

const MEMBERSHIP_STATUSES = [
  'active',
  'suspended',
  'removed',
] as const satisfies readonly OrganizationMembershipStatus[];

const VERIFICATION_TYPES = [
  'email',
  'mobile',
  'identity',
  'documents',
  'account_approval',
] as const satisfies readonly VerificationType[];

const VERIFICATION_STATUSES = [
  'not_started',
  'pending',
  'verified',
  'rejected',
  'expired',
  'requires_update',
] as const satisfies readonly VerificationStatus[];

function isRecord(value: unknown): value is Record<string, unknown> {
  return (
    typeof value === 'object' &&
    value !== null &&
    !Array.isArray(value)
  );
}

function isOneOf<T extends readonly string[]>(
  values: T,
  value: unknown,
): value is T[number] {
  return typeof value === 'string' &&
    (values as readonly string[]).includes(value);
}

function parseProfile(value: unknown): AccountContext['profile'] {
  if (value === null) {
    return null;
  }

  if (
    !isRecord(value) ||
    typeof value.id !== 'string' ||
    !isOneOf(ACCOUNT_STATUSES, value.account_status)
  ) {
    throw new Error('Invalid account profile returned by the database.');
  }

  return {
    id: value.id,
    accountStatus: value.account_status,
  };
}

function parseAccountTypes(value: unknown): readonly AccountTypeCode[] {
  if (!Array.isArray(value)) {
    throw new Error('Invalid account types returned by the database.');
  }

  return value.map((item) => {
    if (!isRecord(item) || !isOneOf(ACCOUNT_TYPE_CODES, item.code)) {
      throw new Error('Invalid account type returned by the database.');
    }

    return item.code;
  });
}

function parseMemberships(
  value: unknown,
): AccountContext['memberships'] {
  if (!Array.isArray(value)) {
    throw new Error('Invalid memberships returned by the database.');
  }

  return value.map((item) => {
    if (
      !isRecord(item) ||
      typeof item.membership_id !== 'string' ||
      typeof item.organization_id !== 'string' ||
      !isOneOf(MEMBERSHIP_STATUSES, item.status)
    ) {
      throw new Error('Invalid membership returned by the database.');
    }

    return {
      membershipId: item.membership_id,
      organizationId: item.organization_id,
      status: item.status,
    };
  });
}

function parseVerification(
  value: unknown,
): AccountContext['verification'] {
  if (!Array.isArray(value)) {
    throw new Error('Invalid verification data returned by the database.');
  }

  return value.map((item) => {
    if (
      !isRecord(item) ||
      !isOneOf(VERIFICATION_TYPES, item.type) ||
      !isOneOf(VERIFICATION_STATUSES, item.status)
    ) {
      throw new Error('Invalid verification record returned by the database.');
    }

    return {
      type: item.type,
      status: item.status,
    };
  });
}

/**
 * Resolves the account context for the currently verified Supabase user.
 *
 * The caller cannot supply a user ID. The only database argument is taken
 * from getCurrentUser(), which verifies the identity through Supabase Auth.
 *
 * This context is not an authorization grant. Permission and resource-scope
 * checks must be performed by the authorization layer.
 */
export async function getAuthorizedAccountContext(): Promise<AccountContext | null> {
  const user = await getCurrentUser();

  if (!user) {
    return null;
  }

  const rows = await callPrivateFunction<AccountContextRow>(
    'private.get_account_context',
    [user.id],
  );

  if (rows.length !== 1) {
    throw new Error('Account context lookup returned an unexpected row count.');
  }

  const row = rows[0];

  if (row.user_id !== user.id) {
    throw new Error('Account context identity does not match the verified user.');
  }

  const profile = parseProfile(row.profile);

  if (profile !== null && profile.id !== user.id) {
    throw new Error('Account profile identity does not match the verified user.');
  }

  return {
    userId: user.id,
    profile,
    accountTypes: parseAccountTypes(row.account_types),
    memberships: parseMemberships(row.memberships),
    verification: parseVerification(row.verification),
  };
}
