import type {
  ApplicationStage,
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
  JobApplicationRecord,
  JobPublicationStatus,
  OrganizationRecord,
  RequirementReviewStatus,
  WorkMode,
  YcsJob,
} from "../types";
import {
  getOrganizationStore,
  getJobStore,
  getEnquiryStore,
  getApplicationStore,
  getRequirementStore,
  getInterviewStore,
  VALID_EMAIL_RE,
  ALLOWED_ENQUIRY_CATEGORIES,
  ALLOWED_WORK_MODES,
  ALLOWED_EMPLOYMENT_TYPES,
  ALLOWED_EXPERIENCE_LEVELS,
  ALLOWED_COMPENSATION_PERIODS,
  ALLOWED_INTERVIEW_MODES,
  nextEntityId,
  nextReferenceCode,
  appendAuditLog,
  dispatchNotificationEvent,
} from "./state";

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
