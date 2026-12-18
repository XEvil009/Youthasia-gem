export type LocaleCode = "en" | "bn" | "hi";

export type EmploymentType =
  | "Permanent"
  | "Temporary"
  | "Contract"
  | "Full-time"
  | "Part-time"
  | "Internship";

export type WorkMode = "On-site" | "Hybrid" | "Remote" | "Field-based";

export type ExperienceLevel =
  | "Fresher"
  | "Entry-level"
  | "Junior"
  | "Mid-level"
  | "Senior"
  | "Manager";

export type CompensationPeriod =
  | "Annual CTC"
  | "Monthly salary"
  | "Hourly rate"
  | "Negotiable";

export type JobPublicationStatus = "Published" | "Pending Review" | "Paused" | "Closed";

export interface YcsService {
  id: string;
  orderNumber: string;
  slug: string;
  title: string;
  category: string;
  summary: string;
  audience: string;
  deliverables: readonly string[];
  engagementModel: string;
  imageKey?: "executive" | "technical" | "training";
}

export interface YcsIndustry {
  id: string;
  slug: string;
  name: string;
  regionFocus: string;
  description: string;
  typicalRoles: readonly string[];
}

export type OrganizationStatus = "pending_review" | "active" | "suspended";
export type OrganizationVerificationStatus = "pending" | "verified" | "rejected";
export type OrganizationMembershipState = "pending" | "active" | "suspended" | "removed";

export interface OrganizationRecord {
  id: string;
  displayName: string;
  legalName: string;
  status: OrganizationStatus;
  verificationStatus: OrganizationVerificationStatus;
  createdByUserId?: string;
  createdAt: string;
}

export interface OrganizationMembershipRecord {
  id: string;
  organizationId: string;
  userId: string;
  memberRole: "employer_admin" | "employer_member";
  status: OrganizationMembershipState;
  createdAt: string;
  updatedAt: string;
}

export interface YcsJob {
  id: string;
  slug: string;
  title: string;
  organizationId?: string;
  employerDisplay: string;
  industry: string;
  city: string;
  state: string;
  workMode: WorkMode;
  employmentType: EmploymentType;
  experienceLevel: ExperienceLevel;
  experienceRange: string;
  salaryMinInr: number | null;
  salaryMaxInr: number | null;
  compensationPeriod: CompensationPeriod;
  salaryDisclosed: boolean;
  publishedAt: string;
  closingDate: string;
  status: JobPublicationStatus;
  summary: string;
  responsibilities: readonly string[];
  qualifications: readonly string[];
  requiredDocuments: readonly string[];
  featured: boolean;
}

export interface YcsTrainingProgramme {
  id: string;
  slug: string;
  title: string;
  category: string;
  deliveryMode: "Classroom · Kolkata" | "Live Online" | "Blended";
  duration: string;
  eligibility: string;
  summary: string;
  objectives: readonly string[];
  scheduleStatus: string;
}

export interface YcsFaqItem {
  id: string;
  category: "Candidates" | "Employers" | "Services";
  question: string;
  answer: string;
  actionLabel?: string;
  actionHref?: string;
}

export type EnquiryCategory =
  | "General Enquiry"
  | "Job Seeker Enquiry"
  | "Employer Hiring Requirement"
  | "Corporate Workforce Solution"
  | "Recruitment Partner"
  | "Training Programme";

export type EnquiryStatus = "New" | "In Review" | "Responded";

export interface EnquiryRecord {
  id: string;
  referenceCode: string;
  name: string;
  email: string;
  phone: string;
  category: EnquiryCategory;
  message: string;
  consentAccepted: boolean;
  status: EnquiryStatus;
  createdAt: string;
}

export type ApplicationStage =
  | "Submitted"
  | "Recruiter Screening"
  | "Shortlisted"
  | "Interview Scheduled"
  | "Withdrawn";

export interface JobApplicationRecord {
  id: string;
  referenceCode: string;
  jobId: string;
  jobSlug: string;
  jobTitle: string;
  organizationId?: string;
  employerDisplay: string;
  candidateName: string;
  candidateEmail: string;
  candidateUserId?: string;
  candidatePhone: string;
  currentLocation: string;
  experienceYears: string;
  noticePeriod: string;
  cvSummary: string;
  consentAccepted: boolean;
  stage: ApplicationStage;
  submittedAt: string;
}

export type RequirementReviewStatus = "Pending Review" | "Verified" | "Approved";

export interface EmployerRequirementRecord {
  id: string;
  referenceCode: string;
  organizationId?: string;
  organizationName: string;
  contactName: string;
  contactEmail: string;
  contactPhone: string;
  roleTitle: string;
  serviceModel: string;
  workMode: WorkMode;
  headcount: number;
  locationCity: string;
  budgetSummary: string;
  notes: string;
  consentAccepted: boolean;
  status: RequirementReviewStatus;
  submittedAt: string;
}

export type InterviewMode = "Video Call" | "In-Person" | "Phone Screening";
export type InterviewStatus = "Scheduled" | "Completed" | "Rescheduled" | "Cancelled";

export interface InterviewRecord {
  id: string;
  referenceCode: string;
  applicationId: string;
  candidateName: string;
  jobTitle: string;
  organizationId?: string;
  employerDisplay: string;
  scheduledAt: string;
  mode: InterviewMode;
  locationOrLink: string;
  interviewer: string;
  status: InterviewStatus;
  outcomeNotes: string;
}

export type AssignmentStatus = "Onboarding" | "Active" | "Completed";

export interface StaffingAssignmentRecord {
  id: string;
  referenceCode: string;
  workerName: string;
  workerEmail?: string;
  organizationId?: string;
  clientOrganization: string;
  roleTitle: string;
  worksiteCity: string;
  employerOfRecordNote: string;
  startDate: string;
  monthlyGrossInr: number;
  status: AssignmentStatus;
}

export type PayrollStatus = "Draft" | "Verified" | "Approved";

export interface PayrollStatutoryBreakdown {
  basicWageInr: number;
  hraAndAllowancesInr: number;
  epfWageBaseInr: number;
  employeeEpfInr: number;
  employerEpfInr: number;
  employerEpsInr: number;
  employeeEsicInr: number;
  employerEsicInr: number;
  esicApplicable: boolean;
  professionalTaxInr: number;
  tdsInr: number;
  otherDeductionsInr: number;
  totalEmployeeDeductionsInr: number;
  employerTotalContributionInr: number;
  employerCtcInr: number;
  ptState: "West Bengal";
}

export interface PayrollRecord {
  id: string;
  referenceCode: string;
  assignmentId: string;
  workerName: string;
  organizationId?: string;
  clientOrganization: string;
  periodLabel: string;
  payableDays: number;
  presentDays: number;
  grossInr: number;
  deductionsInr: number;
  netPayableInr: number;
  status: PayrollStatus;
  attendanceSourceNote?: string;
  statutoryBreakdown?: PayrollStatutoryBreakdown;
}

export type AttendanceRecordStatus =
  | "Present"
  | "Half Day"
  | "Absent"
  | "On Leave"
  | "Pending Review";

export type AttendanceSource =
  | "Staff Entry"
  | "Employee Submission"
  | "Leave Approval";

export interface AttendanceLedgerRecord {
  id: string;
  referenceCode: string;
  assignmentId: string;
  workerName: string;
  workerEmail?: string;
  organizationId?: string;
  clientOrganization: string;
  periodLabel: string;
  workDate: string;
  status: AttendanceRecordStatus;
  source: AttendanceSource;
  note: string;
  reviewedBy: string;
  updatedAt: string;
}

export type LeaveType =
  | "Casual Leave"
  | "Sick Leave"
  | "Earned Leave"
  | "Unpaid Leave";

export type LeaveRequestStatus =
  | "Submitted"
  | "Under Review"
  | "Approved"
  | "Rejected"
  | "Cancelled";

export interface LeaveRequestRecord {
  id: string;
  referenceCode: string;
  assignmentId: string;
  requesterEmail: string;
  workerName: string;
  organizationId?: string;
  clientOrganization: string;
  leaveType: LeaveType;
  startDate: string;
  endDate: string;
  daysRequested: number;
  reasonSummary: string;
  status: LeaveRequestStatus;
  reviewedBy: string;
  reviewedAt: string;
  createdAt: string;
}

export interface AssignmentAttendanceSummary {
  assignmentId: string;
  periodLabel: string;
  payableDays: number;
  presentUnits: number;
  approvedPaidLeaveDays: number;
  unpaidLeaveDays: number;
  recordedEntries: number;
  effectivePayablePresentDays: number;
}

export type InvoiceStatus = "Draft" | "Issued" | "Paid" | "Overdue";
export type GstTaxRegime = "INTRA_STATE" | "INTER_STATE";

export interface InvoiceRecord {
  id: string;
  invoiceNumber: string;
  organizationId?: string;
  clientOrganization: string;
  serviceDescription: string;
  sacCode?: string;
  sellerState?: string;
  placeOfSupplyState?: string;
  buyerGstin?: string;
  gstRatePct?: number;
  cgstInr?: number;
  sgstInr?: number;
  igstInr?: number;
  taxRegime?: GstTaxRegime;
  subtotalInr: number;
  gstInr: number;
  totalInr: number;
  dueDate: string;
  paymentReference: string;
  status: InvoiceStatus;
  issuedAt: string;
}

export type SupportTicketCategory =
  | "Account & Verification"
  | "Application Support"
  | "Employer Billing"
  | "Technical Issue";

export type SupportTicketStatus = "Open" | "In Progress" | "Resolved";

export interface SupportTicketRecord {
  id: string;
  ticketCode: string;
  requesterName: string;
  requesterEmail: string;
  requesterRole: "Candidate" | "Employer" | "Partner" | "Staff";
  category: SupportTicketCategory;
  subject: string;
  message: string;
  staffReply: string;
  status: SupportTicketStatus;
  createdAt: string;
}

export type TrainingRegistrationStatus =
  | "Enquiry Logged"
  | "Seat Confirmed"
  | "Completed";

export interface TrainingRegistrationRecord {
  id: string;
  referenceCode: string;
  programmeId: string;
  programmeTitle: string;
  learnerName: string;
  learnerEmail: string;
  learnerPhone: string;
  city: string;
  status: TrainingRegistrationStatus;
  submittedAt: string;
}

export type PartnerStatus = "Pending Review" | "Approved" | "Paused";

export interface PartnerReferralRecord {
  id: string;
  referenceCode: string;
  partnerName: string;
  contactEmail: string;
  region: string;
  referredEntity: string;
  commissionModel: string;
  status: PartnerStatus;
  createdAt: string;
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  actorRole: string;
  action: string;
  targetRef: string;
  summary: string;
}

export type BlogArticleStatus = "draft" | "in_review" | "published" | "archived";

export type BlogArticleCategory =
  | "Hiring Governance"
  | "Candidate Readiness"
  | "Workforce & Payroll"
  | "Training & Skills";

export type BlogContentBlock =
  | { type: "heading"; text: string }
  | { type: "paragraph"; text: string }
  | { type: "list"; items: readonly string[] };

export interface BlogArticleRecord {
  id: string;
  slug: string;
  title: string;
  category: BlogArticleCategory;
  summary: string;
  authorName: string;
  authorRole: string;
  publishedAt: string;
  readTimeLabel: string;
  status: BlogArticleStatus;
  featured: boolean;
  blocks: readonly BlogContentBlock[];
  createdAt: string;
  updatedAt: string;
}

export type PortalSearchDomain =
  | "all"
  | "jobs"
  | "applications"
  | "interviews"
  | "requirements"
  | "assignments"
  | "payroll"
  | "invoices"
  | "attendance"
  | "leave"
  | "support"
  | "training"
  | "partners"
  | "blog"
  | "enquiries";

export interface SearchSessionScope {
  userId?: string;
  email: string;
  role: "candidate" | "employer" | "staff" | "admin";
  accountStatus: "active" | "pending_verification" | "pending_review" | "suspended";
  emailVerified?: boolean;
  organizationId?: string;
  organizationName: string;
  organizationMemberships?: readonly {
    organizationId: string;
    status: OrganizationMembershipState;
  }[];
}

export interface PortalSearchResult {
  id: string;
  domain: Exclude<PortalSearchDomain, "all">;
  referenceCode: string;
  title: string;
  subtitle: string;
  statusLabel: string;
  href: string;
}

export type NotificationCategory =
  | "SECURITY"
  | "RECRUITMENT"
  | "EMPLOYER"
  | "STAFFING"
  | "HR"
  | "PAYROLL_FINANCE"
  | "TRAINING"
  | "SUPPORT"
  | "SYSTEM";

export type NotificationPriority = "low" | "normal" | "high" | "urgent";

export interface InAppNotificationRecord {
  id: string;
  referenceCode: string;
  recipientEmail?: string;
  recipientRole?: "candidate" | "employer" | "staff" | "admin";
  recipientOrgId?: string;
  recipientOrg?: string;
  category: NotificationCategory;
  priority: NotificationPriority;
  title: string;
  message: string;
  targetHref: string;
  relatedRef: string;
  isRead: boolean;
  createdAt: string;
  readAt?: string;
}

export interface NotificationPreferenceRecord {
  email: string;
  securityAlerts: boolean;
  recruitmentUpdates: boolean;
  hrPayrollUpdates: boolean;
  billingNotices: boolean;
  trainingNotices: boolean;
  updatedAt: string;
}

export type OutboxDeliveryChannel = "in_app" | "email_adapter";
export type OutboxDeliveryStatus =
  | "DELIVERED_IN_APP"
  | "QUEUED_ADAPTER"
  | "SENT_RESEND"
  | "QUEUED_FALLBACK"
  | "FAILED_RETRY";

export type EmailDeliveryStatus =
  | "NOT_APPLICABLE"
  | "SENT_RESEND"
  | "QUEUED_FALLBACK"
  | "FAILED_RETRY";

export interface OutboxEventRecord {
  id: string;
  eventType: string;
  category: NotificationCategory;
  targetRef: string;
  recipientScope: string;
  channel: OutboxDeliveryChannel;
  deliveryStatus: OutboxDeliveryStatus;
  emailDeliveryStatus?: EmailDeliveryStatus;
  providerMessageId?: string;
  summary: string;
  createdAt: string;
}

export type DocumentBucket =
  | "ycs-candidate-cvs"
  | "ycs-compliance-contracts"
  | "ycs-generated-statements";

export type DocumentCategory =
  | "candidate_cv"
  | "compliance_contract"
  | "statement_archive";

export interface DocumentRecord {
  id: string;
  referenceCode: string;
  bucket: DocumentBucket;
  objectKey: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  category: DocumentCategory;
  ownerEmail: string;
  organizationId?: string;
  organizationName: string;
  relatedRef: string;
  sha256Checksum: string;
  storageMode: "supabase_signed" | "server_verified_vault";
  uploadedAt: string;
}

export type PaymentOrderStatus = "created" | "attempted" | "paid" | "failed";

export interface PaymentOrderRecord {
  id: string;
  invoiceId: string;
  invoiceNumber: string;
  organizationId?: string;
  clientOrganization: string;
  razorpayOrderId: string;
  razorpayPaymentId?: string;
  webhookEventId?: string;
  amountPaise: number;
  currency: "INR";
  receipt: string;
  signatureVerified: boolean;
  status: PaymentOrderStatus;
  mode: "live_api" | "sandbox_preview";
  createdAt: string;
  settledAt?: string;
}



