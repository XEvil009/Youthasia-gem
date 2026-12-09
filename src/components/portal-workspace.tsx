"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useState, type FormEvent } from "react";
import { YCS_JOBS } from "@/modules/platform/data";
import { formatJobCompensation } from "@/modules/platform/salary";
import type {
  ApplicationStage,
  EnquiryStatus,
  RequirementReviewStatus,
} from "@/modules/platform/types";
import { ArrowRightIcon, CheckIcon } from "./icons";
import {
  useWorkspaceStore,
  type CandidateProfileDraft,
} from "./workspace-store-provider";

type PortalRole = "candidate" | "employer" | "staff";

const ROLE_LABELS: Record<PortalRole, string> = {
  candidate: "Candidate Portal",
  employer: "Employer Portal",
  staff: "Staff Operations Queue",
};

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

function statusTone(status: string): string {
  switch (status) {
    case "Approved":
    case "Verified":
    case "Shortlisted":
    case "Interview Scheduled":
    case "Responded":
      return "text-[var(--ycs-color-success)]";
    case "Pending Review":
    case "In Review":
    case "Recruiter Screening":
      return "text-[var(--ycs-color-warning)]";
    case "Withdrawn":
      return "text-[var(--ycs-color-danger)]";
    default:
      return "text-[var(--ycs-color-info)]";
  }
}

function PortalWorkspaceInner() {
  const searchParams = useSearchParams();
  const initialRoleParam = searchParams.get("role");
  const resolvedRoleFromUrl: PortalRole =
    initialRoleParam === "employer" || initialRoleParam === "staff"
      ? initialRoleParam
      : "candidate";

  const [roleOverride, setRoleOverride] = useState<PortalRole | null>(null);
  const role = roleOverride ?? resolvedRoleFromUrl;

  const {
    savedJobIds,
    toggleSavedJob,
    candidateProfile,
    updateCandidateProfile,
    enquiries,
    applications,
    requirements,
    setApplicationStage,
    setEnquiryStatus,
    setRequirementStatus,
    isHydrated,
  } = useWorkspaceStore();

  const [profileDraft, setProfileDraft] =
    useState<CandidateProfileDraft | null>(null);
  const profileForm = profileDraft ?? candidateProfile;
  const setProfileForm = (next: CandidateProfileDraft) => setProfileDraft(next);
  const [profileSavedToast, setProfileSavedToast] = useState(false);

  const savedJobs = YCS_JOBS.filter((job) => savedJobIds.includes(job.id));

  const handleSaveProfile = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    updateCandidateProfile(profileForm);
    setProfileDraft(null);
    setProfileSavedToast(true);
    window.setTimeout(() => setProfileSavedToast(false), 3000);
  };

  const profileFieldsFilled = [
    profileForm.fullName,
    profileForm.email,
    profileForm.phone,
    profileForm.city,
    profileForm.headline,
    profileForm.experienceYears,
  ].filter((v) => v.trim().length > 0).length;

  const profileCompletionPct = Math.round(
    ((profileFieldsFilled + (profileForm.cvReady ? 1 : 0)) / 7) * 100,
  );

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
              {(["candidate", "employer", "staff"] as const).map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setRoleOverride(item)}
                  className={`flex w-full items-center justify-between rounded-[var(--ycs-radius-control)] px-3.5 py-2.5 text-left text-sm font-semibold transition-colors ${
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
                  <Link href="/#contact-enquiry" className="hover:underline underline-offset-4">
                    Log New Enquiry
                  </Link>
                </li>
              </ul>
            </div>

            <div className="mt-6 border-t border-[var(--ycs-color-border)] pt-4 text-xs text-[var(--ycs-color-muted)]">
              <p>
                Session mode: Interactive workspace baseline. Live auth &amp; PostgreSQL RLS activate once Supabase credentials are provisioned.
              </p>
            </div>
          </div>
        </aside>

        {/* Main Workspace Content */}
        <div className="lg:col-span-9">
          {/* Workspace Top Bar Contract */}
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
              {/* Summary Strip (tabular figures) */}
              <div className="grid gap-4 sm:grid-cols-4">
                <div className="rounded-[var(--ycs-radius-card)] border border-[var(--ycs-color-border)] bg-white p-4">
                  <p className="text-xs text-[var(--ycs-color-muted)]">Profile Readiness</p>
                  <p className="mt-1 font-mono-tabular text-2xl font-semibold text-[var(--ycs-color-primary)]">
                    {profileCompletionPct}%
                  </p>
                </div>
                <div className="rounded-[var(--ycs-radius-card)] border border-[var(--ycs-color-border)] bg-white p-4">
                  <p className="text-xs text-[var(--ycs-color-muted)]">Applications</p>
                  <p className="mt-1 font-mono-tabular text-2xl font-semibold text-[var(--ycs-color-primary)]">
                    {applications.length}
                  </p>
                </div>
                <div className="rounded-[var(--ycs-radius-card)] border border-[var(--ycs-color-border)] bg-white p-4">
                  <p className="text-xs text-[var(--ycs-color-muted)]">Hiring Mandates</p>
                  <p className="mt-1 font-mono-tabular text-2xl font-semibold text-[var(--ycs-color-primary)]">
                    {requirements.length}
                  </p>
                </div>
                <div className="rounded-[var(--ycs-radius-card)] border border-[var(--ycs-color-border)] bg-white p-4">
                  <p className="text-xs text-[var(--ycs-color-muted)]">Open Enquiries</p>
                  <p className="mt-1 font-mono-tabular text-2xl font-semibold text-[var(--ycs-color-primary)]">
                    {enquiries.filter((e) => e.status !== "Responded").length}
                  </p>
                </div>
              </div>

              {/* CANDIDATE PORTAL VIEW */}
              {role === "candidate" && (
                <>
                  {/* Applications Table */}
                  <section className="rounded-[var(--ycs-radius-card)] border border-[var(--ycs-color-border)] bg-white">
                    <div className="flex items-center justify-between border-b border-[var(--ycs-color-border)] px-6 py-4">
                      <div>
                        <h2 className="text-base font-semibold text-[var(--ycs-color-primary)]">
                          Submitted Applications
                        </h2>
                        <p className="text-xs text-[var(--ycs-color-muted)]">
                          Recruiter review stages update transparently without exposing internal notes.
                        </p>
                      </div>
                    </div>

                    {applications.length === 0 ? (
                      <div className="p-8 text-center">
                        <p className="text-sm text-[var(--ycs-color-muted)]">
                          No job applications submitted yet.
                        </p>
                        <Link
                          href="/jobs"
                          className="mt-3 inline-block rounded-[var(--ycs-radius-control)] bg-[var(--ycs-color-primary)] px-4 py-2 text-xs font-semibold text-white"
                        >
                          Discover Approved Vacancies
                        </Link>
                      </div>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full border-collapse text-left text-xs">
                          <thead>
                            <tr className="border-b border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] text-[var(--ycs-color-muted)]">
                              <th className="px-6 py-3 font-semibold">Reference</th>
                              <th className="px-4 py-3 font-semibold">Vacancy</th>
                              <th className="px-4 py-3 font-semibold">Organization</th>
                              <th className="px-4 py-3 font-semibold">Stage</th>
                              <th className="px-4 py-3 font-semibold">Submitted</th>
                              <th className="px-6 py-3 text-right font-semibold">Action</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[var(--ycs-color-border)]">
                            {applications.map((app) => (
                              <tr key={app.id} className="hover:bg-[var(--ycs-color-surface)]/70">
                                <td className="px-6 py-3 font-mono-tabular font-medium text-[var(--ycs-color-primary)]">
                                  {app.referenceCode}
                                </td>
                                <td className="px-4 py-3 font-medium text-[var(--ycs-color-primary)]">
                                  <Link
                                    href={`/jobs/${app.jobSlug}`}
                                    className="hover:underline underline-offset-4"
                                  >
                                    {app.jobTitle}
                                  </Link>
                                </td>
                                <td className="px-4 py-3 text-[var(--ycs-color-muted)]">
                                  {app.employerDisplay}
                                </td>
                                <td className={`px-4 py-3 font-semibold ${statusTone(app.stage)}`}>
                                  {app.stage}
                                </td>
                                <td className="px-4 py-3 font-mono-tabular text-[var(--ycs-color-muted)]">
                                  {app.submittedAt.slice(0, 10)}
                                </td>
                                <td className="px-6 py-3 text-right">
                                  {app.stage !== "Withdrawn" ? (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        void setApplicationStage(app.id, "Withdrawn")
                                      }
                                      className="font-semibold text-[var(--ycs-color-danger)] hover:underline underline-offset-4"
                                    >
                                      Withdraw
                                    </button>
                                  ) : (
                                    <span className="text-[var(--ycs-color-muted)]">Closed</span>
                                  )}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </section>

                  {/* Saved Jobs & Profile Grid */}
                  <div className="grid gap-6 lg:grid-cols-12">
                    <section className="rounded-[var(--ycs-radius-card)] border border-[var(--ycs-color-border)] bg-white p-6 lg:col-span-7">
                      <h2 className="text-base font-semibold text-[var(--ycs-color-primary)]">
                        Candidate Profile
                      </h2>
                      <p className="mt-1 text-xs text-[var(--ycs-color-muted)]">
                        Changes here pre-fill future vacancy applications across the portal.
                      </p>

                      {profileSavedToast && (
                        <div
                          role="status"
                          className="mt-4 flex items-center gap-2 rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-success)]/30 bg-emerald-50 px-3 py-2 text-xs font-medium text-[var(--ycs-color-success)]"
                        >
                          <CheckIcon className="h-4 w-4" />
                          <span>Candidate profile saved.</span>
                        </div>
                      )}

                      <form onSubmit={handleSaveProfile} className="mt-5 grid gap-4 sm:grid-cols-2">
                        <div>
                          <label htmlFor="prof-name" className="block text-xs font-semibold text-[var(--ycs-color-primary)]">
                            Full name
                          </label>
                          <input
                            id="prof-name"
                            type="text"
                            value={profileForm.fullName}
                            onChange={(e) =>
                              setProfileForm({ ...profileForm, fullName: e.target.value })
                            }
                            className="mt-1 w-full rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-3 py-2 text-sm"
                          />
                        </div>
                        <div>
                          <label htmlFor="prof-email" className="block text-xs font-semibold text-[var(--ycs-color-primary)]">
                            Email
                          </label>
                          <input
                            id="prof-email"
                            type="email"
                            value={profileForm.email}
                            onChange={(e) =>
                              setProfileForm({ ...profileForm, email: e.target.value })
                            }
                            className="mt-1 w-full rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-3 py-2 text-sm"
                          />
                        </div>
                        <div>
                          <label htmlFor="prof-phone" className="block text-xs font-semibold text-[var(--ycs-color-primary)]">
                            Phone
                          </label>
                          <input
                            id="prof-phone"
                            type="tel"
                            value={profileForm.phone}
                            onChange={(e) =>
                              setProfileForm({ ...profileForm, phone: e.target.value })
                            }
                            className="mt-1 w-full rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-3 py-2 text-sm"
                          />
                        </div>
                        <div>
                          <label htmlFor="prof-city" className="block text-xs font-semibold text-[var(--ycs-color-primary)]">
                            City / District
                          </label>
                          <input
                            id="prof-city"
                            type="text"
                            value={profileForm.city}
                            onChange={(e) =>
                              setProfileForm({ ...profileForm, city: e.target.value })
                            }
                            className="mt-1 w-full rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-3 py-2 text-sm"
                          />
                        </div>
                        <div className="sm:col-span-2">
                          <label htmlFor="prof-headline" className="block text-xs font-semibold text-[var(--ycs-color-primary)]">
                            Professional headline
                          </label>
                          <input
                            id="prof-headline"
                            type="text"
                            value={profileForm.headline}
                            onChange={(e) =>
                              setProfileForm({ ...profileForm, headline: e.target.value })
                            }
                            className="mt-1 w-full rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-3 py-2 text-sm"
                          />
                        </div>
                        <div className="sm:col-span-2 flex items-center justify-between pt-2">
                          <label className="flex items-center gap-2 text-xs text-[var(--ycs-color-muted)]">
                            <input
                              type="checkbox"
                              checked={profileForm.cvReady}
                              onChange={(e) =>
                                setProfileForm({ ...profileForm, cvReady: e.target.checked })
                              }
                              className="h-4 w-4 rounded border-[var(--ycs-color-border)]"
                            />
                            <span>CV document prepared for application review</span>
                          </label>

                          <button
                            type="submit"
                            className="rounded-[var(--ycs-radius-control)] bg-[var(--ycs-color-primary)] px-4 py-2 text-xs font-semibold text-white hover:bg-[var(--ycs-color-primary-hover)] whitespace-nowrap"
                          >
                            Save Profile
                          </button>
                        </div>
                      </form>
                    </section>

                    <section className="rounded-[var(--ycs-radius-card)] border border-[var(--ycs-color-border)] bg-white p-6 lg:col-span-5">
                      <h2 className="text-base font-semibold text-[var(--ycs-color-primary)]">
                        Saved Vacancies ({savedJobs.length})
                      </h2>
                      {savedJobs.length === 0 ? (
                        <p className="mt-4 text-xs text-[var(--ycs-color-muted)]">
                          No saved vacancies. Bookmark any published job to keep it here.
                        </p>
                      ) : (
                        <ul className="mt-4 divide-y divide-[var(--ycs-color-border)]">
                          {savedJobs.map((job) => (
                            <li key={job.id} className="py-3 first:pt-0 last:pb-0">
                              <Link
                                href={`/jobs/${job.slug}`}
                                className="text-sm font-semibold text-[var(--ycs-color-primary)] hover:underline underline-offset-4"
                              >
                                {job.title}
                              </Link>
                              <p className="mt-0.5 text-xs text-[var(--ycs-color-muted)]">
                                {job.city} · {job.workMode}
                              </p>
                              <p className="mt-0.5 font-mono-tabular text-xs text-[var(--ycs-color-primary)]">
                                {formatJobCompensation(job)}
                              </p>
                              <button
                                type="button"
                                onClick={() => toggleSavedJob(job.id)}
                                className="mt-1.5 text-xs font-medium text-[var(--ycs-color-muted)] hover:text-[var(--ycs-color-danger)]"
                              >
                                Remove bookmark
                              </button>
                            </li>
                          ))}
                        </ul>
                      )}
                    </section>
                  </div>
                </>
              )}

              {/* EMPLOYER PORTAL VIEW */}
              {role === "employer" && (
                <section className="rounded-[var(--ycs-radius-card)] border border-[var(--ycs-color-border)] bg-white">
                  <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--ycs-color-border)] px-6 py-4">
                    <div>
                      <h2 className="text-base font-semibold text-[var(--ycs-color-primary)]">
                        Submitted Hiring Requirements
                      </h2>
                      <p className="text-xs text-[var(--ycs-color-muted)]">
                        Draft mandates remain private until organization verification and vacancy approval complete.
                      </p>
                    </div>
                    <Link
                      href="/for-employers"
                      className="rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-3.5 py-2 text-xs font-semibold text-[var(--ycs-color-primary)]"
                    >
                      Submit Requirement
                    </Link>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full border-collapse text-left text-xs">
                      <thead>
                        <tr className="border-b border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] text-[var(--ycs-color-muted)]">
                          <th className="px-6 py-3 font-semibold">Reference</th>
                          <th className="px-4 py-3 font-semibold">Organization</th>
                          <th className="px-4 py-3 font-semibold">Role</th>
                          <th className="px-4 py-3 font-semibold">Service Model</th>
                          <th className="px-4 py-3 text-right font-semibold">Headcount</th>
                          <th className="px-6 py-3 font-semibold">Verification Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--ycs-color-border)]">
                        {requirements.map((req) => (
                          <tr key={req.id} className="hover:bg-[var(--ycs-color-surface)]/70">
                            <td className="px-6 py-3 font-mono-tabular font-medium text-[var(--ycs-color-primary)]">
                              {req.referenceCode}
                            </td>
                            <td className="px-4 py-3 font-medium text-[var(--ycs-color-primary)]">
                              {req.organizationName}
                            </td>
                            <td className="px-4 py-3 text-[var(--ycs-color-text)]">
                              {req.roleTitle}
                            </td>
                            <td className="px-4 py-3 text-[var(--ycs-color-muted)]">
                              {req.serviceModel}
                            </td>
                            <td className="px-4 py-3 text-right font-mono-tabular text-[var(--ycs-color-primary)]">
                              {req.headcount}
                            </td>
                            <td className={`px-6 py-3 font-semibold ${statusTone(req.status)}`}>
                              {req.status}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>
              )}

              {/* STAFF OPERATIONS QUEUE */}
              {role === "staff" && (
                <div className="space-y-8">
                  {/* Enquiries Queue */}
                  <section className="rounded-[var(--ycs-radius-card)] border border-[var(--ycs-color-border)] bg-white">
                    <div className="border-b border-[var(--ycs-color-border)] px-6 py-4">
                      <h2 className="text-base font-semibold text-[var(--ycs-color-primary)]">
                        Incoming Enquiries Queue
                      </h2>
                      <p className="text-xs text-[var(--ycs-color-muted)]">
                        Review and update response status for public and training enquiries.
                      </p>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full border-collapse text-left text-xs">
                        <thead>
                          <tr className="border-b border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] text-[var(--ycs-color-muted)]">
                            <th className="px-6 py-3 font-semibold">Reference</th>
                            <th className="px-4 py-3 font-semibold">Contact</th>
                            <th className="px-4 py-3 font-semibold">Category</th>
                            <th className="px-4 py-3 font-semibold">Message</th>
                            <th className="px-6 py-3 font-semibold">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[var(--ycs-color-border)]">
                          {enquiries.map((enq) => (
                            <tr key={enq.id}>
                              <td className="px-6 py-3 font-mono-tabular font-medium text-[var(--ycs-color-primary)]">
                                {enq.referenceCode}
                              </td>
                              <td className="px-4 py-3">
                                <span className="block font-medium text-[var(--ycs-color-primary)]">
                                  {enq.name}
                                </span>
                                <span className="text-[var(--ycs-color-muted)]">{enq.email}</span>
                              </td>
                              <td className="px-4 py-3 text-[var(--ycs-color-muted)]">
                                {enq.category}
                              </td>
                              <td className="max-w-xs truncate px-4 py-3 text-[var(--ycs-color-text)]">
                                {enq.message}
                              </td>
                              <td className="px-6 py-3">
                                <select
                                  aria-label={`Update status for ${enq.referenceCode}`}
                                  value={enq.status}
                                  onChange={(e) =>
                                    void setEnquiryStatus(
                                      enq.id,
                                      e.target.value as EnquiryStatus,
                                    )
                                  }
                                  className="rounded-md border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-2 py-1 text-xs font-semibold text-[var(--ycs-color-primary)]"
                                >
                                  {ENQUIRY_STATUSES.map((s) => (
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

                  {/* Employer Verification Queue */}
                  <section className="rounded-[var(--ycs-radius-card)] border border-[var(--ycs-color-border)] bg-white">
                    <div className="border-b border-[var(--ycs-color-border)] px-6 py-4">
                      <h2 className="text-base font-semibold text-[var(--ycs-color-primary)]">
                        Employer Mandate Authorization Queue
                      </h2>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full border-collapse text-left text-xs">
                        <thead>
                          <tr className="border-b border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] text-[var(--ycs-color-muted)]">
                            <th className="px-6 py-3 font-semibold">Reference</th>
                            <th className="px-4 py-3 font-semibold">Organization</th>
                            <th className="px-4 py-3 font-semibold">Role &amp; City</th>
                            <th className="px-4 py-3 text-right font-semibold">Headcount</th>
                            <th className="px-6 py-3 font-semibold">Authorization</th>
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
                              <td className="px-6 py-3">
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
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </section>

                  {/* Candidate Pipeline */}
                  <section className="rounded-[var(--ycs-radius-card)] border border-[var(--ycs-color-border)] bg-white">
                    <div className="border-b border-[var(--ycs-color-border)] px-6 py-4">
                      <h2 className="text-base font-semibold text-[var(--ycs-color-primary)]">
                        Recruitment Application Pipeline
                      </h2>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full border-collapse text-left text-xs">
                        <thead>
                          <tr className="border-b border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] text-[var(--ycs-color-muted)]">
                            <th className="px-6 py-3 font-semibold">Reference</th>
                            <th className="px-4 py-3 font-semibold">Candidate</th>
                            <th className="px-4 py-3 font-semibold">Vacancy</th>
                            <th className="px-6 py-3 font-semibold">Pipeline Stage</th>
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
                </div>
              )}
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
