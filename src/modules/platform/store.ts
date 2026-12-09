import {
  INITIAL_APPLICATIONS,
  INITIAL_ASSIGNMENTS,
  INITIAL_AUDIT_LOGS,
  INITIAL_BLOG_ARTICLES,
  INITIAL_EMPLOYER_REQUIREMENTS,
  INITIAL_ENQUIRIES,
  INITIAL_INTERVIEWS,
  INITIAL_INVOICES,
  INITIAL_PARTNERS,
  INITIAL_PAYROLL_RUNS,
  INITIAL_SUPPORT_TICKETS,
  INITIAL_TRAINING_REGISTRATIONS,
  YCS_JOBS,
  YCS_TRAINING_PROGRAMMES,
} from "./data";
import type {
  ApplicationStage,
  AssignmentStatus,
  AuditLogEntry,
  BlogArticleCategory,
  BlogArticleRecord,
  BlogArticleStatus,
  BlogContentBlock,
  CompensationPeriod,
  EmployerRequirementRecord,
  EmploymentType,
  EnquiryCategory,
  EnquiryRecord,
  EnquiryStatus,
  ExperienceLevel,
  InterviewMode,
  InterviewRecord,
  InterviewStatus,
  InvoiceRecord,
  InvoiceStatus,
  JobApplicationRecord,
  JobPublicationStatus,
  PartnerReferralRecord,
  PartnerStatus,
  PayrollRecord,
  PayrollStatus,
  RequirementReviewStatus,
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
  __ycsJobs?: YcsJob[];
  __ycsEnquiries?: EnquiryRecord[];
  __ycsApplications?: JobApplicationRecord[];
  __ycsEmployerRequirements?: EmployerRequirementRecord[];
  __ycsInterviews?: InterviewRecord[];
  __ycsAssignments?: StaffingAssignmentRecord[];
  __ycsPayrollRuns?: PayrollRecord[];
  __ycsInvoices?: InvoiceRecord[];
  __ycsSupportTickets?: SupportTicketRecord[];
  __ycsTrainingRegistrations?: TrainingRegistrationRecord[];
  __ycsPartners?: PartnerReferralRecord[];
  __ycsAuditLogs?: AuditLogEntry[];
  __ycsBlogArticles?: BlogArticleRecord[];
};

function getJobStore(): YcsJob[] {
  if (!globalForYcsStore.__ycsJobs) {
    globalForYcsStore.__ycsJobs = [...YCS_JOBS];
  }
  return globalForYcsStore.__ycsJobs;
}

function getEnquiryStore(): EnquiryRecord[] {
  if (!globalForYcsStore.__ycsEnquiries) {
    globalForYcsStore.__ycsEnquiries = [...INITIAL_ENQUIRIES];
  }
  return globalForYcsStore.__ycsEnquiries;
}

function getApplicationStore(): JobApplicationRecord[] {
  if (!globalForYcsStore.__ycsApplications) {
    globalForYcsStore.__ycsApplications = [...INITIAL_APPLICATIONS];
  }
  return globalForYcsStore.__ycsApplications;
}

function getRequirementStore(): EmployerRequirementRecord[] {
  if (!globalForYcsStore.__ycsEmployerRequirements) {
    globalForYcsStore.__ycsEmployerRequirements = [...INITIAL_EMPLOYER_REQUIREMENTS];
  }
  return globalForYcsStore.__ycsEmployerRequirements;
}

function getInterviewStore(): InterviewRecord[] {
  if (!globalForYcsStore.__ycsInterviews) {
    globalForYcsStore.__ycsInterviews = [...INITIAL_INTERVIEWS];
  }
  return globalForYcsStore.__ycsInterviews;
}

function getAssignmentStore(): StaffingAssignmentRecord[] {
  if (!globalForYcsStore.__ycsAssignments) {
    globalForYcsStore.__ycsAssignments = [...INITIAL_ASSIGNMENTS];
  }
  return globalForYcsStore.__ycsAssignments;
}

function getPayrollStore(): PayrollRecord[] {
  if (!globalForYcsStore.__ycsPayrollRuns) {
    globalForYcsStore.__ycsPayrollRuns = [...INITIAL_PAYROLL_RUNS];
  }
  return globalForYcsStore.__ycsPayrollRuns;
}

function getInvoiceStore(): InvoiceRecord[] {
  if (!globalForYcsStore.__ycsInvoices) {
    globalForYcsStore.__ycsInvoices = [...INITIAL_INVOICES];
  }
  return globalForYcsStore.__ycsInvoices;
}

function getSupportStore(): SupportTicketRecord[] {
  if (!globalForYcsStore.__ycsSupportTickets) {
    globalForYcsStore.__ycsSupportTickets = [...INITIAL_SUPPORT_TICKETS];
  }
  return globalForYcsStore.__ycsSupportTickets;
}

function getTrainingRegStore(): TrainingRegistrationRecord[] {
  if (!globalForYcsStore.__ycsTrainingRegistrations) {
    globalForYcsStore.__ycsTrainingRegistrations = [...INITIAL_TRAINING_REGISTRATIONS];
  }
  return globalForYcsStore.__ycsTrainingRegistrations;
}

function getPartnerStore(): PartnerReferralRecord[] {
  if (!globalForYcsStore.__ycsPartners) {
    globalForYcsStore.__ycsPartners = [...INITIAL_PARTNERS];
  }
  return globalForYcsStore.__ycsPartners;
}

function getAuditStore(): AuditLogEntry[] {
  if (!globalForYcsStore.__ycsAuditLogs) {
    globalForYcsStore.__ycsAuditLogs = [...INITIAL_AUDIT_LOGS];
  }
  return globalForYcsStore.__ycsAuditLogs;
}

function getBlogStore(): BlogArticleRecord[] {
  if (!globalForYcsStore.__ycsBlogArticles) {
    globalForYcsStore.__ycsBlogArticles = INITIAL_BLOG_ARTICLES.map((item) => ({
      ...item,
      blocks: item.blocks.map((block) =>
        block.type === "list" ? { ...block, items: [...block.items] } : { ...block },
      ),
    }));
  }
  return globalForYcsStore.__ycsBlogArticles;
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

function nextReferenceCode(prefix: string): string {
  const randomSuffix = Math.floor(1000 + Math.random() * 9000);
  return `${prefix}-${new Date().getFullYear()}-${randomSuffix}`;
}

function appendAuditLog(
  actorRole: string,
  action: string,
  targetRef: string,
  summary: string,
): AuditLogEntry {
  const entry: AuditLogEntry = {
    id: `aud-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    timestamp: new Date().toISOString(),
    actorRole,
    action,
    targetRef,
    summary,
  };
  getAuditStore().unshift(entry);
  return entry;
}

function slugifyTitle(title: string, city: string): string {
  const base = `${title}-${city}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64);
  const store = getJobStore();
  let candidate = base || `vacancy-${Date.now()}`;
  let counter = 2;
  while (store.some((j) => j.slug === candidate)) {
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
}): { ok: true; record: YcsJob } | { ok: false; error: string } {
  const title = typeof input.title === "string" ? input.title.trim() : "";
  const employerDisplay =
    typeof input.employerDisplay === "string" ? input.employerDisplay.trim() : "";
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
  const slug = slugifyTitle(title, city);
  const id = `job-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

  const record: YcsJob = {
    id,
    slug,
    title,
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

  getJobStore().unshift(record);

  if (typeof input.sourceRequirementId === "string" && input.sourceRequirementId) {
    const reqTarget = getRequirementStore().find(
      (item) => item.id === input.sourceRequirementId,
    );
    if (reqTarget) {
      reqTarget.status = "Approved";
    }
  }

  appendAuditLog(
    "Staff Coordinator",
    "JOB_CREATED",
    record.id,
    `${record.status} vacancy "${record.title}" (${record.employerDisplay}, ${record.city}).`,
  );

  return { ok: true, record };
}

export function updateJobStatus(
  id: string,
  status: JobPublicationStatus,
): YcsJob | null {
  const target = getJobStore().find((item) => item.id === id);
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
    id: `enq-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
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

  getEnquiryStore().unshift(record);
  appendAuditLog(
    "Public Portal",
    "ENQUIRY_LOGGED",
    record.referenceCode,
    `Logged ${record.category} from ${record.name}.`,
  );
  return { ok: true, record };
}

export function updateEnquiryStatus(
  id: string,
  status: EnquiryStatus,
): EnquiryRecord | null {
  const store = getEnquiryStore();
  const target = store.find((item) => item.id === id);
  if (!target) return null;
  target.status = status;
  appendAuditLog(
    "Staff Coordinator",
    "ENQUIRY_STATUS_UPDATED",
    target.referenceCode,
    `Marked enquiry ${target.referenceCode} as ${status}.`,
  );
  return target;
}

/* ==================== APPLICATIONS ==================== */

export function listApplications(): JobApplicationRecord[] {
  return [...getApplicationStore()];
}

export function createJobApplication(input: {
  jobId?: unknown;
  candidateName?: unknown;
  candidateEmail?: unknown;
  candidatePhone?: unknown;
  currentLocation?: unknown;
  experienceYears?: unknown;
  noticePeriod?: unknown;
  cvSummary?: unknown;
  consentAccepted?: unknown;
}): { ok: true; record: JobApplicationRecord } | { ok: false; error: string } {
  const jobId = typeof input.jobId === "string" ? input.jobId.trim() : "";
  const job = getJobStore().find((j) => j.id === jobId);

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

  const store = getApplicationStore();
  const duplicate = store.find(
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

  const record: JobApplicationRecord = {
    id: `app-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    referenceCode: nextReferenceCode("YCS-APP"),
    jobId: job.id,
    jobSlug: job.slug,
    jobTitle: job.title,
    employerDisplay: job.employerDisplay,
    candidateName,
    candidateEmail,
    candidatePhone,
    currentLocation,
    experienceYears: experienceYears || "Not specified",
    noticePeriod: noticePeriod || "Negotiable",
    cvSummary,
    consentAccepted: true,
    stage: "Submitted",
    submittedAt: new Date().toISOString(),
  };

  store.unshift(record);
  appendAuditLog(
    "Candidate",
    "APPLICATION_SUBMITTED",
    record.referenceCode,
    `${record.candidateName} applied for "${record.jobTitle}".`,
  );
  return { ok: true, record };
}

export function updateApplicationStage(
  id: string,
  stage: ApplicationStage,
): JobApplicationRecord | null {
  const store = getApplicationStore();
  const target = store.find((item) => item.id === id);
  if (!target) return null;
  target.stage = stage;
  appendAuditLog(
    "Staff Coordinator",
    "APPLICATION_STAGE_UPDATED",
    target.referenceCode,
    `Updated ${target.candidateName}'s application stage to ${stage}.`,
  );
  return target;
}

/* ==================== EMPLOYER REQUIREMENTS ==================== */

export function listEmployerRequirements(): EmployerRequirementRecord[] {
  return [...getRequirementStore()];
}

export function createEmployerRequirement(input: {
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
}): { ok: true; record: EmployerRequirementRecord } | { ok: false; error: string } {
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
    id: `req-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    referenceCode: nextReferenceCode("YCS-REQ"),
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

  getRequirementStore().unshift(record);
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
): EmployerRequirementRecord | null {
  const store = getRequirementStore();
  const target = store.find((item) => item.id === id);
  if (!target) return null;
  target.status = status;
  appendAuditLog(
    "Staff Coordinator",
    "REQUIREMENT_STATUS_UPDATED",
    target.referenceCode,
    `Updated ${target.organizationName} mandate (${target.referenceCode}) to ${status}.`,
  );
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
}): { ok: true; record: InterviewRecord } | { ok: false; error: string } {
  const applicationId =
    typeof input.applicationId === "string" ? input.applicationId.trim() : "";
  const application = getApplicationStore().find((a) => a.id === applicationId);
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
    id: `int-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    referenceCode: nextReferenceCode("YCS-INT"),
    applicationId: application.id,
    candidateName: application.candidateName,
    jobTitle: application.jobTitle,
    employerDisplay: application.employerDisplay,
    scheduledAt,
    mode,
    locationOrLink,
    interviewer,
    status: "Scheduled",
    outcomeNotes: outcomeNotes || "Initial interview round scheduled.",
  };

  getInterviewStore().unshift(record);
  application.stage = "Interview Scheduled";
  appendAuditLog(
    "Staff Coordinator",
    "INTERVIEW_SCHEDULED",
    record.referenceCode,
    `Scheduled ${record.mode} for ${record.candidateName} (${application.referenceCode}).`,
  );

  return { ok: true, record };
}

export function updateInterview(
  id: string,
  updates: { status?: InterviewStatus; outcomeNotes?: string },
): InterviewRecord | null {
  const target = getInterviewStore().find((item) => item.id === id);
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
  clientOrganization?: unknown;
  roleTitle?: unknown;
  worksiteCity?: unknown;
  employerOfRecordNote?: unknown;
  startDate?: unknown;
  monthlyGrossInr?: unknown;
}): { ok: true; record: StaffingAssignmentRecord } | { ok: false; error: string } {
  const workerName = typeof input.workerName === "string" ? input.workerName.trim() : "";
  const clientOrganization =
    typeof input.clientOrganization === "string" ? input.clientOrganization.trim() : "";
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
    id: `asg-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    referenceCode: nextReferenceCode("YCS-ASG"),
    workerName,
    clientOrganization,
    roleTitle,
    worksiteCity,
    employerOfRecordNote,
    startDate,
    monthlyGrossInr: Math.round(monthlyGrossInr),
    status: "Onboarding",
  };

  getAssignmentStore().unshift(record);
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
): StaffingAssignmentRecord | null {
  const target = getAssignmentStore().find((item) => item.id === id);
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
}): { ok: true; record: PayrollRecord } | { ok: false; error: string } {
  const assignmentId =
    typeof input.assignmentId === "string" ? input.assignmentId.trim() : "";
  const assignment = getAssignmentStore().find((a) => a.id === assignmentId);
  if (!assignment) {
    return { ok: false, error: "Select a valid staffing assignment." };
  }

  const periodLabel =
    typeof input.periodLabel === "string" && input.periodLabel.trim()
      ? input.periodLabel.trim()
      : "December 2026";
  const payableDays = Number(input.payableDays);
  const presentDays = Number(input.presentDays);
  const deductionsInr = Number(input.deductionsInr ?? 0);

  if (!Number.isInteger(payableDays) || payableDays < 1 || payableDays > 31) {
    return { ok: false, error: "Payable days must be between 1 and 31." };
  }
  if (!Number.isInteger(presentDays) || presentDays < 0 || presentDays > payableDays) {
    return { ok: false, error: "Present days cannot exceed payable days." };
  }
  if (!Number.isFinite(deductionsInr) || deductionsInr < 0) {
    return { ok: false, error: "Deductions must be zero or positive." };
  }

  const proratedGross = Math.round((assignment.monthlyGrossInr * presentDays) / payableDays);
  const cleanDeductions = Math.round(deductionsInr);
  const netPayableInr = Math.max(0, proratedGross - cleanDeductions);

  const record: PayrollRecord = {
    id: `pay-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    referenceCode: nextReferenceCode("YCS-PAY"),
    assignmentId: assignment.id,
    workerName: assignment.workerName,
    clientOrganization: assignment.clientOrganization,
    periodLabel,
    payableDays,
    presentDays,
    grossInr: proratedGross,
    deductionsInr: cleanDeductions,
    netPayableInr,
    status: "Draft",
  };

  getPayrollStore().unshift(record);
  appendAuditLog(
    "Payroll Operations",
    "PAYROLL_PREPARED",
    record.referenceCode,
    `Prepared ${record.periodLabel} INR payroll for ${record.workerName} (Net INR ${record.netPayableInr}).`,
  );

  return { ok: true, record };
}

export function updatePayrollStatus(
  id: string,
  status: PayrollStatus,
): PayrollRecord | null {
  const target = getPayrollStore().find((item) => item.id === id);
  if (!target) return null;
  target.status = status;
  appendAuditLog(
    "Payroll Operations",
    "PAYROLL_STATUS_UPDATED",
    target.referenceCode,
    `Marked payroll record ${target.referenceCode} as ${status}.`,
  );
  return target;
}

/* ==================== INVOICES & BILLING ==================== */

export function listInvoices(): InvoiceRecord[] {
  return [...getInvoiceStore()];
}

export function createInvoice(input: {
  clientOrganization?: unknown;
  serviceDescription?: unknown;
  subtotalInr?: unknown;
  dueDate?: unknown;
}): { ok: true; record: InvoiceRecord } | { ok: false; error: string } {
  const clientOrganization =
    typeof input.clientOrganization === "string" ? input.clientOrganization.trim() : "";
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

  const cleanSubtotal = Math.round(subtotalInr);
  const gstInr = Math.round(cleanSubtotal * 0.18);
  const totalInr = cleanSubtotal + gstInr;
  const seq = String(getInvoiceStore().length + 20).padStart(3, "0");

  const record: InvoiceRecord = {
    id: `inv-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    invoiceNumber: `YCS/2026-27/${seq}`,
    clientOrganization,
    serviceDescription,
    subtotalInr: cleanSubtotal,
    gstInr,
    totalInr,
    dueDate,
    paymentReference: "",
    status: "Issued",
    issuedAt: new Date().toISOString().slice(0, 10),
  };

  getInvoiceStore().unshift(record);
  appendAuditLog(
    "Admin Governance",
    "INVOICE_ISSUED",
    record.invoiceNumber,
    `Issued GST invoice INR ${record.totalInr} to ${record.clientOrganization}.`,
  );

  return { ok: true, record };
}

export function updateInvoice(
  id: string,
  updates: { status?: InvoiceStatus; paymentReference?: string },
): InvoiceRecord | null {
  const target = getInvoiceStore().find((item) => item.id === id);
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
    id: `sup-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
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

  getSupportStore().unshift(record);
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
): SupportTicketRecord | null {
  const target = getSupportStore().find((item) => item.id === id);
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
    id: `treg-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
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

  getTrainingRegStore().unshift(record);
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
): TrainingRegistrationRecord | null {
  const target = getTrainingRegStore().find((item) => item.id === id);
  if (!target) return null;
  target.status = status;
  appendAuditLog(
    "Staff Coordinator",
    "TRAINING_STATUS_UPDATED",
    target.referenceCode,
    `Updated training registration ${target.referenceCode} to ${status}.`,
  );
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
    id: `prt-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    referenceCode: nextReferenceCode("YCS-PRT"),
    partnerName,
    contactEmail,
    region,
    referredEntity,
    commissionModel,
    status: "Pending Review",
    createdAt: new Date().toISOString(),
  };

  getPartnerStore().unshift(record);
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
): PartnerReferralRecord | null {
  const target = getPartnerStore().find((item) => item.id === id);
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

function slugifyBlogTitle(title: string): string {
  const base = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 72);
  const store = getBlogStore();
  let candidate = base || `insight-${Date.now()}`;
  let counter = 2;
  while (store.some((item) => item.slug === candidate)) {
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
    id: `blog-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    slug: slugifyBlogTitle(title),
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

  getBlogStore().unshift(record);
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
): BlogArticleRecord | null {
  if (!ALLOWED_BLOG_STATUSES.includes(status)) return null;
  const target = getBlogStore().find((article) => article.id === id);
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

