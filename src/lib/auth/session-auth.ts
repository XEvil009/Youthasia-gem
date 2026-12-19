import "server-only";

export {
  MFA_PROOF_COOKIE_NAME,
  extractClientIpKey,
  hashPassword,
  verifyPassword,
  mapSupabaseUserToPublicAuthUser,
} from "./session-auth/shared";
export type {
  AuthRole,
  AccountVerificationState,
  AuthUserRecord,
  SessionMembershipSummary,
  PublicAuthUser,
  StaffInviteRecord,
  SessionPayload,
} from "./session-auth/shared";

export {
  signSessionToken,
  verifySessionToken,
  signMfaProofCookie,
  verifyMfaProofCookie,
  toPublicUser,
} from "./session-auth/tokens";

export {
  isEmailRegistered,
  getAuthSystemStatus,
  bootstrapFirstAdmin,
} from "./session-auth/accounts-bootstrap";

export { registerPublicAccount } from "./session-auth/registration";

export {
  loginWithCredentials,
  verifyUserEmailCode,
  resendVerificationCode,
} from "./session-auth/login-otp";

export {
  createStaffInvitation,
  listStaffInvitations,
  acceptStaffInvitation,
  listRegisteredAccounts,
  assignUserOrganizationMembership,
  updateRegisteredAccountStatus,
} from "./session-auth/staff-lifecycle";

export {
  requestPasswordReset,
  resetPasswordWithCode,
} from "./session-auth/password-reset";

export {
  beginMfaEnrollment,
  confirmMfaEnrollment,
  verifyMfaLoginChallenge,
  disableMfaForAccount,
} from "./session-auth/mfa";

export { deleteUserAccountAndData } from "./session-auth/account-erasure";

export {
  resolveRequestSession,
  hasAllowedRole,
  requireVerifiedSession,
} from "./session-auth/request-session";
