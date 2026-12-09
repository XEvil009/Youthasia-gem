/**
 * Server-side application account context contract.
 *
 * The context is resolved using the verified Supabase Auth user ID.
 * It is not an authorization grant. Permission and resource-scope
 * checks remain the responsibility of the authorization layer.
 */

export type AccountStatus =
  | 'pending_verification'
  | 'pending_review'
  | 'active'
  | 'restricted'
  | 'suspended'
  | 'closed'
  | 'deleted';

export type AccountTypeCode =
  | 'candidate'
  | 'employer'
  | 'corporate_client'
  | 'international_employer'
  | 'recruitment_partner'
  | 'training_institution'
  | 'ycs_staff'
  | 'administrator';

export type OrganizationMembershipStatus =
  | 'active'
  | 'suspended'
  | 'removed';

export type VerificationType =
  | 'email'
  | 'mobile'
  | 'identity'
  | 'documents'
  | 'account_approval';

export type VerificationStatus =
  | 'not_started'
  | 'pending'
  | 'verified'
  | 'rejected'
  | 'expired'
  | 'requires_update';

export interface AccountProfileContext {
  id: string;
  accountStatus: AccountStatus;
}

export interface OrganizationMembershipContext {
  membershipId: string;
  organizationId: string;
  status: OrganizationMembershipStatus;
}

export interface VerificationContext {
  type: VerificationType;
  status: VerificationStatus;
}

/**
 * A verified Auth identity may exist without an application profile.
 *
 * In that case profile is null and all related collections are empty.
 * This represents an incomplete account, not an active account.
 */
export interface AccountContext {
  userId: string;
  profile: AccountProfileContext | null;
  accountTypes: readonly AccountTypeCode[];
  memberships: readonly OrganizationMembershipContext[];
  verification: readonly VerificationContext[];
}

/**
 * Implemented by a trusted server-side repository.
 * Never implement this interface in browser code.
 */
export interface AccountContextReader {
  getForUser(userId: string): Promise<AccountContext | null>;
}
