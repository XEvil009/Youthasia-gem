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
  AssignmentAttendanceSummary,
  AssignmentStatus,
  AttendanceLedgerRecord,
  AttendanceRecordStatus,
  AuditLogEntry,
  BlogArticleRecord,
  BlogArticleStatus,
  DocumentCategory,
  DocumentRecord,
  EmployerRequirementRecord,
  EnquiryRecord,
  EnquiryStatus,
  InAppNotificationRecord,
  InterviewRecord,
  InterviewStatus,
  InvoiceRecord,
  InvoiceStatus,
  JobApplicationRecord,
  JobPublicationStatus,
  LeaveRequestRecord,
  LeaveRequestStatus,
  NotificationPreferenceRecord,
  OrganizationRecord,
  OutboxEventRecord,
  PartnerReferralRecord,
  PartnerStatus,
  PaymentOrderRecord,
  PayrollRecord,
  PayrollStatus,
  PortalSearchDomain,
  PortalSearchResult,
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
  organizations: OrganizationRecord[];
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
  attendanceRecords: AttendanceLedgerRecord[];
  leaveRequests: LeaveRequestRecord[];
  attendanceSummaries: AssignmentAttendanceSummary[];
  workerAssignments: StaffingAssignmentRecord[];
  workerPayrollRuns: PayrollRecord[];
  notifications: InAppNotificationRecord[];
  unreadNotificationCount: number;
  notificationPreferences: NotificationPreferenceRecord | null;
  outboxEvents: OutboxEventRecord[];
  refreshNotifications: () => Promise<void>;
  markNotificationAsRead: (notificationId: string) => Promise<void>;
  markAllNotificationsAsRead: () => Promise<void>;
  saveNotificationPreferences: (patch: {
    recruitmentUpdates?: boolean;
    hrPayrollUpdates?: boolean;
    billingNotices?: boolean;
    trainingNotices?: boolean;
  }) => Promise<NotificationPreferenceRecord | null>;
  refreshAttendance: (periodLabel?: string, payableDays?: number) => Promise<void>;
  logAttendanceEntry: (
    input: Record<string, unknown>,
  ) => Promise<MutationResult<AttendanceLedgerRecord>>;
  setAttendanceStatus: (id: string, status: AttendanceRecordStatus) => Promise<void>;
  submitLeaveRequest: (
    input: Record<string, unknown>,
  ) => Promise<MutationResult<LeaveRequestRecord>>;
  setLeaveStatus: (id: string, status: LeaveRequestStatus) => Promise<void>;
  documents: DocumentRecord[];
  paymentOrders: PaymentOrderRecord[];
  uploadDocument: (input: {
    file: File;
    category: DocumentCategory;
    relatedRef?: string;
  }) => Promise<MutationResult<DocumentRecord>>;
  getSignedDocumentUrl: (
    documentId: string,
  ) => Promise<
    { ok: true; signedUrl: string; expiresInSeconds: number } | { ok: false; error: string }
  >;
  removeDocument: (documentId: string) => Promise<boolean>;
  initiateInvoicePayment: (invoiceId: string) => Promise<
    | { ok: true; paymentOrder: PaymentOrderRecord; checkoutKeyId: string | null }
    | { ok: false; error: string }
  >;
  refreshInvoicesAndPayments: () => Promise<void>;
  searchWorkspace: (
    query: string,
    domain?: PortalSearchDomain,
  ) => Promise<PortalSearchResult[]>;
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
  const [organizations, setOrganizations] = useState<OrganizationRecord[]>([]);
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
  const [attendanceRecords, setAttendanceRecords] = useState<AttendanceLedgerRecord[]>([]);
  const [leaveRequests, setLeaveRequests] = useState<LeaveRequestRecord[]>([]);
  const [attendanceSummaries, setAttendanceSummaries] = useState<
    AssignmentAttendanceSummary[]
  >([]);
  const [workerAssignments, setWorkerAssignments] = useState<StaffingAssignmentRecord[]>([]);
  const [workerPayrollRuns, setWorkerPayrollRuns] = useState<PayrollRecord[]>([]);
  const [notifications, setNotifications] = useState<InAppNotificationRecord[]>([]);
  const [unreadNotificationCount, setUnreadNotificationCount] = useState(0);
  const [notificationPreferences, setNotificationPreferences] =
    useState<NotificationPreferenceRecord | null>(null);
  const [outboxEvents, setOutboxEvents] = useState<OutboxEventRecord[]>([]);
  const [documents, setDocuments] = useState<DocumentRecord[]>([]);
  const [paymentOrders, setPaymentOrders] = useState<PaymentOrderRecord[]>([]);
  const [isHydrated, setIsHydrated] = useState(false);

  const refreshAuditLogs = useCallback(async () => {
    if (
      !user ||
      !user.emailVerified ||
      user.accountStatus !== "active" ||
      (user.role !== "staff" && user.role !== "admin")
    ) {
      return;
    }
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

  const refreshNotifications = useCallback(async () => {
    if (!user || !user.emailVerified || user.accountStatus === "suspended") return;
    try {
      const res = await authFetch("/api/notifications");
      if (!res.ok) return;
      const data = (await res.json()) as {
        notifications?: InAppNotificationRecord[];
        unreadCount?: number;
        preferences?: NotificationPreferenceRecord;
        outboxEvents?: OutboxEventRecord[];
      };
      if (Array.isArray(data.notifications)) {
        setNotifications(data.notifications);
        setUnreadNotificationCount(
          typeof data.unreadCount === "number"
            ? data.unreadCount
            : data.notifications.filter((item) => !item.isRead).length,
        );
      }
      if (data.preferences) {
        setNotificationPreferences(data.preferences);
      }
      if (Array.isArray(data.outboxEvents)) {
        setOutboxEvents(data.outboxEvents);
      }
    } catch {
      // Retain existing notifications snapshot on transient error
    }
  }, [authFetch, user]);

  const refreshAttendance = useCallback(
    async (periodLabel = "December 2026", payableDays = 26) => {
      if (!user || !user.emailVerified || user.accountStatus === "suspended") return;
      try {
        const params = new URLSearchParams({
          periodLabel,
          payableDays: String(payableDays),
        });
        const res = await authFetch(`/api/attendance?${params.toString()}`);
        if (!res.ok) return;
        const data = (await res.json()) as {
          attendanceRecords?: AttendanceLedgerRecord[];
          leaveRequests?: LeaveRequestRecord[];
          summaries?: AssignmentAttendanceSummary[];
          workerAssignments?: StaffingAssignmentRecord[];
          workerPayrollRuns?: PayrollRecord[];
        };
        if (Array.isArray(data.attendanceRecords)) {
          setAttendanceRecords(data.attendanceRecords);
        }
        if (Array.isArray(data.leaveRequests)) {
          setLeaveRequests(data.leaveRequests);
        }
        if (Array.isArray(data.summaries)) {
          setAttendanceSummaries(data.summaries);
        }
        if (Array.isArray(data.workerAssignments)) {
          setWorkerAssignments(data.workerAssignments);
        }
        if (Array.isArray(data.workerPayrollRuns)) {
          setWorkerPayrollRuns(data.workerPayrollRuns);
        }
      } catch {
        // Keep current attendance snapshot on transient errors
      }
    },
    [authFetch, user],
  );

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

      if (
        !user ||
        !user.emailVerified ||
        user.accountStatus === "pending_verification" ||
        user.accountStatus === "suspended"
      ) {
        if (active) {
          setOrganizations([]);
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
          setAttendanceRecords([]);
          setLeaveRequests([]);
          setAttendanceSummaries([]);
          setWorkerAssignments([]);
          setWorkerPayrollRuns([]);
          setNotifications([]);
          setUnreadNotificationCount(0);
          setNotificationPreferences(null);
          setOutboxEvents([]);
          setDocuments([]);
          setPaymentOrders([]);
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
          attRes,
          ntfRes,
          docRes,
          payOrdRes,
          orgRes,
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
          authFetch("/api/attendance"),
          authFetch("/api/notifications"),
          authFetch("/api/documents"),
          isStaffOrAdmin || isEmployer
            ? authFetch("/api/payments/razorpay/order")
            : Promise.resolve(null),
          isStaffOrAdmin || isEmployer
            ? authFetch("/api/organizations")
            : Promise.resolve(null),
        ]);

        if (!active) return;

        if (orgRes?.ok) {
          const data = (await orgRes.json()) as { organizations?: OrganizationRecord[] };
          setOrganizations(Array.isArray(data.organizations) ? data.organizations : []);
        }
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
        if (attRes?.ok) {
          const data = (await attRes.json()) as {
            attendanceRecords?: AttendanceLedgerRecord[];
            leaveRequests?: LeaveRequestRecord[];
            summaries?: AssignmentAttendanceSummary[];
            workerAssignments?: StaffingAssignmentRecord[];
            workerPayrollRuns?: PayrollRecord[];
          };
          setAttendanceRecords(
            Array.isArray(data.attendanceRecords) ? data.attendanceRecords : [],
          );
          setLeaveRequests(
            Array.isArray(data.leaveRequests) ? data.leaveRequests : [],
          );
          setAttendanceSummaries(
            Array.isArray(data.summaries) ? data.summaries : [],
          );
          setWorkerAssignments(
            Array.isArray(data.workerAssignments) ? data.workerAssignments : [],
          );
          setWorkerPayrollRuns(
            Array.isArray(data.workerPayrollRuns) ? data.workerPayrollRuns : [],
          );
        }
        if (ntfRes?.ok) {
          const data = (await ntfRes.json()) as {
            notifications?: InAppNotificationRecord[];
            unreadCount?: number;
            preferences?: NotificationPreferenceRecord;
            outboxEvents?: OutboxEventRecord[];
          };
          const list = Array.isArray(data.notifications) ? data.notifications : [];
          setNotifications(list);
          setUnreadNotificationCount(
            typeof data.unreadCount === "number"
              ? data.unreadCount
              : list.filter((item) => !item.isRead).length,
          );
          setNotificationPreferences(data.preferences ?? null);
          setOutboxEvents(Array.isArray(data.outboxEvents) ? data.outboxEvents : []);
        }
        if (docRes?.ok) {
          const data = (await docRes.json()) as { documents?: DocumentRecord[] };
          setDocuments(Array.isArray(data.documents) ? data.documents : []);
        }
        if (payOrdRes?.ok) {
          const data = (await payOrdRes.json()) as {
            paymentOrders?: PaymentOrderRecord[];
          };
          setPaymentOrders(
            Array.isArray(data.paymentOrders) ? data.paymentOrders : [],
          );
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
      void refreshNotifications();
    },
    [authFetch, refreshAuditLogs, refreshNotifications],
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
      void refreshNotifications();
    },
    [authFetch, refreshAuditLogs, refreshNotifications],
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
        void refreshNotifications();
        return { ok: true, record: data.interview };
      } catch {
        return { ok: false, error: "Network error while scheduling interview." };
      }
    },
    [authFetch, refreshAuditLogs, refreshNotifications],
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
      void refreshNotifications();
    },
    [authFetch, refreshAuditLogs, refreshNotifications],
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
        void refreshNotifications();
        return { ok: true, record: data.invoice };
      } catch {
        return { ok: false, error: "Network error issuing invoice." };
      }
    },
    [authFetch, refreshAuditLogs, refreshNotifications],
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
      void refreshNotifications();
    },
    [authFetch, refreshAuditLogs, refreshNotifications],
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
      void refreshNotifications();
    },
    [authFetch, refreshAuditLogs, refreshNotifications],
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
      void refreshNotifications();
    },
    [authFetch, refreshAuditLogs, refreshNotifications],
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

  const logAttendanceEntry = useCallback(
    async (
      input: Record<string, unknown>,
    ): Promise<MutationResult<AttendanceLedgerRecord>> => {
      try {
        const res = await authFetch("/api/attendance", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...input, kind: "attendance" }),
        });
        const data = (await res.json()) as {
          attendanceRecord?: AttendanceLedgerRecord;
          error?: string;
        };
        if (!res.ok || !data.attendanceRecord) {
          return { ok: false, error: data.error ?? "Unable to log attendance entry." };
        }
        setAttendanceRecords((prev) => [data.attendanceRecord!, ...prev]);
        void refreshAttendance(data.attendanceRecord.periodLabel);
        void refreshAuditLogs();
        return { ok: true, record: data.attendanceRecord };
      } catch {
        return { ok: false, error: "Network error while recording attendance." };
      }
    },
    [authFetch, refreshAttendance, refreshAuditLogs],
  );

  const setAttendanceStatus = useCallback(
    async (id: string, status: AttendanceRecordStatus) => {
      const res = await authFetch("/api/attendance", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind: "attendance", id, status }),
      });
      if (!res.ok) return;
      const data = (await res.json()) as {
        attendanceRecord?: AttendanceLedgerRecord;
      };
      if (data.attendanceRecord) {
        setAttendanceRecords((prev) =>
          prev.map((item) => (item.id === id ? data.attendanceRecord! : item)),
        );
        void refreshAttendance(data.attendanceRecord.periodLabel);
      }
      void refreshAuditLogs();
    },
    [authFetch, refreshAttendance, refreshAuditLogs],
  );

  const submitLeaveRequest = useCallback(
    async (
      input: Record<string, unknown>,
    ): Promise<MutationResult<LeaveRequestRecord>> => {
      try {
        const res = await authFetch("/api/attendance", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...input, kind: "leave" }),
        });
        const data = (await res.json()) as {
          leaveRequest?: LeaveRequestRecord;
          error?: string;
        };
        if (!res.ok || !data.leaveRequest) {
          return { ok: false, error: data.error ?? "Unable to submit leave request." };
        }
        setLeaveRequests((prev) => [data.leaveRequest!, ...prev]);
        void refreshAttendance();
        void refreshAuditLogs();
        void refreshNotifications();
        return { ok: true, record: data.leaveRequest };
      } catch {
        return { ok: false, error: "Network error while submitting leave request." };
      }
    },
    [authFetch, refreshAttendance, refreshAuditLogs, refreshNotifications],
  );

  const setLeaveStatus = useCallback(
    async (id: string, status: LeaveRequestStatus) => {
      const res = await authFetch("/api/attendance", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind: "leave", id, status }),
      });
      if (!res.ok) return;
      const data = (await res.json()) as { leaveRequest?: LeaveRequestRecord };
      if (data.leaveRequest) {
        setLeaveRequests((prev) =>
          prev.map((item) => (item.id === id ? data.leaveRequest! : item)),
        );
        void refreshAttendance();
      }
      void refreshAuditLogs();
      void refreshNotifications();
    },
    [authFetch, refreshAttendance, refreshAuditLogs, refreshNotifications],
  );

  const markNotificationAsRead = useCallback(
    async (notificationId: string) => {
      const res = await authFetch("/api/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "mark_read", notificationId }),
      });
      if (!res.ok) return;
      const data = (await res.json()) as {
        notification?: InAppNotificationRecord;
        unreadCount?: number;
      };
      if (data.notification) {
        setNotifications((prev) =>
          prev.map((item) => (item.id === notificationId ? data.notification! : item)),
        );
      }
      if (typeof data.unreadCount === "number") {
        setUnreadNotificationCount(data.unreadCount);
      }
    },
    [authFetch],
  );

  const markAllNotificationsAsRead = useCallback(async () => {
    const res = await authFetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "mark_all_read" }),
    });
    if (!res.ok) return;
    const nowIso = new Date().toISOString();
    setNotifications((prev) =>
      prev.map((item) => (item.isRead ? item : { ...item, isRead: true, readAt: nowIso })),
    );
    setUnreadNotificationCount(0);
  }, [authFetch]);

  const saveNotificationPreferences = useCallback(
    async (patch: {
      recruitmentUpdates?: boolean;
      hrPayrollUpdates?: boolean;
      billingNotices?: boolean;
      trainingNotices?: boolean;
    }): Promise<NotificationPreferenceRecord | null> => {
      try {
        const res = await authFetch("/api/notifications", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "update_preferences", preferences: patch }),
        });
        if (!res.ok) return null;
        const data = (await res.json()) as {
          preferences?: NotificationPreferenceRecord;
        };
        if (data.preferences) {
          setNotificationPreferences(data.preferences);
          return data.preferences;
        }
        return null;
      } catch {
        return null;
      }
    },
    [authFetch],
  );

  const uploadDocument = useCallback(
    async (input: {
      file: File;
      category: DocumentCategory;
      relatedRef?: string;
    }): Promise<MutationResult<DocumentRecord>> => {
      try {
        const formData = new FormData();
        formData.append("file", input.file);
        formData.append("category", input.category);
        if (input.relatedRef) {
          formData.append("relatedRef", input.relatedRef);
        }
        const res = await authFetch("/api/documents", {
          method: "POST",
          body: formData,
        });
        const data = (await res.json()) as {
          document?: DocumentRecord;
          error?: string;
        };
        if (!res.ok || !data.document) {
          return { ok: false, error: data.error ?? "Unable to upload private document." };
        }
        setDocuments((prev) => [data.document!, ...prev]);
        void refreshAuditLogs();
        return { ok: true, record: data.document };
      } catch {
        return { ok: false, error: "Network error while uploading private document." };
      }
    },
    [authFetch, refreshAuditLogs],
  );

  const getSignedDocumentUrl = useCallback(
    async (
      documentId: string,
    ): Promise<
      { ok: true; signedUrl: string; expiresInSeconds: number } | { ok: false; error: string }
    > => {
      try {
        const res = await authFetch(
          `/api/documents?signedId=${encodeURIComponent(documentId)}`,
        );
        const data = (await res.json()) as {
          signedUrl?: string;
          expiresInSeconds?: number;
          error?: string;
        };
        if (!res.ok || !data.signedUrl) {
          return { ok: false, error: data.error ?? "Unable to generate signed download URL." };
        }
        return {
          ok: true,
          signedUrl: data.signedUrl,
          expiresInSeconds: data.expiresInSeconds ?? 300,
        };
      } catch {
        return { ok: false, error: "Network error generating signed URL." };
      }
    },
    [authFetch],
  );

  const removeDocument = useCallback(
    async (documentId: string): Promise<boolean> => {
      try {
        const res = await authFetch(
          `/api/documents?id=${encodeURIComponent(documentId)}`,
          { method: "DELETE" },
        );
        if (!res.ok) return false;
        setDocuments((prev) => prev.filter((item) => item.id !== documentId));
        void refreshAuditLogs();
        return true;
      } catch {
        return false;
      }
    },
    [authFetch, refreshAuditLogs],
  );

  const refreshInvoicesAndPayments = useCallback(async () => {
    if (!user) return;
    try {
      const [invRes, payOrdRes] = await Promise.all([
        authFetch("/api/invoices"),
        authFetch("/api/payments/razorpay/order"),
      ]);
      if (invRes.ok) {
        const invData = (await invRes.json()) as { invoices?: InvoiceRecord[] };
        if (Array.isArray(invData.invoices)) setInvoices(invData.invoices);
      }
      if (payOrdRes.ok) {
        const payData = (await payOrdRes.json()) as {
          paymentOrders?: PaymentOrderRecord[];
        };
        if (Array.isArray(payData.paymentOrders)) {
          setPaymentOrders(payData.paymentOrders);
        }
      }
      void refreshNotifications();
      void refreshAuditLogs();
    } catch {
      // Ignore transient refresh failure
    }
  }, [authFetch, refreshAuditLogs, refreshNotifications, user]);

  const initiateInvoicePayment = useCallback(
    async (
      invoiceId: string,
    ): Promise<
      | { ok: true; paymentOrder: PaymentOrderRecord; checkoutKeyId: string | null }
      | { ok: false; error: string }
    > => {
      try {
        const res = await authFetch("/api/payments/razorpay/order", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ invoiceId }),
        });
        const data = (await res.json()) as {
          paymentOrder?: PaymentOrderRecord;
          checkoutKeyId?: string | null;
          error?: string;
        };
        if (!res.ok || !data.paymentOrder) {
          return {
            ok: false,
            error: data.error ?? "Unable to initialize Razorpay INR checkout order.",
          };
        }
        setPaymentOrders((prev) => [data.paymentOrder!, ...prev]);
        void refreshAuditLogs();
        return {
          ok: true,
          paymentOrder: data.paymentOrder,
          checkoutKeyId: data.checkoutKeyId ?? null,
        };
      } catch {
        return {
          ok: false,
          error: "Network error initializing Razorpay INR checkout order.",
        };
      }
    },
    [authFetch, refreshAuditLogs],
  );

  const searchWorkspace = useCallback(
    async (
      query: string,
      domain: PortalSearchDomain = "all",
    ): Promise<PortalSearchResult[]> => {
      if (!user || query.trim().length < 2) return [];
      try {
        const params = new URLSearchParams({
          q: query.trim(),
          domain,
        });
        const res = await authFetch(`/api/search?${params.toString()}`);
        if (!res.ok) return [];
        const data = (await res.json()) as { results?: PortalSearchResult[] };
        return Array.isArray(data.results) ? data.results : [];
      } catch {
        return [];
      }
    },
    [authFetch, user],
  );

  return (
    <WorkspaceStoreContext.Provider
      value={{
        savedJobIds,
        toggleSavedJob,
        candidateProfile: effectiveCandidateProfile,
        updateCandidateProfile,
        jobs,
        organizations,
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
        attendanceRecords,
        leaveRequests,
        attendanceSummaries,
        workerAssignments,
        workerPayrollRuns,
        notifications,
        unreadNotificationCount,
        notificationPreferences,
        outboxEvents,
        refreshNotifications,
        markNotificationAsRead,
        markAllNotificationsAsRead,
        saveNotificationPreferences,
        refreshAttendance,
        logAttendanceEntry,
        setAttendanceStatus,
        submitLeaveRequest,
        setLeaveStatus,
        documents,
        paymentOrders,
        uploadDocument,
        getSignedDocumentUrl,
        removeDocument,
        initiateInvoicePayment,
        refreshInvoicesAndPayments,
        searchWorkspace,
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
