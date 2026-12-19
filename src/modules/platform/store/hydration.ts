import type {
  AttendanceLedgerRecord,
  AuditLogEntry,
  BlogArticleRecord,
  DocumentRecord,
  EmployerRequirementRecord,
  EnquiryRecord,
  InAppNotificationRecord,
  InterviewRecord,
  InvoiceRecord,
  JobApplicationRecord,
  LeaveRequestRecord,
  NotificationPreferenceRecord,
  OrganizationMembershipRecord,
  OrganizationRecord,
  OutboxEventRecord,
  PartnerReferralRecord,
  PaymentOrderRecord,
  PayrollRecord,
  StaffingAssignmentRecord,
  SupportTicketRecord,
  TrainingRegistrationRecord,
  YcsJob,
} from "../types";
import {
  globalForYcsStore,
  getOrganizationStore,
  getMembershipStore,
  getJobStore,
  getEnquiryStore,
  getApplicationStore,
  getRequirementStore,
  getInterviewStore,
  getAssignmentStore,
  getAttendanceStore,
  getLeaveStore,
  getPayrollStore,
  getInvoiceStore,
  getSupportStore,
  getTrainingRegStore,
  getPartnerStore,
  getAuditStore,
  getBlogStore,
  getNotificationStore,
  getNotificationPrefStore,
  getOutboxStore,
  getDocumentStore,
  getPaymentOrderStore,
  appendAuditLog,
} from "./state";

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
