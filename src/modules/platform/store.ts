import {
  calculateIndiaGstBreakdown,
  calculateIndianStatutoryPayroll,
} from "./compliance";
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
  YCS_TRAINING_PROGRAMMES,
} from "./data";
import type {
  ApplicationStage,
  AssignmentAttendanceSummary,
  AssignmentStatus,
  AttendanceLedgerRecord,
  AttendanceRecordStatus,
  AttendanceSource,
  AuditLogEntry,
  BlogArticleCategory,
  BlogArticleRecord,
  BlogArticleStatus,
  BlogContentBlock,
  CompensationPeriod,
  DocumentBucket,
  DocumentCategory,
  DocumentRecord,
  EmailDeliveryStatus,
  EmployerRequirementRecord,
  EmploymentType,
  EnquiryCategory,
  EnquiryRecord,
  EnquiryStatus,
  ExperienceLevel,
  InAppNotificationRecord,
  InterviewMode,
  InterviewRecord,
  InterviewStatus,
  InvoiceRecord,
  InvoiceStatus,
  JobApplicationRecord,
  JobPublicationStatus,
  LeaveRequestRecord,
  LeaveRequestStatus,
  LeaveType,
  NotificationCategory,
  NotificationPreferenceRecord,
  NotificationPriority,
  OrganizationMembershipRecord,
  OrganizationMembershipState,
  OrganizationRecord,
  OrganizationStatus,
  OrganizationVerificationStatus,
  OutboxDeliveryStatus,
  OutboxEventRecord,
  PartnerReferralRecord,
  PartnerStatus,
  PaymentOrderRecord,
  PayrollRecord,
  PayrollStatus,
  PortalSearchDomain,
  PortalSearchResult,
  RequirementReviewStatus,
  SearchSessionScope,
  StaffingAssignmentRecord,
  SupportTicketCategory,
  SupportTicketRecord,
  SupportTicketStatus,
  TrainingRegistrationRecord,
  TrainingRegistrationStatus,
  WorkMode,
  YcsJob,
} from "./types";

const globalForYcsStore = globalThis as typeof globalThis & {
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

function shouldSeedMemoryStore(): boolean {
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

function getOrganizationStore(): OrganizationRecord[] {
  if (!globalForYcsStore.__ycsOrganizations) {
    globalForYcsStore.__ycsOrganizations = shouldSeedMemoryStore()
      ? INITIAL_ORGANIZATIONS.map((item) => ({ ...item }))
      : [];
  }
  return globalForYcsStore.__ycsOrganizations;
}

function getMembershipStore(): OrganizationMembershipRecord[] {
  if (!globalForYcsStore.__ycsOrganizationMemberships) {
    globalForYcsStore.__ycsOrganizationMemberships = shouldSeedMemoryStore()
      ? INITIAL_ORGANIZATION_MEMBERSHIPS.map((item) => ({ ...item }))
      : [];
  }
  return globalForYcsStore.__ycsOrganizationMemberships;
}

function getJobStore(): YcsJob[] {
  if (!globalForYcsStore.__ycsJobs) {
    globalForYcsStore.__ycsJobs = shouldSeedMemoryStore() ? [...YCS_JOBS] : [];
  }
  return globalForYcsStore.__ycsJobs;
}

function getEnquiryStore(): EnquiryRecord[] {
  if (!globalForYcsStore.__ycsEnquiries) {
    globalForYcsStore.__ycsEnquiries = shouldSeedMemoryStore()
      ? [...INITIAL_ENQUIRIES]
      : [];
  }
  return globalForYcsStore.__ycsEnquiries;
}

function getApplicationStore(): JobApplicationRecord[] {
  if (!globalForYcsStore.__ycsApplications) {
    globalForYcsStore.__ycsApplications = shouldSeedMemoryStore()
      ? [...INITIAL_APPLICATIONS]
      : [];
  }
  return globalForYcsStore.__ycsApplications;
}

function getRequirementStore(): EmployerRequirementRecord[] {
  if (!globalForYcsStore.__ycsEmployerRequirements) {
    globalForYcsStore.__ycsEmployerRequirements = shouldSeedMemoryStore()
      ? [...INITIAL_EMPLOYER_REQUIREMENTS]
      : [];
  }
  return globalForYcsStore.__ycsEmployerRequirements;
}

function getInterviewStore(): InterviewRecord[] {
  if (!globalForYcsStore.__ycsInterviews) {
    globalForYcsStore.__ycsInterviews = shouldSeedMemoryStore()
      ? [...INITIAL_INTERVIEWS]
      : [];
  }
  return globalForYcsStore.__ycsInterviews;
}

function getAssignmentStore(): StaffingAssignmentRecord[] {
  if (!globalForYcsStore.__ycsAssignments) {
    globalForYcsStore.__ycsAssignments = shouldSeedMemoryStore()
      ? [...INITIAL_ASSIGNMENTS]
      : [];
  }
  return globalForYcsStore.__ycsAssignments;
}

function getAttendanceStore(): AttendanceLedgerRecord[] {
  if (!globalForYcsStore.__ycsAttendanceRecords) {
    globalForYcsStore.__ycsAttendanceRecords = shouldSeedMemoryStore()
      ? [...INITIAL_ATTENDANCE_RECORDS]
      : [];
  }
  return globalForYcsStore.__ycsAttendanceRecords;
}

function getLeaveStore(): LeaveRequestRecord[] {
  if (!globalForYcsStore.__ycsLeaveRequests) {
    globalForYcsStore.__ycsLeaveRequests = shouldSeedMemoryStore()
      ? [...INITIAL_LEAVE_REQUESTS]
      : [];
  }
  return globalForYcsStore.__ycsLeaveRequests;
}

function getPayrollStore(): PayrollRecord[] {
  if (!globalForYcsStore.__ycsPayrollRuns) {
    globalForYcsStore.__ycsPayrollRuns = shouldSeedMemoryStore()
      ? [...INITIAL_PAYROLL_RUNS]
      : [];
  }
  return globalForYcsStore.__ycsPayrollRuns;
}

function getInvoiceStore(): InvoiceRecord[] {
  if (!globalForYcsStore.__ycsInvoices) {
    globalForYcsStore.__ycsInvoices = shouldSeedMemoryStore()
      ? [...INITIAL_INVOICES]
      : [];
  }
  return globalForYcsStore.__ycsInvoices;
}

function getSupportStore(): SupportTicketRecord[] {
  if (!globalForYcsStore.__ycsSupportTickets) {
    globalForYcsStore.__ycsSupportTickets = shouldSeedMemoryStore()
      ? [...INITIAL_SUPPORT_TICKETS]
      : [];
  }
  return globalForYcsStore.__ycsSupportTickets;
}

function getTrainingRegStore(): TrainingRegistrationRecord[] {
  if (!globalForYcsStore.__ycsTrainingRegistrations) {
    globalForYcsStore.__ycsTrainingRegistrations = shouldSeedMemoryStore()
      ? [...INITIAL_TRAINING_REGISTRATIONS]
      : [];
  }
  return globalForYcsStore.__ycsTrainingRegistrations;
}

function getPartnerStore(): PartnerReferralRecord[] {
  if (!globalForYcsStore.__ycsPartners) {
    globalForYcsStore.__ycsPartners = shouldSeedMemoryStore()
      ? [...INITIAL_PARTNERS]
      : [];
  }
  return globalForYcsStore.__ycsPartners;
}

function getAuditStore(): AuditLogEntry[] {
  if (!globalForYcsStore.__ycsAuditLogs) {
    globalForYcsStore.__ycsAuditLogs = shouldSeedMemoryStore()
      ? [...INITIAL_AUDIT_LOGS]
      : [];
  }
  return globalForYcsStore.__ycsAuditLogs;
}

function getBlogStore(): BlogArticleRecord[] {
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

function getNotificationStore(): InAppNotificationRecord[] {
  if (!globalForYcsStore.__ycsNotifications) {
    globalForYcsStore.__ycsNotifications = shouldSeedMemoryStore()
      ? INITIAL_NOTIFICATIONS.map((item) => ({ ...item }))
      : [];
  }
  return globalForYcsStore.__ycsNotifications;
}

function getNotificationPrefStore(): Record<string, NotificationPreferenceRecord> {
  if (!globalForYcsStore.__ycsNotificationPrefs) {
    globalForYcsStore.__ycsNotificationPrefs = {};
  }
  return globalForYcsStore.__ycsNotificationPrefs;
}

function getOutboxStore(): OutboxEventRecord[] {
  if (!globalForYcsStore.__ycsOutboxEvents) {
    globalForYcsStore.__ycsOutboxEvents = shouldSeedMemoryStore()
      ? INITIAL_OUTBOX_EVENTS.map((item) => ({ ...item }))
      : [];
  }
  return globalForYcsStore.__ycsOutboxEvents;
}

function getDocumentStore(): DocumentRecord[] {
  if (!globalForYcsStore.__ycsDocuments) {
    globalForYcsStore.__ycsDocuments = shouldSeedMemoryStore()
      ? INITIAL_DOCUMENTS.map((item) => ({ ...item }))
      : [];
  }
  return globalForYcsStore.__ycsDocuments;
}

function getDocumentBlobStore(): Record<
  string,
  { base64: string; mimeType: string; fileName: string }
> {
  if (!globalForYcsStore.__ycsDocumentBlobs) {
    globalForYcsStore.__ycsDocumentBlobs = {};
  }
  return globalForYcsStore.__ycsDocumentBlobs;
}

function getPaymentOrderStore(): PaymentOrderRecord[] {
  if (!globalForYcsStore.__ycsPaymentOrders) {
    globalForYcsStore.__ycsPaymentOrders = shouldSeedMemoryStore()
      ? INITIAL_PAYMENT_ORDERS.map((item) => ({ ...item }))
      : [];
  }
  return globalForYcsStore.__ycsPaymentOrders;
}

const VALID_EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const ALLOWED_ENQUIRY_CATEGORIES: readonly EnquiryCategory[] = [
  "General Enquiry",
  "Job Seeker Enquiry",
  "Employer Hiring Requirement",
  "Corporate Workforce Solution",
  "Recruitment Partner",
  "Training Programme",
];

const ALLOWED_WORK_MODES: readonly WorkMode[] = [
  "On-site",
  "Hybrid",
  "Remote",
  "Field-based",
];

const ALLOWED_EMPLOYMENT_TYPES: readonly EmploymentType[] = [
  "Permanent",
  "Temporary",
  "Contract",
  "Full-time",
  "Part-time",
  "Internship",
];

const ALLOWED_EXPERIENCE_LEVELS: readonly ExperienceLevel[] = [
  "Fresher",
  "Entry-level",
  "Junior",
  "Mid-level",
  "Senior",
  "Manager",
];

const ALLOWED_COMPENSATION_PERIODS: readonly CompensationPeriod[] = [
  "Annual CTC",
  "Monthly salary",
  "Hourly rate",
  "Negotiable",
];

const ALLOWED_INTERVIEW_MODES: readonly InterviewMode[] = [
  "Video Call",
  "In-Person",
  "Phone Screening",
];

const ALLOWED_SUPPORT_CATEGORIES: readonly SupportTicketCategory[] = [
  "Account & Verification",
  "Application Support",
  "Employer Billing",
  "Technical Issue",
];

function randomHexUpper(byteCount: number): string {
  const bytes = new Uint8Array(byteCount);
  globalThis.crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0"))
    .join("")
    .toUpperCase();
}

function nextEntityId(prefix: string): string {
  const token =
    typeof globalThis.crypto?.randomUUID === "function"
      ? globalThis.crypto.randomUUID().slice(0, 12)
      : randomHexUpper(6).toLowerCase();
  return `${prefix}-${Date.now()}-${token}`;
}

function nextReferenceCode(prefix: string): string {
  return `${prefix}-${new Date().getFullYear()}-${randomHexUpper(3)}`;
}

function appendAuditLog(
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

function isPreferenceEnabledForCategory(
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

/* ==================== ORGANIZATIONS & TENANT MEMBERSHIP ISOLATION ==================== */

export function listOrganizations(): OrganizationRecord[] {
  return getOrganizationStore().map((item) => ({ ...item }));
}

export function getOrganizationById(id: string): OrganizationRecord | null {
  const clean = id.trim();
  if (!clean) return null;
  const found = getOrganizationStore().find((item) => item.id === clean);
  return found ? { ...found } : null;
}

export function createOrganizationRecord(input: {
  id?: string;
  displayName: string;
  legalName?: string;
  status?: OrganizationStatus;
  verificationStatus?: OrganizationVerificationStatus;
  createdByUserId?: string;
}): OrganizationRecord {
  const cleanName = input.displayName.trim();
  const id = input.id?.trim() || nextEntityId("org");
  const existing = getOrganizationStore().find((item) => item.id === id);
  if (existing) {
    return { ...existing };
  }
  const record: OrganizationRecord = {
    id,
    displayName: cleanName,
    legalName: input.legalName?.trim() || cleanName,
    status: input.status ?? "pending_review",
    verificationStatus: input.verificationStatus ?? "pending",
    ...(input.createdByUserId ? { createdByUserId: input.createdByUserId } : {}),
    createdAt: new Date().toISOString(),
  };
  getOrganizationStore().unshift(record);
  return { ...record };
}

export function updateOrganizationStatus(
  id: string,
  updates: {
    status?: OrganizationStatus;
    verificationStatus?: OrganizationVerificationStatus;
  },
  targetOverride?: OrganizationRecord | null,
): OrganizationRecord | null {
  const target =
    targetOverride !== undefined
      ? targetOverride
        ? { ...targetOverride }
        : null
      : getOrganizationStore().find((item) => item.id === id.trim()) ?? null;
  if (!target) return null;
  if (updates.status) target.status = updates.status;
  if (updates.verificationStatus) target.verificationStatus = updates.verificationStatus;
  return { ...target };
}

export function listOrganizationMemberships(
  userId?: string,
): OrganizationMembershipRecord[] {
  const cleanUserId = userId?.trim();
  return getMembershipStore()
    .filter((item) => (cleanUserId ? item.userId === cleanUserId : true))
    .map((item) => ({ ...item }));
}

export function setOrganizationMembership(input: {
  organizationId: string;
  userId: string;
  memberRole?: "employer_admin" | "employer_member";
  status: OrganizationMembershipState;
}): OrganizationMembershipRecord {
  const orgId = input.organizationId.trim();
  const userId = input.userId.trim();
  const nowIso = new Date().toISOString();
  const store = getMembershipStore();
  const existing = store.find(
    (item) => item.organizationId === orgId && item.userId === userId,
  );
  if (existing) {
    if (input.memberRole) existing.memberRole = input.memberRole;
    existing.status = input.status;
    existing.updatedAt = nowIso;
    return { ...existing };
  }
  const record: OrganizationMembershipRecord = {
    id: nextEntityId("mem"),
    organizationId: orgId,
    userId,
    memberRole: input.memberRole ?? "employer_admin",
    status: input.status,
    createdAt: nowIso,
    updatedAt: nowIso,
  };
  store.unshift(record);
  return { ...record };
}

export function getActiveEmployerOrganizationIds(
  scope: SearchSessionScope,
): Set<string> {
  const allowed = new Set<string>();
  if (
    scope.role !== "employer" ||
    scope.accountStatus !== "active" ||
    scope.emailVerified === false
  ) {
    return allowed;
  }

  const candidateOrgIds: string[] = [];
  if (Array.isArray(scope.organizationMemberships)) {
    for (const mem of scope.organizationMemberships) {
      if (mem.status === "active" && mem.organizationId.trim()) {
        candidateOrgIds.push(mem.organizationId.trim());
      }
    }
  } else if (scope.userId) {
    const storeMemberships = getMembershipStore().filter(
      (item) => item.userId === scope.userId,
    );
    if (storeMemberships.length > 0) {
      for (const mem of storeMemberships) {
        if (mem.status === "active" && mem.organizationId.trim()) {
          candidateOrgIds.push(mem.organizationId.trim());
        }
      }
    } else if (scope.organizationId?.trim()) {
      candidateOrgIds.push(scope.organizationId.trim());
    }
  } else if (scope.organizationId?.trim()) {
    candidateOrgIds.push(scope.organizationId.trim());
  }

  const orgStore = getOrganizationStore();
  for (const orgId of candidateOrgIds) {
    const org = orgStore.find((item) => item.id === orgId);
    if (org && org.status !== "active") {
      continue;
    }
    allowed.add(orgId);
  }
  return allowed;
}

export function hasEmployerOrganizationAccess(
  scope: SearchSessionScope,
  targetOrgId?: string | null,
): boolean {
  const cleanTarget = targetOrgId?.trim();
  if (!cleanTarget) return false;
  return getActiveEmployerOrganizationIds(scope).has(cleanTarget);
}

function dispatchNotificationEvent(input: {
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

function slugifyTitle(
  title: string,
  city: string,
  existingSlugsOverride?: readonly string[],
): string {
  const base = `${title}-${city}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64);
  const existing = existingSlugsOverride
    ? new Set(existingSlugsOverride)
    : new Set(getJobStore().map((j) => j.slug));
  let candidate = base || `vacancy-${Date.now()}`;
  let counter = 2;
  while (existing.has(candidate)) {
    candidate = `${base}-${counter}`;
    counter += 1;
  }
  return candidate;
}

/* ==================== JOBS GOVERNANCE ==================== */

export function listJobs(): YcsJob[] {
  return [...getJobStore()];
}

export function createJob(input: {
  title?: unknown;
  organizationId?: unknown;
  employerDisplay?: unknown;
  industry?: unknown;
  city?: unknown;
  state?: unknown;
  workMode?: unknown;
  employmentType?: unknown;
  experienceLevel?: unknown;
  experienceRange?: unknown;
  salaryMinInr?: unknown;
  salaryMaxInr?: unknown;
  compensationPeriod?: unknown;
  closingDate?: unknown;
  summary?: unknown;
  status?: unknown;
  sourceRequirementId?: unknown;
  sourceRequirementOverride?: EmployerRequirementRecord | null;
  organizationOverride?: OrganizationRecord | null;
  existingSlugsOverride?: readonly string[];
  skipStoreInsert?: boolean;
}): { ok: true; record: YcsJob; updatedRequirement?: EmployerRequirementRecord } | { ok: false; error: string } {
  const title = typeof input.title === "string" ? input.title.trim() : "";
  let organizationId =
    typeof input.organizationId === "string" && input.organizationId.trim()
      ? input.organizationId.trim()
      : undefined;
  let employerDisplay =
    typeof input.employerDisplay === "string" ? input.employerDisplay.trim() : "";
  const reqTarget =
    input.sourceRequirementOverride !== undefined
      ? input.sourceRequirementOverride ?? undefined
      : typeof input.sourceRequirementId === "string" && input.sourceRequirementId
        ? getRequirementStore().find((item) => item.id === input.sourceRequirementId)
        : undefined;
  if (!organizationId && reqTarget?.organizationId) {
    organizationId = reqTarget.organizationId;
  }
  if (!employerDisplay && organizationId) {
    employerDisplay =
      input.organizationOverride?.displayName ??
      getOrganizationStore().find((org) => org.id === organizationId)?.displayName ??
      "";
  }
  const industry =
    typeof input.industry === "string" && input.industry.trim()
      ? input.industry.trim()
      : "Information Technology & Digital";
  const city = typeof input.city === "string" ? input.city.trim() : "";
  const state =
    typeof input.state === "string" && input.state.trim()
      ? input.state.trim()
      : "West Bengal";
  const workMode =
    typeof input.workMode === "string" ? (input.workMode as WorkMode) : "On-site";
  const employmentType =
    typeof input.employmentType === "string"
      ? (input.employmentType as EmploymentType)
      : "Permanent";
  const experienceLevel =
    typeof input.experienceLevel === "string"
      ? (input.experienceLevel as ExperienceLevel)
      : "Mid-level";
  const experienceRange =
    typeof input.experienceRange === "string" && input.experienceRange.trim()
      ? input.experienceRange.trim()
      : "2–5 years";
  const compensationPeriod =
    typeof input.compensationPeriod === "string"
      ? (input.compensationPeriod as CompensationPeriod)
      : "Monthly salary";
  const closingDate =
    typeof input.closingDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(input.closingDate)
      ? input.closingDate
      : new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10);
  const summary = typeof input.summary === "string" ? input.summary.trim() : "";
  const status: JobPublicationStatus =
    input.status === "Pending Review" || input.status === "Paused"
      ? input.status
      : "Published";

  const minParsed =
    input.salaryMinInr === undefined ||
    input.salaryMinInr === null ||
    input.salaryMinInr === ""
      ? null
      : Number(input.salaryMinInr);
  const maxParsed =
    input.salaryMaxInr === undefined ||
    input.salaryMaxInr === null ||
    input.salaryMaxInr === ""
      ? null
      : Number(input.salaryMaxInr);

  if (title.length < 3) {
    return { ok: false, error: "Vacancy title must be at least 3 characters." };
  }
  if (employerDisplay.length < 2) {
    return { ok: false, error: "Employer display name is required." };
  }
  if (city.length < 2) {
    return { ok: false, error: "Work city is required." };
  }
  if (!ALLOWED_WORK_MODES.includes(workMode)) {
    return { ok: false, error: "Invalid work mode." };
  }
  if (!ALLOWED_EMPLOYMENT_TYPES.includes(employmentType)) {
    return { ok: false, error: "Invalid employment type." };
  }
  if (!ALLOWED_EXPERIENCE_LEVELS.includes(experienceLevel)) {
    return { ok: false, error: "Invalid experience level." };
  }
  if (!ALLOWED_COMPENSATION_PERIODS.includes(compensationPeriod)) {
    return { ok: false, error: "Invalid compensation period." };
  }
  if (summary.length < 15) {
    return { ok: false, error: "Role summary must be at least 15 characters." };
  }
  if (minParsed !== null && (!Number.isFinite(minParsed) || minParsed < 0)) {
    return { ok: false, error: "Minimum INR compensation must be zero or positive." };
  }
  if (maxParsed !== null && (!Number.isFinite(maxParsed) || maxParsed < 0)) {
    return { ok: false, error: "Maximum INR compensation must be zero or positive." };
  }

  const salaryDisclosed = minParsed !== null && minParsed > 0;
  const slug = slugifyTitle(title, city, input.existingSlugsOverride);
  const id = nextEntityId("job");

  const record: YcsJob = {
    id,
    slug,
    title,
    ...(organizationId ? { organizationId } : {}),
    employerDisplay,
    industry,
    city,
    state,
    workMode,
    employmentType,
    experienceLevel,
    experienceRange,
    salaryMinInr: salaryDisclosed ? Math.round(minParsed) : null,
    salaryMaxInr:
      salaryDisclosed && maxParsed !== null && maxParsed >= minParsed
        ? Math.round(maxParsed)
        : null,
    compensationPeriod,
    salaryDisclosed,
    publishedAt: new Date().toISOString().slice(0, 10),
    closingDate,
    status,
    summary,
    responsibilities: [
      `Deliver core ${title} duties at ${city} under verified client supervision`,
      "Maintain structured documentation and milestone reporting",
      "Coordinate cleanly with internal operations and quality stakeholders",
    ],
    qualifications: [
      `${experienceRange} relevant experience (${experienceLevel})`,
      "Verified identity and qualification readiness upon shortlist",
    ],
    requiredDocuments: ["Updated CV", "Relevant experience records"],
    featured: true,
  };

  if (!input.skipStoreInsert) {
    getJobStore().unshift(record);
  }

  let updatedRequirement: EmployerRequirementRecord | undefined;
  if (reqTarget) {
    reqTarget.status = "Approved";
    updatedRequirement = { ...reqTarget };
  }

  appendAuditLog(
    "Staff Coordinator",
    "JOB_CREATED",
    record.id,
    `${record.status} vacancy "${record.title}" (${record.employerDisplay}, ${record.city}).`,
  );

  return {
    ok: true,
    record,
    ...(updatedRequirement ? { updatedRequirement } : {}),
  };
}

export function updateJobStatus(
  id: string,
  status: JobPublicationStatus,
  targetOverride?: YcsJob | null,
): YcsJob | null {
  const target =
    targetOverride !== undefined
      ? targetOverride
        ? { ...targetOverride }
        : null
      : getJobStore().find((item) => item.id === id) ?? null;
  if (!target) return null;
  target.status = status;
  appendAuditLog(
    "Staff Coordinator",
    "JOB_STATUS_UPDATED",
    target.id,
    `Updated vacancy "${target.title}" status to ${status}.`,
  );
  return target;
}

/* ==================== ENQUIRIES ==================== */

export function listEnquiries(): EnquiryRecord[] {
  return [...getEnquiryStore()];
}

export function createEnquiry(input: {
  name?: unknown;
  email?: unknown;
  phone?: unknown;
  category?: unknown;
  message?: unknown;
  consentAccepted?: unknown;
  skipStoreInsert?: boolean;
}): { ok: true; record: EnquiryRecord } | { ok: false; error: string } {
  const name = typeof input.name === "string" ? input.name.trim() : "";
  const email = typeof input.email === "string" ? input.email.trim() : "";
  const phone = typeof input.phone === "string" ? input.phone.trim() : "";
  const category =
    typeof input.category === "string" ? (input.category as EnquiryCategory) : "General Enquiry";
  const message = typeof input.message === "string" ? input.message.trim() : "";
  const consentAccepted = input.consentAccepted === true;

  if (name.length < 2 || name.length > 120) {
    return { ok: false, error: "Please enter your full name (2 to 120 characters)." };
  }
  if (!VALID_EMAIL_RE.test(email)) {
    return { ok: false, error: "Please provide a valid email address." };
  }
  if (phone.length < 7 || phone.length > 24) {
    return { ok: false, error: "Please provide a valid contact phone number." };
  }
  if (!ALLOWED_ENQUIRY_CATEGORIES.includes(category)) {
    return { ok: false, error: "Selected enquiry category is not valid." };
  }
  if (message.length < 10 || message.length > 2000) {
    return { ok: false, error: "Please share a concise enquiry message (10 to 2000 characters)." };
  }
  if (!consentAccepted) {
    return { ok: false, error: "Please confirm the privacy consent acknowledgement to submit." };
  }

  const record: EnquiryRecord = {
    id: nextEntityId("enq"),
    referenceCode: nextReferenceCode("YCS-ENQ"),
    name,
    email,
    phone,
    category,
    message,
    consentAccepted: true,
    status: "New",
    createdAt: new Date().toISOString(),
  };

  if (!input.skipStoreInsert) {
    getEnquiryStore().unshift(record);
  }
  appendAuditLog(
    "Public Portal",
    "ENQUIRY_LOGGED",
    record.referenceCode,
    `Logged ${record.category} from ${record.name}.`,
  );
  dispatchNotificationEvent({
    eventType: "ENQUIRY_CONFIRMATION",
    category: "SUPPORT",
    priority: "normal",
    title: `New ${record.category} (${record.referenceCode})`,
    message: `${record.name} submitted an enquiry under ${record.category}.`,
    relatedRef: record.referenceCode,
    targetHref: "/portal?role=staff",
    recipientRole: "staff",
    recipientScopeLabel: record.email,
    outboxSummary: `Logged enquiry ${record.referenceCode} from ${record.email}.`,
  });
  return { ok: true, record };
}

export function updateEnquiryStatus(
  id: string,
  status: EnquiryStatus,
  targetOverride?: EnquiryRecord | null,
): EnquiryRecord | null {
  const target =
    targetOverride !== undefined
      ? targetOverride
        ? { ...targetOverride }
        : null
      : getEnquiryStore().find((item) => item.id === id) ?? null;
  if (!target) return null;
  target.status = status;
  appendAuditLog(
    "Staff Coordinator",
    "ENQUIRY_STATUS_UPDATED",
    target.referenceCode,
    `Marked enquiry ${target.referenceCode} as ${status}.`,
  );
  dispatchNotificationEvent({
    eventType: "ENQUIRY_STATUS_UPDATED",
    category: "SUPPORT",
    priority: status === "Responded" ? "normal" : "low",
    title: `Enquiry ${target.referenceCode} — ${status}`,
    message: `Staff marked enquiry ${target.referenceCode} (${target.category}) as ${status}.`,
    relatedRef: target.referenceCode,
    targetHref: "/portal?role=staff",
    recipientRole: "staff",
    recipientScopeLabel: target.email,
    outboxSummary: `Updated enquiry ${target.referenceCode} status to ${status}.`,
  });
  return target;
}

/* ==================== APPLICATIONS ==================== */

export function listApplications(): JobApplicationRecord[] {
  return [...getApplicationStore()];
}

export function doesCandidateOwnApplication(
  app: JobApplicationRecord,
  scope: { userId?: string; email: string },
): boolean {
  if (app.candidateUserId && scope.userId) {
    return app.candidateUserId === scope.userId;
  }
  return !app.candidateUserId && app.candidateEmail.toLowerCase() === scope.email.trim().toLowerCase();
}

export function createJobApplication(input: {
  jobId?: unknown;
  candidateName?: unknown;
  candidateEmail?: unknown;
  candidateUserId?: unknown;
  candidatePhone?: unknown;
  currentLocation?: unknown;
  experienceYears?: unknown;
  noticePeriod?: unknown;
  cvSummary?: unknown;
  consentAccepted?: unknown;
  jobOverride?: YcsJob | null;
  duplicateOverride?: JobApplicationRecord | null;
  skipStoreInsert?: boolean;
}): { ok: true; record: JobApplicationRecord } | { ok: false; error: string } {
  const jobId = typeof input.jobId === "string" ? input.jobId.trim() : "";
  const job =
    input.jobOverride !== undefined
      ? input.jobOverride ?? undefined
      : getJobStore().find((j) => j.id === jobId);

  if (!job || job.status !== "Published") {
    return {
      ok: false,
      error: "This vacancy is no longer published or accepting new applications.",
    };
  }

  const todayIso = new Date().toISOString().slice(0, 10);
  if (job.closingDate < todayIso) {
    return {
      ok: false,
      error: "The application closing date for this vacancy has passed.",
    };
  }

  const candidateName =
    typeof input.candidateName === "string" ? input.candidateName.trim() : "";
  const candidateEmail =
    typeof input.candidateEmail === "string" ? input.candidateEmail.trim().toLowerCase() : "";
  const candidatePhone =
    typeof input.candidatePhone === "string" ? input.candidatePhone.trim() : "";
  const currentLocation =
    typeof input.currentLocation === "string" ? input.currentLocation.trim() : "";
  const experienceYears =
    typeof input.experienceYears === "string" ? input.experienceYears.trim() : "";
  const noticePeriod =
    typeof input.noticePeriod === "string" ? input.noticePeriod.trim() : "";
  const cvSummary =
    typeof input.cvSummary === "string" ? input.cvSummary.trim() : "";
  const consentAccepted = input.consentAccepted === true;

  if (candidateName.length < 2) {
    return { ok: false, error: "Please enter your full name." };
  }
  if (!VALID_EMAIL_RE.test(candidateEmail)) {
    return { ok: false, error: "Please enter a valid email address." };
  }
  if (candidatePhone.length < 7) {
    return { ok: false, error: "Please enter a valid phone number." };
  }
  if (currentLocation.length < 2) {
    return { ok: false, error: "Please enter your current city or district." };
  }
  if (cvSummary.length < 20) {
    return { ok: false, error: "Please provide a brief profile & CV summary (at least 20 characters)." };
  }
  if (!consentAccepted) {
    return { ok: false, error: "Please confirm candidate data consent before applying." };
  }

  const duplicate =
    input.duplicateOverride !== undefined
      ? input.duplicateOverride ?? undefined
      : getApplicationStore().find(
          (app) =>
            app.jobId === job.id &&
            app.candidateEmail.toLowerCase() === candidateEmail &&
            app.stage !== "Withdrawn",
        );
  if (duplicate) {
    return {
      ok: false,
      error: `An active application (${duplicate.referenceCode}) for this vacancy already exists under this email.`,
    };
  }

  const candidateUserId =
    typeof input.candidateUserId === "string" && input.candidateUserId.trim()
      ? input.candidateUserId.trim()
      : undefined;

  const record: JobApplicationRecord = {
    id: nextEntityId("app"),
    referenceCode: nextReferenceCode("YCS-APP"),
    jobId: job.id,
    jobSlug: job.slug,
    jobTitle: job.title,
    ...(job.organizationId ? { organizationId: job.organizationId } : {}),
    employerDisplay: job.employerDisplay,
    candidateName,
    candidateEmail,
    ...(candidateUserId ? { candidateUserId } : {}),
    candidatePhone,
    currentLocation,
    experienceYears: experienceYears || "Not specified",
    noticePeriod: noticePeriod || "Negotiable",
    cvSummary,
    consentAccepted: true,
    stage: "Submitted",
    submittedAt: new Date().toISOString(),
  };

  if (!input.skipStoreInsert) {
    getApplicationStore().unshift(record);
  }
  appendAuditLog(
    "Candidate",
    "APPLICATION_SUBMITTED",
    record.referenceCode,
    `${record.candidateName} applied for "${record.jobTitle}".`,
  );
  dispatchNotificationEvent({
    eventType: "APPLICATION_SUBMITTED",
    category: "RECRUITMENT",
    priority: "normal",
    title: `Application ${record.referenceCode} Received`,
    message: `Your application for ${record.jobTitle} (${record.employerDisplay}) has been queued for recruiter screening.`,
    relatedRef: record.referenceCode,
    targetHref: "/portal?role=candidate",
    recipientEmail: record.candidateEmail,
    recipientScopeLabel: record.candidateEmail,
    outboxSummary: `Sent application receipt notice for ${record.referenceCode}.`,
  });
  return { ok: true, record };
}

export function updateApplicationStage(
  id: string,
  stage: ApplicationStage,
  targetOverride?: JobApplicationRecord | null,
): JobApplicationRecord | null {
  const target =
    targetOverride !== undefined
      ? targetOverride
        ? { ...targetOverride }
        : null
      : getApplicationStore().find((item) => item.id === id) ?? null;
  if (!target) return null;
  target.stage = stage;
  appendAuditLog(
    "Staff Coordinator",
    "APPLICATION_STAGE_UPDATED",
    target.referenceCode,
    `Updated ${target.candidateName}'s application stage to ${stage}.`,
  );
  dispatchNotificationEvent({
    eventType: "APPLICATION_STAGE_UPDATED",
    category: "RECRUITMENT",
    priority: stage === "Shortlisted" || stage === "Interview Scheduled" ? "high" : "normal",
    title: `Application ${target.referenceCode} — ${stage}`,
    message: `Your application for ${target.jobTitle} (${target.employerDisplay}) moved to ${stage}.`,
    relatedRef: target.referenceCode,
    recipientEmail: target.candidateEmail,
    recipientScopeLabel: "Candidate Applicant",
    outboxSummary: `Sent stage update (${stage}) for application ${target.referenceCode}.`,
  });
  return target;
}

/* ==================== EMPLOYER REQUIREMENTS ==================== */

export function listEmployerRequirements(): EmployerRequirementRecord[] {
  return [...getRequirementStore()];
}

export function createEmployerRequirement(input: {
  organizationId?: unknown;
  organizationName?: unknown;
  contactName?: unknown;
  contactEmail?: unknown;
  contactPhone?: unknown;
  roleTitle?: unknown;
  serviceModel?: unknown;
  workMode?: unknown;
  headcount?: unknown;
  locationCity?: unknown;
  budgetSummary?: unknown;
  notes?: unknown;
  consentAccepted?: unknown;
  skipStoreInsert?: boolean;
}): { ok: true; record: EmployerRequirementRecord } | { ok: false; error: string } {
  const organizationId =
    typeof input.organizationId === "string" && input.organizationId.trim()
      ? input.organizationId.trim()
      : undefined;
  const organizationName =
    typeof input.organizationName === "string" ? input.organizationName.trim() : "";
  const contactName =
    typeof input.contactName === "string" ? input.contactName.trim() : "";
  const contactEmail =
    typeof input.contactEmail === "string" ? input.contactEmail.trim() : "";
  const contactPhone =
    typeof input.contactPhone === "string" ? input.contactPhone.trim() : "";
  const roleTitle =
    typeof input.roleTitle === "string" ? input.roleTitle.trim() : "";
  const serviceModel =
    typeof input.serviceModel === "string" ? input.serviceModel.trim() : "Staffing Solutions";
  const workMode =
    typeof input.workMode === "string" ? (input.workMode as WorkMode) : "On-site";
  const headcount = Number(input.headcount);
  const locationCity =
    typeof input.locationCity === "string" ? input.locationCity.trim() : "";
  const budgetSummary =
    typeof input.budgetSummary === "string" ? input.budgetSummary.trim() : "";
  const notes = typeof input.notes === "string" ? input.notes.trim() : "";
  const consentAccepted = input.consentAccepted === true;

  if (organizationName.length < 2) {
    return { ok: false, error: "Please enter the organization or company name." };
  }
  if (contactName.length < 2) {
    return { ok: false, error: "Please enter the authorized contact person's name." };
  }
  if (!VALID_EMAIL_RE.test(contactEmail)) {
    return { ok: false, error: "Please enter a valid business email address." };
  }
  if (contactPhone.length < 7) {
    return { ok: false, error: "Please enter a valid business phone number." };
  }
  if (roleTitle.length < 2) {
    return { ok: false, error: "Please specify the role title or workforce requirement." };
  }
  if (!ALLOWED_WORK_MODES.includes(workMode)) {
    return { ok: false, error: "Please select a valid work mode." };
  }
  if (!Number.isInteger(headcount) || headcount < 1 || headcount > 500) {
    return { ok: false, error: "Headcount must be a whole number between 1 and 500." };
  }
  if (locationCity.length < 2) {
    return { ok: false, error: "Please enter the work city or district." };
  }
  if (!consentAccepted) {
    return { ok: false, error: "Please acknowledge verification & service terms before submitting." };
  }

  const record: EmployerRequirementRecord = {
    id: nextEntityId("req"),
    referenceCode: nextReferenceCode("YCS-REQ"),
    ...(organizationId ? { organizationId } : {}),
    organizationName,
    contactName,
    contactEmail,
    contactPhone,
    roleTitle,
    serviceModel,
    workMode,
    headcount,
    locationCity,
    budgetSummary: budgetSummary || "To be finalized during commercial review",
    notes: notes || "Standard verification and scope review requested.",
    consentAccepted: true,
    status: "Pending Review",
    submittedAt: new Date().toISOString(),
  };

  if (!input.skipStoreInsert) {
    getRequirementStore().unshift(record);
  }
  appendAuditLog(
    "Employer Intake",
    "REQUIREMENT_SUBMITTED",
    record.referenceCode,
    `${record.organizationName} submitted mandate for ${record.headcount}x ${record.roleTitle}.`,
  );
  return { ok: true, record };
}

export function updateEmployerRequirementStatus(
  id: string,
  status: RequirementReviewStatus,
  targetOverride?: EmployerRequirementRecord | null,
): EmployerRequirementRecord | null {
  const target =
    targetOverride !== undefined
      ? targetOverride
        ? { ...targetOverride }
        : null
      : getRequirementStore().find((item) => item.id === id) ?? null;
  if (!target) return null;
  target.status = status;
  appendAuditLog(
    "Staff Coordinator",
    "REQUIREMENT_STATUS_UPDATED",
    target.referenceCode,
    `Updated ${target.organizationName} mandate (${target.referenceCode}) to ${status}.`,
  );
  dispatchNotificationEvent({
    eventType: "REQUIREMENT_STATUS_UPDATED",
    category: "EMPLOYER",
    priority: status === "Approved" ? "high" : "normal",
    title: `Hiring Mandate ${target.referenceCode} — ${status}`,
    message: `Mandate for ${target.roleTitle} (${target.organizationName}) is now ${status}.`,
    relatedRef: target.referenceCode,
    recipientEmail: target.contactEmail,
    recipientRole: "employer",
    ...(target.organizationId ? { recipientOrgId: target.organizationId } : {}),
    recipientOrg: target.organizationName,
    recipientScopeLabel: "Employer Organization",
    outboxSummary: `Notified client on mandate ${target.referenceCode} status (${status}).`,
  });
  return target;
}

/* ==================== INTERVIEWS ==================== */

export function listInterviews(): InterviewRecord[] {
  return [...getInterviewStore()];
}

export function createInterview(input: {
  applicationId?: unknown;
  scheduledAt?: unknown;
  mode?: unknown;
  locationOrLink?: unknown;
  interviewer?: unknown;
  outcomeNotes?: unknown;
  applicationOverride?: JobApplicationRecord | null;
  skipStoreInsert?: boolean;
}): { ok: true; record: InterviewRecord; updatedApplication: JobApplicationRecord } | { ok: false; error: string } {
  const applicationId =
    typeof input.applicationId === "string" ? input.applicationId.trim() : "";
  const application =
    input.applicationOverride !== undefined
      ? input.applicationOverride
        ? { ...input.applicationOverride }
        : undefined
      : getApplicationStore().find((a) => a.id === applicationId);
  if (!application || application.stage === "Withdrawn") {
    return { ok: false, error: "Select an active candidate application to schedule an interview." };
  }

  const scheduledAt =
    typeof input.scheduledAt === "string" ? input.scheduledAt.trim() : "";
  const mode =
    typeof input.mode === "string" ? (input.mode as InterviewMode) : "Video Call";
  const locationOrLink =
    typeof input.locationOrLink === "string" ? input.locationOrLink.trim() : "";
  const interviewer =
    typeof input.interviewer === "string" ? input.interviewer.trim() : "";
  const outcomeNotes =
    typeof input.outcomeNotes === "string" ? input.outcomeNotes.trim() : "";

  if (scheduledAt.length < 8) {
    return { ok: false, error: "Please provide a scheduled interview date and time." };
  }
  if (!ALLOWED_INTERVIEW_MODES.includes(mode)) {
    return { ok: false, error: "Invalid interview mode selected." };
  }
  if (locationOrLink.length < 4) {
    return { ok: false, error: "Please specify the interview location or video link details." };
  }
  if (interviewer.length < 2) {
    return { ok: false, error: "Please specify the interviewer or panel name." };
  }

  const record: InterviewRecord = {
    id: nextEntityId("int"),
    referenceCode: nextReferenceCode("YCS-INT"),
    applicationId: application.id,
    candidateName: application.candidateName,
    jobTitle: application.jobTitle,
    ...(application.organizationId ? { organizationId: application.organizationId } : {}),
    employerDisplay: application.employerDisplay,
    scheduledAt,
    mode,
    locationOrLink,
    interviewer,
    status: "Scheduled",
    outcomeNotes: outcomeNotes || "Initial interview round scheduled.",
  };

  if (!input.skipStoreInsert) {
    getInterviewStore().unshift(record);
  }
  application.stage = "Interview Scheduled";
  appendAuditLog(
    "Staff Coordinator",
    "INTERVIEW_SCHEDULED",
    record.referenceCode,
    `Scheduled ${record.mode} for ${record.candidateName} (${application.referenceCode}).`,
  );
  dispatchNotificationEvent({
    eventType: "INTERVIEW_SCHEDULED",
    category: "RECRUITMENT",
    priority: "high",
    title: `Interview Scheduled — ${record.jobTitle}`,
    message: `${record.mode} scheduled for ${record.scheduledAt.replace("T", " ")} (${record.referenceCode}).`,
    relatedRef: record.referenceCode,
    recipientEmail: application.candidateEmail,
    recipientRole: "employer",
    ...(record.organizationId ? { recipientOrgId: record.organizationId } : {}),
    recipientOrg: record.employerDisplay,
    recipientScopeLabel: "Candidate & Client",
    outboxSummary: `Dispatched interview schedule notice ${record.referenceCode}.`,
  });

  return { ok: true, record, updatedApplication: { ...application } };
}

export function updateInterview(
  id: string,
  updates: { status?: InterviewStatus; outcomeNotes?: string },
  targetOverride?: InterviewRecord | null,
): InterviewRecord | null {
  const target =
    targetOverride !== undefined
      ? targetOverride
        ? { ...targetOverride }
        : null
      : getInterviewStore().find((item) => item.id === id) ?? null;
  if (!target) return null;
  if (updates.status) target.status = updates.status;
  if (typeof updates.outcomeNotes === "string") {
    target.outcomeNotes = updates.outcomeNotes.trim();
  }
  appendAuditLog(
    "Staff Coordinator",
    "INTERVIEW_UPDATED",
    target.referenceCode,
    `Updated interview ${target.referenceCode} status to ${target.status}.`,
  );
  return target;
}

/* ==================== WORKFORCE ASSIGNMENTS & PAYROLL ==================== */

export function listAssignments(): StaffingAssignmentRecord[] {
  return [...getAssignmentStore()];
}

export function createAssignment(input: {
  workerName?: unknown;
  workerEmail?: unknown;
  organizationId?: unknown;
  clientOrganization?: unknown;
  roleTitle?: unknown;
  worksiteCity?: unknown;
  employerOfRecordNote?: unknown;
  startDate?: unknown;
  monthlyGrossInr?: unknown;
  organizationOverride?: OrganizationRecord | null;
  skipStoreInsert?: boolean;
}): { ok: true; record: StaffingAssignmentRecord } | { ok: false; error: string } {
  const workerName = typeof input.workerName === "string" ? input.workerName.trim() : "";
  const workerEmailRaw =
    typeof input.workerEmail === "string" ? input.workerEmail.trim().toLowerCase() : "";
  const organizationId =
    typeof input.organizationId === "string" && input.organizationId.trim()
      ? input.organizationId.trim()
      : undefined;
  let clientOrganization =
    typeof input.clientOrganization === "string" ? input.clientOrganization.trim() : "";
  if (!clientOrganization && organizationId) {
    clientOrganization =
      input.organizationOverride?.displayName ??
      getOrganizationStore().find((org) => org.id === organizationId)?.displayName ??
      "";
  }
  const roleTitle = typeof input.roleTitle === "string" ? input.roleTitle.trim() : "";
  const worksiteCity =
    typeof input.worksiteCity === "string" ? input.worksiteCity.trim() : "";
  const employerOfRecordNote =
    typeof input.employerOfRecordNote === "string"
      ? input.employerOfRecordNote.trim()
      : "";
  const startDate =
    typeof input.startDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(input.startDate)
      ? input.startDate
      : new Date().toISOString().slice(0, 10);
  const monthlyGrossInr = Number(input.monthlyGrossInr);

  if (workerName.length < 2) {
    return { ok: false, error: "Worker name is required." };
  }
  if (workerEmailRaw && !VALID_EMAIL_RE.test(workerEmailRaw)) {
    return { ok: false, error: "Please enter a valid worker email address or leave it blank." };
  }
  if (clientOrganization.length < 2) {
    return { ok: false, error: "Client organization name is required." };
  }
  if (roleTitle.length < 2) {
    return { ok: false, error: "Assigned role title is required." };
  }
  if (worksiteCity.length < 2) {
    return { ok: false, error: "Worksite city is required." };
  }
  if (employerOfRecordNote.length < 10) {
    return {
      ok: false,
      error: "Please specify contractual Employer-of-Record responsibility scope.",
    };
  }
  if (!Number.isFinite(monthlyGrossInr) || monthlyGrossInr < 5000) {
    return { ok: false, error: "Monthly gross INR must be at least 5,000." };
  }

  const record: StaffingAssignmentRecord = {
    id: nextEntityId("asg"),
    referenceCode: nextReferenceCode("YCS-ASG"),
    workerName,
    ...(workerEmailRaw ? { workerEmail: workerEmailRaw } : {}),
    ...(organizationId ? { organizationId } : {}),
    clientOrganization,
    roleTitle,
    worksiteCity,
    employerOfRecordNote,
    startDate,
    monthlyGrossInr: Math.round(monthlyGrossInr),
    status: "Onboarding",
  };

  if (!input.skipStoreInsert) {
    getAssignmentStore().unshift(record);
  }
  appendAuditLog(
    "Staff Coordinator",
    "ASSIGNMENT_CREATED",
    record.referenceCode,
    `Created staffing assignment for ${record.workerName} at ${record.clientOrganization}.`,
  );

  return { ok: true, record };
}

export function updateAssignmentStatus(
  id: string,
  status: AssignmentStatus,
  targetOverride?: StaffingAssignmentRecord | null,
): StaffingAssignmentRecord | null {
  const target =
    targetOverride !== undefined
      ? targetOverride
        ? { ...targetOverride }
        : null
      : getAssignmentStore().find((item) => item.id === id) ?? null;
  if (!target) return null;
  target.status = status;
  appendAuditLog(
    "Staff Coordinator",
    "ASSIGNMENT_STATUS_UPDATED",
    target.referenceCode,
    `Updated staffing assignment ${target.referenceCode} to ${status}.`,
  );
  return target;
}

export function listPayrollRuns(): PayrollRecord[] {
  return [...getPayrollStore()];
}

export function createPayrollRun(input: {
  assignmentId?: unknown;
  periodLabel?: unknown;
  payableDays?: unknown;
  presentDays?: unknown;
  deductionsInr?: unknown;
  tdsInr?: unknown;
  otherDeductionsInr?: unknown;
  epfWageCappedAt15k?: unknown;
  useAttendanceLedger?: unknown;
  assignmentOverride?: StaffingAssignmentRecord;
  attendanceSummaryOverride?: AssignmentAttendanceSummary;
  skipStoreInsert?: boolean;
}): { ok: true; record: PayrollRecord } | { ok: false; error: string } {
  const assignmentId =
    typeof input.assignmentId === "string" ? input.assignmentId.trim() : "";
  const assignment =
    input.assignmentOverride ??
    getAssignmentStore().find((a) => a.id === assignmentId);
  if (!assignment) {
    return { ok: false, error: "Select a valid staffing assignment." };
  }

  const periodLabel =
    typeof input.periodLabel === "string" && input.periodLabel.trim()
      ? input.periodLabel.trim()
      : "December 2026";
  const payableDays = Number(input.payableDays);
  const useAttendanceLedger = input.useAttendanceLedger === true;

  if (!Number.isInteger(payableDays) || payableDays < 1 || payableDays > 31) {
    return { ok: false, error: "Payable days must be between 1 and 31." };
  }

  let presentDays = Number(input.presentDays);
  let attendanceSourceNote: string | undefined;

  if (useAttendanceLedger) {
    const summary =
      input.attendanceSummaryOverride ??
      summarizeAssignmentAttendance(assignment.id, periodLabel, payableDays);
    presentDays = summary.effectivePayablePresentDays;
    attendanceSourceNote = `Attendance ledger: ${summary.presentUnits} worked + ${summary.approvedPaidLeaveDays} paid leave day(s)`;
  }

  const normalizedHalfDays = Math.round(presentDays * 2);
  if (
    !Number.isFinite(presentDays) ||
    Math.abs(presentDays * 2 - normalizedHalfDays) > 0.001 ||
    presentDays < 0 ||
    presentDays > payableDays
  ) {
    return {
      ok: false,
      error: "Present days must be in 0.5-day increments and cannot exceed payable days.",
    };
  }
  const cleanPresentDays = normalizedHalfDays / 2;

  const hasExplicitManualDeductions =
    input.deductionsInr !== undefined &&
    input.deductionsInr !== null &&
    String(input.deductionsInr).trim() !== "";
  const manualDeductionsVal = hasExplicitManualDeductions
    ? Number(input.deductionsInr)
    : undefined;
  if (
    manualDeductionsVal !== undefined &&
    (!Number.isFinite(manualDeductionsVal) || manualDeductionsVal < 0)
  ) {
    return { ok: false, error: "Deductions must be zero or positive." };
  }

  const tdsInr =
    input.tdsInr !== undefined && input.tdsInr !== null && String(input.tdsInr).trim() !== ""
      ? Number(input.tdsInr)
      : 0;
  const otherDeductionsInr =
    input.otherDeductionsInr !== undefined &&
    input.otherDeductionsInr !== null &&
    String(input.otherDeductionsInr).trim() !== ""
      ? Number(input.otherDeductionsInr)
      : 0;

  if (!Number.isFinite(tdsInr) || tdsInr < 0 || !Number.isFinite(otherDeductionsInr) || otherDeductionsInr < 0) {
    return { ok: false, error: "TDS and other deductions must be zero or positive." };
  }

  const statutoryCalc = calculateIndianStatutoryPayroll({
    monthlyGrossInr: assignment.monthlyGrossInr,
    payableDays,
    presentDays: cleanPresentDays,
    tdsInr,
    otherDeductionsInr,
    epfWageCappedAt15k: input.epfWageCappedAt15k !== false,
    manualDeductionsOverrideInr: manualDeductionsVal,
  });

  if (!statutoryCalc.ok) {
    return statutoryCalc;
  }

  const record: PayrollRecord = {
    id: nextEntityId("pay"),
    referenceCode: nextReferenceCode("YCS-PAY"),
    assignmentId: assignment.id,
    workerName: assignment.workerName,
    ...(assignment.organizationId ? { organizationId: assignment.organizationId } : {}),
    clientOrganization: assignment.clientOrganization,
    periodLabel,
    payableDays,
    presentDays: cleanPresentDays,
    grossInr: statutoryCalc.data.grossInr,
    deductionsInr: statutoryCalc.data.deductionsInr,
    netPayableInr: statutoryCalc.data.netPayableInr,
    status: "Draft",
    ...(attendanceSourceNote ? { attendanceSourceNote } : {}),
    statutoryBreakdown: statutoryCalc.data.statutoryBreakdown,
  };

  if (!input.skipStoreInsert) {
    getPayrollStore().unshift(record);
  }
  appendAuditLog(
    "Payroll Operations",
    "PAYROLL_PREPARED",
    record.referenceCode,
    `Prepared ${record.periodLabel} INR payroll for ${record.workerName} (${record.presentDays}/${record.payableDays}d, Net INR ${record.netPayableInr}).`,
  );

  return { ok: true, record };
}

export function updatePayrollStatus(
  id: string,
  status: PayrollStatus,
  overrides?: {
    target?: PayrollRecord | null;
    assignment?: StaffingAssignmentRecord | null;
  },
): PayrollRecord | null {
  const target =
    overrides && "target" in overrides
      ? overrides.target
        ? { ...overrides.target }
        : null
      : getPayrollStore().find((item) => item.id === id) ?? null;
  if (!target) return null;
  target.status = status;
  appendAuditLog(
    "Payroll Operations",
    "PAYROLL_STATUS_UPDATED",
    target.referenceCode,
    `Marked payroll record ${target.referenceCode} as ${status}.`,
  );
  if (status === "Verified" || status === "Approved") {
    const asg =
      overrides && "assignment" in overrides
        ? overrides.assignment ?? undefined
        : getAssignmentStore().find((item) => item.id === target.assignmentId);
    if (asg?.workerEmail) {
      dispatchNotificationEvent({
        eventType: status === "Approved" ? "PAYROLL_APPROVED" : "PAYROLL_VERIFIED",
        category: "PAYROLL_FINANCE",
        priority: "normal",
        title: `${target.periodLabel} INR Payslip ${status}`,
        message: `Payroll statement ${target.referenceCode} (${target.clientOrganization}) is ${status.toLowerCase()} and ready for review.`,
        relatedRef: target.referenceCode,
        recipientEmail: asg.workerEmail,
        recipientScopeLabel: "Assigned Worker",
        outboxSummary: `Notified deployed worker of ${status} payslip ${target.referenceCode}.`,
      });
    }
  }
  return target;
}

/* ==================== INVOICES & BILLING ==================== */

export function listInvoices(): InvoiceRecord[] {
  return [...getInvoiceStore()];
}

export function createInvoice(input: {
  organizationId?: unknown;
  clientOrganization?: unknown;
  serviceDescription?: unknown;
  subtotalInr?: unknown;
  dueDate?: unknown;
  sacCode?: unknown;
  placeOfSupplyState?: unknown;
  buyerGstin?: unknown;
  gstRatePct?: unknown;
  organizationOverride?: OrganizationRecord | null;
  nextSequenceHint?: number;
  skipStoreInsert?: boolean;
}): { ok: true; record: InvoiceRecord } | { ok: false; error: string } {
  const organizationId =
    typeof input.organizationId === "string" && input.organizationId.trim()
      ? input.organizationId.trim()
      : undefined;
  let clientOrganization =
    typeof input.clientOrganization === "string" ? input.clientOrganization.trim() : "";
  if (!clientOrganization && organizationId) {
    clientOrganization =
      input.organizationOverride?.displayName ??
      getOrganizationStore().find((org) => org.id === organizationId)?.displayName ??
      "";
  }
  const serviceDescription =
    typeof input.serviceDescription === "string" ? input.serviceDescription.trim() : "";
  const subtotalInr = Number(input.subtotalInr);
  const dueDate =
    typeof input.dueDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(input.dueDate)
      ? input.dueDate
      : new Date(Date.now() + 15 * 86400000).toISOString().slice(0, 10);

  if (clientOrganization.length < 2) {
    return { ok: false, error: "Client organization is required." };
  }
  if (serviceDescription.length < 5) {
    return { ok: false, error: "Service description is required." };
  }
  if (!Number.isFinite(subtotalInr) || subtotalInr < 100) {
    return { ok: false, error: "Subtotal INR must be at least 100." };
  }

  const gstRatePct =
    input.gstRatePct !== undefined && input.gstRatePct !== null && String(input.gstRatePct).trim() !== ""
      ? Number(input.gstRatePct)
      : 18;
  const gstCalc = calculateIndiaGstBreakdown({
    subtotalInr: Math.round(subtotalInr),
    gstRatePct,
    placeOfSupplyState:
      typeof input.placeOfSupplyState === "string" ? input.placeOfSupplyState : undefined,
    buyerGstin:
      typeof input.buyerGstin === "string" ? input.buyerGstin : undefined,
    sacCode: typeof input.sacCode === "string" ? input.sacCode : undefined,
  });
  if (!gstCalc.ok) {
    return gstCalc;
  }

  const maxSeq =
    typeof input.nextSequenceHint === "number" && input.nextSequenceHint > 0
      ? input.nextSequenceHint
      : getInvoiceStore().reduce((max, item) => {
          const match = /\/(\d+)/.exec(item.invoiceNumber);
          return match ? Math.max(max, Number(match[1])) : max;
        }, 19) + 1;
  const seq = String(Math.max(maxSeq, getInvoiceStore().length + 20)).padStart(3, "0");

  const record: InvoiceRecord = {
    id: nextEntityId("inv"),
    invoiceNumber: `YCS/2026-27/${seq}-${randomHexUpper(2)}`,
    ...(organizationId ? { organizationId } : {}),
    clientOrganization,
    serviceDescription,
    sacCode: gstCalc.data.sacCode,
    sellerState: gstCalc.data.sellerState,
    placeOfSupplyState: gstCalc.data.placeOfSupplyState,
    ...(gstCalc.data.buyerGstin ? { buyerGstin: gstCalc.data.buyerGstin } : {}),
    gstRatePct: gstCalc.data.gstRatePct,
    cgstInr: gstCalc.data.cgstInr,
    sgstInr: gstCalc.data.sgstInr,
    igstInr: gstCalc.data.igstInr,
    taxRegime: gstCalc.data.taxRegime,
    subtotalInr: gstCalc.data.subtotalInr,
    gstInr: gstCalc.data.gstInr,
    totalInr: gstCalc.data.totalInr,
    dueDate,
    paymentReference: "",
    status: "Issued",
    issuedAt: new Date().toISOString().slice(0, 10),
  };

  if (!input.skipStoreInsert) {
    getInvoiceStore().unshift(record);
  }
  appendAuditLog(
    "Admin Governance",
    "INVOICE_ISSUED",
    record.invoiceNumber,
    `Issued GST (${record.taxRegime === "INTER_STATE" ? `IGST ${record.gstRatePct}%` : `CGST+SGST ${record.gstRatePct}%`}) invoice INR ${record.totalInr} to ${record.clientOrganization}.`,
  );
  dispatchNotificationEvent({
    eventType: "INVOICE_ISSUED",
    category: "PAYROLL_FINANCE",
    priority: "high",
    title: `GST Invoice ${record.invoiceNumber} Issued`,
    message: `INR ${record.totalInr.toLocaleString("en-IN")} (incl. ${record.gstRatePct}% GST · ${record.taxRegime === "INTER_STATE" ? "IGST" : "CGST+SGST"}) due on ${record.dueDate}.`,
    relatedRef: record.invoiceNumber,
    recipientRole: "employer",
    ...(record.organizationId ? { recipientOrgId: record.organizationId } : {}),
    recipientOrg: record.clientOrganization,
    recipientScopeLabel: "Client Organization",
    outboxSummary: `Issued billing alert for GST invoice ${record.invoiceNumber}.`,
  });

  return { ok: true, record };
}

export function updateInvoice(
  id: string,
  updates: { status?: InvoiceStatus; paymentReference?: string },
  targetOverride?: InvoiceRecord | null,
): InvoiceRecord | null {
  const target =
    targetOverride !== undefined
      ? targetOverride
        ? { ...targetOverride }
        : null
      : getInvoiceStore().find((item) => item.id === id) ?? null;
  if (!target) return null;
  if (updates.status) target.status = updates.status;
  if (typeof updates.paymentReference === "string") {
    target.paymentReference = updates.paymentReference.trim();
  }
  appendAuditLog(
    "Admin Governance",
    "INVOICE_UPDATED",
    target.invoiceNumber,
    `Updated invoice ${target.invoiceNumber} to ${target.status}${
      target.paymentReference ? ` (Ref: ${target.paymentReference})` : ""
    }.`,
  );
  if (updates.status === "Paid" || updates.status === "Overdue") {
    dispatchNotificationEvent({
      eventType: updates.status === "Paid" ? "INVOICE_PAID" : "INVOICE_OVERDUE",
      category: "PAYROLL_FINANCE",
      priority: updates.status === "Overdue" ? "urgent" : "normal",
      title: `Invoice ${target.invoiceNumber} — ${target.status}`,
      message: `Invoice ${target.invoiceNumber} for ${target.clientOrganization} is marked ${target.status}.`,
      relatedRef: target.invoiceNumber,
      recipientRole: "employer",
      ...(target.organizationId ? { recipientOrgId: target.organizationId } : {}),
      recipientOrg: target.clientOrganization,
      recipientScopeLabel: "Client Organization",
      outboxSummary: `Dispatched invoice ${updates.status.toLowerCase()} notice for ${target.invoiceNumber}.`,
    });
  }
  return target;
}

/* ==================== SUPPORT HELPDESK ==================== */

export function listSupportTickets(): SupportTicketRecord[] {
  return [...getSupportStore()];
}

export function createSupportTicket(input: {
  requesterName?: unknown;
  requesterEmail?: unknown;
  requesterRole?: unknown;
  category?: unknown;
  subject?: unknown;
  message?: unknown;
  skipStoreInsert?: boolean;
}): { ok: true; record: SupportTicketRecord } | { ok: false; error: string } {
  const requesterName =
    typeof input.requesterName === "string" ? input.requesterName.trim() : "";
  const requesterEmail =
    typeof input.requesterEmail === "string" ? input.requesterEmail.trim() : "";
  const requesterRole =
    input.requesterRole === "Employer" ||
    input.requesterRole === "Partner" ||
    input.requesterRole === "Staff"
      ? input.requesterRole
      : "Candidate";
  const category =
    typeof input.category === "string"
      ? (input.category as SupportTicketCategory)
      : "Application Support";
  const subject = typeof input.subject === "string" ? input.subject.trim() : "";
  const message = typeof input.message === "string" ? input.message.trim() : "";

  if (requesterName.length < 2) {
    return { ok: false, error: "Requester name is required." };
  }
  if (!VALID_EMAIL_RE.test(requesterEmail)) {
    return { ok: false, error: "Please enter a valid email address." };
  }
  if (!ALLOWED_SUPPORT_CATEGORIES.includes(category)) {
    return { ok: false, error: "Invalid support category." };
  }
  if (subject.length < 4) {
    return { ok: false, error: "Ticket subject must be at least 4 characters." };
  }
  if (message.length < 10) {
    return { ok: false, error: "Please provide details (at least 10 characters)." };
  }

  const record: SupportTicketRecord = {
    id: nextEntityId("sup"),
    ticketCode: nextReferenceCode("YCS-SUP"),
    requesterName,
    requesterEmail,
    requesterRole,
    category,
    subject,
    message,
    staffReply: "",
    status: "Open",
    createdAt: new Date().toISOString(),
  };

  if (!input.skipStoreInsert) {
    getSupportStore().unshift(record);
  }
  appendAuditLog(
    record.requesterRole,
    "SUPPORT_TICKET_OPENED",
    record.ticketCode,
    `${record.requesterName} opened ticket "${record.subject}".`,
  );
  return { ok: true, record };
}

export function updateSupportTicket(
  id: string,
  updates: { status?: SupportTicketStatus; staffReply?: string },
  targetOverride?: SupportTicketRecord | null,
): SupportTicketRecord | null {
  const target =
    targetOverride !== undefined
      ? targetOverride
        ? { ...targetOverride }
        : null
      : getSupportStore().find((item) => item.id === id) ?? null;
  if (!target) return null;
  if (updates.status) target.status = updates.status;
  if (typeof updates.staffReply === "string") {
    target.staffReply = updates.staffReply.trim();
  }
  appendAuditLog(
    "Staff Support",
    "SUPPORT_TICKET_UPDATED",
    target.ticketCode,
    `Updated support ticket ${target.ticketCode} to ${target.status}.`,
  );
  dispatchNotificationEvent({
    eventType: "SUPPORT_TICKET_UPDATED",
    category: "SUPPORT",
    priority: "normal",
    title: `Support Ticket ${target.ticketCode} — ${target.status}`,
    message: target.staffReply
      ? `Coordinator replied: ${target.staffReply.slice(0, 140)}`
      : `Ticket status updated to ${target.status}.`,
    relatedRef: target.ticketCode,
    recipientEmail: target.requesterEmail,
    recipientScopeLabel: `${target.requesterRole} Requester`,
    outboxSummary: `Notified ${target.requesterRole} on ticket ${target.ticketCode} (${target.status}).`,
  });
  return target;
}

/* ==================== TRAINING REGISTRATIONS ==================== */

export function listTrainingRegistrations(): TrainingRegistrationRecord[] {
  return [...getTrainingRegStore()];
}

export function createTrainingRegistration(input: {
  programmeId?: unknown;
  learnerName?: unknown;
  learnerEmail?: unknown;
  learnerPhone?: unknown;
  city?: unknown;
  skipStoreInsert?: boolean;
}): { ok: true; record: TrainingRegistrationRecord } | { ok: false; error: string } {
  const programmeId =
    typeof input.programmeId === "string" ? input.programmeId.trim() : "";
  const programme = YCS_TRAINING_PROGRAMMES.find((p) => p.id === programmeId);
  if (!programme) {
    return { ok: false, error: "Please select a valid training programme." };
  }

  const learnerName =
    typeof input.learnerName === "string" ? input.learnerName.trim() : "";
  const learnerEmail =
    typeof input.learnerEmail === "string" ? input.learnerEmail.trim().toLowerCase() : "";
  const learnerPhone =
    typeof input.learnerPhone === "string" ? input.learnerPhone.trim() : "";
  const city = typeof input.city === "string" ? input.city.trim() : "";

  if (learnerName.length < 2) {
    return { ok: false, error: "Learner full name is required." };
  }
  if (!VALID_EMAIL_RE.test(learnerEmail)) {
    return { ok: false, error: "Please enter a valid email address." };
  }
  if (learnerPhone.length < 7) {
    return { ok: false, error: "Please enter a valid phone number." };
  }
  if (city.length < 2) {
    return { ok: false, error: "City or district is required." };
  }

  const record: TrainingRegistrationRecord = {
    id: nextEntityId("treg"),
    referenceCode: nextReferenceCode("YCS-TRN"),
    programmeId: programme.id,
    programmeTitle: programme.title,
    learnerName,
    learnerEmail,
    learnerPhone,
    city,
    status: "Enquiry Logged",
    submittedAt: new Date().toISOString(),
  };

  if (!input.skipStoreInsert) {
    getTrainingRegStore().unshift(record);
  }
  appendAuditLog(
    "Training Intake",
    "TRAINING_REGISTERED",
    record.referenceCode,
    `${record.learnerName} registered for "${record.programmeTitle}".`,
  );
  return { ok: true, record };
}

export function updateTrainingRegistrationStatus(
  id: string,
  status: TrainingRegistrationStatus,
  targetOverride?: TrainingRegistrationRecord | null,
): TrainingRegistrationRecord | null {
  const target =
    targetOverride !== undefined
      ? targetOverride
        ? { ...targetOverride }
        : null
      : getTrainingRegStore().find((item) => item.id === id) ?? null;
  if (!target) return null;
  target.status = status;
  appendAuditLog(
    "Staff Coordinator",
    "TRAINING_STATUS_UPDATED",
    target.referenceCode,
    `Updated training registration ${target.referenceCode} to ${status}.`,
  );
  dispatchNotificationEvent({
    eventType: "TRAINING_STATUS_UPDATED",
    category: "TRAINING",
    priority: "normal",
    title: `Training Cohort ${target.referenceCode} — ${status}`,
    message: `Your registration for ${target.programmeTitle} is now ${status}.`,
    relatedRef: target.referenceCode,
    recipientEmail: target.learnerEmail,
    recipientScopeLabel: "Training Applicant",
    outboxSummary: `Sent training update (${status}) for ${target.referenceCode}.`,
  });
  return target;
}

/* ==================== PARTNER REFERRALS & AUDIT LOG ==================== */

export function listPartners(): PartnerReferralRecord[] {
  return [...getPartnerStore()];
}

export function createPartnerReferral(input: {
  partnerName?: unknown;
  contactEmail?: unknown;
  region?: unknown;
  referredEntity?: unknown;
  commissionModel?: unknown;
  skipStoreInsert?: boolean;
}): { ok: true; record: PartnerReferralRecord } | { ok: false; error: string } {
  const partnerName =
    typeof input.partnerName === "string" ? input.partnerName.trim() : "";
  const contactEmail =
    typeof input.contactEmail === "string" ? input.contactEmail.trim() : "";
  const region = typeof input.region === "string" ? input.region.trim() : "";
  const referredEntity =
    typeof input.referredEntity === "string" ? input.referredEntity.trim() : "";
  const commissionModel =
    typeof input.commissionModel === "string" && input.commissionModel.trim()
      ? input.commissionModel.trim()
      : "Standard Partner Referral Schedule";

  if (partnerName.length < 2) {
    return { ok: false, error: "Partner or placement organization name is required." };
  }
  if (!VALID_EMAIL_RE.test(contactEmail)) {
    return { ok: false, error: "Valid partner contact email is required." };
  }
  if (region.length < 2) {
    return { ok: false, error: "Partner operating region is required." };
  }
  if (referredEntity.length < 2) {
    return { ok: false, error: "Referred organization or cohort summary is required." };
  }

  const record: PartnerReferralRecord = {
    id: nextEntityId("prt"),
    referenceCode: nextReferenceCode("YCS-PRT"),
    partnerName,
    contactEmail,
    region,
    referredEntity,
    commissionModel,
    status: "Pending Review",
    createdAt: new Date().toISOString(),
  };

  if (!input.skipStoreInsert) {
    getPartnerStore().unshift(record);
  }
  appendAuditLog(
    "Partner Portal",
    "PARTNER_REFERRAL_LOGGED",
    record.referenceCode,
    `${record.partnerName} logged referral: ${record.referredEntity}.`,
  );
  return { ok: true, record };
}

export function updatePartnerStatus(
  id: string,
  status: PartnerStatus,
  targetOverride?: PartnerReferralRecord | null,
): PartnerReferralRecord | null {
  const target =
    targetOverride !== undefined
      ? targetOverride
        ? { ...targetOverride }
        : null
      : getPartnerStore().find((item) => item.id === id) ?? null;
  if (!target) return null;
  target.status = status;
  appendAuditLog(
    "Admin Governance",
    "PARTNER_STATUS_UPDATED",
    target.referenceCode,
    `Updated partner referral ${target.referenceCode} to ${status}.`,
  );
  return target;
}

export function listAuditLogs(): AuditLogEntry[] {
  return [...getAuditStore()];
}

export function recordAuditEvent(
  actorRole: string,
  action: string,
  targetRef: string,
  summary: string,
): AuditLogEntry {
  return appendAuditLog(actorRole, action, targetRef, summary);
}

/* ==================== EDITORIAL & BLOG CMS ==================== */

const ALLOWED_BLOG_CATEGORIES: readonly BlogArticleCategory[] = [
  "Hiring Governance",
  "Candidate Readiness",
  "Workforce & Payroll",
  "Training & Skills",
];

const ALLOWED_BLOG_STATUSES: readonly BlogArticleStatus[] = [
  "draft",
  "in_review",
  "published",
  "archived",
];

function slugifyBlogTitle(
  title: string,
  existingSlugsOverride?: readonly string[],
): string {
  const base = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 72);
  const existing = existingSlugsOverride
    ? new Set(existingSlugsOverride)
    : new Set(getBlogStore().map((item) => item.slug));
  let candidate = base || `insight-${Date.now()}`;
  let counter = 2;
  while (existing.has(candidate)) {
    candidate = `${base}-${counter}`;
    counter += 1;
  }
  return candidate;
}

function normalizeBlogBlocks(raw: unknown, bodyFallback: string): BlogContentBlock[] {
  if (Array.isArray(raw)) {
    const cleaned: BlogContentBlock[] = [];
    for (const block of raw) {
      if (!block || typeof block !== "object") continue;
      const typed = block as { type?: unknown; text?: unknown; items?: unknown };
      if (typed.type === "heading" && typeof typed.text === "string" && typed.text.trim()) {
        cleaned.push({ type: "heading", text: typed.text.trim() });
      } else if (
        typed.type === "paragraph" &&
        typeof typed.text === "string" &&
        typed.text.trim()
      ) {
        cleaned.push({ type: "paragraph", text: typed.text.trim() });
      } else if (typed.type === "list" && Array.isArray(typed.items)) {
        const items = typed.items
          .filter((item): item is string => typeof item === "string" && item.trim().length > 0)
          .map((item) => item.trim());
        if (items.length > 0) {
          cleaned.push({ type: "list", items });
        }
      }
    }
    if (cleaned.length > 0) return cleaned;
  }

  return bodyFallback
    .split(/\n{2,}/)
    .map((chunk) => chunk.trim())
    .filter((chunk) => chunk.length > 0)
    .map((text) => ({ type: "paragraph" as const, text }));
}

export function listBlogArticles(options?: {
  includeUnpublished?: boolean;
}): BlogArticleRecord[] {
  const includeUnpublished = options?.includeUnpublished === true;
  const items = getBlogStore();
  return includeUnpublished
    ? [...items]
    : items.filter((article) => article.status === "published");
}

export function getBlogArticleBySlug(
  slug: string,
  options?: { includeUnpublished?: boolean },
): BlogArticleRecord | null {
  const found = getBlogStore().find((article) => article.slug === slug);
  if (!found) return null;
  if (!options?.includeUnpublished && found.status !== "published") {
    return null;
  }
  return found;
}

export function createBlogArticle(input: {
  title?: unknown;
  category?: unknown;
  summary?: unknown;
  bodyText?: unknown;
  blocks?: unknown;
  authorName?: unknown;
  authorRole?: unknown;
  status?: unknown;
  featured?: unknown;
  existingSlugsOverride?: readonly string[];
  skipStoreInsert?: boolean;
}): { ok: true; record: BlogArticleRecord } | { ok: false; error: string } {
  const title = typeof input.title === "string" ? input.title.trim() : "";
  const category =
    typeof input.category === "string"
      ? (input.category as BlogArticleCategory)
      : "Hiring Governance";
  const summary = typeof input.summary === "string" ? input.summary.trim() : "";
  const bodyText = typeof input.bodyText === "string" ? input.bodyText.trim() : "";
  const authorName =
    typeof input.authorName === "string" && input.authorName.trim()
      ? input.authorName.trim()
      : "YCS Editorial Desk";
  const authorRole =
    typeof input.authorRole === "string" && input.authorRole.trim()
      ? input.authorRole.trim()
      : "Recruitment Advisory";
  const status =
    typeof input.status === "string" &&
    ALLOWED_BLOG_STATUSES.includes(input.status as BlogArticleStatus)
      ? (input.status as BlogArticleStatus)
      : "draft";

  if (title.length < 6 || title.length > 160) {
    return {
      ok: false,
      error: "Article title must be between 6 and 160 characters.",
    };
  }
  if (!ALLOWED_BLOG_CATEGORIES.includes(category)) {
    return { ok: false, error: "Selected editorial category is invalid." };
  }
  if (summary.length < 20 || summary.length > 400) {
    return {
      ok: false,
      error: "Article summary must be between 20 and 400 characters.",
    };
  }

  const blocks = normalizeBlogBlocks(input.blocks, bodyText);
  if (blocks.length === 0) {
    return {
      ok: false,
      error: "Please provide at least one content paragraph or structured section.",
    };
  }

  const wordCount = blocks
    .map((block) => (block.type === "list" ? block.items.join(" ") : block.text))
    .join(" ")
    .split(/\s+/)
    .filter(Boolean).length;
  const minutes = Math.max(1, Math.ceil(wordCount / 180));
  const nowIso = new Date().toISOString();

  const record: BlogArticleRecord = {
    id: nextEntityId("blog"),
    slug: slugifyBlogTitle(title, input.existingSlugsOverride),
    title,
    category,
    summary,
    authorName,
    authorRole,
    publishedAt: nowIso.slice(0, 10),
    readTimeLabel: `${minutes} min read`,
    status,
    featured: input.featured === true,
    blocks,
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  if (!input.skipStoreInsert) {
    getBlogStore().unshift(record);
  }
  appendAuditLog(
    "Staff Editor",
    "BLOG_CREATED",
    record.slug,
    `Created ${record.status} article "${record.title}".`,
  );

  return { ok: true, record };
}

export function updateBlogArticleStatus(
  id: string,
  status: BlogArticleStatus,
  actorLabel = "Staff Editor",
  targetOverride?: BlogArticleRecord | null,
): BlogArticleRecord | null {
  if (!ALLOWED_BLOG_STATUSES.includes(status)) return null;
  const target =
    targetOverride !== undefined
      ? targetOverride
        ? { ...targetOverride }
        : null
      : getBlogStore().find((article) => article.id === id) ?? null;
  if (!target) return null;
  target.status = status;
  target.updatedAt = new Date().toISOString();
  if (status === "published") {
    target.publishedAt = target.updatedAt.slice(0, 10);
  }
  appendAuditLog(
    actorLabel,
    "BLOG_STATUS_UPDATED",
    target.slug,
    `Transitioned article "${target.title}" to ${status}.`,
  );
  return target;
}

/* ==================== HR ATTENDANCE & LEAVE LEDGER ==================== */

const ALLOWED_ATTENDANCE_STATUSES: readonly AttendanceRecordStatus[] = [
  "Present",
  "Half Day",
  "Absent",
  "On Leave",
  "Pending Review",
];

const ALLOWED_LEAVE_TYPES: readonly LeaveType[] = [
  "Casual Leave",
  "Sick Leave",
  "Earned Leave",
  "Unpaid Leave",
];

const ALLOWED_LEAVE_STATUSES: readonly LeaveRequestStatus[] = [
  "Submitted",
  "Under Review",
  "Approved",
  "Rejected",
  "Cancelled",
];

const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
] as const;

export function formatPeriodLabelFromIsoDate(isoDate: string): string {
  const match = /^(\d{4})-(\d{2})-\d{2}$/.exec(isoDate);
  if (!match) return "December 2026";
  const year = match[1];
  const monthIdx = Number(match[2]) - 1;
  const monthName = MONTH_NAMES[monthIdx] ?? "December";
  return `${monthName} ${year}`;
}

export function listAttendanceRecords(): AttendanceLedgerRecord[] {
  return [...getAttendanceStore()];
}

export function listLeaveRequests(): LeaveRequestRecord[] {
  return [...getLeaveStore()];
}

export function summarizeAttendanceEntries(input: {
  assignmentId: string;
  periodLabel?: string;
  payableDays?: number;
  attendanceEntries: readonly AttendanceLedgerRecord[];
  leaveEntries: readonly LeaveRequestRecord[];
}): AssignmentAttendanceSummary {
  const periodLabel = input.periodLabel ?? "December 2026";
  const cleanPayable = Math.min(31, Math.max(1, Math.round(input.payableDays ?? 26)));
  const normalizedPeriod = periodLabel.trim().toLowerCase();

  const matchingAttendance = input.attendanceEntries.filter(
    (entry) =>
      entry.assignmentId === input.assignmentId &&
      entry.periodLabel.trim().toLowerCase() === normalizedPeriod,
  );

  let presentUnits = 0;
  for (const entry of matchingAttendance) {
    if (entry.status === "Present") presentUnits += 1;
    else if (entry.status === "Half Day") presentUnits += 0.5;
  }

  let approvedPaidLeaveDays = 0;
  let unpaidLeaveDays = 0;
  for (const leave of input.leaveEntries) {
    if (leave.assignmentId !== input.assignmentId || leave.status !== "Approved") continue;
    const leavePeriod = formatPeriodLabelFromIsoDate(leave.startDate).toLowerCase();
    if (leavePeriod !== normalizedPeriod) continue;
    if (leave.leaveType === "Unpaid Leave") {
      unpaidLeaveDays += leave.daysRequested;
    } else {
      approvedPaidLeaveDays += leave.daysRequested;
    }
  }

  const effectivePayablePresentDays = Math.min(
    cleanPayable,
    Math.round((presentUnits + approvedPaidLeaveDays) * 2) / 2,
  );

  return {
    assignmentId: input.assignmentId,
    periodLabel,
    payableDays: cleanPayable,
    presentUnits,
    approvedPaidLeaveDays,
    unpaidLeaveDays,
    recordedEntries: matchingAttendance.length,
    effectivePayablePresentDays,
  };
}

export function summarizeAssignmentAttendance(
  assignmentId: string,
  periodLabel = "December 2026",
  payableDays = 26,
): AssignmentAttendanceSummary {
  return summarizeAttendanceEntries({
    assignmentId,
    periodLabel,
    payableDays,
    attendanceEntries: getAttendanceStore(),
    leaveEntries: getLeaveStore(),
  });
}

export function listAttendanceSummaries(
  periodLabel = "December 2026",
  payableDays = 26,
): AssignmentAttendanceSummary[] {
  return getAssignmentStore().map((asg) =>
    summarizeAssignmentAttendance(asg.id, periodLabel, payableDays),
  );
}

export function recordAttendanceEntry(input: {
  assignmentId?: unknown;
  workDate?: unknown;
  status?: unknown;
  source?: unknown;
  note?: unknown;
  reviewedBy?: string;
  assignmentOverride?: StaffingAssignmentRecord | null;
  skipStoreInsert?: boolean;
}): { ok: true; record: AttendanceLedgerRecord } | { ok: false; error: string } {
  const assignmentId =
    typeof input.assignmentId === "string" ? input.assignmentId.trim() : "";
  const assignment =
    input.assignmentOverride !== undefined
      ? input.assignmentOverride ?? undefined
      : getAssignmentStore().find((a) => a.id === assignmentId);
  if (!assignment) {
    return { ok: false, error: "Select a valid staffing assignment." };
  }

  const workDate =
    typeof input.workDate === "string" ? input.workDate.trim() : "";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(workDate)) {
    return { ok: false, error: "Please provide a valid work date (YYYY-MM-DD)." };
  }

  const status =
    typeof input.status === "string"
      ? (input.status as AttendanceRecordStatus)
      : "Present";
  if (!ALLOWED_ATTENDANCE_STATUSES.includes(status)) {
    return { ok: false, error: "Selected attendance status is not valid." };
  }

  const source: AttendanceSource =
    input.source === "Employee Submission" || input.source === "Leave Approval"
      ? input.source
      : "Staff Entry";
  const note =
    typeof input.note === "string" ? input.note.trim().slice(0, 240) : "";
  const periodLabel = formatPeriodLabelFromIsoDate(workDate);
  const reviewedBy = input.reviewedBy?.trim() || "YCS Payroll Operations";

  const record: AttendanceLedgerRecord = {
    id: nextEntityId("att"),
    referenceCode: nextReferenceCode("YCS-ATT"),
    assignmentId: assignment.id,
    workerName: assignment.workerName,
    ...(assignment.workerEmail ? { workerEmail: assignment.workerEmail } : {}),
    ...(assignment.organizationId ? { organizationId: assignment.organizationId } : {}),
    clientOrganization: assignment.clientOrganization,
    periodLabel,
    workDate,
    status,
    source,
    note: note || `${status} logged for ${assignment.workerName}.`,
    reviewedBy: status === "Pending Review" ? "Pending Review" : reviewedBy,
    updatedAt: new Date().toISOString(),
  };

  if (!input.skipStoreInsert) {
    getAttendanceStore().unshift(record);
  }
  appendAuditLog(
    reviewedBy,
    "ATTENDANCE_LOGGED",
    record.referenceCode,
    `Logged ${record.status} on ${record.workDate} for ${record.workerName}.`,
  );
  return { ok: true, record };
}

export function updateAttendanceEntryStatus(
  id: string,
  status: AttendanceRecordStatus,
  reviewedBy = "YCS Payroll Operations",
  targetOverride?: AttendanceLedgerRecord | null,
): AttendanceLedgerRecord | null {
  if (!ALLOWED_ATTENDANCE_STATUSES.includes(status)) return null;
  const target =
    targetOverride !== undefined
      ? targetOverride
        ? { ...targetOverride }
        : null
      : getAttendanceStore().find((item) => item.id === id) ?? null;
  if (!target) return null;

  target.status = status;
  target.reviewedBy = status === "Pending Review" ? "Pending Review" : reviewedBy;
  target.updatedAt = new Date().toISOString();

  appendAuditLog(
    reviewedBy,
    "ATTENDANCE_STATUS_UPDATED",
    target.referenceCode,
    `Updated attendance ${target.referenceCode} (${target.workDate}) to ${status}.`,
  );
  return target;
}

export function createLeaveRequest(input: {
  assignmentId?: unknown;
  requesterEmail: string;
  leaveType?: unknown;
  startDate?: unknown;
  endDate?: unknown;
  daysRequested?: unknown;
  reasonSummary?: unknown;
  assignmentOverride?: StaffingAssignmentRecord | null;
  skipStoreInsert?: boolean;
}): { ok: true; record: LeaveRequestRecord } | { ok: false; error: string } {
  const assignmentId =
    typeof input.assignmentId === "string" ? input.assignmentId.trim() : "";
  const assignment =
    input.assignmentOverride !== undefined
      ? input.assignmentOverride ?? undefined
      : getAssignmentStore().find((a) => a.id === assignmentId);
  if (!assignment) {
    return { ok: false, error: "Select a valid staffing assignment." };
  }

  const requesterEmail = input.requesterEmail.trim().toLowerCase();
  if (!VALID_EMAIL_RE.test(requesterEmail)) {
    return { ok: false, error: "Valid requester session email is required." };
  }

  const leaveType =
    typeof input.leaveType === "string"
      ? (input.leaveType as LeaveType)
      : "Casual Leave";
  if (!ALLOWED_LEAVE_TYPES.includes(leaveType)) {
    return { ok: false, error: "Invalid leave category selected." };
  }

  const startDate = typeof input.startDate === "string" ? input.startDate.trim() : "";
  const endDate = typeof input.endDate === "string" ? input.endDate.trim() : "";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(startDate) || !/^\d{4}-\d{2}-\d{2}$/.test(endDate)) {
    return { ok: false, error: "Start and end dates must use YYYY-MM-DD format." };
  }
  if (endDate < startDate) {
    return { ok: false, error: "Leave end date cannot precede start date." };
  }

  const daysRequested = Number(input.daysRequested);
  if (!Number.isFinite(daysRequested) || daysRequested < 0.5 || daysRequested > 31) {
    return { ok: false, error: "Requested days must be between 0.5 and 31." };
  }
  const cleanDays = Math.round(daysRequested * 2) / 2;

  const reasonSummary =
    typeof input.reasonSummary === "string" ? input.reasonSummary.trim() : "";
  if (reasonSummary.length < 5 || reasonSummary.length > 240) {
    return {
      ok: false,
      error:
        "Please provide a concise operational summary (5 to 240 characters, no confidential medical details).",
    };
  }

  const record: LeaveRequestRecord = {
    id: nextEntityId("lev"),
    referenceCode: nextReferenceCode("YCS-LEV"),
    assignmentId: assignment.id,
    requesterEmail,
    workerName: assignment.workerName,
    ...(assignment.organizationId ? { organizationId: assignment.organizationId } : {}),
    clientOrganization: assignment.clientOrganization,
    leaveType,
    startDate,
    endDate,
    daysRequested: cleanDays,
    reasonSummary,
    status: "Submitted",
    reviewedBy: "",
    reviewedAt: "",
    createdAt: new Date().toISOString(),
  };

  if (!input.skipStoreInsert) {
    getLeaveStore().unshift(record);
  }
  appendAuditLog(
    "Workforce Leave Desk",
    "LEAVE_SUBMITTED",
    record.referenceCode,
    `${record.workerName} submitted ${record.daysRequested}d ${record.leaveType} (${record.startDate}).`,
  );
  dispatchNotificationEvent({
    eventType: "LEAVE_SUBMITTED",
    category: "HR",
    priority: "normal",
    title: `Leave Request ${record.referenceCode} — ${record.workerName}`,
    message: `${record.daysRequested}d ${record.leaveType} (${record.startDate} to ${record.endDate}) awaiting review.`,
    relatedRef: record.referenceCode,
    recipientRole: "staff",
    recipientScopeLabel: "Staff Operations Desk",
    outboxSummary: `Dispatched leave approval alert for ${record.referenceCode}.`,
  });
  return { ok: true, record };
}

export function updateLeaveRequestStatus(
  id: string,
  status: LeaveRequestStatus,
  reviewedBy = "YCS Staff Coordinator",
  overrides?: {
    target?: LeaveRequestRecord | null;
    lockedPayroll?: PayrollRecord | null;
    existingAttendanceOnDate?: boolean;
    skipStoreInsert?: boolean;
    onAttendanceCreated?: (att: AttendanceLedgerRecord) => void;
  },
): LeaveRequestRecord | null {
  if (!ALLOWED_LEAVE_STATUSES.includes(status)) return null;
  const target =
    overrides && "target" in overrides
      ? overrides.target
        ? { ...overrides.target }
        : null
      : getLeaveStore().find((item) => item.id === id) ?? null;
  if (!target) return null;

  target.status = status;
  target.reviewedBy = reviewedBy;
  target.reviewedAt = new Date().toISOString();

  const periodLabel = formatPeriodLabelFromIsoDate(target.startDate);
  const lockedPayroll =
    overrides && "lockedPayroll" in overrides
      ? overrides.lockedPayroll ?? undefined
      : getPayrollStore().find(
          (run) =>
            run.assignmentId === target.assignmentId &&
            run.periodLabel.toLowerCase() === periodLabel.toLowerCase() &&
            run.status === "Approved",
        );

  if (status === "Approved") {
    const existingEntry =
      overrides?.existingAttendanceOnDate !== undefined
        ? overrides.existingAttendanceOnDate
        : Boolean(
            getAttendanceStore().find(
              (att) =>
                att.assignmentId === target.assignmentId &&
                att.workDate === target.startDate &&
                att.status === "On Leave",
            ),
          );
    if (!existingEntry) {
      const createdAttendance: AttendanceLedgerRecord = {
        id: nextEntityId("att-lv"),
        referenceCode: nextReferenceCode("YCS-ATT"),
        assignmentId: target.assignmentId,
        workerName: target.workerName,
        workerEmail: target.requesterEmail,
        ...(target.organizationId ? { organizationId: target.organizationId } : {}),
        clientOrganization: target.clientOrganization,
        periodLabel,
        workDate: target.startDate,
        status: "On Leave",
        source: "Leave Approval",
        note: `${target.leaveType} approved (${target.daysRequested}d via ${target.referenceCode}).`,
        reviewedBy,
        updatedAt: target.reviewedAt,
      };
      if (!overrides?.skipStoreInsert) {
        getAttendanceStore().unshift(createdAttendance);
      }
      overrides?.onAttendanceCreated?.(createdAttendance);
    }
  }

  appendAuditLog(
    reviewedBy,
    status === "Approved" ? "LEAVE_APPROVED" : "LEAVE_STATUS_UPDATED",
    target.referenceCode,
    `Updated leave request ${target.referenceCode} to ${status}.${
      lockedPayroll
        ? ` Note: Approved payroll ${lockedPayroll.referenceCode} remains immutable.`
        : ""
    }`,
  );
  dispatchNotificationEvent({
    eventType: status === "Approved" ? "LEAVE_APPROVED" : "LEAVE_STATUS_UPDATED",
    category: "HR",
    priority: status === "Rejected" ? "high" : "normal",
    title: `Leave Request ${target.referenceCode} — ${status}`,
    message: `${target.leaveType} (${target.startDate}, ${target.daysRequested}d) is now ${status}.`,
    relatedRef: target.referenceCode,
    recipientEmail: target.requesterEmail,
    recipientScopeLabel: "Assigned Worker",
    outboxSummary: `Notified worker of leave status (${status}) for ${target.referenceCode}.`,
  });
  return target;
}

/* ==================== ROLE-SCOPED WORKSPACE SEARCH ==================== */

const SEARCH_DOMAIN_ALLOWLIST: readonly PortalSearchDomain[] = [
  "all",
  "jobs",
  "applications",
  "interviews",
  "requirements",
  "assignments",
  "payroll",
  "invoices",
  "attendance",
  "leave",
  "support",
  "training",
  "partners",
  "blog",
  "enquiries",
];

function includesNormalized(fields: readonly (string | undefined)[], queryLower: string): boolean {
  return fields.some((value) => value && value.toLowerCase().includes(queryLower));
}

export function searchPortalRecords(
  scope: SearchSessionScope,
  rawQuery: string,
  rawDomain: string = "all",
  limit = 20,
): { results: PortalSearchResult[]; domain: PortalSearchDomain; normalizedQuery: string } {
  const normalizedQuery = rawQuery.trim().slice(0, 80);
  const domain: PortalSearchDomain = SEARCH_DOMAIN_ALLOWLIST.includes(
    rawDomain as PortalSearchDomain,
  )
    ? (rawDomain as PortalSearchDomain)
    : "all";

  if (
    normalizedQuery.length < 2 ||
    scope.accountStatus === "suspended" ||
    scope.accountStatus === "pending_verification" ||
    scope.emailVerified === false
  ) {
    return { results: [], domain, normalizedQuery };
  }

  const q = normalizedQuery.toLowerCase();
  const maxItems = Math.min(Math.max(1, Math.round(limit)), 25);
  const emailLower = scope.email.trim().toLowerCase();
  const isStaffOrAdmin = scope.role === "staff" || scope.role === "admin";
  const activeEmployerOrgIds = getActiveEmployerOrganizationIds(scope);
  const isActiveEmployer = activeEmployerOrgIds.size > 0;
  const isCandidate = scope.role === "candidate";

  const results: PortalSearchResult[] = [];
  const wants = (target: Exclude<PortalSearchDomain, "all">) =>
    domain === "all" || domain === target;

  if (wants("jobs")) {
    for (const job of getJobStore()) {
      const visible =
        isStaffOrAdmin ||
        job.status === "Published" ||
        (isActiveEmployer && Boolean(job.organizationId && activeEmployerOrgIds.has(job.organizationId)));
      if (!visible) continue;
      if (includesNormalized([job.title, job.employerDisplay, job.city, job.industry, job.slug], q)) {
        results.push({
          id: job.id,
          domain: "jobs",
          referenceCode: job.slug,
          title: job.title,
          subtitle: `${job.employerDisplay} · ${job.city} · ${job.workMode}`,
          statusLabel: job.status,
          href: `/jobs/${job.slug}`,
        });
      }
    }
  }

  if (wants("blog")) {
    for (const article of getBlogStore()) {
      const visible = isStaffOrAdmin || article.status === "published";
      if (!visible) continue;
      if (includesNormalized([article.title, article.category, article.summary, article.slug], q)) {
        results.push({
          id: article.id,
          domain: "blog",
          referenceCode: article.slug,
          title: article.title,
          subtitle: `${article.category} · ${article.publishedAt}`,
          statusLabel: article.status,
          href: article.status === "published" ? `/blog/${article.slug}` : "/portal",
        });
      }
    }
  }

  const ownApplicationIds = new Set<string>();
  const allApps = getApplicationStore();
  if (isCandidate) {
    for (const app of allApps) {
      if (doesCandidateOwnApplication(app, { userId: scope.userId, email: emailLower })) {
        ownApplicationIds.add(app.id);
      }
    }
  }

  if (wants("applications")) {
    for (const app of allApps) {
      const visible =
        isStaffOrAdmin ||
        (isActiveEmployer &&
          Boolean(app.organizationId && activeEmployerOrgIds.has(app.organizationId)) &&
          (app.stage === "Shortlisted" || app.stage === "Interview Scheduled")) ||
        (isCandidate &&
          doesCandidateOwnApplication(app, { userId: scope.userId, email: emailLower }));
      if (!visible) continue;
      if (
        includesNormalized(
          [app.referenceCode, app.candidateName, app.jobTitle, app.employerDisplay, app.currentLocation],
          q,
        )
      ) {
        results.push({
          id: app.id,
          domain: "applications",
          referenceCode: app.referenceCode,
          title: `${app.candidateName} — ${app.jobTitle}`,
          subtitle: `${app.employerDisplay} · ${app.currentLocation}`,
          statusLabel: app.stage,
          href: "/portal",
        });
      }
    }
  }

  if (wants("interviews")) {
    for (const item of getInterviewStore()) {
      const visible =
        isStaffOrAdmin ||
        (isActiveEmployer && Boolean(item.organizationId && activeEmployerOrgIds.has(item.organizationId))) ||
        (isCandidate && ownApplicationIds.has(item.applicationId));
      if (!visible) continue;
      if (
        includesNormalized(
          [item.referenceCode, item.candidateName, item.jobTitle, item.employerDisplay, item.interviewer],
          q,
        )
      ) {
        results.push({
          id: item.id,
          domain: "interviews",
          referenceCode: item.referenceCode,
          title: `${item.candidateName} — ${item.jobTitle}`,
          subtitle: `${item.scheduledAt.replace("T", " ")} · ${item.mode}`,
          statusLabel: item.status,
          href: "/portal",
        });
      }
    }
  }

  if (wants("requirements")) {
    for (const req of getRequirementStore()) {
      const visible =
        isStaffOrAdmin ||
        (isActiveEmployer && Boolean(req.organizationId && activeEmployerOrgIds.has(req.organizationId))) ||
        (scope.role === "employer" &&
          scope.accountStatus === "pending_review" &&
          Boolean(scope.organizationId) &&
          req.organizationId === scope.organizationId &&
          req.contactEmail.toLowerCase() === emailLower);
      if (!visible) continue;
      if (
        includesNormalized(
          [req.referenceCode, req.organizationName, req.roleTitle, req.locationCity, req.serviceModel],
          q,
        )
      ) {
        results.push({
          id: req.id,
          domain: "requirements",
          referenceCode: req.referenceCode,
          title: `${req.roleTitle} (${req.headcount})`,
          subtitle: `${req.organizationName} · ${req.locationCity}`,
          statusLabel: req.status,
          href: "/portal",
        });
      }
    }
  }

  if (wants("assignments")) {
    for (const asg of getAssignmentStore()) {
      const visible =
        isStaffOrAdmin ||
        (isActiveEmployer && Boolean(asg.organizationId && activeEmployerOrgIds.has(asg.organizationId))) ||
        (isCandidate && asg.workerEmail?.toLowerCase() === emailLower);
      if (!visible) continue;
      if (
        includesNormalized(
          [asg.referenceCode, asg.workerName, asg.clientOrganization, asg.roleTitle, asg.worksiteCity],
          q,
        )
      ) {
        results.push({
          id: asg.id,
          domain: "assignments",
          referenceCode: asg.referenceCode,
          title: `${asg.workerName} · ${asg.roleTitle}`,
          subtitle: `${asg.clientOrganization} · ${asg.worksiteCity}`,
          statusLabel: asg.status,
          href: "/portal",
        });
      }
    }
  }

  if (wants("payroll")) {
    for (const pay of getPayrollStore()) {
      const visible =
        isStaffOrAdmin ||
        (isActiveEmployer && Boolean(pay.organizationId && activeEmployerOrgIds.has(pay.organizationId)));
      if (!visible) continue;
      if (
        includesNormalized(
          [pay.referenceCode, pay.workerName, pay.clientOrganization, pay.periodLabel],
          q,
        )
      ) {
        results.push({
          id: pay.id,
          domain: "payroll",
          referenceCode: pay.referenceCode,
          title: `${pay.workerName} · ${pay.periodLabel}`,
          subtitle: `${pay.clientOrganization} · ${pay.presentDays}/${pay.payableDays}d`,
          statusLabel: pay.status,
          href: "/portal",
        });
      }
    }
  }

  if (wants("invoices")) {
    for (const inv of getInvoiceStore()) {
      const visible =
        isStaffOrAdmin ||
        (isActiveEmployer && Boolean(inv.organizationId && activeEmployerOrgIds.has(inv.organizationId)));
      if (!visible) continue;
      if (
        includesNormalized(
          [inv.invoiceNumber, inv.clientOrganization, inv.serviceDescription],
          q,
        )
      ) {
        results.push({
          id: inv.id,
          domain: "invoices",
          referenceCode: inv.invoiceNumber,
          title: `${inv.invoiceNumber} — ${inv.clientOrganization}`,
          subtitle: inv.serviceDescription,
          statusLabel: inv.status,
          href: "/portal",
        });
      }
    }
  }

  if (wants("attendance")) {
    for (const att of getAttendanceStore()) {
      const visible =
        isStaffOrAdmin ||
        (isActiveEmployer && Boolean(att.organizationId && activeEmployerOrgIds.has(att.organizationId))) ||
        (isCandidate && att.workerEmail?.toLowerCase() === emailLower);
      if (!visible) continue;
      if (
        includesNormalized(
          [att.referenceCode, att.workerName, att.clientOrganization, att.workDate, att.periodLabel],
          q,
        )
      ) {
        results.push({
          id: att.id,
          domain: "attendance",
          referenceCode: att.referenceCode,
          title: `${att.workerName} · ${att.workDate}`,
          subtitle: `${att.clientOrganization} · ${att.periodLabel}`,
          statusLabel: att.status,
          href: "/portal",
        });
      }
    }
  }

  if (wants("leave")) {
    for (const lev of getLeaveStore()) {
      const visible =
        isStaffOrAdmin ||
        (isActiveEmployer && Boolean(lev.organizationId && activeEmployerOrgIds.has(lev.organizationId))) ||
        (isCandidate && lev.requesterEmail.toLowerCase() === emailLower);
      if (!visible) continue;
      if (
        includesNormalized(
          [lev.referenceCode, lev.workerName, lev.clientOrganization, lev.leaveType, lev.startDate],
          q,
        )
      ) {
        results.push({
          id: lev.id,
          domain: "leave",
          referenceCode: lev.referenceCode,
          title: `${lev.workerName} · ${lev.leaveType} (${lev.daysRequested}d)`,
          subtitle: `${lev.clientOrganization} · ${lev.startDate}`,
          statusLabel: lev.status,
          href: "/portal",
        });
      }
    }
  }

  if (wants("support")) {
    for (const ticket of getSupportStore()) {
      const visible =
        isStaffOrAdmin || ticket.requesterEmail.toLowerCase() === emailLower;
      if (!visible) continue;
      if (includesNormalized([ticket.ticketCode, ticket.subject, ticket.category], q)) {
        results.push({
          id: ticket.id,
          domain: "support",
          referenceCode: ticket.ticketCode,
          title: ticket.subject,
          subtitle: `${ticket.category} · ${ticket.requesterRole}`,
          statusLabel: ticket.status,
          href: "/portal",
        });
      }
    }
  }

  if (wants("training")) {
    for (const reg of getTrainingRegStore()) {
      const visible =
        isStaffOrAdmin ||
        (isCandidate && reg.learnerEmail.toLowerCase() === emailLower);
      if (!visible) continue;
      if (
        includesNormalized(
          [reg.referenceCode, reg.programmeTitle, reg.learnerName, reg.city],
          q,
        )
      ) {
        results.push({
          id: reg.id,
          domain: "training",
          referenceCode: reg.referenceCode,
          title: reg.programmeTitle,
          subtitle: `${reg.learnerName} · ${reg.city}`,
          statusLabel: reg.status,
          href: "/portal",
        });
      }
    }
  }

  if (wants("partners") && isStaffOrAdmin) {
    for (const prt of getPartnerStore()) {
      if (
        includesNormalized(
          [prt.referenceCode, prt.partnerName, prt.region, prt.referredEntity],
          q,
        )
      ) {
        results.push({
          id: prt.id,
          domain: "partners",
          referenceCode: prt.referenceCode,
          title: prt.partnerName,
          subtitle: `${prt.region} · ${prt.referredEntity}`,
          statusLabel: prt.status,
          href: "/portal",
        });
      }
    }
  }

  if (wants("enquiries") && isStaffOrAdmin) {
    for (const enq of getEnquiryStore()) {
      if (includesNormalized([enq.referenceCode, enq.name, enq.category], q)) {
        results.push({
          id: enq.id,
          domain: "enquiries",
          referenceCode: enq.referenceCode,
          title: `${enq.name} · ${enq.category}`,
          subtitle: `Logged ${enq.createdAt.slice(0, 10)}`,
          statusLabel: enq.status,
          href: "/portal",
        });
      }
    }
  }

  return {
    results: results.slice(0, maxItems),
    domain,
    normalizedQuery,
  };
}

/* ==================== IN-APP NOTIFICATIONS, PREFERENCES & OUTBOX ==================== */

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

export function updateNotificationPreferences(
  email: string,
  updates: {
    recruitmentUpdates?: unknown;
    hrPayrollUpdates?: unknown;
    billingNotices?: unknown;
    trainingNotices?: unknown;
  },
): NotificationPreferenceRecord {
  const cleanEmail = email.trim().toLowerCase();
  const current = getNotificationPreferences(cleanEmail);
  const next: NotificationPreferenceRecord = {
    email: cleanEmail,
    // Security & verification notices stay strictly non-disableable
    securityAlerts: true,
    recruitmentUpdates:
      typeof updates.recruitmentUpdates === "boolean"
        ? updates.recruitmentUpdates
        : current.recruitmentUpdates,
    hrPayrollUpdates:
      typeof updates.hrPayrollUpdates === "boolean"
        ? updates.hrPayrollUpdates
        : current.hrPayrollUpdates,
    billingNotices:
      typeof updates.billingNotices === "boolean"
        ? updates.billingNotices
        : current.billingNotices,
    trainingNotices:
      typeof updates.trainingNotices === "boolean"
        ? updates.trainingNotices
        : current.trainingNotices,
    updatedAt: new Date().toISOString(),
  };
  getNotificationPrefStore()[cleanEmail] = next;
  return { ...next, securityAlerts: true };
}

function isNotificationVisibleToScope(
  item: InAppNotificationRecord,
  scope: SearchSessionScope,
): boolean {
  if (
    scope.accountStatus === "suspended" ||
    scope.accountStatus === "pending_verification" ||
    scope.emailVerified === false
  ) {
    return false;
  }
  const emailLower = scope.email.trim().toLowerCase();

  if (item.recipientEmail && item.recipientEmail.toLowerCase() === emailLower) {
    return true;
  }

  if (scope.role === "admin") {
    return item.recipientRole === "admin" || item.recipientRole === "staff";
  }

  if (scope.role === "staff") {
    return item.recipientRole === "staff";
  }

  if (scope.role === "employer") {
    return (
      scope.accountStatus === "active" &&
      item.recipientRole === "employer" &&
      hasEmployerOrganizationAccess(scope, item.recipientOrgId)
    );
  }

  return false;
}

export function listScopedNotifications(
  scope: SearchSessionScope,
): InAppNotificationRecord[] {
  return getNotificationStore()
    .filter((item) => isNotificationVisibleToScope(item, scope))
    .map((item) => ({ ...item }));
}

export function markNotificationRead(
  scope: SearchSessionScope,
  notificationId: string,
): InAppNotificationRecord | null {
  const target = getNotificationStore().find((item) => item.id === notificationId);
  if (!target || !isNotificationVisibleToScope(target, scope)) {
    return null;
  }
  if (!target.isRead) {
    target.isRead = true;
    target.readAt = new Date().toISOString();
  }
  return { ...target };
}

export function markAllNotificationsRead(scope: SearchSessionScope): number {
  const nowIso = new Date().toISOString();
  let updatedCount = 0;
  for (const item of getNotificationStore()) {
    if (isNotificationVisibleToScope(item, scope) && !item.isRead) {
      item.isRead = true;
      item.readAt = nowIso;
      updatedCount += 1;
    }
  }
  return updatedCount;
}

export function listOutboxEvents(): OutboxEventRecord[] {
  return getOutboxStore().map((item) => ({ ...item }));
}

export function listWorkerPayslipsForEmail(workerEmail: string): PayrollRecord[] {
  const cleanEmail = workerEmail.trim().toLowerCase();
  if (!cleanEmail) return [];

  const ownAssignmentIds = new Set(
    getAssignmentStore()
      .filter((asg) => asg.workerEmail?.toLowerCase() === cleanEmail)
      .map((asg) => asg.id),
  );
  if (ownAssignmentIds.size === 0) return [];

  return getPayrollStore()
    .filter(
      (pay) =>
        ownAssignmentIds.has(pay.assignmentId) &&
        (pay.status === "Verified" || pay.status === "Approved"),
    )
    .map((pay) => ({ ...pay }));
}

export function updateOutboxEmailStatus(input: {
  outboxId?: string;
  targetRef?: string;
  emailDeliveryStatus: EmailDeliveryStatus;
  deliveryStatus?: OutboxDeliveryStatus;
  providerMessageId?: string;
}): OutboxEventRecord | null {
  const store = getOutboxStore();
  const target = input.outboxId
    ? store.find((item) => item.id === input.outboxId)
    : input.targetRef
      ? store.find((item) => item.targetRef === input.targetRef)
      : store[0];

  if (!target) return null;
  target.emailDeliveryStatus = input.emailDeliveryStatus;
  if (input.deliveryStatus) {
    target.deliveryStatus = input.deliveryStatus;
  }
  if (input.providerMessageId) {
    target.providerMessageId = input.providerMessageId;
  }
  return { ...target };
}

export function appendEmailOutboxEvent(input: {
  eventType: string;
  category: NotificationCategory;
  targetRef: string;
  recipientScope: string;
  emailDeliveryStatus: EmailDeliveryStatus;
  deliveryStatus: OutboxDeliveryStatus;
  providerMessageId?: string;
  summary: string;
}): OutboxEventRecord {
  const entry: OutboxEventRecord = {
    id: nextEntityId("out"),
    eventType: input.eventType,
    category: input.category,
    targetRef: input.targetRef,
    recipientScope: input.recipientScope,
    channel: "email_adapter",
    deliveryStatus: input.deliveryStatus,
    emailDeliveryStatus: input.emailDeliveryStatus,
    ...(input.providerMessageId ? { providerMessageId: input.providerMessageId } : {}),
    summary: input.summary,
    createdAt: new Date().toISOString(),
  };
  getOutboxStore().unshift(entry);
  return { ...entry };
}

/* ==================== PRIVATE DOCUMENT & CV VAULT ==================== */

function isDocumentVisibleToScope(
  doc: DocumentRecord,
  scope: SearchSessionScope,
): boolean {
  if (
    scope.accountStatus === "suspended" ||
    scope.accountStatus === "pending_verification" ||
    scope.emailVerified === false
  ) {
    return false;
  }
  if (scope.role === "staff" || scope.role === "admin") return true;

  const emailLower = scope.email.trim().toLowerCase();
  if (doc.ownerEmail.toLowerCase() === emailLower) {
    return true;
  }

  if (scope.role === "employer" && scope.accountStatus === "active") {
    const activeOrgIds = getActiveEmployerOrganizationIds(scope);
    if (activeOrgIds.size === 0) return false;
    if (
      doc.category === "compliance_contract" &&
      doc.organizationId &&
      activeOrgIds.has(doc.organizationId)
    ) {
      return true;
    }
    if (doc.category === "candidate_cv") {
      const hasApplicant = getApplicationStore().some(
        (app) =>
          app.candidateEmail.toLowerCase() === doc.ownerEmail.toLowerCase() &&
          Boolean(app.organizationId && activeOrgIds.has(app.organizationId)) &&
          (app.stage === "Shortlisted" || app.stage === "Interview Scheduled"),
      );
      if (hasApplicant) return true;
    }
  }

  return false;
}

export function listScopedDocuments(scope: SearchSessionScope): DocumentRecord[] {
  return getDocumentStore()
    .filter((doc) => isDocumentVisibleToScope(doc, scope))
    .map((doc) => ({ ...doc }));
}

export function getScopedDocumentById(
  scope: SearchSessionScope,
  documentId: string,
): DocumentRecord | null {
  const doc = getDocumentStore().find((item) => item.id === documentId);
  if (!doc || !isDocumentVisibleToScope(doc, scope)) {
    return null;
  }
  return { ...doc };
}

export function createDocumentRecord(input: {
  bucket: DocumentBucket;
  objectKey: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  category: DocumentCategory;
  ownerEmail: string;
  organizationId?: string;
  organizationName?: string;
  relatedRef?: string;
  sha256Checksum: string;
  storageMode: "supabase_signed" | "server_verified_vault";
  contentBase64?: string;
  actorRoleLabel: string;
  skipStoreInsert?: boolean;
}): DocumentRecord {
  const organizationId = input.organizationId?.trim() || undefined;
  const doc: DocumentRecord = {
    id: nextEntityId("doc"),
    referenceCode: nextReferenceCode("YCS-DOC"),
    bucket: input.bucket,
    objectKey: input.objectKey,
    fileName: input.fileName,
    mimeType: input.mimeType,
    sizeBytes: input.sizeBytes,
    category: input.category,
    ownerEmail: input.ownerEmail.trim().toLowerCase(),
    ...(organizationId ? { organizationId } : {}),
    organizationName: (input.organizationName ?? "").trim(),
    relatedRef: (input.relatedRef ?? "").trim() || "PORTAL-VAULT",
    sha256Checksum: input.sha256Checksum,
    storageMode: input.storageMode,
    uploadedAt: new Date().toISOString(),
  };

  if (!input.skipStoreInsert) {
    getDocumentStore().unshift(doc);
  }
  if (input.contentBase64) {
    getDocumentBlobStore()[doc.id] = {
      base64: input.contentBase64,
      mimeType: doc.mimeType,
      fileName: doc.fileName,
    };
  }

  appendAuditLog(
    input.actorRoleLabel,
    "PRIVATE_DOCUMENT_UPLOADED",
    doc.referenceCode,
    `Stored private ${doc.category} (${doc.fileName}, ${doc.sizeBytes} bytes) under ${doc.bucket}.`,
  );

  return { ...doc };
}

export function getStoredDocumentPayload(
  documentId: string,
  docOverride?: DocumentRecord | null,
): {
  buffer: Buffer;
  mimeType: string;
  fileName: string;
  hasRealBlob: boolean;
  expectedSha256: string;
} | null {
  const doc =
    docOverride !== undefined
      ? docOverride ?? undefined
      : getDocumentStore().find((item) => item.id === documentId);
  if (!doc) return null;

  const blob = getDocumentBlobStore()[documentId];
  if (blob) {
    return {
      buffer: Buffer.from(blob.base64, "base64"),
      mimeType: blob.mimeType,
      fileName: blob.fileName,
      hasRealBlob: true,
      expectedSha256: doc.sha256Checksum,
    };
  }

  // Seeded reference PDF summary bytes when preview vault runs without live Supabase Storage
  const summaryText = [
    "%PDF-1.4",
    "% Youthasia Consultancy Services Private Vault Verification Record",
    `% Reference: ${doc.referenceCode}`,
    `% File: ${doc.fileName}`,
    `% Category: ${doc.category}`,
    `% Owner: ${doc.ownerEmail}`,
    `% Related Ref: ${doc.relatedRef}`,
    `% SHA-256: ${doc.sha256Checksum}`,
    "%%EOF",
  ].join("\n");

  return {
    buffer: Buffer.from(summaryText, "utf8"),
    mimeType: "application/pdf",
    fileName: doc.fileName,
    hasRealBlob: false,
    expectedSha256: doc.sha256Checksum,
  };
}

export function deleteDocumentRecord(
  scope: SearchSessionScope,
  documentId: string,
  targetOverride?: DocumentRecord | null,
): { deleted: boolean; error?: string; target?: DocumentRecord } {
  const store = getDocumentStore();
  const idx =
    targetOverride !== undefined ? -1 : store.findIndex((item) => item.id === documentId);
  const target =
    targetOverride !== undefined ? targetOverride : idx !== -1 ? store[idx] : null;
  if (!target) {
    return { deleted: false, error: "Document not found." };
  }

  const isOwner = target.ownerEmail.toLowerCase() === scope.email.trim().toLowerCase();
  const isPrivileged = scope.role === "staff" || scope.role === "admin";
  if (!isOwner && !isPrivileged) {
    return { deleted: false, error: "Only the document owner or operations staff can delete this document." };
  }

  if (idx !== -1) {
    store.splice(idx, 1);
  }
  delete getDocumentBlobStore()[documentId];

  appendAuditLog(
    isPrivileged ? "Staff Coordinator" : "Portal Member",
    "PRIVATE_DOCUMENT_REMOVED",
    target.referenceCode,
    `Removed private document ${target.fileName} from ${target.bucket}.`,
  );

  return { deleted: true, target: { ...target } };
}

/* ==================== RAZORPAY INR PAYMENT ORDERS & WEBHOOK RECONCILIATION ==================== */

export function getInvoiceById(invoiceId: string): InvoiceRecord | null {
  const inv = getInvoiceStore().find((item) => item.id === invoiceId);
  return inv ? { ...inv } : null;
}

export function listScopedPaymentOrders(scope: SearchSessionScope): PaymentOrderRecord[] {
  if (
    scope.accountStatus === "suspended" ||
    scope.accountStatus === "pending_verification" ||
    scope.emailVerified === false
  ) {
    return [];
  }
  const orders = getPaymentOrderStore();
  if (scope.role === "staff" || scope.role === "admin") {
    return orders.map((item) => ({ ...item }));
  }
  if (scope.role === "employer" && scope.accountStatus === "active") {
    const activeOrgIds = getActiveEmployerOrganizationIds(scope);
    return orders
      .filter((item) => Boolean(item.organizationId && activeOrgIds.has(item.organizationId)))
      .map((item) => ({ ...item }));
  }
  return [];
}

export function createPaymentOrderForInvoice(input: {
  invoice: InvoiceRecord;
  razorpayOrderId: string;
  amountPaise: number;
  receipt: string;
  mode: "live_api" | "sandbox_preview";
  skipStoreInsert?: boolean;
}): PaymentOrderRecord {
  const record: PaymentOrderRecord = {
    id: nextEntityId("payord"),
    invoiceId: input.invoice.id,
    invoiceNumber: input.invoice.invoiceNumber,
    ...(input.invoice.organizationId ? { organizationId: input.invoice.organizationId } : {}),
    clientOrganization: input.invoice.clientOrganization,
    razorpayOrderId: input.razorpayOrderId,
    amountPaise: input.amountPaise,
    currency: "INR",
    receipt: input.receipt,
    signatureVerified: false,
    status: "created",
    mode: input.mode,
    createdAt: new Date().toISOString(),
  };

  if (!input.skipStoreInsert) {
    getPaymentOrderStore().unshift(record);
  }

  appendAuditLog(
    "Employer / Billing",
    "RAZORPAY_ORDER_CREATED",
    input.invoice.invoiceNumber,
    `Created Razorpay INR order ${input.razorpayOrderId} for INR ${input.invoice.totalInr.toLocaleString("en-IN")} (${input.mode}).`,
  );

  return { ...record };
}

export function findOpenPaymentOrderForInvoice(
  invoiceId: string,
  amountPaise: number,
): PaymentOrderRecord | null {
  const existing = getPaymentOrderStore().find(
    (item) =>
      item.invoiceId === invoiceId &&
      item.amountPaise === amountPaise &&
      item.status === "created",
  );
  return existing ? { ...existing } : null;
}

export function reconcileRazorpayWebhook(input: {
  eventType: string;
  webhookEventId: string;
  razorpayOrderId: string;
  razorpayPaymentId: string;
  amountPaise?: number;
  currency?: string;
}): {
  ok: true;
  idempotentDuplicate: boolean;
  paymentOrder?: PaymentOrderRecord;
  invoice?: InvoiceRecord;
} | {
  ok: false;
  status: 400 | 404 | 409 | 422;
  error: string;
} {
  const cleanPaymentId = input.razorpayPaymentId.trim();
  const cleanCurrency = input.currency?.trim().toUpperCase() ?? "";
  const orders = getPaymentOrderStore();
  const duplicateByEvent = orders.find(
    (item) =>
      (input.webhookEventId && item.webhookEventId === input.webhookEventId) ||
      (cleanPaymentId &&
        item.razorpayPaymentId === cleanPaymentId &&
        item.status === "paid"),
  );
  if (duplicateByEvent) {
    const inv = getInvoiceStore().find((i) => i.id === duplicateByEvent.invoiceId);
    return {
      ok: true,
      idempotentDuplicate: true,
      paymentOrder: { ...duplicateByEvent },
      ...(inv ? { invoice: { ...inv } } : {}),
    };
  }

  const order = orders.find((item) => item.razorpayOrderId === input.razorpayOrderId);
  if (!order) {
    return {
      ok: false,
      status: 404,
      error: "Matching Razorpay order was not found in YCS billing ledger.",
    };
  }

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

  const invoice = getInvoiceStore().find((i) => i.id === order.invoiceId);
  if (!invoice) {
    return {
      ok: false,
      status: 404,
      error: "Referenced GST invoice was not found.",
    };
  }

  const nowIso = new Date().toISOString();

  if (input.eventType === "payment.failed") {
    order.status = "failed";
    order.webhookEventId = input.webhookEventId;
    order.razorpayPaymentId = cleanPaymentId || order.razorpayPaymentId;
    order.signatureVerified = true;

    appendAuditLog(
      "Razorpay Webhook",
      "RAZORPAY_PAYMENT_FAILED",
      invoice.invoiceNumber,
      `Recorded failed Razorpay payment attempt for order ${order.razorpayOrderId}.`,
    );

    return {
      ok: true,
      idempotentDuplicate: false,
      paymentOrder: { ...order },
      invoice: { ...invoice },
    };
  }

  if (invoice.status === "Paid" || order.status === "paid") {
    return {
      ok: false,
      status: 409,
      error: "Invoice has already been settled and cannot be overwritten by a duplicate order.",
    };
  }

  order.status = "paid";
  order.signatureVerified = true;
  order.webhookEventId = input.webhookEventId;
  order.razorpayPaymentId = cleanPaymentId;
  order.settledAt = nowIso;

  invoice.status = "Paid";
  invoice.paymentReference = cleanPaymentId || order.razorpayOrderId;

  appendAuditLog(
    "Razorpay Webhook",
    "INVOICE_PAID_WEBHOOK",
    invoice.invoiceNumber,
    `Verified HMAC-SHA256 webhook settled INR ${invoice.totalInr.toLocaleString("en-IN")} (${invoice.paymentReference}).`,
  );

  dispatchNotificationEvent({
    eventType: "INVOICE_PAID_WEBHOOK",
    category: "PAYROLL_FINANCE",
    priority: "high",
    title: `Payment Settled — GST Invoice ${invoice.invoiceNumber}`,
    message: `INR ${invoice.totalInr.toLocaleString("en-IN")} settled via Razorpay (${invoice.paymentReference}). Tax receipt ready in Billing.`,
    relatedRef: invoice.invoiceNumber,
    recipientRole: "employer",
    ...(invoice.organizationId ? { recipientOrgId: invoice.organizationId } : {}),
    recipientOrg: invoice.clientOrganization,
    recipientScopeLabel: invoice.clientOrganization,
    outboxSummary: `Confirmed Razorpay INR settlement for ${invoice.invoiceNumber}.`,
  });

  dispatchNotificationEvent({
    eventType: "INVOICE_PAID_ADMIN_COPY",
    category: "PAYROLL_FINANCE",
    priority: "normal",
    title: `Billing Settled — ${invoice.clientOrganization}`,
    message: `Invoice ${invoice.invoiceNumber} marked Paid via webhook (${invoice.paymentReference}).`,
    relatedRef: invoice.invoiceNumber,
    recipientRole: "admin",
    recipientScopeLabel: "Admin Finance Governance",
    outboxSummary: `Recorded webhook settlement ledger entry for ${invoice.invoiceNumber}.`,
  });

  return {
    ok: true,
    idempotentDuplicate: false,
    paymentOrder: { ...order },
    invoice: { ...invoice },
  };
}

/* ==================== MULTI-INSTANCE HYDRATION & WRITE-THROUGH HELPERS ==================== */

export interface WorkspaceSnapshot {
  organizations?: OrganizationRecord[];
  organizationMemberships?: OrganizationMembershipRecord[];
  jobs?: YcsJob[];
  enquiries?: EnquiryRecord[];
  applications?: JobApplicationRecord[];
  requirements?: EmployerRequirementRecord[];
  interviews?: InterviewRecord[];
  assignments?: StaffingAssignmentRecord[];
  attendanceRecords?: AttendanceLedgerRecord[];
  leaveRequests?: LeaveRequestRecord[];
  payrollRuns?: PayrollRecord[];
  invoices?: InvoiceRecord[];
  supportTickets?: SupportTicketRecord[];
  trainingRegistrations?: TrainingRegistrationRecord[];
  partners?: PartnerReferralRecord[];
  auditLogs?: AuditLogEntry[];
  blogArticles?: BlogArticleRecord[];
  notifications?: InAppNotificationRecord[];
  notificationPrefs?: Record<string, NotificationPreferenceRecord>;
  outboxEvents?: OutboxEventRecord[];
  documents?: DocumentRecord[];
  paymentOrders?: PaymentOrderRecord[];
}

export type WorkspaceSnapshotKey = keyof WorkspaceSnapshot;

export function captureWorkspaceSnapshot(
  keys: readonly WorkspaceSnapshotKey[],
): WorkspaceSnapshot {
  const snapshot: WorkspaceSnapshot = {};
  for (const key of keys) {
    switch (key) {
      case "organizations":
        snapshot.organizations = getOrganizationStore().map((item) => ({ ...item }));
        break;
      case "organizationMemberships":
        snapshot.organizationMemberships = getMembershipStore().map((item) => ({ ...item }));
        break;
      case "jobs":
        snapshot.jobs = getJobStore().map((item) => ({
          ...item,
          responsibilities: [...item.responsibilities],
          qualifications: [...item.qualifications],
          requiredDocuments: [...item.requiredDocuments],
        }));
        break;
      case "enquiries":
        snapshot.enquiries = getEnquiryStore().map((item) => ({ ...item }));
        break;
      case "applications":
        snapshot.applications = getApplicationStore().map((item) => ({ ...item }));
        break;
      case "requirements":
        snapshot.requirements = getRequirementStore().map((item) => ({ ...item }));
        break;
      case "interviews":
        snapshot.interviews = getInterviewStore().map((item) => ({ ...item }));
        break;
      case "assignments":
        snapshot.assignments = getAssignmentStore().map((item) => ({ ...item }));
        break;
      case "attendanceRecords":
        snapshot.attendanceRecords = getAttendanceStore().map((item) => ({ ...item }));
        break;
      case "leaveRequests":
        snapshot.leaveRequests = getLeaveStore().map((item) => ({ ...item }));
        break;
      case "payrollRuns":
        snapshot.payrollRuns = getPayrollStore().map((item) => ({ ...item }));
        break;
      case "invoices":
        snapshot.invoices = getInvoiceStore().map((item) => ({ ...item }));
        break;
      case "supportTickets":
        snapshot.supportTickets = getSupportStore().map((item) => ({ ...item }));
        break;
      case "trainingRegistrations":
        snapshot.trainingRegistrations = getTrainingRegStore().map((item) => ({ ...item }));
        break;
      case "partners":
        snapshot.partners = getPartnerStore().map((item) => ({ ...item }));
        break;
      case "auditLogs":
        snapshot.auditLogs = getAuditStore().map((item) => ({ ...item }));
        break;
      case "blogArticles":
        snapshot.blogArticles = getBlogStore().map((item) => ({
          ...item,
          blocks: item.blocks.map((block) =>
            block.type === "list" ? { ...block, items: [...block.items] } : { ...block },
          ),
        }));
        break;
      case "notifications":
        snapshot.notifications = getNotificationStore().map((item) => ({ ...item }));
        break;
      case "notificationPrefs":
        snapshot.notificationPrefs = Object.fromEntries(
          Object.entries(getNotificationPrefStore()).map(([k, v]) => [k, { ...v }]),
        );
        break;
      case "outboxEvents":
        snapshot.outboxEvents = getOutboxStore().map((item) => ({ ...item }));
        break;
      case "documents":
        snapshot.documents = getDocumentStore().map((item) => ({ ...item }));
        break;
      case "paymentOrders":
        snapshot.paymentOrders = getPaymentOrderStore().map((item) => ({ ...item }));
        break;
    }
  }
  return snapshot;
}

export function hydrateWorkspaceSnapshot(snapshot: WorkspaceSnapshot): void {
  if (snapshot.organizations) globalForYcsStore.__ycsOrganizations = snapshot.organizations;
  if (snapshot.organizationMemberships) {
    globalForYcsStore.__ycsOrganizationMemberships = snapshot.organizationMemberships;
  }
  if (snapshot.jobs) globalForYcsStore.__ycsJobs = snapshot.jobs;
  if (snapshot.enquiries) globalForYcsStore.__ycsEnquiries = snapshot.enquiries;
  if (snapshot.applications) globalForYcsStore.__ycsApplications = snapshot.applications;
  if (snapshot.requirements) {
    globalForYcsStore.__ycsEmployerRequirements = snapshot.requirements;
  }
  if (snapshot.interviews) globalForYcsStore.__ycsInterviews = snapshot.interviews;
  if (snapshot.assignments) globalForYcsStore.__ycsAssignments = snapshot.assignments;
  if (snapshot.attendanceRecords) {
    globalForYcsStore.__ycsAttendanceRecords = snapshot.attendanceRecords;
  }
  if (snapshot.leaveRequests) globalForYcsStore.__ycsLeaveRequests = snapshot.leaveRequests;
  if (snapshot.payrollRuns) globalForYcsStore.__ycsPayrollRuns = snapshot.payrollRuns;
  if (snapshot.invoices) globalForYcsStore.__ycsInvoices = snapshot.invoices;
  if (snapshot.supportTickets) globalForYcsStore.__ycsSupportTickets = snapshot.supportTickets;
  if (snapshot.trainingRegistrations) {
    globalForYcsStore.__ycsTrainingRegistrations = snapshot.trainingRegistrations;
  }
  if (snapshot.partners) globalForYcsStore.__ycsPartners = snapshot.partners;
  if (snapshot.auditLogs) globalForYcsStore.__ycsAuditLogs = snapshot.auditLogs;
  if (snapshot.blogArticles) globalForYcsStore.__ycsBlogArticles = snapshot.blogArticles;
  if (snapshot.notifications) globalForYcsStore.__ycsNotifications = snapshot.notifications;
  if (snapshot.notificationPrefs) {
    globalForYcsStore.__ycsNotificationPrefs = snapshot.notificationPrefs;
  }
  if (snapshot.outboxEvents) globalForYcsStore.__ycsOutboxEvents = snapshot.outboxEvents;
  if (snapshot.documents) globalForYcsStore.__ycsDocuments = snapshot.documents;
  if (snapshot.paymentOrders) globalForYcsStore.__ycsPaymentOrders = snapshot.paymentOrders;
}

export const restoreWorkspaceSnapshot = hydrateWorkspaceSnapshot;

export function getLatestAuditLogs(count = 1): AuditLogEntry[] {
  return getAuditStore().slice(0, count).map((item) => ({ ...item }));
}

export function getLatestNotifications(count = 2): InAppNotificationRecord[] {
  return getNotificationStore().slice(0, count).map((item) => ({ ...item }));
}

export function getLatestOutboxEvents(count = 2): OutboxEventRecord[] {
  return getOutboxStore().slice(0, count).map((item) => ({ ...item }));
}

export function getLatestAttendanceRecords(count = 1): AttendanceLedgerRecord[] {
  return getAttendanceStore().slice(0, count).map((item) => ({ ...item }));
}

export function getApplicationById(id: string): JobApplicationRecord | null {
  const item = getApplicationStore().find((a) => a.id === id);
  return item ? { ...item } : null;
}

export function getEmployerRequirementById(id: string): EmployerRequirementRecord | null {
  const item = getRequirementStore().find((r) => r.id === id);
  return item ? { ...item } : null;
}

export function getPayrollRunById(id: string): PayrollRecord | null {
  const item = getPayrollStore().find((p) => p.id === id);
  return item ? { ...item } : null;
}

export function eraseUserPersonalDataFromStore(input: {
  userId: string;
  email: string;
}): { deletedDocumentKeys: { bucket: string; objectKey: string }[] } {
  const cleanEmail = input.email.trim().toLowerCase();
  const shortTag = input.userId.replace(/[^a-zA-Z0-9]/g, "").slice(-8) || "user";
  const redactedEmail = `dpdp-erased-${shortTag}@erased.invalid`;
  const redactedName = "Erased User (DPDP)";
  const redactedPhone = "[ERASED]";

  const deletedDocumentKeys: { bucket: string; objectKey: string }[] = [];
  const docStore = getDocumentStore();
  const keptDocs: DocumentRecord[] = [];
  for (const doc of docStore) {
    if (doc.ownerEmail.trim().toLowerCase() === cleanEmail) {
      deletedDocumentKeys.push({ bucket: doc.bucket, objectKey: doc.objectKey });
      if (globalForYcsStore.__ycsDocumentBlobs) {
        delete globalForYcsStore.__ycsDocumentBlobs[doc.id];
        delete globalForYcsStore.__ycsDocumentBlobs[doc.objectKey];
      }
    } else {
      keptDocs.push(doc);
    }
  }
  globalForYcsStore.__ycsDocuments = keptDocs;

  globalForYcsStore.__ycsNotifications = getNotificationStore().filter(
    (ntf) => (ntf.recipientEmail ?? "").trim().toLowerCase() !== cleanEmail,
  );

  if (globalForYcsStore.__ycsNotificationPrefs) {
    delete globalForYcsStore.__ycsNotificationPrefs[cleanEmail];
  }

  globalForYcsStore.__ycsOrganizationMemberships = getMembershipStore().filter(
    (mem) => mem.userId !== input.userId,
  );

  const erasedAppIds = new Set<string>();
  for (const app of getApplicationStore()) {
    if (
      app.candidateUserId === input.userId ||
      app.candidateEmail.trim().toLowerCase() === cleanEmail
    ) {
      erasedAppIds.add(app.id);
      app.candidateName = redactedName;
      app.candidateEmail = redactedEmail;
      app.candidatePhone = redactedPhone;
      app.cvSummary = "Personal details erased under India DPDP data deletion request.";
      delete app.candidateUserId;
    }
  }

  for (const intv of getInterviewStore()) {
    if (erasedAppIds.has(intv.applicationId)) {
      intv.candidateName = redactedName;
    }
  }

  for (const enq of getEnquiryStore()) {
    if (enq.email.trim().toLowerCase() === cleanEmail) {
      enq.name = redactedName;
      enq.email = redactedEmail;
      enq.phone = redactedPhone;
      enq.message = "Enquiry personal data erased under DPDP compliance.";
    }
  }

  for (const reg of getTrainingRegStore()) {
    if (reg.learnerEmail.trim().toLowerCase() === cleanEmail) {
      reg.learnerName = redactedName;
      reg.learnerEmail = redactedEmail;
      reg.learnerPhone = redactedPhone;
    }
  }

  for (const sup of getSupportStore()) {
    if (sup.requesterEmail.trim().toLowerCase() === cleanEmail) {
      sup.requesterName = redactedName;
      sup.requesterEmail = redactedEmail;
      sup.message = "Ticket personal data erased under DPDP compliance.";
    }
  }

  for (const req of getRequirementStore()) {
    if (req.contactEmail.trim().toLowerCase() === cleanEmail) {
      req.contactName = redactedName;
      req.contactEmail = redactedEmail;
      req.contactPhone = redactedPhone;
    }
  }

  for (const asg of getAssignmentStore()) {
    if ((asg.workerEmail ?? "").trim().toLowerCase() === cleanEmail) {
      asg.workerName = redactedName;
      delete asg.workerEmail;
    }
  }

  for (const lev of getLeaveStore()) {
    if (lev.requesterEmail.trim().toLowerCase() === cleanEmail) {
      lev.workerName = redactedName;
      lev.requesterEmail = redactedEmail;
      lev.reasonSummary = "Personal details erased under DPDP compliance.";
    }
  }

  appendAuditLog(
    "Privacy Governance",
    "DPDP_ACCOUNT_DELETED",
    input.userId,
    `Completed DPDP personal data erasure and account closure for ${input.userId}.`,
  );

  return { deletedDocumentKeys };
}
