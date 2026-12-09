"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { INITIAL_BLOG_ARTICLES, YCS_JOBS } from "@/modules/platform/data";
import type {
  ApplicationStage,
  AssignmentStatus,
  AuditLogEntry,
  BlogArticleRecord,
  BlogArticleStatus,
  EmployerRequirementRecord,
  EnquiryRecord,
  EnquiryStatus,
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
  SupportTicketRecord,
  SupportTicketStatus,
  TrainingRegistrationRecord,
  TrainingRegistrationStatus,
  YcsJob,
} from "@/modules/platform/types";
import { useAuth } from "./auth-provider";

export interface CandidateProfileDraft {
  fullName: string;
  email: string;
  phone: string;
  city: string;
  headline: string;
  experienceYears: string;
  preferredWorkMode: string;
  cvReady: boolean;
}

export type MutationResult<T> =
  | { ok: true; record: T }
  | { ok: false; error: string };

interface WorkspaceStoreValue {
  savedJobIds: string[];
  toggleSavedJob: (jobId: string) => void;
  candidateProfile: CandidateProfileDraft;
  updateCandidateProfile: (next: CandidateProfileDraft) => void;
  jobs: YcsJob[];
  enquiries: EnquiryRecord[];
  applications: JobApplicationRecord[];
  requirements: EmployerRequirementRecord[];
  interviews: InterviewRecord[];
  assignments: StaffingAssignmentRecord[];
  payrollRuns: PayrollRecord[];
  invoices: InvoiceRecord[];
  supportTickets: SupportTicketRecord[];
  trainingRegistrations: TrainingRegistrationRecord[];
  partners: PartnerReferralRecord[];
  auditLogs: AuditLogEntry[];
  addEnquiryRecord: (record: EnquiryRecord) => void;
  addApplicationRecord: (record: JobApplicationRecord) => void;
  addRequirementRecord: (record: EmployerRequirementRecord) => void;
  addTrainingRegistrationRecord: (record: TrainingRegistrationRecord) => void;
  setApplicationStage: (id: string, stage: ApplicationStage) => Promise<void>;
  setEnquiryStatus: (id: string, status: EnquiryStatus) => Promise<void>;
  setRequirementStatus: (id: string, status: RequirementReviewStatus) => Promise<void>;
  publishJob: (input: Record<string, unknown>) => Promise<MutationResult<YcsJob>>;
  setJobStatus: (id: string, status: JobPublicationStatus) => Promise<void>;
  scheduleInterview: (input: Record<string, unknown>) => Promise<MutationResult<InterviewRecord>>;
  updateInterviewStatus: (
    id: string,
    status: InterviewStatus,
    outcomeNotes?: string,
  ) => Promise<void>;
  createStaffingAssignment: (
    input: Record<string, unknown>,
  ) => Promise<MutationResult<StaffingAssignmentRecord>>;
  setAssignmentStatus: (id: string, status: AssignmentStatus) => Promise<void>;
  createPayrollEntry: (
    input: Record<string, unknown>,
  ) => Promise<MutationResult<PayrollRecord>>;
  setPayrollStatus: (id: string, status: PayrollStatus) => Promise<void>;
  createClientInvoice: (
    input: Record<string, unknown>,
  ) => Promise<MutationResult<InvoiceRecord>>;
  updateClientInvoice: (
    id: string,
    updates: { status?: InvoiceStatus; paymentReference?: string },
  ) => Promise<void>;
  submitSupportTicket: (
    input: Record<string, unknown>,
  ) => Promise<MutationResult<SupportTicketRecord>>;
  replySupportTicket: (
    id: string,
    updates: { status?: SupportTicketStatus; staffReply?: string },
  ) => Promise<void>;
  registerForTraining: (
    input: Record<string, unknown>,
  ) => Promise<MutationResult<TrainingRegistrationRecord>>;
  setTrainingRegStatus: (
    id: string,
    status: TrainingRegistrationStatus,
  ) => Promise<void>;
  submitPartnerReferral: (
    input: Record<string, unknown>,
  ) => Promise<MutationResult<PartnerReferralRecord>>;
  setPartnerStatus: (id: string, status: PartnerStatus) => Promise<void>;
  blogArticles: BlogArticleRecord[];
  createBlogPost: (
    input: Record<string, unknown>,
  ) => Promise<MutationResult<BlogArticleRecord>>;
  setBlogStatus: (id: string, status: BlogArticleStatus) => Promise<void>;
  isHydrated: boolean;
}

const WorkspaceStoreContext = createContext<WorkspaceStoreValue | null>(null);

const SAVED_JOBS_KEY = "ycs_saved_jobs_v2";
const PROFILE_KEY = "ycs_candidate_profile_v2";

const DEFAULT_PROFILE: CandidateProfileDraft = {
  fullName: "",
  email: "",
  phone: "",
  city: "Kolkata, West Bengal",
  headline: "",
  experienceYears: "",
  preferredWorkMode: "Hybrid",
  cvReady: false,
};

export function WorkspaceStoreProvider({ children }: { children: ReactNode }) {
  const { user, token, authFetch } = useAuth();

  const [savedJobIds, setSavedJobIds] = useState<string[]>(["job-001", "job-003"]);
  const [candidateProfile, setCandidateProfile] =
    useState<CandidateProfileDraft>(DEFAULT_PROFILE);
  const [jobs, setJobs] = useState<YcsJob[]>(
    () => YCS_JOBS.filter((j) => j.status === "Published"),
  );
  // Private operational collections stay empty until verified session authentication succeeds
  const [enquiries, setEnquiries] = useState<EnquiryRecord[]>([]);
  const [applications, setApplications] = useState<JobApplicationRecord[]>([]);
  const [requirements, setRequirements] = useState<EmployerRequirementRecord[]>([]);
  const [interviews, setInterviews] = useState<InterviewRecord[]>([]);
  const [assignments, setAssignments] = useState<StaffingAssignmentRecord[]>([]);
  const [payrollRuns, setPayrollRuns] = useState<PayrollRecord[]>([]);
  const [invoices, setInvoices] = useState<InvoiceRecord[]>([]);
  const [supportTickets, setSupportTickets] = useState<SupportTicketRecord[]>([]);
  const [trainingRegistrations, setTrainingRegistrations] = useState<
    TrainingRegistrationRecord[]
  >([]);
  const [partners, setPartners] = useState<PartnerReferralRecord[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);
  const [blogArticles, setBlogArticles] = useState<BlogArticleRecord[]>(() =>
    INITIAL_BLOG_ARTICLES.filter((a) => a.status === "published"),
  );
  const [isHydrated, setIsHydrated] = useState(false);

  const refreshAuditLogs = useCallback(async () => {
    if (!user || (user.role !== "staff" && user.role !== "admin")) return;
    try {
      const res = await authFetch("/api/audit");
      if (res.ok) {
        const data = (await res.json()) as { auditLogs?: AuditLogEntry[] };
        if (Array.isArray(data.auditLogs)) {
          setAuditLogs(data.auditLogs);
        }
      }
    } catch {
      // Keep current audit logs offline
    }
  }, [authFetch, user]);

  // Derive authenticated user identity cleanly without cascading effect renders
  const effectiveCandidateProfile: CandidateProfileDraft = user
    ? {
        ...candidateProfile,
        fullName: candidateProfile.fullName || user.fullName,
        email: user.email,
      }
    : candidateProfile;

  useEffect(() => {
    let active = true;

    const loadBookmarksAndProfile = () => {
      try {
        const storedSaved = window.localStorage.getItem(SAVED_JOBS_KEY);
        if (storedSaved) {
          const parsed = JSON.parse(storedSaved);
          if (Array.isArray(parsed)) setSavedJobIds(parsed);
        }
        const storedProfile = window.localStorage.getItem(PROFILE_KEY);
        if (storedProfile) {
          const parsed = JSON.parse(storedProfile);
          if (parsed && typeof parsed.city === "string") {
            setCandidateProfile((prev) => ({ ...prev, ...parsed }));
          }
        }
      } catch {
        // Ignore invalid localStorage
      }
    };

    const loadWorkspaceData = async () => {
      loadBookmarksAndProfile();

      try {
        const [jobsRes, blogRes] = await Promise.all([
          authFetch("/api/jobs"),
          authFetch("/api/cms/blog"),
        ]);
        if (active && jobsRes.ok) {
          const data = (await jobsRes.json()) as { jobs?: YcsJob[] };
          if (Array.isArray(data.jobs)) setJobs(data.jobs);
        }
        if (active && blogRes.ok) {
          const data = (await blogRes.json()) as {
            articles?: BlogArticleRecord[];
          };
          if (Array.isArray(data.articles)) setBlogArticles(data.articles);
        }
      } catch {
        // Retain public jobs & published articles snapshot
      }

      if (!user) {
        if (active) {
          setEnquiries([]);
          setApplications([]);
          setRequirements([]);
          setInterviews([]);
          setAssignments([]);
          setPayrollRuns([]);
          setInvoices([]);
          setSupportTickets([]);
          setTrainingRegistrations([]);
          setPartners([]);
          setAuditLogs([]);
          setIsHydrated(true);
        }
        return;
      }

      try {
        const isStaffOrAdmin = user.role === "staff" || user.role === "admin";
        const isEmployer = user.role === "employer";
        const isCandidate = user.role === "candidate";

        const [
          appRes,
          intRes,
          supRes,
          enqRes,
          reqRes,
          wfRes,
          invRes,
          trnRes,
          prtRes,
          audRes,
        ] = await Promise.all([
          authFetch("/api/applications"),
          authFetch("/api/interviews"),
          authFetch("/api/support"),
          isStaffOrAdmin ? authFetch("/api/enquiries") : Promise.resolve(null),
          isStaffOrAdmin || isEmployer
            ? authFetch("/api/employer-requirements")
            : Promise.resolve(null),
          isStaffOrAdmin || isEmployer
            ? authFetch("/api/workforce")
            : Promise.resolve(null),
          isStaffOrAdmin || isEmployer
            ? authFetch("/api/invoices")
            : Promise.resolve(null),
          isStaffOrAdmin || isCandidate
            ? authFetch("/api/training-registrations")
            : Promise.resolve(null),
          isStaffOrAdmin ? authFetch("/api/partners") : Promise.resolve(null),
          isStaffOrAdmin ? authFetch("/api/audit") : Promise.resolve(null),
        ]);

        if (!active) return;

        if (appRes?.ok) {
          const data = (await appRes.json()) as { applications?: JobApplicationRecord[] };
          setApplications(Array.isArray(data.applications) ? data.applications : []);
        }
        if (intRes?.ok) {
          const data = (await intRes.json()) as { interviews?: InterviewRecord[] };
          setInterviews(Array.isArray(data.interviews) ? data.interviews : []);
        }
        if (supRes?.ok) {
          const data = (await supRes.json()) as { tickets?: SupportTicketRecord[] };
          setSupportTickets(Array.isArray(data.tickets) ? data.tickets : []);
        }
        if (enqRes?.ok) {
          const data = (await enqRes.json()) as { enquiries?: EnquiryRecord[] };
          setEnquiries(Array.isArray(data.enquiries) ? data.enquiries : []);
        }
        if (reqRes?.ok) {
          const data = (await reqRes.json()) as {
            requirements?: EmployerRequirementRecord[];
          };
          setRequirements(Array.isArray(data.requirements) ? data.requirements : []);
        }
        if (wfRes?.ok) {
          const data = (await wfRes.json()) as {
            assignments?: StaffingAssignmentRecord[];
            payrollRuns?: PayrollRecord[];
          };
          setAssignments(Array.isArray(data.assignments) ? data.assignments : []);
          setPayrollRuns(Array.isArray(data.payrollRuns) ? data.payrollRuns : []);
        }
        if (invRes?.ok) {
          const data = (await invRes.json()) as { invoices?: InvoiceRecord[] };
          setInvoices(Array.isArray(data.invoices) ? data.invoices : []);
        }
        if (trnRes?.ok) {
          const data = (await trnRes.json()) as {
            registrations?: TrainingRegistrationRecord[];
          };
          setTrainingRegistrations(
            Array.isArray(data.registrations) ? data.registrations : [],
          );
        }
        if (prtRes?.ok) {
          const data = (await prtRes.json()) as { partners?: PartnerReferralRecord[] };
          setPartners(Array.isArray(data.partners) ? data.partners : []);
        }
        if (audRes?.ok) {
          const data = (await audRes.json()) as { auditLogs?: AuditLogEntry[] };
          setAuditLogs(Array.isArray(data.auditLogs) ? data.auditLogs : []);
        }
      } catch {
        // Fail closed cleanly without populating mock records
      } finally {
        if (active) setIsHydrated(true);
      }
    };

    void loadWorkspaceData();
    return () => {
      active = false;
    };
  }, [authFetch, token, user]);

  const toggleSavedJob = useCallback((jobId: string) => {
    setSavedJobIds((prev) => {
      const next = prev.includes(jobId)
        ? prev.filter((id) => id !== jobId)
        : [jobId, ...prev];
      try {
        window.localStorage.setItem(SAVED_JOBS_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage write error
      }
      return next;
    });
  }, []);

  const updateCandidateProfile = useCallback((next: CandidateProfileDraft) => {
    setCandidateProfile(next);
    try {
      window.localStorage.setItem(PROFILE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage write error
    }
  }, []);

  const addEnquiryRecord = useCallback(
    (record: EnquiryRecord) => {
      if (user && (user.role === "staff" || user.role === "admin")) {
        setEnquiries((prev) => [record, ...prev]);
      }
    },
    [user],
  );

  const addApplicationRecord = useCallback(
    (record: JobApplicationRecord) => {
      if (user) {
        setApplications((prev) => [record, ...prev]);
      }
    },
    [user],
  );

  const addRequirementRecord = useCallback(
    (record: EmployerRequirementRecord) => {
      if (user && (user.role === "employer" || user.role === "staff" || user.role === "admin")) {
        setRequirements((prev) => [record, ...prev]);
      }
    },
    [user],
  );

  const addTrainingRegistrationRecord = useCallback(
    (record: TrainingRegistrationRecord) => {
      if (user) {
        setTrainingRegistrations((prev) => [record, ...prev]);
      }
    },
    [user],
  );

  const setApplicationStage = useCallback(
    async (id: string, stage: ApplicationStage) => {
      const res = await authFetch("/api/applications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, stage }),
      });
      if (!res.ok) return;
      const data = (await res.json()) as { application?: JobApplicationRecord };
      if (data.application) {
        setApplications((prev) =>
          prev.map((item) => (item.id === id ? data.application! : item)),
        );
      }
      void refreshAuditLogs();
    },
    [authFetch, refreshAuditLogs],
  );

  const setEnquiryStatus = useCallback(
    async (id: string, status: EnquiryStatus) => {
      const res = await authFetch("/api/enquiries", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status }),
      });
      if (!res.ok) return;
      const data = (await res.json()) as { enquiry?: EnquiryRecord };
      if (data.enquiry) {
        setEnquiries((prev) =>
          prev.map((item) => (item.id === id ? data.enquiry! : item)),
        );
      }
      void refreshAuditLogs();
    },
    [authFetch, refreshAuditLogs],
  );

  const setRequirementStatus = useCallback(
    async (id: string, status: RequirementReviewStatus) => {
      const res = await authFetch("/api/employer-requirements", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status }),
      });
      if (!res.ok) return;
      const data = (await res.json()) as { requirement?: EmployerRequirementRecord };
      if (data.requirement) {
        setRequirements((prev) =>
          prev.map((item) => (item.id === id ? data.requirement! : item)),
        );
      }
      void refreshAuditLogs();
    },
    [authFetch, refreshAuditLogs],
  );

  const publishJob = useCallback(
    async (input: Record<string, unknown>): Promise<MutationResult<YcsJob>> => {
      try {
        const res = await authFetch("/api/jobs", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(input),
        });
        const data = (await res.json()) as { job?: YcsJob; error?: string };
        if (!res.ok || !data.job) {
          return { ok: false, error: data.error ?? "Unable to create vacancy." };
        }
        setJobs((prev) => [data.job!, ...prev]);
        if (typeof input.sourceRequirementId === "string" && input.sourceRequirementId) {
          setRequirements((prev) =>
            prev.map((item) =>
              item.id === input.sourceRequirementId
                ? { ...item, status: "Approved" }
                : item,
            ),
          );
        }
        void refreshAuditLogs();
        return { ok: true, record: data.job };
      } catch {
        return { ok: false, error: "Network error while publishing vacancy." };
      }
    },
    [authFetch, refreshAuditLogs],
  );

  const setJobStatus = useCallback(
    async (id: string, status: JobPublicationStatus) => {
      const res = await authFetch("/api/jobs", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status }),
      });
      if (!res.ok) return;
      const data = (await res.json()) as { job?: YcsJob };
      if (data.job) {
        setJobs((prev) => prev.map((item) => (item.id === id ? data.job! : item)));
      }
      void refreshAuditLogs();
    },
    [authFetch, refreshAuditLogs],
  );

  const scheduleInterview = useCallback(
    async (
      input: Record<string, unknown>,
    ): Promise<MutationResult<InterviewRecord>> => {
      try {
        const res = await authFetch("/api/interviews", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(input),
        });
        const data = (await res.json()) as {
          interview?: InterviewRecord;
          error?: string;
        };
        if (!res.ok || !data.interview) {
          return { ok: false, error: data.error ?? "Unable to schedule interview." };
        }
        setInterviews((prev) => [data.interview!, ...prev]);
        setApplications((prev) =>
          prev.map((app) =>
            app.id === data.interview!.applicationId
              ? { ...app, stage: "Interview Scheduled" }
              : app,
          ),
        );
        void refreshAuditLogs();
        return { ok: true, record: data.interview };
      } catch {
        return { ok: false, error: "Network error while scheduling interview." };
      }
    },
    [authFetch, refreshAuditLogs],
  );

  const updateInterviewStatus = useCallback(
    async (id: string, status: InterviewStatus, outcomeNotes?: string) => {
      const res = await authFetch("/api/interviews", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status, outcomeNotes }),
      });
      if (!res.ok) return;
      const data = (await res.json()) as { interview?: InterviewRecord };
      if (data.interview) {
        setInterviews((prev) =>
          prev.map((item) => (item.id === id ? data.interview! : item)),
        );
      }
      void refreshAuditLogs();
    },
    [authFetch, refreshAuditLogs],
  );

  const createStaffingAssignment = useCallback(
    async (
      input: Record<string, unknown>,
    ): Promise<MutationResult<StaffingAssignmentRecord>> => {
      try {
        const res = await authFetch("/api/workforce", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...input, kind: "assignment" }),
        });
        const data = (await res.json()) as {
          assignment?: StaffingAssignmentRecord;
          error?: string;
        };
        if (!res.ok || !data.assignment) {
          return { ok: false, error: data.error ?? "Unable to create assignment." };
        }
        setAssignments((prev) => [data.assignment!, ...prev]);
        void refreshAuditLogs();
        return { ok: true, record: data.assignment };
      } catch {
        return { ok: false, error: "Network error creating assignment." };
      }
    },
    [authFetch, refreshAuditLogs],
  );

  const setAssignmentStatus = useCallback(
    async (id: string, status: AssignmentStatus) => {
      const res = await authFetch("/api/workforce", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind: "assignment", id, status }),
      });
      if (!res.ok) return;
      const data = (await res.json()) as { assignment?: StaffingAssignmentRecord };
      if (data.assignment) {
        setAssignments((prev) =>
          prev.map((item) => (item.id === id ? data.assignment! : item)),
        );
      }
      void refreshAuditLogs();
    },
    [authFetch, refreshAuditLogs],
  );

  const createPayrollEntry = useCallback(
    async (
      input: Record<string, unknown>,
    ): Promise<MutationResult<PayrollRecord>> => {
      try {
        const res = await authFetch("/api/workforce", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...input, kind: "payroll" }),
        });
        const data = (await res.json()) as {
          payrollRun?: PayrollRecord;
          error?: string;
        };
        if (!res.ok || !data.payrollRun) {
          return { ok: false, error: data.error ?? "Unable to prepare payroll entry." };
        }
        setPayrollRuns((prev) => [data.payrollRun!, ...prev]);
        void refreshAuditLogs();
        return { ok: true, record: data.payrollRun };
      } catch {
        return { ok: false, error: "Network error preparing payroll entry." };
      }
    },
    [authFetch, refreshAuditLogs],
  );

  const setPayrollStatus = useCallback(
    async (id: string, status: PayrollStatus) => {
      const res = await authFetch("/api/workforce", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind: "payroll", id, status }),
      });
      if (!res.ok) return;
      const data = (await res.json()) as { payrollRun?: PayrollRecord };
      if (data.payrollRun) {
        setPayrollRuns((prev) =>
          prev.map((item) => (item.id === id ? data.payrollRun! : item)),
        );
      }
      void refreshAuditLogs();
    },
    [authFetch, refreshAuditLogs],
  );

  const createClientInvoice = useCallback(
    async (
      input: Record<string, unknown>,
    ): Promise<MutationResult<InvoiceRecord>> => {
      try {
        const res = await authFetch("/api/invoices", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(input),
        });
        const data = (await res.json()) as {
          invoice?: InvoiceRecord;
          error?: string;
        };
        if (!res.ok || !data.invoice) {
          return { ok: false, error: data.error ?? "Unable to issue invoice." };
        }
        setInvoices((prev) => [data.invoice!, ...prev]);
        void refreshAuditLogs();
        return { ok: true, record: data.invoice };
      } catch {
        return { ok: false, error: "Network error issuing invoice." };
      }
    },
    [authFetch, refreshAuditLogs],
  );

  const updateClientInvoice = useCallback(
    async (
      id: string,
      updates: { status?: InvoiceStatus; paymentReference?: string },
    ) => {
      const res = await authFetch("/api/invoices", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, ...updates }),
      });
      if (!res.ok) return;
      const data = (await res.json()) as { invoice?: InvoiceRecord };
      if (data.invoice) {
        setInvoices((prev) =>
          prev.map((item) => (item.id === id ? data.invoice! : item)),
        );
      }
      void refreshAuditLogs();
    },
    [authFetch, refreshAuditLogs],
  );

  const submitSupportTicket = useCallback(
    async (
      input: Record<string, unknown>,
    ): Promise<MutationResult<SupportTicketRecord>> => {
      try {
        const res = await authFetch("/api/support", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(input),
        });
        const data = (await res.json()) as {
          ticket?: SupportTicketRecord;
          error?: string;
        };
        if (!res.ok || !data.ticket) {
          return { ok: false, error: data.error ?? "Unable to log support ticket." };
        }
        setSupportTickets((prev) => [data.ticket!, ...prev]);
        void refreshAuditLogs();
        return { ok: true, record: data.ticket };
      } catch {
        return { ok: false, error: "Network error logging support ticket." };
      }
    },
    [authFetch, refreshAuditLogs],
  );

  const replySupportTicket = useCallback(
    async (
      id: string,
      updates: { status?: SupportTicketStatus; staffReply?: string },
    ) => {
      const res = await authFetch("/api/support", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, ...updates }),
      });
      if (!res.ok) return;
      const data = (await res.json()) as { ticket?: SupportTicketRecord };
      if (data.ticket) {
        setSupportTickets((prev) =>
          prev.map((item) => (item.id === id ? data.ticket! : item)),
        );
      }
      void refreshAuditLogs();
    },
    [authFetch, refreshAuditLogs],
  );

  const registerForTraining = useCallback(
    async (
      input: Record<string, unknown>,
    ): Promise<MutationResult<TrainingRegistrationRecord>> => {
      try {
        const res = await authFetch("/api/training-registrations", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(input),
        });
        const data = (await res.json()) as {
          registration?: TrainingRegistrationRecord;
          error?: string;
        };
        if (!res.ok || !data.registration) {
          return {
            ok: false,
            error: data.error ?? "Unable to submit training registration.",
          };
        }
        if (user) {
          setTrainingRegistrations((prev) => [data.registration!, ...prev]);
        }
        void refreshAuditLogs();
        return { ok: true, record: data.registration };
      } catch {
        return { ok: false, error: "Network error submitting registration." };
      }
    },
    [authFetch, refreshAuditLogs, user],
  );

  const setTrainingRegStatus = useCallback(
    async (id: string, status: TrainingRegistrationStatus) => {
      const res = await authFetch("/api/training-registrations", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status }),
      });
      if (!res.ok) return;
      const data = (await res.json()) as {
        registration?: TrainingRegistrationRecord;
      };
      if (data.registration) {
        setTrainingRegistrations((prev) =>
          prev.map((item) => (item.id === id ? data.registration! : item)),
        );
      }
      void refreshAuditLogs();
    },
    [authFetch, refreshAuditLogs],
  );

  const submitPartnerReferral = useCallback(
    async (
      input: Record<string, unknown>,
    ): Promise<MutationResult<PartnerReferralRecord>> => {
      try {
        const res = await authFetch("/api/partners", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(input),
        });
        const data = (await res.json()) as {
          partner?: PartnerReferralRecord;
          error?: string;
        };
        if (!res.ok || !data.partner) {
          return { ok: false, error: data.error ?? "Unable to log partner referral." };
        }
        setPartners((prev) => [data.partner!, ...prev]);
        void refreshAuditLogs();
        return { ok: true, record: data.partner };
      } catch {
        return { ok: false, error: "Network error logging partner referral." };
      }
    },
    [authFetch, refreshAuditLogs],
  );

  const setPartnerStatus = useCallback(
    async (id: string, status: PartnerStatus) => {
      const res = await authFetch("/api/partners", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status }),
      });
      if (!res.ok) return;
      const data = (await res.json()) as { partner?: PartnerReferralRecord };
      if (data.partner) {
        setPartners((prev) =>
          prev.map((item) => (item.id === id ? data.partner! : item)),
        );
      }
      void refreshAuditLogs();
    },
    [authFetch, refreshAuditLogs],
  );

  const createBlogPost = useCallback(
    async (
      input: Record<string, unknown>,
    ): Promise<MutationResult<BlogArticleRecord>> => {
      try {
        const res = await authFetch("/api/cms/blog", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(input),
        });
        const data = (await res.json()) as {
          article?: BlogArticleRecord;
          error?: string;
        };
        if (!res.ok || !data.article) {
          return { ok: false, error: data.error ?? "Unable to save editorial article." };
        }
        setBlogArticles((prev) => [data.article!, ...prev]);
        void refreshAuditLogs();
        return { ok: true, record: data.article };
      } catch {
        return { ok: false, error: "Network error while saving article." };
      }
    },
    [authFetch, refreshAuditLogs],
  );

  const setBlogStatus = useCallback(
    async (id: string, status: BlogArticleStatus) => {
      const res = await authFetch("/api/cms/blog", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status }),
      });
      if (!res.ok) return;
      const data = (await res.json()) as { article?: BlogArticleRecord };
      if (data.article) {
        setBlogArticles((prev) =>
          prev.map((item) => (item.id === id ? data.article! : item)),
        );
      }
      void refreshAuditLogs();
    },
    [authFetch, refreshAuditLogs],
  );

  return (
    <WorkspaceStoreContext.Provider
      value={{
        savedJobIds,
        toggleSavedJob,
        candidateProfile: effectiveCandidateProfile,
        updateCandidateProfile,
        jobs,
        enquiries,
        applications,
        requirements,
        interviews,
        assignments,
        payrollRuns,
        invoices,
        supportTickets,
        trainingRegistrations,
        partners,
        auditLogs,
        addEnquiryRecord,
        addApplicationRecord,
        addRequirementRecord,
        addTrainingRegistrationRecord,
        setApplicationStage,
        setEnquiryStatus,
        setRequirementStatus,
        publishJob,
        setJobStatus,
        scheduleInterview,
        updateInterviewStatus,
        createStaffingAssignment,
        setAssignmentStatus,
        createPayrollEntry,
        setPayrollStatus,
        createClientInvoice,
        updateClientInvoice,
        submitSupportTicket,
        replySupportTicket,
        registerForTraining,
        setTrainingRegStatus,
        submitPartnerReferral,
        setPartnerStatus,
        blogArticles,
        createBlogPost,
        setBlogStatus,
        isHydrated,
      }}
    >
      {children}
    </WorkspaceStoreContext.Provider>
  );
}

export function useWorkspaceStore() {
  const ctx = useContext(WorkspaceStoreContext);
  if (!ctx) {
    throw new Error("useWorkspaceStore must be used inside WorkspaceStoreProvider");
  }
  return ctx;
}
