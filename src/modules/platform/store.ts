import {
  INITIAL_APPLICATIONS,
  INITIAL_EMPLOYER_REQUIREMENTS,
  INITIAL_ENQUIRIES,
  YCS_JOBS,
} from "./data";
import type {
  ApplicationStage,
  EmployerRequirementRecord,
  EnquiryCategory,
  EnquiryRecord,
  EnquiryStatus,
  JobApplicationRecord,
  RequirementReviewStatus,
  WorkMode,
} from "./types";

const globalForYcsStore = globalThis as typeof globalThis & {
  __ycsEnquiries?: EnquiryRecord[];
  __ycsApplications?: JobApplicationRecord[];
  __ycsEmployerRequirements?: EmployerRequirementRecord[];
};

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

function nextReferenceCode(prefix: string): string {
  const randomSuffix = Math.floor(1000 + Math.random() * 9000);
  return `${prefix}-${new Date().getFullYear()}-${randomSuffix}`;
}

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
  return target;
}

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
  const job = YCS_JOBS.find((j) => j.id === jobId);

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
  return target;
}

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
  return target;
}
