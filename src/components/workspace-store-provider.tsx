"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import {
  INITIAL_APPLICATIONS,
  INITIAL_ASSIGNMENTS,
  INITIAL_AUDIT_LOGS,
  INITIAL_EMPLOYER_REQUIREMENTS,
  INITIAL_ENQUIRIES,
  INITIAL_INTERVIEWS,
  INITIAL_INVOICES,
  INITIAL_PARTNERS,
  INITIAL_PAYROLL_RUNS,
  INITIAL_SUPPORT_TICKETS,
  INITIAL_TRAINING_REGISTRATIONS,
  YCS_JOBS,
} from "@/modules/platform/data";
import type {
  ApplicationStage,
  AssignmentStatus,
  AuditLogEntry,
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
  isHydrated: boolean;
}

const WorkspaceStoreContext = createContext<WorkspaceStoreValue | null>(null);

const SAVED_JOBS_KEY = "ycs_saved_jobs_v2";
const PROFILE_KEY = "ycs_candidate_profile_v2";
const ENQUIRIES_KEY = "ycs_enquiries_v2";
const APPLICATIONS_KEY = "ycs_applications_v2";
const REQUIREMENTS_KEY = "ycs_requirements_v2";

const DEFAULT_PROFILE: CandidateProfileDraft = {
  fullName: "Arjun Mukherjee",
  email: "arjun.m@example.org",
  phone: "+91 98300 00412",
  city: "Kolkata, West Bengal",
  headline: "Senior TypeScript & Enterprise Web Engineer",
  experienceYears: "6 years",
  preferredWorkMode: "Hybrid",
  cvReady: true,
};

function mergeById<T extends { id: string }>(primary: T[], secondary: T[]): T[] {
  const seen = new Set(primary.map((item) => item.id));
  const merged = [...primary];
  for (const item of secondary) {
    if (!seen.has(item.id)) {
      seen.add(item.id);
      merged.push(item);
    }
  }
  return merged;
}

export function WorkspaceStoreProvider({ children }: { children: ReactNode }) {
  const [savedJobIds, setSavedJobIds] = useState<string[]>(["job-001", "job-003"]);
  const [candidateProfile, setCandidateProfile] =
    useState<CandidateProfileDraft>(DEFAULT_PROFILE);
  const [jobs, setJobs] = useState<YcsJob[]>([...YCS_JOBS]);
  const [enquiries, setEnquiries] = useState<EnquiryRecord[]>([...INITIAL_ENQUIRIES]);
  const [applications, setApplications] = useState<JobApplicationRecord[]>([
    ...INITIAL_APPLICATIONS,
  ]);
  const [requirements, setRequirements] = useState<EmployerRequirementRecord[]>([
    ...INITIAL_EMPLOYER_REQUIREMENTS,
  ]);
  const [interviews, setInterviews] = useState<InterviewRecord[]>([
    ...INITIAL_INTERVIEWS,
  ]);
  const [assignments, setAssignments] = useState<StaffingAssignmentRecord[]>([
    ...INITIAL_ASSIGNMENTS,
  ]);
  const [payrollRuns, setPayrollRuns] = useState<PayrollRecord[]>([
    ...INITIAL_PAYROLL_RUNS,
  ]);
  const [invoices, setInvoices] = useState<InvoiceRecord[]>([...INITIAL_INVOICES]);
  const [supportTickets, setSupportTickets] = useState<SupportTicketRecord[]>([
    ...INITIAL_SUPPORT_TICKETS,
  ]);
  const [trainingRegistrations, setTrainingRegistrations] = useState<
    TrainingRegistrationRecord[]
  >([...INITIAL_TRAINING_REGISTRATIONS]);
  const [partners, setPartners] = useState<PartnerReferralRecord[]>([
    ...INITIAL_PARTNERS,
  ]);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([
    ...INITIAL_AUDIT_LOGS,
  ]);
  const [isHydrated, setIsHydrated] = useState(false);

  const refreshAuditLogs = useCallback(async () => {
    try {
      const res = await fetch("/api/audit");
      if (res.ok) {
        const data = (await res.json()) as { auditLogs?: AuditLogEntry[] };
        if (Array.isArray(data.auditLogs)) {
          setAuditLogs(data.auditLogs);
        }
      }
    } catch {
      // Keep current audit logs offline
    }
  }, []);

  useEffect(() => {
    let active = true;

    const loadInitial = async () => {
      try {
        const storedSaved = window.localStorage.getItem(SAVED_JOBS_KEY);
        if (storedSaved) {
          const parsed = JSON.parse(storedSaved);
          if (Array.isArray(parsed)) setSavedJobIds(parsed);
        }
        const storedProfile = window.localStorage.getItem(PROFILE_KEY);
        if (storedProfile) {
          const parsed = JSON.parse(storedProfile);
          if (parsed && typeof parsed.fullName === "string") {
            setCandidateProfile(parsed);
          }
        }
      } catch {
        // Ignore invalid localStorage
      }

      try {
        const [
          jobsRes,
          enqRes,
          appRes,
          reqRes,
          intRes,
          wfRes,
          invRes,
          supRes,
          trnRes,
          prtRes,
          audRes,
        ] = await Promise.all([
          fetch("/api/jobs"),
          fetch("/api/enquiries"),
          fetch("/api/applications"),
          fetch("/api/employer-requirements"),
          fetch("/api/interviews"),
          fetch("/api/workforce"),
          fetch("/api/invoices"),
          fetch("/api/support"),
          fetch("/api/training-registrations"),
          fetch("/api/partners"),
          fetch("/api/audit"),
        ]);

        if (!active) return;

        if (jobsRes.ok) {
          const data = (await jobsRes.json()) as { jobs?: YcsJob[] };
          if (Array.isArray(data.jobs)) setJobs(data.jobs);
        }
        if (enqRes.ok) {
          const data = (await enqRes.json()) as { enquiries?: EnquiryRecord[] };
          if (Array.isArray(data.enquiries)) {
            const localRaw = window.localStorage.getItem(ENQUIRIES_KEY);
            const localList: EnquiryRecord[] = localRaw ? JSON.parse(localRaw) : [];
            setEnquiries(mergeById(data.enquiries, localList));
          }
        }
        if (appRes.ok) {
          const data = (await appRes.json()) as {
            applications?: JobApplicationRecord[];
          };
          if (Array.isArray(data.applications)) {
            const localRaw = window.localStorage.getItem(APPLICATIONS_KEY);
            const localList: JobApplicationRecord[] = localRaw
              ? JSON.parse(localRaw)
              : [];
            setApplications(mergeById(data.applications, localList));
          }
        }
        if (reqRes.ok) {
          const data = (await reqRes.json()) as {
            requirements?: EmployerRequirementRecord[];
          };
          if (Array.isArray(data.requirements)) {
            const localRaw = window.localStorage.getItem(REQUIREMENTS_KEY);
            const localList: EmployerRequirementRecord[] = localRaw
              ? JSON.parse(localRaw)
              : [];
            setRequirements(mergeById(data.requirements, localList));
          }
        }
        if (intRes.ok) {
          const data = (await intRes.json()) as { interviews?: InterviewRecord[] };
          if (Array.isArray(data.interviews)) setInterviews(data.interviews);
        }
        if (wfRes.ok) {
          const data = (await wfRes.json()) as {
            assignments?: StaffingAssignmentRecord[];
            payrollRuns?: PayrollRecord[];
          };
          if (Array.isArray(data.assignments)) setAssignments(data.assignments);
          if (Array.isArray(data.payrollRuns)) setPayrollRuns(data.payrollRuns);
        }
        if (invRes.ok) {
          const data = (await invRes.json()) as { invoices?: InvoiceRecord[] };
          if (Array.isArray(data.invoices)) setInvoices(data.invoices);
        }
        if (supRes.ok) {
          const data = (await supRes.json()) as { tickets?: SupportTicketRecord[] };
          if (Array.isArray(data.tickets)) setSupportTickets(data.tickets);
        }
        if (trnRes.ok) {
          const data = (await trnRes.json()) as {
            registrations?: TrainingRegistrationRecord[];
          };
          if (Array.isArray(data.registrations)) {
            setTrainingRegistrations(data.registrations);
          }
        }
        if (prtRes.ok) {
          const data = (await prtRes.json()) as { partners?: PartnerReferralRecord[] };
          if (Array.isArray(data.partners)) setPartners(data.partners);
        }
        if (audRes.ok) {
          const data = (await audRes.json()) as { auditLogs?: AuditLogEntry[] };
          if (Array.isArray(data.auditLogs)) setAuditLogs(data.auditLogs);
        }
      } catch {
        // Keep seeded state if offline
      } finally {
        if (active) setIsHydrated(true);
      }
    };

    void loadInitial();
    return () => {
      active = false;
    };
  }, []);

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

  const addEnquiryRecord = useCallback((record: EnquiryRecord) => {
    setEnquiries((prev) => {
      const next = [record, ...prev];
      try {
        window.localStorage.setItem(ENQUIRIES_KEY, JSON.stringify(next));
      } catch {
        // Ignore
      }
      return next;
    });
  }, []);

  const addApplicationRecord = useCallback((record: JobApplicationRecord) => {
    setApplications((prev) => {
      const next = [record, ...prev];
      try {
        window.localStorage.setItem(APPLICATIONS_KEY, JSON.stringify(next));
      } catch {
        // Ignore
      }
      return next;
    });
  }, []);

  const addRequirementRecord = useCallback((record: EmployerRequirementRecord) => {
    setRequirements((prev) => {
      const next = [record, ...prev];
      try {
        window.localStorage.setItem(REQUIREMENTS_KEY, JSON.stringify(next));
      } catch {
        // Ignore
      }
      return next;
    });
  }, []);

  const addTrainingRegistrationRecord = useCallback(
    (record: TrainingRegistrationRecord) => {
      setTrainingRegistrations((prev) => [record, ...prev]);
    },
    [],
  );

  const setApplicationStage = useCallback(
    async (id: string, stage: ApplicationStage) => {
      setApplications((prev) => {
        const next = prev.map((item) =>
          item.id === id ? { ...item, stage } : item,
        );
        try {
          window.localStorage.setItem(APPLICATIONS_KEY, JSON.stringify(next));
        } catch {
          // Ignore
        }
        return next;
      });

      await fetch("/api/applications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, stage }),
      }).catch(() => undefined);
      void refreshAuditLogs();
    },
    [refreshAuditLogs],
  );

  const setEnquiryStatus = useCallback(
    async (id: string, status: EnquiryStatus) => {
      setEnquiries((prev) => {
        const next = prev.map((item) =>
          item.id === id ? { ...item, status } : item,
        );
        try {
          window.localStorage.setItem(ENQUIRIES_KEY, JSON.stringify(next));
        } catch {
          // Ignore
        }
        return next;
      });

      await fetch("/api/enquiries", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status }),
      }).catch(() => undefined);
      void refreshAuditLogs();
    },
    [refreshAuditLogs],
  );

  const setRequirementStatus = useCallback(
    async (id: string, status: RequirementReviewStatus) => {
      setRequirements((prev) => {
        const next = prev.map((item) =>
          item.id === id ? { ...item, status } : item,
        );
        try {
          window.localStorage.setItem(REQUIREMENTS_KEY, JSON.stringify(next));
        } catch {
          // Ignore
        }
        return next;
      });

      await fetch("/api/employer-requirements", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status }),
      }).catch(() => undefined);
      void refreshAuditLogs();
    },
    [refreshAuditLogs],
  );

  const publishJob = useCallback(
    async (input: Record<string, unknown>): Promise<MutationResult<YcsJob>> => {
      try {
        const res = await fetch("/api/jobs", {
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
    [refreshAuditLogs],
  );

  const setJobStatus = useCallback(
    async (id: string, status: JobPublicationStatus) => {
      setJobs((prev) =>
        prev.map((item) => (item.id === id ? { ...item, status } : item)),
      );
      await fetch("/api/jobs", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status }),
      }).catch(() => undefined);
      void refreshAuditLogs();
    },
    [refreshAuditLogs],
  );

  const scheduleInterview = useCallback(
    async (
      input: Record<string, unknown>,
    ): Promise<MutationResult<InterviewRecord>> => {
      try {
        const res = await fetch("/api/interviews", {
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
    [refreshAuditLogs],
  );

  const updateInterviewStatus = useCallback(
    async (id: string, status: InterviewStatus, outcomeNotes?: string) => {
      setInterviews((prev) =>
        prev.map((item) =>
          item.id === id
            ? {
                ...item,
                status,
                outcomeNotes:
                  outcomeNotes !== undefined ? outcomeNotes : item.outcomeNotes,
              }
            : item,
        ),
      );
      await fetch("/api/interviews", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status, outcomeNotes }),
      }).catch(() => undefined);
      void refreshAuditLogs();
    },
    [refreshAuditLogs],
  );

  const createStaffingAssignment = useCallback(
    async (
      input: Record<string, unknown>,
    ): Promise<MutationResult<StaffingAssignmentRecord>> => {
      try {
        const res = await fetch("/api/workforce", {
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
    [refreshAuditLogs],
  );

  const setAssignmentStatus = useCallback(
    async (id: string, status: AssignmentStatus) => {
      setAssignments((prev) =>
        prev.map((item) => (item.id === id ? { ...item, status } : item)),
      );
      await fetch("/api/workforce", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind: "assignment", id, status }),
      }).catch(() => undefined);
      void refreshAuditLogs();
    },
    [refreshAuditLogs],
  );

  const createPayrollEntry = useCallback(
    async (
      input: Record<string, unknown>,
    ): Promise<MutationResult<PayrollRecord>> => {
      try {
        const res = await fetch("/api/workforce", {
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
    [refreshAuditLogs],
  );

  const setPayrollStatus = useCallback(
    async (id: string, status: PayrollStatus) => {
      setPayrollRuns((prev) =>
        prev.map((item) => (item.id === id ? { ...item, status } : item)),
      );
      await fetch("/api/workforce", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind: "payroll", id, status }),
      }).catch(() => undefined);
      void refreshAuditLogs();
    },
    [refreshAuditLogs],
  );

  const createClientInvoice = useCallback(
    async (
      input: Record<string, unknown>,
    ): Promise<MutationResult<InvoiceRecord>> => {
      try {
        const res = await fetch("/api/invoices", {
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
    [refreshAuditLogs],
  );

  const updateClientInvoice = useCallback(
    async (
      id: string,
      updates: { status?: InvoiceStatus; paymentReference?: string },
    ) => {
      setInvoices((prev) =>
        prev.map((item) =>
          item.id === id
            ? {
                ...item,
                status: updates.status ?? item.status,
                paymentReference:
                  updates.paymentReference !== undefined
                    ? updates.paymentReference
                    : item.paymentReference,
              }
            : item,
        ),
      );
      await fetch("/api/invoices", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, ...updates }),
      }).catch(() => undefined);
      void refreshAuditLogs();
    },
    [refreshAuditLogs],
  );

  const submitSupportTicket = useCallback(
    async (
      input: Record<string, unknown>,
    ): Promise<MutationResult<SupportTicketRecord>> => {
      try {
        const res = await fetch("/api/support", {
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
    [refreshAuditLogs],
  );

  const replySupportTicket = useCallback(
    async (
      id: string,
      updates: { status?: SupportTicketStatus; staffReply?: string },
    ) => {
      setSupportTickets((prev) =>
        prev.map((item) =>
          item.id === id
            ? {
                ...item,
                status: updates.status ?? item.status,
                staffReply:
                  updates.staffReply !== undefined
                    ? updates.staffReply
                    : item.staffReply,
              }
            : item,
        ),
      );
      await fetch("/api/support", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, ...updates }),
      }).catch(() => undefined);
      void refreshAuditLogs();
    },
    [refreshAuditLogs],
  );

  const registerForTraining = useCallback(
    async (
      input: Record<string, unknown>,
    ): Promise<MutationResult<TrainingRegistrationRecord>> => {
      try {
        const res = await fetch("/api/training-registrations", {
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
        setTrainingRegistrations((prev) => [data.registration!, ...prev]);
        void refreshAuditLogs();
        return { ok: true, record: data.registration };
      } catch {
        return { ok: false, error: "Network error submitting registration." };
      }
    },
    [refreshAuditLogs],
  );

  const setTrainingRegStatus = useCallback(
    async (id: string, status: TrainingRegistrationStatus) => {
      setTrainingRegistrations((prev) =>
        prev.map((item) => (item.id === id ? { ...item, status } : item)),
      );
      await fetch("/api/training-registrations", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status }),
      }).catch(() => undefined);
      void refreshAuditLogs();
    },
    [refreshAuditLogs],
  );

  const submitPartnerReferral = useCallback(
    async (
      input: Record<string, unknown>,
    ): Promise<MutationResult<PartnerReferralRecord>> => {
      try {
        const res = await fetch("/api/partners", {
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
    [refreshAuditLogs],
  );

  const setPartnerStatus = useCallback(
    async (id: string, status: PartnerStatus) => {
      setPartners((prev) =>
        prev.map((item) => (item.id === id ? { ...item, status } : item)),
      );
      await fetch("/api/partners", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status }),
      }).catch(() => undefined);
      void refreshAuditLogs();
    },
    [refreshAuditLogs],
  );

  return (
    <WorkspaceStoreContext.Provider
      value={{
        savedJobIds,
        toggleSavedJob,
        candidateProfile,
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
