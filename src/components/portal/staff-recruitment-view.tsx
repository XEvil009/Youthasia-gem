"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import type {
  ApplicationStage,
  AssignmentStatus,
  AttendanceRecordStatus,
  BlogArticleCategory,
  BlogArticleStatus,
  EmployerRequirementRecord,
  EnquiryStatus,
  InterviewMode,
  InterviewStatus,
  JobPublicationStatus,
  LeaveRequestStatus,
  PartnerStatus,
  PayrollRecord,
  PayrollStatus,
  RequirementReviewStatus,
  TrainingRegistrationStatus,
  WorkMode,
} from "@/modules/platform/types";
import { CheckIcon } from "../icons";
import { useWorkspaceStore } from "../workspace-store-provider";
import { DocumentStatementModal } from "./document-statement-modal";
import { formatInr } from "./portal-helpers";

type StaffTab = "recruitment" | "workforce" | "training" | "editorial";

const APPLICATION_STAGES: readonly ApplicationStage[] = [
  "Submitted",
  "Recruiter Screening",
  "Shortlisted",
  "Interview Scheduled",
  "Withdrawn",
];

const ENQUIRY_STATUSES: readonly EnquiryStatus[] = [
  "New",
  "In Review",
  "Responded",
];

const REQUIREMENT_STATUSES: readonly RequirementReviewStatus[] = [
  "Pending Review",
  "Verified",
  "Approved",
];

const JOB_STATUSES: readonly JobPublicationStatus[] = [
  "Published",
  "Pending Review",
  "Paused",
  "Closed",
];

const INTERVIEW_STATUSES: readonly InterviewStatus[] = [
  "Scheduled",
  "Completed",
  "Rescheduled",
  "Cancelled",
];

const ASSIGNMENT_STATUSES: readonly AssignmentStatus[] = [
  "Onboarding",
  "Active",
  "Completed",
];

const PAYROLL_STATUSES: readonly PayrollStatus[] = [
  "Draft",
  "Verified",
  "Approved",
];

const ATTENDANCE_STATUSES: readonly AttendanceRecordStatus[] = [
  "Present",
  "Half Day",
  "Absent",
  "On Leave",
  "Pending Review",
];

const LEAVE_STATUSES: readonly LeaveRequestStatus[] = [
  "Submitted",
  "Under Review",
  "Approved",
  "Rejected",
  "Cancelled",
];

const TRAINING_STATUSES: readonly TrainingRegistrationStatus[] = [
  "Enquiry Logged",
  "Seat Confirmed",
  "Completed",
];

const PARTNER_STATUSES: readonly PartnerStatus[] = [
  "Pending Review",
  "Approved",
  "Paused",
];

const BLOG_CATEGORIES: readonly BlogArticleCategory[] = [
  "Hiring Governance",
  "Candidate Readiness",
  "Workforce & Payroll",
  "Training & Skills",
];

const BLOG_STATUSES: readonly BlogArticleStatus[] = [
  "draft",
  "in_review",
  "published",
  "archived",
];

export function StaffRecruitmentView() {
  const {
    jobs,
    organizations,
    enquiries,
    requirements,
    applications,
    interviews,
    assignments,
    payrollRuns,
    attendanceRecords,
    leaveRequests,
    attendanceSummaries,
    trainingRegistrations,
    partners,
    blogArticles,
    setEnquiryStatus,
    setRequirementStatus,
    setApplicationStage,
    publishJob,
    setJobStatus,
    scheduleInterview,
    updateInterviewStatus,
    createStaffingAssignment,
    setAssignmentStatus,
    createPayrollEntry,
    setPayrollStatus,
    logAttendanceEntry,
    setAttendanceStatus,
    setLeaveStatus,
    setTrainingRegStatus,
    submitPartnerReferral,
    setPartnerStatus,
    createBlogPost,
    setBlogStatus,
  } = useWorkspaceStore();

  const [activeTab, setActiveTab] = useState<StaffTab>("recruitment");
  const [feedbackBanner, setFeedbackBanner] = useState<string | null>(null);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  // Job creation state
  const [jobTitle, setJobTitle] = useState("");
  const [jobOrgId, setJobOrgId] = useState("");
  const [jobEmployer, setJobEmployer] = useState("");
  const [jobCity, setJobCity] = useState("Kolkata");
  const [jobWorkMode, setJobWorkMode] = useState<WorkMode>("On-site");
  const [jobMinInr, setJobMinInr] = useState("30000");
  const [jobMaxInr, setJobMaxInr] = useState("45000");
  const [jobSummary, setJobSummary] = useState("");

  // Interview scheduling state
  const [intAppId, setIntAppId] = useState(applications[0]?.id ?? "");
  const [intDate, setIntDate] = useState("2026-12-16T11:00");
  const [intMode, setIntMode] = useState<InterviewMode>("Video Call");
  const [intLink, setIntLink] = useState("Verified client video room");
  const [intPanel, setIntPanel] = useState("YCS & Client Panel");

  // Assignment & payroll state
  const [asgWorker, setAsgWorker] = useState("");
  const [asgWorkerEmail, setAsgWorkerEmail] = useState("");
  const [asgOrgId, setAsgOrgId] = useState("");
  const [asgClient, setAsgClient] = useState("");
  const [asgRole, setAsgRole] = useState("");
  const [asgCity, setAsgCity] = useState("Kolkata");
  const [asgEorNote, setAsgEorNote] = useState(
    "Client-supervised worksite; contractual employer-of-record defined per signed MSA.",
  );
  const [asgGrossInr, setAsgGrossInr] = useState("28000");

  // Attendance ledger entry state
  const [attAsgId, setAttAsgId] = useState(assignments[0]?.id ?? "");
  const [attWorkDate, setAttWorkDate] = useState("2026-12-09");
  const [attStatus, setAttStatus] = useState<AttendanceRecordStatus>("Present");
  const [attNote, setAttNote] = useState("");

  const [payAsgId, setPayAsgId] = useState(assignments[0]?.id ?? "");
  const [payPeriod, setPayPeriod] = useState("December 2026");
  const [payPayableDays, setPayPayableDays] = useState("26");
  const [payPresentDays, setPayPresentDays] = useState("26");
  const [payDeductionsInr, setPayDeductionsInr] = useState("");
  const [payTdsInr, setPayTdsInr] = useState("0");
  const [payOtherDedInr, setPayOtherDedInr] = useState("0");
  const [payEpfCapped, setPayEpfCapped] = useState(true);
  const [selectedPayroll, setSelectedPayroll] = useState<PayrollRecord | null>(null);

  // Partner intake state
  const [prtName, setPrtName] = useState("");
  const [prtEmail, setPrtEmail] = useState("");
  const [prtRegion, setPrtRegion] = useState("Kolkata & Howrah");
  const [prtEntity, setPrtEntity] = useState("");

  // Editorial & Blog CMS state
  const [blogTitle, setBlogTitle] = useState("");
  const [blogCategory, setBlogCategory] =
    useState<BlogArticleCategory>("Hiring Governance");
  const [blogSummary, setBlogSummary] = useState("");
  const [blogBody, setBlogBody] = useState("");
  const [blogInitialStatus, setBlogInitialStatus] =
    useState<BlogArticleStatus>("in_review");

  const showSuccess = (msg: string) => {
    setErrorBanner(null);
    setFeedbackBanner(msg);
  };

  const handlePublishRequirementAsJob = async (req: EmployerRequirementRecord) => {
    const res = await publishJob({
      title: req.roleTitle,
      ...(req.organizationId ? { organizationId: req.organizationId } : {}),
      employerDisplay: req.organizationName,
      city: req.locationCity,
      workMode: req.workMode,
      salaryMinInr: null,
      salaryMaxInr: null,
      compensationPeriod: "Monthly salary",
      summary: `${req.roleTitle} (${req.headcount} openings) under ${req.serviceModel}. ${req.notes}`,
      status: "Published",
      sourceRequirementId: req.id,
    });
    if (!res.ok) {
      setErrorBanner(res.error);
      return;
    }
    showSuccess(
      `Published vacancy "${res.record.title}" from ${req.referenceCode}.`,
    );
  };

  const handleCreateJob = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const res = await publishJob({
      title: jobTitle,
      ...(jobOrgId ? { organizationId: jobOrgId } : {}),
      employerDisplay: jobEmployer,
      city: jobCity,
      workMode: jobWorkMode,
      salaryMinInr: jobMinInr ? Number(jobMinInr) : null,
      salaryMaxInr: jobMaxInr ? Number(jobMaxInr) : null,
      compensationPeriod: "Monthly salary",
      summary: jobSummary,
      status: "Published",
    });
    if (!res.ok) {
      setErrorBanner(res.error);
      return;
    }
    setJobTitle("");
    setJobOrgId("");
    setJobEmployer("");
    setJobSummary("");
    showSuccess(`Published "${res.record.title}" to public job board.`);
  };

  const handleScheduleInterview = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const res = await scheduleInterview({
      applicationId: intAppId || applications[0]?.id,
      scheduledAt: intDate,
      mode: intMode,
      locationOrLink: intLink,
      interviewer: intPanel,
    });
    if (!res.ok) {
      setErrorBanner(res.error);
      return;
    }
    showSuccess(
      `Interview ${res.record.referenceCode} scheduled for ${res.record.candidateName}.`,
    );
  };

  const handleCreateAssignment = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const res = await createStaffingAssignment({
      workerName: asgWorker,
      workerEmail: asgWorkerEmail,
      ...(asgOrgId ? { organizationId: asgOrgId } : {}),
      clientOrganization: asgClient,
      roleTitle: asgRole,
      worksiteCity: asgCity,
      employerOfRecordNote: asgEorNote,
      monthlyGrossInr: Number(asgGrossInr),
    });
    if (!res.ok) {
      setErrorBanner(res.error);
      return;
    }
    setAsgWorker("");
    setAsgWorkerEmail("");
    setAsgOrgId("");
    setAsgClient("");
    setAsgRole("");
    showSuccess(`Staffing assignment ${res.record.referenceCode} created.`);
  };

  const handleRecordAttendance = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const res = await logAttendanceEntry({
      assignmentId: attAsgId || assignments[0]?.id,
      workDate: attWorkDate,
      status: attStatus,
      source: "Staff Entry",
      note: attNote,
    });
    if (!res.ok) {
      setErrorBanner(res.error);
      return;
    }
    setAttNote("");
    showSuccess(
      `Logged ${res.record.status} (${res.record.referenceCode}) for ${res.record.workerName}.`,
    );
  };

  const activePayrollAssignmentId = payAsgId || assignments[0]?.id || "";
  const activeAttendanceSummary = attendanceSummaries.find(
    (s) => s.assignmentId === activePayrollAssignmentId,
  );

  const handleCreatePayroll = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const trimmedManual = payDeductionsInr.trim();
    const res = await createPayrollEntry({
      assignmentId: activePayrollAssignmentId,
      periodLabel: payPeriod,
      payableDays: Number(payPayableDays),
      presentDays: Number(payPresentDays),
      tdsInr: Number(payTdsInr || 0),
      otherDeductionsInr: Number(payOtherDedInr || 0),
      epfWageCappedAt15k: payEpfCapped,
      ...(trimmedManual !== "" ? { deductionsInr: Number(trimmedManual) } : {}),
    });
    if (!res.ok) {
      setErrorBanner(res.error);
      return;
    }
    showSuccess(
      `Prepared payroll ${res.record.referenceCode} (Gross ${formatInr(res.record.grossInr)} · Deductions ${formatInr(res.record.deductionsInr)} · Net ${formatInr(res.record.netPayableInr)}).`,
    );
  };

  const handlePreparePayrollFromAttendance = async () => {
    const trimmedManual = payDeductionsInr.trim();
    const res = await createPayrollEntry({
      assignmentId: activePayrollAssignmentId,
      periodLabel: payPeriod,
      payableDays: Number(payPayableDays),
      tdsInr: Number(payTdsInr || 0),
      otherDeductionsInr: Number(payOtherDedInr || 0),
      epfWageCappedAt15k: payEpfCapped,
      ...(trimmedManual !== "" ? { deductionsInr: Number(trimmedManual) } : {}),
      useAttendanceLedger: true,
    });
    if (!res.ok) {
      setErrorBanner(res.error);
      return;
    }
    setPayPresentDays(String(res.record.presentDays));
    showSuccess(
      `Prepared verified-attendance payroll ${res.record.referenceCode} (${res.record.presentDays}/${res.record.payableDays}d · Net ${formatInr(res.record.netPayableInr)}).`,
    );
  };

  const handleCreatePartner = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const res = await submitPartnerReferral({
      partnerName: prtName,
      contactEmail: prtEmail,
      region: prtRegion,
      referredEntity: prtEntity,
    });
    if (!res.ok) {
      setErrorBanner(res.error);
      return;
    }
    setPrtName("");
    setPrtEmail("");
    setPrtEntity("");
    showSuccess(`Partner referral ${res.record.referenceCode} logged.`);
  };

  const handleCreateBlog = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const res = await createBlogPost({
      title: blogTitle,
      category: blogCategory,
      summary: blogSummary,
      bodyText: blogBody,
      status: blogInitialStatus,
    });
    if (!res.ok) {
      setErrorBanner(res.error);
      return;
    }
    setBlogTitle("");
    setBlogSummary("");
    setBlogBody("");
    showSuccess(
      `Saved editorial article "${res.record.title}" (${res.record.status}).`,
    );
  };

  return (
    <div className="space-y-6">
      {/* Staff Sub-Tabs */}
      <div
        role="tablist"
        aria-label="Staff Operations Modules"
        className="inline-flex flex-wrap gap-1 rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-white p-1"
      >
        {(
          [
            { id: "recruitment", label: "Recruitment, Jobs & Interviews" },
            { id: "workforce", label: "Workforce Staffing & INR Payroll" },
            { id: "training", label: "Training Cohorts & Partners" },
            { id: "editorial", label: "Editorial & Blog CMS" },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={activeTab === tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`rounded-md px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              activeTab === tab.id
                ? "bg-[var(--ycs-color-primary)] text-white"
                : "text-[var(--ycs-color-muted)] hover:text-[var(--ycs-color-primary)]"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {feedbackBanner && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-success)]/30 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-[var(--ycs-color-success)]"
        >
          <CheckIcon className="h-4 w-4 shrink-0" />
          <span>{feedbackBanner}</span>
        </div>
      )}

      {errorBanner && (
        <div
          role="alert"
          className="rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-danger)]/30 bg-red-50 px-4 py-2.5 text-xs text-[var(--ycs-color-danger)]"
        >
          {errorBanner}
        </div>
      )}

      {/* TAB 1: RECRUITMENT, JOBS & INTERVIEWS */}
      {activeTab === "recruitment" && (
        <div className="space-y-8">
          {/* Employer Authorization Queue */}
          <section className="rounded-[var(--ycs-radius-card)] border border-[var(--ycs-color-border)] bg-white">
            <div className="border-b border-[var(--ycs-color-border)] px-6 py-4">
              <h2 className="text-base font-semibold text-[var(--ycs-color-primary)]">
                Employer Mandate Authorization &amp; Publishing
              </h2>
              <p className="text-xs text-[var(--ycs-color-muted)]">
                Approve verified hiring mandates and promote directly to the live /jobs board.
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] text-[var(--ycs-color-muted)]">
                    <th className="px-6 py-3 font-semibold">Reference</th>
                    <th className="px-4 py-3 font-semibold">Organization</th>
                    <th className="px-4 py-3 font-semibold">Role &amp; City</th>
                    <th className="px-4 py-3 text-right font-semibold">Headcount</th>
                    <th className="px-4 py-3 font-semibold">Authorization</th>
                    <th className="px-6 py-3 text-right font-semibold">Vacancy Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--ycs-color-border)]">
                  {requirements.map((req) => (
                    <tr key={req.id}>
                      <td className="px-6 py-3 font-mono-tabular font-medium text-[var(--ycs-color-primary)]">
                        {req.referenceCode}
                      </td>
                      <td className="px-4 py-3 font-medium text-[var(--ycs-color-primary)]">
                        {req.organizationName}
                      </td>
                      <td className="px-4 py-3 text-[var(--ycs-color-muted)]">
                        {req.roleTitle} · {req.locationCity}
                      </td>
                      <td className="px-4 py-3 text-right font-mono-tabular text-[var(--ycs-color-primary)]">
                        {req.headcount}
                      </td>
                      <td className="px-4 py-3">
                        <select
                          aria-label={`Update authorization for ${req.referenceCode}`}
                          value={req.status}
                          onChange={(e) =>
                            void setRequirementStatus(
                              req.id,
                              e.target.value as RequirementReviewStatus,
                            )
                          }
                          className="rounded-md border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-2 py-1 text-xs font-semibold text-[var(--ycs-color-primary)]"
                        >
                          {REQUIREMENT_STATUSES.map((s) => (
                            <option key={s} value={s}>
                              {s}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-6 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => void handlePublishRequirementAsJob(req)}
                          className="rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-primary)] px-2.5 py-1 text-xs font-semibold text-[var(--ycs-color-primary)] hover:bg-[var(--ycs-color-surface)] whitespace-nowrap"
                        >
                          Publish as Vacancy
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Vacancy Governance + Publish Form */}
          <div className="grid gap-6 lg:grid-cols-12">
            <section className="rounded-[var(--ycs-radius-card)] border border-[var(--ycs-color-border)] bg-white p-6 lg:col-span-5">
              <h2 className="text-base font-semibold text-[var(--ycs-color-primary)]">
                Publish New Vacancy
              </h2>
              <form onSubmit={handleCreateJob} className="mt-4 space-y-3 text-xs">
                <div>
                  <label htmlFor="pub-title" className="block font-semibold text-[var(--ycs-color-primary)]">
                    Vacancy title
                  </label>
                  <input
                    id="pub-title"
                    type="text"
                    required
                    value={jobTitle}
                    onChange={(e) => setJobTitle(e.target.value)}
                    placeholder="e.g. Site Safety Coordinator"
                    className="mt-1 w-full rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-3 py-1.5"
                  />
                </div>
                {organizations.length > 0 && (
                  <div>
                    <label htmlFor="pub-org" className="block font-semibold text-[var(--ycs-color-primary)]">
                      Client organization tenant (ID)
                    </label>
                    <select
                      id="pub-org"
                      value={jobOrgId}
                      onChange={(e) => {
                        const nextId = e.target.value;
                        setJobOrgId(nextId);
                        const org = organizations.find((item) => item.id === nextId);
                        if (org) {
                          setJobEmployer(org.displayName);
                        }
                      }}
                      className="mt-1 w-full rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-3 py-1.5"
                    >
                      <option value="">Custom display name only</option>
                      {organizations.map((org) => (
                        <option key={org.id} value={org.id}>
                          {org.displayName} ({org.id}) · {org.status}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
                <div>
                  <label htmlFor="pub-emp" className="block font-semibold text-[var(--ycs-color-primary)]">
                    Authorized employer display name
                  </label>
                  <input
                    id="pub-emp"
                    type="text"
                    required
                    value={jobEmployer}
                    onChange={(e) => setJobEmployer(e.target.value)}
                    placeholder="e.g. Haldia Petro Ops"
                    className="mt-1 w-full rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-3 py-1.5"
                  />
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor="pub-city" className="block font-semibold text-[var(--ycs-color-primary)]">
                      City
                    </label>
                    <input
                      id="pub-city"
                      type="text"
                      required
                      value={jobCity}
                      onChange={(e) => setJobCity(e.target.value)}
                      className="mt-1 w-full rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-3 py-1.5"
                    />
                  </div>
                  <div>
                    <label htmlFor="pub-mode" className="block font-semibold text-[var(--ycs-color-primary)]">
                      Work mode
                    </label>
                    <select
                      id="pub-mode"
                      value={jobWorkMode}
                      onChange={(e) => setJobWorkMode(e.target.value as WorkMode)}
                      className="mt-1 w-full rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-3 py-1.5"
                    >
                      {(["On-site", "Hybrid", "Remote", "Field-based"] as const).map(
                        (m) => (
                          <option key={m} value={m}>
                            {m}
                          </option>
                        ),
                      )}
                    </select>
                  </div>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor="pub-min" className="block font-semibold text-[var(--ycs-color-primary)]">
                      Min monthly INR
                    </label>
                    <input
                      id="pub-min"
                      type="number"
                      value={jobMinInr}
                      onChange={(e) => setJobMinInr(e.target.value)}
                      className="mt-1 w-full rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-3 py-1.5"
                    />
                  </div>
                  <div>
                    <label htmlFor="pub-max" className="block font-semibold text-[var(--ycs-color-primary)]">
                      Max monthly INR
                    </label>
                    <input
                      id="pub-max"
                      type="number"
                      value={jobMaxInr}
                      onChange={(e) => setJobMaxInr(e.target.value)}
                      className="mt-1 w-full rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-3 py-1.5"
                    />
                  </div>
                </div>
                <div>
                  <label htmlFor="pub-summary" className="block font-semibold text-[var(--ycs-color-primary)]">
                    Role summary
                  </label>
                  <textarea
                    id="pub-summary"
                    rows={2}
                    required
                    value={jobSummary}
                    onChange={(e) => setJobSummary(e.target.value)}
                    placeholder="Key deliverables and site scope"
                    className="mt-1 w-full rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-3 py-1.5"
                  />
                </div>
                <button
                  type="submit"
                  className="rounded-[var(--ycs-radius-control)] bg-[var(--ycs-color-primary)] px-4 py-2 font-semibold text-white hover:bg-[var(--ycs-color-primary-hover)] whitespace-nowrap"
                >
                  Publish Vacancy
                </button>
              </form>
            </section>

            <section className="rounded-[var(--ycs-radius-card)] border border-[var(--ycs-color-border)] bg-white lg:col-span-7">
              <div className="border-b border-[var(--ycs-color-border)] px-6 py-4">
                <h2 className="text-base font-semibold text-[var(--ycs-color-primary)]">
                  Vacancy Governance ({jobs.length})
                </h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] text-[var(--ycs-color-muted)]">
                      <th className="px-6 py-3 font-semibold">Vacancy</th>
                      <th className="px-4 py-3 font-semibold">City</th>
                      <th className="px-4 py-3 font-semibold">Closes</th>
                      <th className="px-6 py-3 font-semibold">Publication</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--ycs-color-border)]">
                    {jobs.map((job) => (
                      <tr key={job.id}>
                        <td className="px-6 py-3">
                          <Link
                            href={`/jobs/${job.slug}`}
                            className="font-semibold text-[var(--ycs-color-primary)] hover:underline underline-offset-4"
                          >
                            {job.title}
                          </Link>
                          <span className="block text-[var(--ycs-color-muted)]">
                            {job.employerDisplay}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-[var(--ycs-color-muted)]">
                          {job.city}
                        </td>
                        <td className="px-4 py-3 font-mono-tabular text-[var(--ycs-color-muted)]">
                          {job.closingDate}
                        </td>
                        <td className="px-6 py-3">
                          <select
                            aria-label={`Publication status for ${job.title}`}
                            value={job.status}
                            onChange={(e) =>
                              void setJobStatus(
                                job.id,
                                e.target.value as JobPublicationStatus,
                              )
                            }
                            className="rounded-md border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-2 py-1 text-xs font-semibold text-[var(--ycs-color-primary)]"
                          >
                            {JOB_STATUSES.map((s) => (
                              <option key={s} value={s}>
                                {s}
                              </option>
                            ))}
                          </select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </div>

          {/* Application Pipeline & Interview Scheduling */}
          <div className="grid gap-6 lg:grid-cols-12">
            <section className="rounded-[var(--ycs-radius-card)] border border-[var(--ycs-color-border)] bg-white lg:col-span-7">
              <div className="border-b border-[var(--ycs-color-border)] px-6 py-4">
                <h2 className="text-base font-semibold text-[var(--ycs-color-primary)]">
                  Recruitment Application Pipeline ({applications.length})
                </h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] text-[var(--ycs-color-muted)]">
                      <th className="px-6 py-3 font-semibold">Reference</th>
                      <th className="px-4 py-3 font-semibold">Candidate</th>
                      <th className="px-4 py-3 font-semibold">Vacancy</th>
                      <th className="px-6 py-3 font-semibold">Stage</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--ycs-color-border)]">
                    {applications.map((app) => (
                      <tr key={app.id}>
                        <td className="px-6 py-3 font-mono-tabular font-medium text-[var(--ycs-color-primary)]">
                          {app.referenceCode}
                        </td>
                        <td className="px-4 py-3">
                          <span className="block font-medium text-[var(--ycs-color-primary)]">
                            {app.candidateName}
                          </span>
                          <span className="text-[var(--ycs-color-muted)]">
                            {app.currentLocation}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-[var(--ycs-color-muted)]">
                          {app.jobTitle}
                        </td>
                        <td className="px-6 py-3">
                          <select
                            aria-label={`Update stage for ${app.referenceCode}`}
                            value={app.stage}
                            onChange={(e) =>
                              void setApplicationStage(
                                app.id,
                                e.target.value as ApplicationStage,
                              )
                            }
                            className="rounded-md border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-2 py-1 text-xs font-semibold text-[var(--ycs-color-primary)]"
                          >
                            {APPLICATION_STAGES.map((st) => (
                              <option key={st} value={st}>
                                {st}
                              </option>
                            ))}
                          </select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            <section className="rounded-[var(--ycs-radius-card)] border border-[var(--ycs-color-border)] bg-white p-6 lg:col-span-5">
              <h2 className="text-base font-semibold text-[var(--ycs-color-primary)]">
                Schedule Interview
              </h2>
              <form onSubmit={handleScheduleInterview} className="mt-4 space-y-3 text-xs">
                <div>
                  <label htmlFor="int-app" className="block font-semibold text-[var(--ycs-color-primary)]">
                    Candidate application
                  </label>
                  <select
                    id="int-app"
                    value={intAppId}
                    onChange={(e) => setIntAppId(e.target.value)}
                    className="mt-1 w-full rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-3 py-1.5"
                  >
                    {applications
                      .filter((a) => a.stage !== "Withdrawn")
                      .map((app) => (
                        <option key={app.id} value={app.id}>
                          {app.referenceCode} — {app.candidateName} ({app.jobTitle})
                        </option>
                      ))}
                  </select>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor="int-dt" className="block font-semibold text-[var(--ycs-color-primary)]">
                      Date &amp; time
                    </label>
                    <input
                      id="int-dt"
                      type="datetime-local"
                      value={intDate}
                      onChange={(e) => setIntDate(e.target.value)}
                      className="mt-1 w-full rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-3 py-1.5"
                    />
                  </div>
                  <div>
                    <label htmlFor="int-mode" className="block font-semibold text-[var(--ycs-color-primary)]">
                      Mode
                    </label>
                    <select
                      id="int-mode"
                      value={intMode}
                      onChange={(e) => setIntMode(e.target.value as InterviewMode)}
                      className="mt-1 w-full rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-3 py-1.5"
                    >
                      {(["Video Call", "In-Person", "Phone Screening"] as const).map(
                        (m) => (
                          <option key={m} value={m}>
                            {m}
                          </option>
                        ),
                      )}
                    </select>
                  </div>
                </div>
                <div>
                  <label htmlFor="int-link" className="block font-semibold text-[var(--ycs-color-primary)]">
                    Location or meeting link note
                  </label>
                  <input
                    id="int-link"
                    type="text"
                    value={intLink}
                    onChange={(e) => setIntLink(e.target.value)}
                    className="mt-1 w-full rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-3 py-1.5"
                  />
                </div>
                <div>
                  <label htmlFor="int-panel" className="block font-semibold text-[var(--ycs-color-primary)]">
                    Interviewer / panel
                  </label>
                  <input
                    id="int-panel"
                    type="text"
                    value={intPanel}
                    onChange={(e) => setIntPanel(e.target.value)}
                    className="mt-1 w-full rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-3 py-1.5"
                  />
                </div>
                <button
                  type="submit"
                  className="rounded-[var(--ycs-radius-control)] bg-[var(--ycs-color-primary)] px-4 py-2 font-semibold text-white hover:bg-[var(--ycs-color-primary-hover)] whitespace-nowrap"
                >
                  Schedule &amp; Notify
                </button>
              </form>
            </section>
          </div>

          {/* Scheduled Interviews & Enquiries Queue */}
          <div className="grid gap-6 lg:grid-cols-12">
            <section className="rounded-[var(--ycs-radius-card)] border border-[var(--ycs-color-border)] bg-white lg:col-span-6">
              <div className="border-b border-[var(--ycs-color-border)] px-6 py-4">
                <h2 className="text-base font-semibold text-[var(--ycs-color-primary)]">
                  Scheduled Interviews ({interviews.length})
                </h2>
              </div>
              <div className="divide-y divide-[var(--ycs-color-border)]">
                {interviews.map((item) => (
                  <div key={item.id} className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 text-xs">
                    <div>
                      <p className="font-mono-tabular font-semibold text-[var(--ycs-color-primary)]">
                        {item.referenceCode} · {item.candidateName}
                      </p>
                      <p className="mt-0.5 text-[var(--ycs-color-muted)]">
                        {item.jobTitle} · {item.scheduledAt.replace("T", " ")} ({item.mode})
                      </p>
                    </div>
                    <select
                      aria-label={`Interview status for ${item.referenceCode}`}
                      value={item.status}
                      onChange={(e) =>
                        void updateInterviewStatus(
                          item.id,
                          e.target.value as InterviewStatus,
                        )
                      }
                      className="rounded-md border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-2 py-1 text-xs font-semibold text-[var(--ycs-color-primary)]"
                    >
                      {INTERVIEW_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>
            </section>

            <section className="rounded-[var(--ycs-radius-card)] border border-[var(--ycs-color-border)] bg-white lg:col-span-6">
              <div className="border-b border-[var(--ycs-color-border)] px-6 py-4">
                <h2 className="text-base font-semibold text-[var(--ycs-color-primary)]">
                  Incoming Enquiries Queue ({enquiries.length})
                </h2>
              </div>
              <div className="divide-y divide-[var(--ycs-color-border)]">
                {enquiries.map((enq) => (
                  <div key={enq.id} className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 text-xs">
                    <div className="min-w-0 flex-1">
                      <p className="font-mono-tabular font-semibold text-[var(--ycs-color-primary)]">
                        {enq.referenceCode} · {enq.name}
                      </p>
                      <p className="mt-0.5 truncate text-[var(--ycs-color-muted)]">
                        {enq.category} · {enq.message}
                      </p>
                    </div>
                    <select
                      aria-label={`Update status for ${enq.referenceCode}`}
                      value={enq.status}
                      onChange={(e) =>
                        void setEnquiryStatus(enq.id, e.target.value as EnquiryStatus)
                      }
                      className="rounded-md border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-2 py-1 text-xs font-semibold text-[var(--ycs-color-primary)]"
                    >
                      {ENQUIRY_STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </div>
      )}

      {/* TAB 2: WORKFORCE STAFFING & INR PAYROLL */}
      {activeTab === "workforce" && (
        <div className="space-y-8">
          <div className="grid gap-6 lg:grid-cols-12">
            <section className="rounded-[var(--ycs-radius-card)] border border-[var(--ycs-color-border)] bg-white p-6 lg:col-span-5">
              <h2 className="text-base font-semibold text-[var(--ycs-color-primary)]">
                Create Staffing Assignment
              </h2>
              <p className="mt-1 text-xs text-[var(--ycs-color-muted)]">
                Record deployed worker and explicit contractual employer-of-record scope.
              </p>
              <form onSubmit={handleCreateAssignment} className="mt-4 space-y-3 text-xs">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor="asg-w" className="block font-semibold text-[var(--ycs-color-primary)]">
                      Worker name
                    </label>
                    <input
                      id="asg-w"
                      type="text"
                      required
                      value={asgWorker}
                      onChange={(e) => setAsgWorker(e.target.value)}
                      className="mt-1 w-full rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-3 py-1.5"
                    />
                  </div>
                  <div>
                    <label htmlFor="asg-email" className="block font-semibold text-[var(--ycs-color-primary)]">
                      Worker email (optional self-service)
                    </label>
                    <input
                      id="asg-email"
                      type="email"
                      value={asgWorkerEmail}
                      onChange={(e) => setAsgWorkerEmail(e.target.value)}
                      placeholder="worker@example.org"
                      className="mt-1 w-full rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-3 py-1.5"
                    />
                  </div>
                </div>
                {organizations.length > 0 && (
                  <div>
                    <label htmlFor="asg-org" className="block font-semibold text-[var(--ycs-color-primary)]">
                      Client organization tenant (ID)
                    </label>
                    <select
                      id="asg-org"
                      value={asgOrgId}
                      onChange={(e) => {
                        const nextId = e.target.value;
                        setAsgOrgId(nextId);
                        const org = organizations.find((item) => item.id === nextId);
                        if (org) {
                          setAsgClient(org.displayName);
                        }
                      }}
                      className="mt-1 w-full rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-3 py-1.5"
                    >
                      <option value="">Select verified organization</option>
                      {organizations.map((org) => (
                        <option key={org.id} value={org.id}>
                          {org.displayName} ({org.id}) · {org.status}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
                <div>
                  <label htmlFor="asg-c" className="block font-semibold text-[var(--ycs-color-primary)]">
                    Client organization
                  </label>
                  <input
                    id="asg-c"
                    type="text"
                    required
                    value={asgClient}
                    onChange={(e) => setAsgClient(e.target.value)}
                    className="mt-1 w-full rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-3 py-1.5"
                  />
                </div>
                <div className="grid gap-3 sm:grid-cols-3">
                  <div>
                    <label htmlFor="asg-r" className="block font-semibold text-[var(--ycs-color-primary)]">
                      Role
                    </label>
                    <input
                      id="asg-r"
                      type="text"
                      required
                      value={asgRole}
                      onChange={(e) => setAsgRole(e.target.value)}
                      className="mt-1 w-full rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-3 py-1.5"
                    />
                  </div>
                  <div>
                    <label htmlFor="asg-city" className="block font-semibold text-[var(--ycs-color-primary)]">
                      Worksite city
                    </label>
                    <input
                      id="asg-city"
                      type="text"
                      required
                      value={asgCity}
                      onChange={(e) => setAsgCity(e.target.value)}
                      className="mt-1 w-full rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-3 py-1.5"
                    />
                  </div>
                  <div>
                    <label htmlFor="asg-inr" className="block font-semibold text-[var(--ycs-color-primary)]">
                      Gross INR/mo
                    </label>
                    <input
                      id="asg-inr"
                      type="number"
                      required
                      value={asgGrossInr}
                      onChange={(e) => setAsgGrossInr(e.target.value)}
                      className="mt-1 w-full rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-3 py-1.5"
                    />
                  </div>
                </div>
                <div>
                  <label htmlFor="asg-eor" className="block font-semibold text-[var(--ycs-color-primary)]">
                    Employer-of-Record &amp; supervision scope
                  </label>
                  <textarea
                    id="asg-eor"
                    rows={2}
                    required
                    value={asgEorNote}
                    onChange={(e) => setAsgEorNote(e.target.value)}
                    className="mt-1 w-full rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-3 py-1.5"
                  />
                </div>
                <button
                  type="submit"
                  className="rounded-[var(--ycs-radius-control)] bg-[var(--ycs-color-primary)] px-4 py-2 font-semibold text-white hover:bg-[var(--ycs-color-primary-hover)] whitespace-nowrap"
                >
                  Log Staffing Assignment
                </button>
              </form>
            </section>

            <section className="rounded-[var(--ycs-radius-card)] border border-[var(--ycs-color-border)] bg-white lg:col-span-7">
              <div className="border-b border-[var(--ycs-color-border)] px-6 py-4">
                <h2 className="text-base font-semibold text-[var(--ycs-color-primary)]">
                  Workforce Assignments ({assignments.length})
                </h2>
              </div>
              <div className="divide-y divide-[var(--ycs-color-border)]">
                {assignments.map((asg) => (
                  <div key={asg.id} className="flex flex-wrap items-start justify-between gap-4 px-6 py-4 text-xs">
                    <div className="max-w-lg">
                      <p className="font-mono-tabular font-semibold text-[var(--ycs-color-primary)]">
                        {asg.referenceCode} · {asg.workerName} — {asg.roleTitle}
                      </p>
                      <p className="mt-0.5 text-[var(--ycs-color-muted)]">
                        {asg.clientOrganization} · {asg.worksiteCity} · Gross {formatInr(asg.monthlyGrossInr)}/mo
                      </p>
                      <p className="mt-1 text-[var(--ycs-color-text)]">
                        {asg.employerOfRecordNote}
                      </p>
                    </div>
                    <select
                      aria-label={`Assignment status for ${asg.referenceCode}`}
                      value={asg.status}
                      onChange={(e) =>
                        void setAssignmentStatus(
                          asg.id,
                          e.target.value as AssignmentStatus,
                        )
                      }
                      className="rounded-md border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-2 py-1 text-xs font-semibold text-[var(--ycs-color-primary)]"
                    >
                      {ASSIGNMENT_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>
            </section>
          </div>

          {/* HR Attendance Ledger & Leave Approval Queue */}
          <div className="grid gap-6 lg:grid-cols-12">
            <section className="rounded-[var(--ycs-radius-card)] border border-[var(--ycs-color-border)] bg-white p-6 lg:col-span-4">
              <h2 className="text-base font-semibold text-[var(--ycs-color-primary)]">
                Log Shift Attendance
              </h2>
              <p className="mt-1 text-xs text-[var(--ycs-color-muted)]">
                Verified Present, Half Day, and approved Paid Leave days feed directly into INR payroll preparation.
              </p>
              <form onSubmit={handleRecordAttendance} className="mt-4 space-y-3 text-xs">
                <div>
                  <label htmlFor="att-asg" className="block font-semibold text-[var(--ycs-color-primary)]">
                    Assignment
                  </label>
                  <select
                    id="att-asg"
                    value={attAsgId || assignments[0]?.id || ""}
                    onChange={(e) => setAttAsgId(e.target.value)}
                    className="mt-1 w-full rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-3 py-1.5"
                  >
                    {assignments.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.workerName} ({a.clientOrganization})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor="att-date" className="block font-semibold text-[var(--ycs-color-primary)]">
                      Work date
                    </label>
                    <input
                      id="att-date"
                      type="date"
                      required
                      value={attWorkDate}
                      onChange={(e) => setAttWorkDate(e.target.value)}
                      className="mt-1 w-full rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-2.5 py-1.5"
                    />
                  </div>
                  <div>
                    <label htmlFor="att-status" className="block font-semibold text-[var(--ycs-color-primary)]">
                      Status
                    </label>
                    <select
                      id="att-status"
                      value={attStatus}
                      onChange={(e) => setAttStatus(e.target.value as AttendanceRecordStatus)}
                      className="mt-1 w-full rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-2.5 py-1.5"
                    >
                      {ATTENDANCE_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div>
                  <label htmlFor="att-note" className="block font-semibold text-[var(--ycs-color-primary)]">
                    Shift verification note
                  </label>
                  <input
                    id="att-note"
                    type="text"
                    value={attNote}
                    onChange={(e) => setAttNote(e.target.value)}
                    placeholder="e.g. Supervisor sheet verified"
                    className="mt-1 w-full rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-3 py-1.5"
                  />
                </div>
                <button
                  type="submit"
                  className="rounded-[var(--ycs-radius-control)] bg-[var(--ycs-color-primary)] px-4 py-2 font-semibold text-white hover:bg-[var(--ycs-color-primary-hover)] whitespace-nowrap"
                >
                  Log Attendance Entry
                </button>
              </form>
            </section>

            <section className="rounded-[var(--ycs-radius-card)] border border-[var(--ycs-color-border)] bg-white lg:col-span-8">
              <div className="border-b border-[var(--ycs-color-border)] px-6 py-4">
                <h2 className="text-base font-semibold text-[var(--ycs-color-primary)]">
                  Attendance Ledger ({attendanceRecords.length})
                </h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] text-[var(--ycs-color-muted)]">
                      <th className="px-6 py-3 font-semibold">Ref &amp; Date</th>
                      <th className="px-4 py-3 font-semibold">Worker</th>
                      <th className="px-4 py-3 font-semibold">Source &amp; Note</th>
                      <th className="px-6 py-3 font-semibold">Verification</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--ycs-color-border)]">
                    {attendanceRecords.map((rec) => (
                      <tr key={rec.id}>
                        <td className="px-6 py-3 font-mono-tabular text-[var(--ycs-color-primary)]">
                          <span className="block font-semibold">{rec.referenceCode}</span>
                          <span className="text-[var(--ycs-color-muted)]">{rec.workDate}</span>
                        </td>
                        <td className="px-4 py-3">
                          <span className="block font-medium text-[var(--ycs-color-primary)]">
                            {rec.workerName}
                          </span>
                          <span className="text-[var(--ycs-color-muted)]">
                            {rec.clientOrganization}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-[var(--ycs-color-muted)]">
                          <span className="block font-medium text-[var(--ycs-color-text)]">
                            {rec.source}
                          </span>
                          <span>{rec.note}</span>
                        </td>
                        <td className="px-6 py-3">
                          <select
                            aria-label={`Attendance status for ${rec.referenceCode}`}
                            value={rec.status}
                            onChange={(e) =>
                              void setAttendanceStatus(
                                rec.id,
                                e.target.value as AttendanceRecordStatus,
                              )
                            }
                            className="rounded-md border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-2 py-1 text-xs font-semibold text-[var(--ycs-color-primary)]"
                          >
                            {ATTENDANCE_STATUSES.map((st) => (
                              <option key={st} value={st}>
                                {st}
                              </option>
                            ))}
                          </select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </div>

          <section className="rounded-[var(--ycs-radius-card)] border border-[var(--ycs-color-border)] bg-white">
            <div className="border-b border-[var(--ycs-color-border)] px-6 py-4">
              <h2 className="text-base font-semibold text-[var(--ycs-color-primary)]">
                Leave Approval Queue ({leaveRequests.length})
              </h2>
              <p className="text-xs text-[var(--ycs-color-muted)]">
                Approving paid leave automatically credits an On Leave ledger entry and updates payable payroll days. Approved payroll cycles remain immutable.
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] text-[var(--ycs-color-muted)]">
                    <th className="px-6 py-3 font-semibold">Reference</th>
                    <th className="px-4 py-3 font-semibold">Worker &amp; Organization</th>
                    <th className="px-4 py-3 font-semibold">Leave Window</th>
                    <th className="px-4 py-3 font-semibold">Type &amp; Summary</th>
                    <th className="px-6 py-3 font-semibold">Decision</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--ycs-color-border)]">
                  {leaveRequests.map((lev) => (
                    <tr key={lev.id}>
                      <td className="px-6 py-3 font-mono-tabular font-semibold text-[var(--ycs-color-primary)]">
                        {lev.referenceCode}
                      </td>
                      <td className="px-4 py-3">
                        <span className="block font-medium text-[var(--ycs-color-primary)]">
                          {lev.workerName}
                        </span>
                        <span className="text-[var(--ycs-color-muted)]">
                          {lev.clientOrganization}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-mono-tabular text-[var(--ycs-color-muted)]">
                        {lev.startDate} → {lev.endDate} ({lev.daysRequested}d)
                      </td>
                      <td className="px-4 py-3">
                        <span className="block font-medium text-[var(--ycs-color-primary)]">
                          {lev.leaveType}
                        </span>
                        <span className="text-[var(--ycs-color-muted)]">
                          {lev.reasonSummary}
                        </span>
                      </td>
                      <td className="px-6 py-3">
                        <select
                          aria-label={`Leave status for ${lev.referenceCode}`}
                          value={lev.status}
                          onChange={(e) =>
                            void setLeaveStatus(
                              lev.id,
                              e.target.value as LeaveRequestStatus,
                            )
                          }
                          className="rounded-md border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-2 py-1 text-xs font-semibold text-[var(--ycs-color-primary)]"
                        >
                          {LEAVE_STATUSES.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* INR Payroll Preparation */}
          <div className="grid gap-6 lg:grid-cols-12">
            <section className="rounded-[var(--ycs-radius-card)] border border-[var(--ycs-color-border)] bg-white p-6 lg:col-span-4">
              <h2 className="text-base font-semibold text-[var(--ycs-color-primary)]">
                Prepare Monthly INR Payroll
              </h2>
              <form onSubmit={handleCreatePayroll} className="mt-4 space-y-3 text-xs">
                <div>
                  <label htmlFor="pay-asg" className="block font-semibold text-[var(--ycs-color-primary)]">
                    Assignment
                  </label>
                  <select
                    id="pay-asg"
                    value={activePayrollAssignmentId}
                    onChange={(e) => setPayAsgId(e.target.value)}
                    className="mt-1 w-full rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-3 py-1.5"
                  >
                    {assignments.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.workerName} ({a.clientOrganization})
                      </option>
                    ))}
                  </select>
                </div>
                {activeAttendanceSummary && (
                  <div className="rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] p-3">
                    <p className="font-semibold text-[var(--ycs-color-primary)]">
                      Verified Ledger ({activeAttendanceSummary.periodLabel})
                    </p>
                    <p className="mt-1 font-mono-tabular text-[var(--ycs-color-muted)]">
                      Worked: {activeAttendanceSummary.presentUnits}d · Paid leave:{" "}
                      {activeAttendanceSummary.approvedPaidLeaveDays}d · Payable:{" "}
                      {activeAttendanceSummary.effectivePayablePresentDays}d
                    </p>
                  </div>
                )}
                <div>
                  <label htmlFor="pay-period" className="block font-semibold text-[var(--ycs-color-primary)]">
                    Pay period
                  </label>
                  <input
                    id="pay-period"
                    type="text"
                    value={payPeriod}
                    onChange={(e) => setPayPeriod(e.target.value)}
                    className="mt-1 w-full rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-3 py-1.5"
                  />
                </div>
                <div className="grid gap-3 grid-cols-2">
                  <div>
                    <label htmlFor="pay-days" className="block font-semibold text-[var(--ycs-color-primary)]">
                      Payable days
                    </label>
                    <input
                      id="pay-days"
                      type="number"
                      value={payPayableDays}
                      onChange={(e) => setPayPayableDays(e.target.value)}
                      className="mt-1 w-full rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-2 py-1.5"
                    />
                  </div>
                  <div>
                    <label htmlFor="pay-present" className="block font-semibold text-[var(--ycs-color-primary)]">
                      Present days
                    </label>
                    <input
                      id="pay-present"
                      type="number"
                      step="0.5"
                      value={payPresentDays}
                      onChange={(e) => setPayPresentDays(e.target.value)}
                      className="mt-1 w-full rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-2 py-1.5"
                    />
                  </div>
                </div>
                <div className="grid gap-3 grid-cols-3">
                  <div>
                    <label htmlFor="pay-tds" className="block font-semibold text-[var(--ycs-color-primary)]">
                      TDS (INR)
                    </label>
                    <input
                      id="pay-tds"
                      type="number"
                      min="0"
                      value={payTdsInr}
                      onChange={(e) => setPayTdsInr(e.target.value)}
                      className="mt-1 w-full rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-2 py-1.5"
                    />
                  </div>
                  <div>
                    <label htmlFor="pay-other-ded" className="block font-semibold text-[var(--ycs-color-primary)]">
                      Other Ded.
                    </label>
                    <input
                      id="pay-other-ded"
                      type="number"
                      min="0"
                      value={payOtherDedInr}
                      onChange={(e) => setPayOtherDedInr(e.target.value)}
                      className="mt-1 w-full rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-2 py-1.5"
                    />
                  </div>
                  <div>
                    <label htmlFor="pay-ded" className="block font-semibold text-[var(--ycs-color-primary)]">
                      Override Ded.
                    </label>
                    <input
                      id="pay-ded"
                      type="number"
                      min="0"
                      placeholder="Auto"
                      value={payDeductionsInr}
                      onChange={(e) => setPayDeductionsInr(e.target.value)}
                      className="mt-1 w-full rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-2 py-1.5"
                    />
                  </div>
                </div>
                <label className="flex items-center gap-2 text-[11px] text-[var(--ycs-color-muted)]">
                  <input
                    type="checkbox"
                    checked={payEpfCapped}
                    onChange={(e) => setPayEpfCapped(e.target.checked)}
                    className="h-3.5 w-3.5 rounded border-[var(--ycs-color-border)]"
                  />
                  <span>Cap EPF wage ceiling at ₹15,000 basic (leave Override Ded. blank for auto EPF 12% + ESIC 0.75% + WB PT)</span>
                </label>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => void handlePreparePayrollFromAttendance()}
                    className="rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-primary)] bg-white px-3 py-2 font-semibold text-[var(--ycs-color-primary)] hover:bg-[var(--ycs-color-surface)] whitespace-nowrap"
                  >
                    Prepare from Verified Ledger
                  </button>
                  <button
                    type="submit"
                    className="rounded-[var(--ycs-radius-control)] bg-[var(--ycs-color-primary)] px-4 py-2 font-semibold text-white hover:bg-[var(--ycs-color-primary-hover)] whitespace-nowrap"
                  >
                    Calculate &amp; Add Draft
                  </button>
                </div>
              </form>
            </section>

            <section className="rounded-[var(--ycs-radius-card)] border border-[var(--ycs-color-border)] bg-white lg:col-span-8">
              <div className="border-b border-[var(--ycs-color-border)] px-6 py-4">
                <h2 className="text-base font-semibold text-[var(--ycs-color-primary)]">
                  Attendance &amp; INR Payroll Preparation Register
                </h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] text-[var(--ycs-color-muted)]">
                      <th className="px-6 py-3 font-semibold">Ref</th>
                      <th className="px-4 py-3 font-semibold">Worker &amp; Statutory</th>
                      <th className="px-4 py-3 text-right font-semibold">Attendance</th>
                      <th className="px-4 py-3 text-right font-semibold">Gross / Ded.</th>
                      <th className="px-4 py-3 text-right font-semibold">Net INR</th>
                      <th className="px-6 py-3 font-semibold">Verification &amp; Slip</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--ycs-color-border)]">
                    {payrollRuns.map((run) => (
                      <tr key={run.id}>
                        <td className="px-6 py-3 font-mono-tabular font-medium text-[var(--ycs-color-primary)]">
                          {run.referenceCode}
                        </td>
                        <td className="px-4 py-3">
                          <span className="block font-medium text-[var(--ycs-color-primary)]">
                            {run.workerName}
                          </span>
                          <span className="block text-[var(--ycs-color-muted)]">
                            {run.periodLabel} · {run.clientOrganization}
                          </span>
                          {run.statutoryBreakdown && (
                            <span className="block font-mono-tabular text-[11px] text-[var(--ycs-color-muted)]">
                              EPF {formatInr(run.statutoryBreakdown.employeeEpfInr)} · ESIC{" "}
                              {formatInr(run.statutoryBreakdown.employeeEsicInr)} · PT{" "}
                              {formatInr(run.statutoryBreakdown.professionalTaxInr)}
                            </span>
                          )}
                          {run.attendanceSourceNote && (
                            <span className="block text-[11px] text-[var(--ycs-color-success)]">
                              {run.attendanceSourceNote}
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right font-mono-tabular text-[var(--ycs-color-muted)]">
                          {run.presentDays}/{run.payableDays} d
                        </td>
                        <td className="px-4 py-3 text-right font-mono-tabular text-[var(--ycs-color-text)]">
                          <span className="block">{formatInr(run.grossInr)}</span>
                          <span className="block text-[11px] text-[var(--ycs-color-danger)]">
                            -{formatInr(run.deductionsInr)}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right font-mono-tabular font-semibold text-[var(--ycs-color-primary)]">
                          {formatInr(run.netPayableInr)}
                        </td>
                        <td className="px-6 py-3">
                          <div className="flex items-center gap-2">
                            <select
                              aria-label={`Payroll status for ${run.referenceCode}`}
                              value={run.status}
                              onChange={(e) =>
                                void setPayrollStatus(
                                  run.id,
                                  e.target.value as PayrollStatus,
                                )
                              }
                              className="rounded-md border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-2 py-1 text-xs font-semibold text-[var(--ycs-color-primary)]"
                            >
                              {PAYROLL_STATUSES.map((s) => (
                                <option key={s} value={s}>
                                  {s}
                                </option>
                              ))}
                            </select>
                            <button
                              type="button"
                              onClick={() => setSelectedPayroll(run)}
                              className="font-semibold text-[var(--ycs-color-info)] hover:underline underline-offset-4 whitespace-nowrap"
                            >
                              Slip
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        </div>
      )}

      {/* TAB 3: TRAINING COHORTS & PARTNERS */}
      {activeTab === "training" && (
        <div className="space-y-8">
          <section className="rounded-[var(--ycs-radius-card)] border border-[var(--ycs-color-border)] bg-white">
            <div className="border-b border-[var(--ycs-color-border)] px-6 py-4">
              <h2 className="text-base font-semibold text-[var(--ycs-color-primary)]">
                Training Cohort Registrations ({trainingRegistrations.length})
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] text-[var(--ycs-color-muted)]">
                    <th className="px-6 py-3 font-semibold">Reference</th>
                    <th className="px-4 py-3 font-semibold">Learner</th>
                    <th className="px-4 py-3 font-semibold">Programme</th>
                    <th className="px-4 py-3 font-semibold">City</th>
                    <th className="px-6 py-3 font-semibold">Seat Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--ycs-color-border)]">
                  {trainingRegistrations.map((reg) => (
                    <tr key={reg.id}>
                      <td className="px-6 py-3 font-mono-tabular font-medium text-[var(--ycs-color-primary)]">
                        {reg.referenceCode}
                      </td>
                      <td className="px-4 py-3">
                        <span className="block font-medium text-[var(--ycs-color-primary)]">
                          {reg.learnerName}
                        </span>
                        <span className="text-[var(--ycs-color-muted)]">
                          {reg.learnerEmail}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-[var(--ycs-color-text)]">
                        {reg.programmeTitle}
                      </td>
                      <td className="px-4 py-3 text-[var(--ycs-color-muted)]">
                        {reg.city}
                      </td>
                      <td className="px-6 py-3">
                        <select
                          aria-label={`Training status for ${reg.referenceCode}`}
                          value={reg.status}
                          onChange={(e) =>
                            void setTrainingRegStatus(
                              reg.id,
                              e.target.value as TrainingRegistrationStatus,
                            )
                          }
                          className="rounded-md border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-2 py-1 text-xs font-semibold text-[var(--ycs-color-primary)]"
                        >
                          {TRAINING_STATUSES.map((s) => (
                            <option key={s} value={s}>
                              {s}
                            </option>
                          ))}
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <div className="grid gap-6 lg:grid-cols-12">
            <section className="rounded-[var(--ycs-radius-card)] border border-[var(--ycs-color-border)] bg-white p-6 lg:col-span-5">
              <h2 className="text-base font-semibold text-[var(--ycs-color-primary)]">
                Log Partner Referral
              </h2>
              <form onSubmit={handleCreatePartner} className="mt-4 space-y-3 text-xs">
                <div>
                  <label htmlFor="prt-name" className="block font-semibold text-[var(--ycs-color-primary)]">
                    Partner organization
                  </label>
                  <input
                    id="prt-name"
                    type="text"
                    required
                    value={prtName}
                    onChange={(e) => setPrtName(e.target.value)}
                    className="mt-1 w-full rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-3 py-1.5"
                  />
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor="prt-email" className="block font-semibold text-[var(--ycs-color-primary)]">
                      Contact email
                    </label>
                    <input
                      id="prt-email"
                      type="email"
                      required
                      value={prtEmail}
                      onChange={(e) => setPrtEmail(e.target.value)}
                      className="mt-1 w-full rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-3 py-1.5"
                    />
                  </div>
                  <div>
                    <label htmlFor="prt-reg" className="block font-semibold text-[var(--ycs-color-primary)]">
                      Region
                    </label>
                    <input
                      id="prt-reg"
                      type="text"
                      required
                      value={prtRegion}
                      onChange={(e) => setPrtRegion(e.target.value)}
                      className="mt-1 w-full rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-3 py-1.5"
                    />
                  </div>
                </div>
                <div>
                  <label htmlFor="prt-ent" className="block font-semibold text-[var(--ycs-color-primary)]">
                    Referred organization or cohort
                  </label>
                  <input
                    id="prt-ent"
                    type="text"
                    required
                    value={prtEntity}
                    onChange={(e) => setPrtEntity(e.target.value)}
                    className="mt-1 w-full rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-3 py-1.5"
                  />
                </div>
                <button
                  type="submit"
                  className="rounded-[var(--ycs-radius-control)] bg-[var(--ycs-color-primary)] px-4 py-2 font-semibold text-white hover:bg-[var(--ycs-color-primary-hover)] whitespace-nowrap"
                >
                  Add Partner Referral
                </button>
              </form>
            </section>

            <section className="rounded-[var(--ycs-radius-card)] border border-[var(--ycs-color-border)] bg-white lg:col-span-7">
              <div className="border-b border-[var(--ycs-color-border)] px-6 py-4">
                <h2 className="text-base font-semibold text-[var(--ycs-color-primary)]">
                  Recruitment &amp; Placement Partners ({partners.length})
                </h2>
              </div>
              <div className="divide-y divide-[var(--ycs-color-border)]">
                {partners.map((p) => (
                  <div key={p.id} className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 text-xs">
                    <div>
                      <p className="font-mono-tabular font-semibold text-[var(--ycs-color-primary)]">
                        {p.referenceCode} · {p.partnerName}
                      </p>
                      <p className="mt-0.5 text-[var(--ycs-color-muted)]">
                        {p.referredEntity} · {p.region} · {p.commissionModel}
                      </p>
                    </div>
                    <select
                      aria-label={`Partner status for ${p.referenceCode}`}
                      value={p.status}
                      onChange={(e) =>
                        void setPartnerStatus(p.id, e.target.value as PartnerStatus)
                      }
                      className="rounded-md border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-2 py-1 text-xs font-semibold text-[var(--ycs-color-primary)]"
                    >
                      {PARTNER_STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </div>
      )}

      {/* TAB 4: EDITORIAL & BLOG CMS */}
      {activeTab === "editorial" && (
        <div className="grid gap-6 lg:grid-cols-12">
          <section className="rounded-[var(--ycs-radius-card)] border border-[var(--ycs-color-border)] bg-white p-6 lg:col-span-5">
            <h2 className="text-base font-semibold text-[var(--ycs-color-primary)]">
              Draft Structured Article
            </h2>
            <p className="mt-1 text-xs text-[var(--ycs-color-muted)]">
              Only articles marked published appear on /blog and the XML sitemap. Separate paragraphs with blank lines.
            </p>
            <form onSubmit={handleCreateBlog} className="mt-4 space-y-3 text-xs">
              <div>
                <label
                  htmlFor="blog-title"
                  className="block font-semibold text-[var(--ycs-color-primary)]"
                >
                  Article title
                </label>
                <input
                  id="blog-title"
                  type="text"
                  required
                  value={blogTitle}
                  onChange={(e) => setBlogTitle(e.target.value)}
                  placeholder="e.g. Verification Standards for Regional Plant Hiring"
                  className="mt-1 w-full rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-3 py-1.5"
                />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="blog-cat"
                    className="block font-semibold text-[var(--ycs-color-primary)]"
                  >
                    Category
                  </label>
                  <select
                    id="blog-cat"
                    value={blogCategory}
                    onChange={(e) =>
                      setBlogCategory(e.target.value as BlogArticleCategory)
                    }
                    className="mt-1 w-full rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-3 py-1.5"
                  >
                    {BLOG_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label
                    htmlFor="blog-status"
                    className="block font-semibold text-[var(--ycs-color-primary)]"
                  >
                    Initial stage
                  </label>
                  <select
                    id="blog-status"
                    value={blogInitialStatus}
                    onChange={(e) =>
                      setBlogInitialStatus(e.target.value as BlogArticleStatus)
                    }
                    className="mt-1 w-full rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-3 py-1.5"
                  >
                    {BLOG_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label
                  htmlFor="blog-summary"
                  className="block font-semibold text-[var(--ycs-color-primary)]"
                >
                  Executive summary
                </label>
                <textarea
                  id="blog-summary"
                  rows={2}
                  required
                  value={blogSummary}
                  onChange={(e) => setBlogSummary(e.target.value)}
                  placeholder="Concise 1–2 sentence editorial brief (min 20 characters)"
                  className="mt-1 w-full rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-3 py-1.5"
                />
              </div>
              <div>
                <label
                  htmlFor="blog-body"
                  className="block font-semibold text-[var(--ycs-color-primary)]"
                >
                  Article body paragraphs
                </label>
                <textarea
                  id="blog-body"
                  rows={5}
                  required
                  value={blogBody}
                  onChange={(e) => setBlogBody(e.target.value)}
                  placeholder="Write plain text paragraphs separated by a blank line."
                  className="mt-1 w-full rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-3 py-1.5"
                />
              </div>
              <button
                type="submit"
                className="rounded-[var(--ycs-radius-control)] bg-[var(--ycs-color-primary)] px-4 py-2 font-semibold text-white hover:bg-[var(--ycs-color-primary-hover)] whitespace-nowrap"
              >
                Save Editorial Article
              </button>
            </form>
          </section>

          <section className="rounded-[var(--ycs-radius-card)] border border-[var(--ycs-color-border)] bg-white lg:col-span-7">
            <div className="border-b border-[var(--ycs-color-border)] px-6 py-4">
              <h2 className="text-base font-semibold text-[var(--ycs-color-primary)]">
                Blog &amp; Advisory Content Queue ({blogArticles.length})
              </h2>
            </div>
            <div className="divide-y divide-[var(--ycs-color-border)]">
              {blogArticles.map((article) => (
                <div
                  key={article.id}
                  className="flex flex-wrap items-start justify-between gap-4 px-6 py-4 text-xs"
                >
                  <div className="min-w-0 flex-1">
                    {article.status === "published" ? (
                      <Link
                        href={`/blog/${article.slug}`}
                        className="font-semibold text-[var(--ycs-color-primary)] hover:underline underline-offset-4"
                      >
                        {article.title}
                      </Link>
                    ) : (
                      <p className="font-semibold text-[var(--ycs-color-primary)]">
                        {article.title}
                      </p>
                    )}
                    <p className="mt-1 text-[var(--ycs-color-muted)]">
                      {article.category} · {article.publishedAt} · {article.readTimeLabel}
                    </p>
                    <p className="mt-1.5 text-[var(--ycs-color-muted)]">
                      {article.summary}
                    </p>
                  </div>
                  <select
                    aria-label={`Publication stage for ${article.title}`}
                    value={article.status}
                    onChange={(e) =>
                      void setBlogStatus(
                        article.id,
                        e.target.value as BlogArticleStatus,
                      )
                    }
                    className="rounded-md border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-2 py-1 text-xs font-semibold text-[var(--ycs-color-primary)]"
                  >
                    {BLOG_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}
      <DocumentStatementModal
        target={
          selectedPayroll
            ? {
                kind: "payslip",
                payroll: selectedPayroll,
                assignment: assignments.find(
                  (a) => a.id === selectedPayroll.assignmentId,
                ),
              }
            : null
        }
        onClose={() => setSelectedPayroll(null)}
      />
    </div>
  );
}

