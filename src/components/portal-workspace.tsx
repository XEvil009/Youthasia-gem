"use client";

import Link from "next/link";
import { Suspense, useState, type FormEvent } from "react";
import { AuthGatePanel } from "./auth-gate-panel";
import { useAuth, type AuthRole } from "./auth-provider";
import { ArrowRightIcon, CheckIcon } from "./icons";
import { AccountSecurityPanel } from "./portal/account-security-panel";
import { AdminGovernanceView } from "./portal/admin-governance-view";
import { CandidatePortalView } from "./portal/candidate-portal-view";
import { EmployerPortalView } from "./portal/employer-portal-view";
import { NotificationsCenterPanel } from "./portal/notifications-center-panel";
import { PortalSearchBar } from "./portal/portal-search-bar";
import { StaffRecruitmentView } from "./portal/staff-recruitment-view";
import { useWorkspaceStore } from "./workspace-store-provider";

const ROLE_LABELS: Record<AuthRole, string> = {
  candidate: "Candidate Portal",
  employer: "Employer Portal",
  staff: "Staff Operations",
  admin: "Admin & Governance",
};

const ROLE_DISPLAY_NAMES: Record<AuthRole, string> = {
  candidate: "Candidate",
  employer: "Employer Partner",
  staff: "Staff Coordinator",
  admin: "Administrator",
};

function PortalWorkspaceInner() {
  const { user, isLoading, verifyEmail, resendVerification, logout } = useAuth();

  const {
    jobs,
    enquiries,
    applications,
    requirements,
    interviews,
    supportTickets,
    isHydrated,
  } = useWorkspaceStore();

  const [adminViewMode, setAdminViewMode] = useState<"admin" | "staff">("admin");
  const [showSecurityPanel, setShowSecurityPanel] = useState(false);
  const [verifyCode, setVerifyCode] = useState("");
  const [verifyError, setVerifyError] = useState<string | null>(null);
  const [verifyMessage, setVerifyMessage] = useState<string | null>(null);
  const [resending, setResending] = useState(false);

  if (isLoading) {
    return (
      <div className="mx-auto max-w-[1200px] px-5 py-12 sm:px-8">
        <div className="h-72 animate-pulse rounded-[var(--ycs-radius-card)] border border-[var(--ycs-color-border)] bg-white" />
      </div>
    );
  }

  // Strict session gate: unauthenticated users cannot inspect operational tabs or records
  if (!user) {
    return (
      <div className="mx-auto max-w-[1200px] px-5 py-12 sm:px-8">
        <AuthGatePanel />
      </div>
    );
  }

  const activeRoleView: AuthRole =
    user.role === "admin" ? adminViewMode : user.role;

  const allowedTabs: readonly AuthRole[] =
    user.role === "admin" ? ["admin", "staff"] : [user.role];

  const isEmailGated =
    !user.emailVerified || user.accountStatus === "pending_verification";

  const handleVerifyEmail = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setVerifyError(null);
    setVerifyMessage(null);
    const res = await verifyEmail(verifyCode);
    if (!res.ok) {
      setVerifyError(res.error);
      return;
    }
    setVerifyMessage("Email verified successfully. Workspace unlocked.");
    setVerifyCode("");
  };

  const handleResendCode = async () => {
    setVerifyError(null);
    setVerifyMessage(null);
    setResending(true);
    const res = await resendVerification();
    setResending(false);
    if (!res.ok) {
      setVerifyError(res.error ?? "Unable to resend verification code.");
      return;
    }
    setVerifyMessage(res.message ?? "Fresh verification code dispatched.");
  };

  return (
    <div className="mx-auto max-w-[1400px] px-5 py-8 sm:px-8">
      <div className="grid gap-8 lg:grid-cols-12">
        {/* Sidebar Navigation (role-gated strictly to user's verified privilege) */}
        <aside className="lg:col-span-3 space-y-5">
          <div className="rounded-[var(--ycs-radius-card)] border border-[var(--ycs-color-border)] bg-white p-5">
            <p className="text-xs font-semibold tracking-wider text-[var(--ycs-color-muted)] uppercase">
              Active Session
            </p>
            <p className="mt-2 text-sm font-semibold text-[var(--ycs-color-primary)]">
              {user.fullName}
            </p>
            <p className="text-xs text-[var(--ycs-color-muted)] break-all">
              {user.email}
            </p>
            {user.organizationName && (
              <p className="mt-1 text-xs font-medium text-[var(--ycs-color-text)]">
                {user.organizationName}
                {user.role === "employer" && user.organizationId ? (
                  <span className="block font-mono-tabular text-[11px] text-[var(--ycs-color-muted)]">
                    Tenant ID: {user.organizationId}
                  </span>
                ) : null}
              </p>
            )}
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--ycs-color-border)] pt-3 text-xs">
              <span className="font-semibold text-[var(--ycs-color-primary)]">
                {ROLE_DISPLAY_NAMES[user.role]}
              </span>
              <span
                className={`font-semibold ${
                  user.accountStatus === "active"
                    ? "text-[var(--ycs-color-success)]"
                    : user.accountStatus === "pending_review" ||
                        user.accountStatus === "pending_verification"
                      ? "text-[var(--ycs-color-warning)]"
                      : "text-[var(--ycs-color-danger)]"
                }`}
              >
                {user.accountStatus === "active"
                  ? "Active"
                  : user.accountStatus === "pending_verification"
                    ? "Verify Email"
                    : user.accountStatus === "pending_review"
                      ? "Pending Review"
                      : "Suspended"}
              </span>
            </div>

            <button
              type="button"
              onClick={() => void logout()}
              className="mt-4 w-full rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-3 py-2 text-xs font-semibold text-[var(--ycs-color-primary)] hover:border-[var(--ycs-color-primary)]"
            >
              Sign Out
            </button>
          </div>

          <div className="rounded-[var(--ycs-radius-card)] border border-[var(--ycs-color-border)] bg-white p-5">
            <p className="text-xs font-semibold tracking-wider text-[var(--ycs-color-muted)] uppercase">
              Authorized Workspace
            </p>
            <nav aria-label="Workspace portals" className="mt-3 space-y-1.5">
              {allowedTabs.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => {
                    setShowSecurityPanel(false);
                    if (user.role === "admin" && (item === "admin" || item === "staff")) {
                      setAdminViewMode(item);
                    }
                  }}
                  className={`flex w-full items-center justify-between rounded-[var(--ycs-radius-control)] px-3.5 py-2.5 text-left text-sm font-semibold transition-colors whitespace-nowrap ${
                    !showSecurityPanel && activeRoleView === item
                      ? "bg-[var(--ycs-color-primary)] text-white"
                      : "text-[var(--ycs-color-text)] hover:bg-[var(--ycs-color-surface)]"
                  }`}
                >
                  <span>{ROLE_LABELS[item]}</span>
                </button>
              ))}
              <button
                type="button"
                onClick={() => setShowSecurityPanel(true)}
                className={`flex w-full items-center justify-between rounded-[var(--ycs-radius-control)] px-3.5 py-2.5 text-left text-sm font-semibold transition-colors whitespace-nowrap ${
                  showSecurityPanel
                    ? "bg-[var(--ycs-color-primary)] text-white"
                    : "text-[var(--ycs-color-text)] hover:bg-[var(--ycs-color-surface)]"
                }`}
              >
                <span>Security &amp; DPDP Privacy</span>
              </button>
            </nav>

            <div className="mt-6 border-t border-[var(--ycs-color-border)] pt-5">
              <p className="text-xs font-semibold tracking-wider text-[var(--ycs-color-muted)] uppercase">
                Quick Actions
              </p>
              <ul className="mt-3 space-y-2 text-xs font-medium text-[var(--ycs-color-primary)]">
                <li>
                  <Link href="/jobs" className="hover:underline underline-offset-4">
                    Browse Approved Jobs
                  </Link>
                </li>
                <li>
                  <Link href="/for-employers" className="hover:underline underline-offset-4">
                    Submit Hiring Requirement
                  </Link>
                </li>
                <li>
                  <Link href="/training" className="hover:underline underline-offset-4">
                    Register for Training Cohort
                  </Link>
                </li>
                <li>
                  <Link href="/#contact-enquiry" className="hover:underline underline-offset-4">
                    Log New Enquiry
                  </Link>
                </li>
              </ul>
            </div>
          </div>
        </aside>

        {/* Main Workspace Content */}
        <div className="lg:col-span-9">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--ycs-color-border)] pb-5">
            <div>
              <p className="text-xs text-[var(--ycs-color-muted)]">
                <span>YCS Workspace</span>
                <span aria-hidden="true"> / </span>
                <span className="font-semibold text-[var(--ycs-color-primary)]">
                  {ROLE_LABELS[activeRoleView]}
                </span>
              </p>
              <h1 className="mt-1 font-display text-3xl font-semibold text-[var(--ycs-color-primary)]">
                {ROLE_LABELS[activeRoleView]}
              </h1>
            </div>

            {activeRoleView === "employer" ? (
              <Link
                href="/for-employers"
                className="inline-flex items-center gap-1.5 rounded-[var(--ycs-radius-control)] bg-[var(--ycs-color-primary)] px-4 py-2 text-xs font-semibold text-white hover:bg-[var(--ycs-color-primary-hover)] whitespace-nowrap shrink-0"
              >
                <span>New Hiring Requirement</span>
                <ArrowRightIcon className="h-3.5 w-3.5" />
              </Link>
            ) : (
              <Link
                href="/jobs"
                className="inline-flex items-center gap-1.5 rounded-[var(--ycs-radius-control)] bg-[var(--ycs-color-primary)] px-4 py-2 text-xs font-semibold text-white hover:bg-[var(--ycs-color-primary-hover)] whitespace-nowrap shrink-0"
              >
                <span>Explore Jobs</span>
                <ArrowRightIcon className="h-3.5 w-3.5" />
              </Link>
            )}
          </div>

          {/* Email Verification Banner if unverified */}
          {isEmailGated && (
            <div className="mt-5 rounded-[var(--ycs-radius-card)] border border-[var(--ycs-color-warning)]/35 bg-amber-50/75 p-4 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="font-semibold text-[var(--ycs-color-primary)]">
                    Verify your email address to activate portal access
                  </p>
                  <p className="mt-0.5 text-[var(--ycs-color-muted)]">
                    Enter the 6-digit verification code sent to{" "}
                    <span className="font-medium text-[var(--ycs-color-primary)]">
                      {user.email}
                    </span>
                    .
                  </p>
                </div>
                <form onSubmit={handleVerifyEmail} className="flex flex-wrap items-center gap-2">
                  <input
                    aria-label="6-digit verification code"
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    required
                    value={verifyCode}
                    onChange={(e) => setVerifyCode(e.target.value)}
                    placeholder="6-digit code"
                    className="w-28 rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-white px-3 py-1.5 font-mono-tabular text-xs"
                  />
                  <button
                    type="submit"
                    className="rounded-[var(--ycs-radius-control)] bg-[var(--ycs-color-primary)] px-3 py-1.5 font-semibold text-white whitespace-nowrap"
                  >
                    Verify
                  </button>
                  <button
                    type="button"
                    disabled={resending}
                    onClick={() => void handleResendCode()}
                    className="rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-white px-3 py-1.5 font-semibold text-[var(--ycs-color-primary)] hover:border-[var(--ycs-color-primary)] disabled:opacity-60 whitespace-nowrap"
                  >
                    {resending ? "Sending..." : "Resend Code"}
                  </button>
                </form>
              </div>
              {verifyError && (
                <p className="mt-2 text-[var(--ycs-color-danger)]">{verifyError}</p>
              )}
            </div>
          )}

          {verifyMessage && (
            <div
              role="status"
              className="mt-4 flex items-center gap-2 rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-success)]/30 bg-emerald-50 px-4 py-2 text-xs font-medium text-[var(--ycs-color-success)]"
            >
              <CheckIcon className="h-4 w-4 shrink-0" />
              <span>{verifyMessage}</span>
            </div>
          )}

          {user.role === "employer" && user.accountStatus === "pending_review" && user.emailVerified && (
            <div className="mt-5 rounded-[var(--ycs-radius-card)] border border-[var(--ycs-color-border)] bg-white px-5 py-4 text-xs text-[var(--ycs-color-muted)]">
              <span className="font-semibold text-[var(--ycs-color-primary)]">
                Employer Account Verification Pending:
              </span>{" "}
              Your organization can submit new hiring mandates now. Candidate shortlists, interviews, staffing deployments, and GST invoices unlock once a YCS administrator activates your employer account.
            </div>
          )}

          {(user.role === "admin" || user.role === "staff") &&
            user.emailVerified &&
            !user.mfaEnabled &&
            !showSecurityPanel && (
              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-[var(--ycs-radius-card)] border border-[var(--ycs-color-warning)]/40 bg-amber-50/75 px-5 py-3.5 text-xs">
                <p className="text-[var(--ycs-color-primary)]">
                  <span className="font-semibold">Recommended Security Action:</span>{" "}
                  Protect your {user.role} account by enabling Two-Factor Authentication (TOTP MFA).
                </p>
                <button
                  type="button"
                  onClick={() => setShowSecurityPanel(true)}
                  className="rounded-[var(--ycs-radius-control)] bg-[var(--ycs-color-primary)] px-3.5 py-1.5 font-semibold text-white hover:bg-[var(--ycs-color-primary-hover)] whitespace-nowrap"
                >
                  Configure MFA
                </button>
              </div>
            )}

          {isEmailGated ? (
            <div className="mt-6 rounded-[var(--ycs-radius-card)] border border-[var(--ycs-color-border)] bg-white p-8 text-center">
              <h2 className="font-display text-xl font-semibold text-[var(--ycs-color-primary)]">
                Email Confirmation Required
              </h2>
              <p className="mx-auto mt-2 max-w-lg text-xs leading-relaxed text-[var(--ycs-color-muted)]">
                To protect applicant privacy and prevent unauthorized account lookups, workspace applications, interview schedules, and documents remain locked until you enter the 6-digit confirmation code sent to{" "}
                <span className="font-semibold text-[var(--ycs-color-primary)]">
                  {user.email}
                </span>
                .
              </p>
            </div>
          ) : showSecurityPanel ? (
            <div className="mt-6">
              <AccountSecurityPanel />
            </div>
          ) : !isHydrated ? (
            <div className="mt-6 space-y-4">
              <div className="h-24 animate-pulse rounded-[var(--ycs-radius-card)] bg-white border border-[var(--ycs-color-border)]" />
              <div className="h-48 animate-pulse rounded-[var(--ycs-radius-card)] bg-white border border-[var(--ycs-color-border)]" />
            </div>
          ) : (
            <div className="mt-6 space-y-8">
              <NotificationsCenterPanel />

              <PortalSearchBar
                role={activeRoleView}
                onSelectPortalResult={(item) => {
                  if (
                    user.role === "admin" &&
                    (item.domain === "jobs" ||
                      item.domain === "applications" ||
                      item.domain === "interviews" ||
                      item.domain === "requirements" ||
                      item.domain === "assignments" ||
                      item.domain === "attendance" ||
                      item.domain === "leave" ||
                      item.domain === "payroll" ||
                      item.domain === "training" ||
                      item.domain === "partners" ||
                      item.domain === "blog")
                  ) {
                    setAdminViewMode("staff");
                  }
                }}
              />

              {/* Role-scoped Summary Strip */}
              <div className="grid gap-4 sm:grid-cols-4">
                <div className="rounded-[var(--ycs-radius-card)] border border-[var(--ycs-color-border)] bg-white p-4">
                  <p className="text-xs text-[var(--ycs-color-muted)]">Published Jobs</p>
                  <p className="mt-1 font-mono-tabular text-2xl font-semibold text-[var(--ycs-color-primary)]">
                    {jobs.filter((j) => j.status === "Published").length}
                  </p>
                </div>
                <div className="rounded-[var(--ycs-radius-card)] border border-[var(--ycs-color-border)] bg-white p-4">
                  <p className="text-xs text-[var(--ycs-color-muted)]">Applications · Interviews</p>
                  <p className="mt-1 font-mono-tabular text-2xl font-semibold text-[var(--ycs-color-primary)]">
                    {applications.length} · {interviews.length}
                  </p>
                </div>
                <div className="rounded-[var(--ycs-radius-card)] border border-[var(--ycs-color-border)] bg-white p-4">
                  <p className="text-xs text-[var(--ycs-color-muted)]">Hiring Mandates</p>
                  <p className="mt-1 font-mono-tabular text-2xl font-semibold text-[var(--ycs-color-primary)]">
                    {requirements.length}
                  </p>
                </div>
                <div className="rounded-[var(--ycs-radius-card)] border border-[var(--ycs-color-border)] bg-white p-4">
                  <p className="text-xs text-[var(--ycs-color-muted)]">
                    {activeRoleView === "staff" || activeRoleView === "admin"
                      ? "Open Enquiries · Tickets"
                      : "Support Tickets"}
                  </p>
                  <p className="mt-1 font-mono-tabular text-2xl font-semibold text-[var(--ycs-color-primary)]">
                    {activeRoleView === "staff" || activeRoleView === "admin"
                      ? `${enquiries.filter((e) => e.status !== "Responded").length} · ${
                          supportTickets.filter((t) => t.status !== "Resolved").length
                        }`
                      : supportTickets.length}
                  </p>
                </div>
              </div>

              {activeRoleView === "candidate" && <CandidatePortalView />}
              {activeRoleView === "employer" && <EmployerPortalView />}
              {activeRoleView === "staff" && <StaffRecruitmentView />}
              {activeRoleView === "admin" && <AdminGovernanceView />}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function PortalWorkspace() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-[1400px] px-5 py-12 sm:px-8">
          <div className="h-64 animate-pulse rounded-[var(--ycs-radius-card)] border border-[var(--ycs-color-border)] bg-white" />
        </div>
      }
    >
      <PortalWorkspaceInner />
    </Suspense>
  );
}
