"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { ArrowRightIcon } from "./icons";
import { AdminGovernanceView } from "./portal/admin-governance-view";
import { CandidatePortalView } from "./portal/candidate-portal-view";
import { EmployerPortalView } from "./portal/employer-portal-view";
import { StaffRecruitmentView } from "./portal/staff-recruitment-view";
import { useWorkspaceStore } from "./workspace-store-provider";

type PortalRole = "candidate" | "employer" | "staff" | "admin";

const ROLE_LABELS: Record<PortalRole, string> = {
  candidate: "Candidate Portal",
  employer: "Employer Portal",
  staff: "Staff Operations",
  admin: "Admin & Governance",
};

function PortalWorkspaceInner() {
  const searchParams = useSearchParams();
  const initialRoleParam = searchParams.get("role");
  const resolvedRoleFromUrl: PortalRole =
    initialRoleParam === "employer" ||
    initialRoleParam === "staff" ||
    initialRoleParam === "admin"
      ? initialRoleParam
      : "candidate";

  const [roleOverride, setRoleOverride] = useState<PortalRole | null>(null);
  const role = roleOverride ?? resolvedRoleFromUrl;

  const {
    jobs,
    enquiries,
    applications,
    requirements,
    interviews,
    supportTickets,
    isHydrated,
  } = useWorkspaceStore();

  return (
    <div className="mx-auto max-w-[1400px] px-5 py-8 sm:px-8">
      <div className="grid gap-8 lg:grid-cols-12">
        {/* Sidebar Navigation (240-280px equivalent) */}
        <aside className="lg:col-span-3">
          <div className="rounded-[var(--ycs-radius-card)] border border-[var(--ycs-color-border)] bg-white p-5">
            <p className="text-xs font-semibold tracking-wider text-[var(--ycs-color-muted)] uppercase">
              Portal Role View
            </p>
            <nav aria-label="Workspace portals" className="mt-3 space-y-1.5">
              {(["candidate", "employer", "staff", "admin"] as const).map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setRoleOverride(item)}
                  className={`flex w-full items-center justify-between rounded-[var(--ycs-radius-control)] px-3.5 py-2.5 text-left text-sm font-semibold transition-colors whitespace-nowrap ${
                    role === item
                      ? "bg-[var(--ycs-color-primary)] text-white"
                      : "text-[var(--ycs-color-text)] hover:bg-[var(--ycs-color-surface)]"
                  }`}
                >
                  <span>{ROLE_LABELS[item]}</span>
                </button>
              ))}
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

            <div className="mt-6 border-t border-[var(--ycs-color-border)] pt-4 text-xs text-[var(--ycs-color-muted)]">
              <p>
                Interactive MVP workspace synchronized with YCS operational API routes and audit records.
              </p>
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
                  {ROLE_LABELS[role]}
                </span>
              </p>
              <h1 className="mt-1 font-display text-3xl font-semibold text-[var(--ycs-color-primary)]">
                {ROLE_LABELS[role]}
              </h1>
            </div>

            {role === "employer" ? (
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

          {!isHydrated ? (
            <div className="mt-6 space-y-4">
              <div className="h-24 animate-pulse rounded-[var(--ycs-radius-card)] bg-white border border-[var(--ycs-color-border)]" />
              <div className="h-48 animate-pulse rounded-[var(--ycs-radius-card)] bg-white border border-[var(--ycs-color-border)]" />
            </div>
          ) : (
            <div className="mt-6 space-y-8">
              {/* Live Summary Strip (tabular figures computed strictly from store) */}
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
                  <p className="text-xs text-[var(--ycs-color-muted)]">Open Enquiries · Tickets</p>
                  <p className="mt-1 font-mono-tabular text-2xl font-semibold text-[var(--ycs-color-primary)]">
                    {enquiries.filter((e) => e.status !== "Responded").length} ·{" "}
                    {supportTickets.filter((t) => t.status !== "Resolved").length}
                  </p>
                </div>
              </div>

              {role === "candidate" && <CandidatePortalView />}
              {role === "employer" && <EmployerPortalView />}
              {role === "staff" && <StaffRecruitmentView />}
              {role === "admin" && <AdminGovernanceView />}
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
