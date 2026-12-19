import "server-only";

export {
  DatabasePersistenceError,
  isDatabasePersistenceError,
  databaseErrorResponse,
  isDatabaseConfigured,
  getPersistenceRuntimeStatus,
  executeParameterizedSql,
  toIsoDate,
  toIsoTimestamp,
} from "./repository/client";
export type {
  RepoDomain,
  PersistenceRuntimeStatus,
  PersistedAuthAccount,
  PersistedStaffInvite,
  MutationSyncBundle,
  RazorpayWebhookPostgresResult,
} from "./repository/client";

export {
  dbGetAuthAccountByEmail,
  dbGetAuthAccountById,
  dbFindAdminAccountEmail,
  dbHasAdminAccount,
  dbCountOtherActiveAdmins,
  dbListAuthAccounts,
  dbCreateAuthAccount,
  dbUpdateAuthVerificationCode,
  dbIncrementAuthVerificationAttempts,
  dbMarkAuthEmailVerified,
  dbUpdateAuthAccountStatus,
  dbUpdateAuthAccountOrganization,
  dbSetPasswordResetToken,
  dbIncrementPasswordResetAttempts,
  dbCompletePasswordReset,
  dbSetMfaConfiguration,
  dbUpdateMfaStepAndRecovery,
  dbEraseUserPersonalData,
} from "./repository/auth-accounts";

export {
  dbCreateOrganizationWithMembership,
  dbListOrganizations,
  dbGetOrganizationById,
  dbListMembershipsForUser,
  dbUpdateOrganizationAndMembershipStatus,
  dbSetUserOrganizationMembership,
  dbFindActiveOrganizationContactEmail,
  dbInsertStaffInvite,
  dbListStaffInvites,
  dbFindStaffInviteByTokenHash,
  dbConsumeStaffInvite,
  dbCheckRateLimit,
  dbRecordRateLimitFailure,
  dbClearRateLimit,
  dbTryClaimSingleUseToken,
  dbIsSingleUseTokenClaimed,
  dbVerifyRateLimitTableReady,
} from "./repository/organizations-invites";

export {
  syncMutationBundleToPostgres,
  syncJobToPostgres,
  syncApplicationToPostgres,
  syncInterviewToPostgres,
  syncEmployerRequirementToPostgres,
  syncEnquiryToPostgres,
  syncAssignmentToPostgres,
  syncAttendanceToPostgres,
  syncLeaveRequestToPostgres,
  syncPayrollToPostgres,
  syncInvoiceToPostgres,
  syncSupportTicketToPostgres,
  syncTrainingRegistrationToPostgres,
  syncPartnerToPostgres,
  syncBlogArticleToPostgres,
  syncDocumentMetadataToPostgres,
  deleteDocumentFromPostgres,
  syncNotificationsToPostgres,
  syncNotificationPrefsToPostgres,
  syncOutboxEventToPostgres,
  syncOutboxEventsToPostgres,
  syncAuditLogsToPostgres,
  syncPaymentEventToPostgres,
} from "./repository/operational-writers";

export {
  mapPaymentOrderRow,
  mapPayrollRow,
  mapInvoiceRow,
  dbFindOpenPaymentOrderForInvoice,
  reconcileRazorpayWebhookInPostgres,
} from "./repository/payments";

export {
  seedBaselineDemoDataToPostgres,
  hydrateDomainsFromPostgres,
} from "./repository/hydration";
