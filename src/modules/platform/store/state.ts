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
} from "../data";
import type {
  AttendanceLedgerRecord,
  AuditLogEntry,
  BlogArticleRecord,
  CompensationPeriod,
  DocumentRecord,
  EmployerRequirementRecord,
  EmploymentType,
  EnquiryCategory,
  EnquiryRecord,
  ExperienceLevel,
  InAppNotificationRecord,
  InterviewMode,
  InterviewRecord,
  InvoiceRecord,
  JobApplicationRecord,
  LeaveRequestRecord,
  NotificationCategory,
  NotificationPreferenceRecord,
  NotificationPriority,
  OrganizationMembershipRecord,
  OrganizationRecord,
  OutboxEventRecord,
  PartnerReferralRecord,
  PaymentOrderRecord,
  PayrollRecord,
  StaffingAssignmentRecord,
  SupportTicketCategory,
  SupportTicketRecord,
  TrainingRegistrationRecord,
  WorkMode,
  YcsJob,
} from "../types";

export const globalForYcsStore = globalThis as typeof globalThis & {
  __ycsOrganizations?: OrganizationRecord[];
  __ycsOrganizationMemberships?: OrganizationMembershipRecord[];
  __ycsJobs?: YcsJob[];
  __ycsEnquiries?: EnquiryRecord[];
  __ycsApplications?: JobApplicationRecord[];
  __ycsEmployerRequirements?: EmployerRequirementRecord[];
  __ycsInterviews?: InterviewRecord[];
  __ycsAssignments?: StaffingAssignmentRecord[];
  __ycsAttendanceRecords?: AttendanceLedgerRecord[];
  __ycsLeaveRequests?: LeaveRequestRecord[];
  __ycsPayrollRuns?: PayrollRecord[];
  __ycsInvoices?: InvoiceRecord[];
  __ycsSupportTickets?: SupportTicketRecord[];
  __ycsTrainingRegistrations?: TrainingRegistrationRecord[];
  __ycsPartners?: PartnerReferralRecord[];
  __ycsAuditLogs?: AuditLogEntry[];
  __ycsBlogArticles?: BlogArticleRecord[];
  __ycsNotifications?: InAppNotificationRecord[];
  __ycsNotificationPrefs?: Record<string, NotificationPreferenceRecord>;
  __ycsOutboxEvents?: OutboxEventRecord[];
  __ycsDocuments?: DocumentRecord[];
  __ycsDocumentBlobs?: Record<string, { base64: string; mimeType: string; fileName: string }>;
  __ycsPaymentOrders?: PaymentOrderRecord[];
};

export function shouldSeedMemoryStore(): boolean {
  if (typeof window !== "undefined" && process.env.VITEST !== "true") {
    return false;
  }
  if (process.env.NODE_ENV === "production" && process.env.VITEST !== "true") {
    return false;
  }
  if (process.env.YCS_STRICT_PRODUCTION?.trim().toLowerCase() === "true") {
    return false;
  }
  if (process.env.YCS_ALLOW_DEMO_SEED?.trim().toLowerCase() === "false") {
    return false;
  }
  if (process.env.YCS_DATABASE_URL?.trim()) {
    return false;
  }
  return true;
}

export function getOrganizationStore(): OrganizationRecord[] {
  if (!globalForYcsStore.__ycsOrganizations) {
    globalForYcsStore.__ycsOrganizations = shouldSeedMemoryStore()
      ? INITIAL_ORGANIZATIONS.map((item) => ({ ...item }))
      : [];
  }
  return globalForYcsStore.__ycsOrganizations;
}

export function getMembershipStore(): OrganizationMembershipRecord[] {
  if (!globalForYcsStore.__ycsOrganizationMemberships) {
    globalForYcsStore.__ycsOrganizationMemberships = shouldSeedMemoryStore()
      ? INITIAL_ORGANIZATION_MEMBERSHIPS.map((item) => ({ ...item }))
      : [];
  }
  return globalForYcsStore.__ycsOrganizationMemberships;
}

export function getJobStore(): YcsJob[] {
  if (!globalForYcsStore.__ycsJobs) {
    globalForYcsStore.__ycsJobs = shouldSeedMemoryStore() ? [...YCS_JOBS] : [];
  }
  return globalForYcsStore.__ycsJobs;
}

export function getEnquiryStore(): EnquiryRecord[] {
  if (!globalForYcsStore.__ycsEnquiries) {
    globalForYcsStore.__ycsEnquiries = shouldSeedMemoryStore()
      ? [...INITIAL_ENQUIRIES]
      : [];
  }
  return globalForYcsStore.__ycsEnquiries;
}

export function getApplicationStore(): JobApplicationRecord[] {
  if (!globalForYcsStore.__ycsApplications) {
    globalForYcsStore.__ycsApplications = shouldSeedMemoryStore()
      ? [...INITIAL_APPLICATIONS]
      : [];
  }
  return globalForYcsStore.__ycsApplications;
}

export function getRequirementStore(): EmployerRequirementRecord[] {
  if (!globalForYcsStore.__ycsEmployerRequirements) {
    globalForYcsStore.__ycsEmployerRequirements = shouldSeedMemoryStore()
      ? [...INITIAL_EMPLOYER_REQUIREMENTS]
      : [];
  }
  return globalForYcsStore.__ycsEmployerRequirements;
}

export function getInterviewStore(): InterviewRecord[] {
  if (!globalForYcsStore.__ycsInterviews) {
    globalForYcsStore.__ycsInterviews = shouldSeedMemoryStore()
      ? [...INITIAL_INTERVIEWS]
      : [];
  }
  return globalForYcsStore.__ycsInterviews;
}

export function getAssignmentStore(): StaffingAssignmentRecord[] {
  if (!globalForYcsStore.__ycsAssignments) {
    globalForYcsStore.__ycsAssignments = shouldSeedMemoryStore()
      ? [...INITIAL_ASSIGNMENTS]
      : [];
  }
  return globalForYcsStore.__ycsAssignments;
}

export function getAttendanceStore(): AttendanceLedgerRecord[] {
  if (!globalForYcsStore.__ycsAttendanceRecords) {
    globalForYcsStore.__ycsAttendanceRecords = shouldSeedMemoryStore()
      ? [...INITIAL_ATTENDANCE_RECORDS]
      : [];
  }
  return globalForYcsStore.__ycsAttendanceRecords;
}

export function getLeaveStore(): LeaveRequestRecord[] {
  if (!globalForYcsStore.__ycsLeaveRequests) {
    globalForYcsStore.__ycsLeaveRequests = shouldSeedMemoryStore()
      ? [...INITIAL_LEAVE_REQUESTS]
      : [];
  }
  return globalForYcsStore.__ycsLeaveRequests;
}

export function getPayrollStore(): PayrollRecord[] {
  if (!globalForYcsStore.__ycsPayrollRuns) {
    globalForYcsStore.__ycsPayrollRuns = shouldSeedMemoryStore()
      ? [...INITIAL_PAYROLL_RUNS]
      : [];
  }
  return globalForYcsStore.__ycsPayrollRuns;
}

export function getInvoiceStore(): InvoiceRecord[] {
  if (!globalForYcsStore.__ycsInvoices) {
    globalForYcsStore.__ycsInvoices = shouldSeedMemoryStore()
      ? [...INITIAL_INVOICES]
      : [];
  }
  return globalForYcsStore.__ycsInvoices;
}

export function getSupportStore(): SupportTicketRecord[] {
  if (!globalForYcsStore.__ycsSupportTickets) {
    globalForYcsStore.__ycsSupportTickets = shouldSeedMemoryStore()
      ? [...INITIAL_SUPPORT_TICKETS]
      : [];
  }
  return globalForYcsStore.__ycsSupportTickets;
}

export function getTrainingRegStore(): TrainingRegistrationRecord[] {
  if (!globalForYcsStore.__ycsTrainingRegistrations) {
    globalForYcsStore.__ycsTrainingRegistrations = shouldSeedMemoryStore()
      ? [...INITIAL_TRAINING_REGISTRATIONS]
      : [];
  }
  return globalForYcsStore.__ycsTrainingRegistrations;
}

export function getPartnerStore(): PartnerReferralRecord[] {
  if (!globalForYcsStore.__ycsPartners) {
    globalForYcsStore.__ycsPartners = shouldSeedMemoryStore()
      ? [...INITIAL_PARTNERS]
      : [];
  }
  return globalForYcsStore.__ycsPartners;
}

export function getAuditStore(): AuditLogEntry[] {
  if (!globalForYcsStore.__ycsAuditLogs) {
    globalForYcsStore.__ycsAuditLogs = shouldSeedMemoryStore()
      ? [...INITIAL_AUDIT_LOGS]
      : [];
  }
  return globalForYcsStore.__ycsAuditLogs;
}

export function getBlogStore(): BlogArticleRecord[] {
  if (!globalForYcsStore.__ycsBlogArticles) {
    globalForYcsStore.__ycsBlogArticles = shouldSeedMemoryStore()
      ? INITIAL_BLOG_ARTICLES.map((item) => ({
          ...item,
          blocks: item.blocks.map((block) =>
            block.type === "list"
              ? { ...block, items: [...block.items] }
              : { ...block },
          ),
        }))
      : [];
  }
  return globalForYcsStore.__ycsBlogArticles;
}

export function getNotificationStore(): InAppNotificationRecord[] {
  if (!globalForYcsStore.__ycsNotifications) {
    globalForYcsStore.__ycsNotifications = shouldSeedMemoryStore()
      ? INITIAL_NOTIFICATIONS.map((item) => ({ ...item }))
      : [];
  }
  return globalForYcsStore.__ycsNotifications;
}

export function getNotificationPrefStore(): Record<string, NotificationPreferenceRecord> {
  if (!globalForYcsStore.__ycsNotificationPrefs) {
    globalForYcsStore.__ycsNotificationPrefs = {};
  }
  return globalForYcsStore.__ycsNotificationPrefs;
}

export function getOutboxStore(): OutboxEventRecord[] {
  if (!globalForYcsStore.__ycsOutboxEvents) {
    globalForYcsStore.__ycsOutboxEvents = shouldSeedMemoryStore()
      ? INITIAL_OUTBOX_EVENTS.map((item) => ({ ...item }))
      : [];
  }
  return globalForYcsStore.__ycsOutboxEvents;
}

export function getDocumentStore(): DocumentRecord[] {
  if (!globalForYcsStore.__ycsDocuments) {
    globalForYcsStore.__ycsDocuments = shouldSeedMemoryStore()
      ? INITIAL_DOCUMENTS.map((item) => ({ ...item }))
      : [];
  }
  return globalForYcsStore.__ycsDocuments;
}

export function getDocumentBlobStore(): Record<
  string,
  { base64: string; mimeType: string; fileName: string }
> {
  if (!globalForYcsStore.__ycsDocumentBlobs) {
    globalForYcsStore.__ycsDocumentBlobs = {};
  }
  return globalForYcsStore.__ycsDocumentBlobs;
}

export function getPaymentOrderStore(): PaymentOrderRecord[] {
  if (!globalForYcsStore.__ycsPaymentOrders) {
    globalForYcsStore.__ycsPaymentOrders = shouldSeedMemoryStore()
      ? INITIAL_PAYMENT_ORDERS.map((item) => ({ ...item }))
      : [];
  }
  return globalForYcsStore.__ycsPaymentOrders;
}

export const VALID_EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const ALLOWED_ENQUIRY_CATEGORIES: readonly EnquiryCategory[] = [
  "General Enquiry",
  "Job Seeker Enquiry",
  "Employer Hiring Requirement",
  "Corporate Workforce Solution",
  "Recruitment Partner",
  "Training Programme",
];

export const ALLOWED_WORK_MODES: readonly WorkMode[] = [
  "On-site",
  "Hybrid",
  "Remote",
  "Field-based",
];

export const ALLOWED_EMPLOYMENT_TYPES: readonly EmploymentType[] = [
  "Permanent",
  "Temporary",
  "Contract",
  "Full-time",
  "Part-time",
  "Internship",
];

export const ALLOWED_EXPERIENCE_LEVELS: readonly ExperienceLevel[] = [
  "Fresher",
  "Entry-level",
  "Junior",
  "Mid-level",
  "Senior",
  "Manager",
];

export const ALLOWED_COMPENSATION_PERIODS: readonly CompensationPeriod[] = [
  "Annual CTC",
  "Monthly salary",
  "Hourly rate",
  "Negotiable",
];

export const ALLOWED_INTERVIEW_MODES: readonly InterviewMode[] = [
  "Video Call",
  "In-Person",
  "Phone Screening",
];

export const ALLOWED_SUPPORT_CATEGORIES: readonly SupportTicketCategory[] = [
  "Account & Verification",
  "Application Support",
  "Employer Billing",
  "Technical Issue",
];

export function randomHexUpper(byteCount: number): string {
  const bytes = new Uint8Array(byteCount);
  globalThis.crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0"))
    .join("")
    .toUpperCase();
}

export function nextEntityId(prefix: string): string {
  const token =
    typeof globalThis.crypto?.randomUUID === "function"
      ? globalThis.crypto.randomUUID().slice(0, 12)
      : randomHexUpper(6).toLowerCase();
  return `${prefix}-${Date.now()}-${token}`;
}

export function nextReferenceCode(prefix: string): string {
  return `${prefix}-${new Date().getFullYear()}-${randomHexUpper(3)}`;
}

export function appendAuditLog(
  actorRole: string,
  action: string,
  targetRef: string,
  summary: string,
): AuditLogEntry {
  const entry: AuditLogEntry = {
    id: nextEntityId("aud"),
    timestamp: new Date().toISOString(),
    actorRole,
    action,
    targetRef,
    summary,
  };
  getAuditStore().unshift(entry);
  return entry;
}

export function isPreferenceEnabledForCategory(
  prefs: NotificationPreferenceRecord,
  category: NotificationCategory,
): boolean {
  if (category === "SECURITY" || category === "SYSTEM") return true;
  if (category === "RECRUITMENT" || category === "EMPLOYER") {
    return prefs.recruitmentUpdates;
  }
  if (category === "HR" || category === "STAFFING") {
    return prefs.hrPayrollUpdates;
  }
  if (category === "PAYROLL_FINANCE") {
    return prefs.billingNotices && prefs.hrPayrollUpdates ? true : prefs.billingNotices || prefs.hrPayrollUpdates;
  }
  if (category === "TRAINING") {
    return prefs.trainingNotices;
  }
  return true;
}


export function getNotificationPreferences(email: string): NotificationPreferenceRecord {
  const cleanEmail = email.trim().toLowerCase();
  const store = getNotificationPrefStore();
  if (!store[cleanEmail]) {
    store[cleanEmail] = {
      email: cleanEmail,
      securityAlerts: true,
      recruitmentUpdates: true,
      hrPayrollUpdates: true,
      billingNotices: true,
      trainingNotices: true,
      updatedAt: new Date().toISOString(),
    };
  }
  return { ...store[cleanEmail], securityAlerts: true };
}

export function dispatchNotificationEvent(input: {
  eventType: string;
  category: NotificationCategory;
  priority?: NotificationPriority;
  title: string;
  message: string;
  relatedRef: string;
  targetHref?: string;
  recipientEmail?: string;
  recipientRole?: "candidate" | "employer" | "staff" | "admin";
  recipientOrgId?: string;
  recipientOrg?: string;
  recipientScopeLabel: string;
  outboxSummary: string;
}): void {
  const nowIso = new Date().toISOString();
  const cleanEmail = input.recipientEmail?.trim().toLowerCase();

  let shouldCreateInApp = true;
  if (cleanEmail) {
    const prefs = getNotificationPreferences(cleanEmail);
    if (!isPreferenceEnabledForCategory(prefs, input.category)) {
      shouldCreateInApp = false;
    }
  }

  if (shouldCreateInApp) {
    const notification: InAppNotificationRecord = {
      id: nextEntityId("ntf"),
      referenceCode: nextReferenceCode("YCS-NTF"),
      ...(cleanEmail ? { recipientEmail: cleanEmail } : {}),
      ...(input.recipientRole ? { recipientRole: input.recipientRole } : {}),
      ...(input.recipientOrgId ? { recipientOrgId: input.recipientOrgId } : {}),
      ...(input.recipientOrg ? { recipientOrg: input.recipientOrg } : {}),
      category: input.category,
      priority: input.priority ?? "normal",
      title: input.title,
      message: input.message,
      targetHref: input.targetHref ?? "/portal",
      relatedRef: input.relatedRef,
      isRead: false,
      createdAt: nowIso,
    };
    getNotificationStore().unshift(notification);
  }

  const outboxEntry: OutboxEventRecord = {
    id: nextEntityId("out"),
    eventType: input.eventType,
    category: input.category,
    targetRef: input.relatedRef,
    recipientScope: input.recipientScopeLabel,
    channel: "in_app",
    deliveryStatus: shouldCreateInApp ? "DELIVERED_IN_APP" : "QUEUED_ADAPTER",
    summary: input.outboxSummary,
    createdAt: nowIso,
  };
  getOutboxStore().unshift(outboxEntry);
}
