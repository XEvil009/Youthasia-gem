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

export interface YcsJob {
  id: string;
  slug: string;
  title: string;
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
  employerDisplay: string;
  candidateName: string;
  candidateEmail: string;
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
