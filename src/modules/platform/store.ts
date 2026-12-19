/**
 * Barrel facade for the YCS platform in-memory store.
 * Domain logic is split under ./store/* to keep review surfaces small and auditable.
 */

export { getNotificationPreferences } from "./store/state";

export {
  createOrganizationRecord,
  getActiveEmployerOrganizationIds,
  getOrganizationById,
  hasEmployerOrganizationAccess,
  listOrganizationMemberships,
  listOrganizations,
  setOrganizationMembership,
  updateOrganizationStatus,
} from "./store/organizations";

export {
  createEmployerRequirement,
  createEnquiry,
  createInterview,
  createJob,
  createJobApplication,
  doesCandidateOwnApplication,
  listApplications,
  listEmployerRequirements,
  listEnquiries,
  listInterviews,
  listJobs,
  updateApplicationStage,
  updateEmployerRequirementStatus,
  updateEnquiryStatus,
  updateInterview,
  updateJobStatus,
} from "./store/recruitment";

export {
  createAssignment,
  createLeaveRequest,
  createPayrollRun,
  formatPeriodLabelFromIsoDate,
  listAssignments,
  listAttendanceRecords,
  listAttendanceSummaries,
  listLeaveRequests,
  listPayrollRuns,
  recordAttendanceEntry,
  summarizeAssignmentAttendance,
  summarizeAttendanceEntries,
  updateAssignmentStatus,
  updateAttendanceEntryStatus,
  updateLeaveRequestStatus,
  updatePayrollStatus,
} from "./store/workforce";

export {
  createInvoice,
  createPaymentOrderForInvoice,
  findOpenPaymentOrderForInvoice,
  getInvoiceById,
  listInvoices,
  listScopedPaymentOrders,
  reconcileRazorpayWebhook,
  updateInvoice,
} from "./store/billing-and-payments";

export {
  createBlogArticle,
  createPartnerReferral,
  createSupportTicket,
  createTrainingRegistration,
  getBlogArticleBySlug,
  listAuditLogs,
  listBlogArticles,
  listPartners,
  listSupportTickets,
  listTrainingRegistrations,
  recordAuditEvent,
  updateBlogArticleStatus,
  updatePartnerStatus,
  updateSupportTicket,
  updateTrainingRegistrationStatus,
} from "./store/operations";

export {
  appendEmailOutboxEvent,
  createDocumentRecord,
  deleteDocumentRecord,
  getScopedDocumentById,
  getStoredDocumentPayload,
  listOutboxEvents,
  listScopedDocuments,
  listScopedNotifications,
  listWorkerPayslipsForEmail,
  markAllNotificationsRead,
  markNotificationRead,
  updateNotificationPreferences,
  updateOutboxEmailStatus,
} from "./store/notifications-and-documents";

export { searchPortalRecords } from "./store/search";

export {
  captureWorkspaceSnapshot,
  eraseUserPersonalDataFromStore,
  getApplicationById,
  getEmployerRequirementById,
  getLatestAttendanceRecords,
  getLatestAuditLogs,
  getLatestNotifications,
  getLatestOutboxEvents,
  getPayrollRunById,
  hydrateWorkspaceSnapshot,
  restoreWorkspaceSnapshot,
  type WorkspaceSnapshot,
  type WorkspaceSnapshotKey,
} from "./store/hydration";
