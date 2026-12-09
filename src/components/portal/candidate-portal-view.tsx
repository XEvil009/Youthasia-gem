"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { formatJobCompensation } from "@/modules/platform/salary";
import { CheckIcon } from "../icons";
import { YcsMapsScope } from "../maps/google-maps-provider";
import { PlaceLocationInput } from "../maps/place-location-input";
import {
  useWorkspaceStore,
  type CandidateProfileDraft,
} from "../workspace-store-provider";
import { useAuth } from "../auth-provider";
import { statusTone } from "./portal-helpers";
import { SupportHelpdeskPanel } from "./support-helpdesk-panel";

export function CandidatePortalView() {
  const { user } = useAuth();
  const {
    jobs,
    savedJobIds,
    toggleSavedJob,
    candidateProfile,
    updateCandidateProfile,
    applications,
    interviews,
    trainingRegistrations,
    setApplicationStage,
  } = useWorkspaceStore();

  const [profileDraft, setProfileDraft] =
    useState<CandidateProfileDraft | null>(null);
  const profileForm = profileDraft ?? candidateProfile;
  const setProfileForm = (next: CandidateProfileDraft) => setProfileDraft(next);
  const [profileSavedToast, setProfileSavedToast] = useState(false);

  const savedJobs = jobs.filter((job) => savedJobIds.includes(job.id));

  const handleSaveProfile = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    updateCandidateProfile(profileForm);
    setProfileDraft(null);
    setProfileSavedToast(true);
    window.setTimeout(() => setProfileSavedToast(false), 3000);
  };

  return (
    <div className="space-y-8">
      {/* Applications Table */}
      <section className="rounded-[var(--ycs-radius-card)] border border-[var(--ycs-color-border)] bg-white">
        <div className="flex items-center justify-between border-b border-[var(--ycs-color-border)] px-6 py-4">
          <div>
            <h2 className="text-base font-semibold text-[var(--ycs-color-primary)]">
              Submitted Applications
            </h2>
            <p className="text-xs text-[var(--ycs-color-muted)]">
              Recruiter screening stages update transparently without exposing internal notes.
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
                          onClick={() => void setApplicationStage(app.id, "Withdrawn")}
                          className="font-semibold text-[var(--ycs-color-danger)] hover:underline underline-offset-4 whitespace-nowrap"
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

      {/* Scheduled Interviews & Training Registrations */}
      <div className="grid gap-6 lg:grid-cols-12">
        <section className="rounded-[var(--ycs-radius-card)] border border-[var(--ycs-color-border)] bg-white lg:col-span-7">
          <div className="border-b border-[var(--ycs-color-border)] px-6 py-4">
            <h2 className="text-base font-semibold text-[var(--ycs-color-primary)]">
              Scheduled Interviews ({interviews.length})
            </h2>
          </div>
          {interviews.length === 0 ? (
            <p className="p-6 text-xs text-[var(--ycs-color-muted)]">
              No interviews scheduled yet. Shortlisted applications appear here once scheduled.
            </p>
          ) : (
            <div className="divide-y divide-[var(--ycs-color-border)]">
              {interviews.map((item) => (
                <div key={item.id} className="px-6 py-4 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono-tabular font-semibold text-[var(--ycs-color-primary)]">
                      {item.referenceCode} · {item.scheduledAt.replace("T", " ")}
                    </span>
                    <span className={`font-semibold ${statusTone(item.status)}`}>
                      {item.status}
                    </span>
                  </div>
                  <p className="mt-1 font-semibold text-[var(--ycs-color-primary)]">
                    {item.jobTitle} · {item.employerDisplay}
                  </p>
                  <p className="mt-1 text-[var(--ycs-color-muted)]">
                    {item.mode} · {item.locationOrLink} · Panel: {item.interviewer}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-[var(--ycs-radius-card)] border border-[var(--ycs-color-border)] bg-white lg:col-span-5">
          <div className="flex items-center justify-between border-b border-[var(--ycs-color-border)] px-6 py-4">
            <h2 className="text-base font-semibold text-[var(--ycs-color-primary)]">
              Training Cohorts ({trainingRegistrations.length})
            </h2>
            <Link
              href="/training"
              className="text-xs font-semibold text-[var(--ycs-color-info)] hover:underline underline-offset-4 whitespace-nowrap"
            >
              View programmes
            </Link>
          </div>
          {trainingRegistrations.length === 0 ? (
            <p className="p-6 text-xs text-[var(--ycs-color-muted)]">
              No training registrations logged yet.
            </p>
          ) : (
            <div className="divide-y divide-[var(--ycs-color-border)]">
              {trainingRegistrations.map((reg) => (
                <div key={reg.id} className="px-6 py-4 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono-tabular font-semibold text-[var(--ycs-color-primary)]">
                      {reg.referenceCode}
                    </span>
                    <span className={`font-semibold ${statusTone(reg.status)}`}>
                      {reg.status}
                    </span>
                  </div>
                  <p className="mt-1 font-semibold text-[var(--ycs-color-primary)]">
                    {reg.programmeTitle}
                  </p>
                  <p className="mt-0.5 text-[var(--ycs-color-muted)]">
                    {reg.learnerName} · {reg.city}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Candidate Profile & Saved Vacancies */}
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
              <div className="mt-1">
                <YcsMapsScope>
                  <PlaceLocationInput
                    id="prof-city"
                    value={profileForm.city}
                    onChange={(nextCity) =>
                      setProfileForm({ ...profileForm, city: nextCity })
                    }
                    onPlaceSelect={(place) =>
                      setProfileForm({
                        ...profileForm,
                        city: place.formattedAddress || place.label,
                      })
                    }
                    className="w-full rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-3 py-2 text-sm"
                  />
                </YcsMapsScope>
              </div>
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
            <div className="sm:col-span-2 flex flex-wrap items-center justify-between gap-3 pt-2">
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

      {/* Candidate Support Helpdesk */}
      <SupportHelpdeskPanel
        requesterRole="Candidate"
        defaultName={candidateProfile.fullName || user?.fullName || ""}
        defaultEmail={user?.email || candidateProfile.email || ""}
      />
    </div>
  );
}
