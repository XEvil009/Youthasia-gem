"use client";

import Link from "next/link";
import { useCallback, useState, type FormEvent } from "react";
import { useAuth } from "./auth-provider";
import { CheckIcon } from "./icons";
import { YcsMapsScope } from "./maps/google-maps-provider";
import { PlaceLocationInput } from "./maps/place-location-input";
import {
  PublicFormCaptcha,
  type PublicCaptchaFields,
} from "./public-form-captcha";
import { useWorkspaceStore } from "./workspace-store-provider";
import type { JobApplicationRecord, YcsJob } from "@/modules/platform/types";

export function JobApplyForm({ job }: { job: YcsJob }) {
  const { authFetch } = useAuth();
  const { candidateProfile, applications, addApplicationRecord } = useWorkspaceStore();

  const existingApplication = applications.find(
    (app) => app.jobId === job.id && app.stage !== "Withdrawn",
  );

  const [candidateName, setCandidateName] = useState(candidateProfile.fullName);
  const [candidateEmail, setCandidateEmail] = useState(candidateProfile.email);
  const [candidatePhone, setCandidatePhone] = useState(candidateProfile.phone);
  const [currentLocation, setCurrentLocation] = useState(candidateProfile.city);
  const [experienceYears, setExperienceYears] = useState(
    candidateProfile.experienceYears,
  );
  const [noticePeriod, setNoticePeriod] = useState("30 days");
  const [cvSummary, setCvSummary] = useState(
    `${candidateProfile.headline}. Relevant skills and project delivery aligned with ${job.title}.`,
  );
  const [consentAccepted, setConsentAccepted] = useState(false);
  const [captchaFields, setCaptchaFields] = useState<PublicCaptchaFields>({
    captchaToken: "",
    captchaAnswer: "",
    websiteUrl: "",
    ready: false,
  });
  const [captchaRefresh, setCaptchaRefresh] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [submittedRecord, setSubmittedRecord] = useState<JobApplicationRecord | null>(
    null,
  );

  const handleCaptchaChange = useCallback((fields: PublicCaptchaFields) => {
    setCaptchaFields(fields);
  }, []);

  const activeRecord = submittedRecord ?? existingApplication ?? null;

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage(null);

    if (candidateName.trim().length < 2) {
      setErrorMessage("Please enter your full name.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(candidateEmail.trim())) {
      setErrorMessage("Please enter a valid email address.");
      return;
    }
    if (cvSummary.trim().length < 20) {
      setErrorMessage("Please include at least 20 characters in your CV & experience summary.");
      return;
    }
    if (!consentAccepted) {
      setErrorMessage("Please accept candidate data consent before applying.");
      return;
    }
    if (!captchaFields.ready) {
      setErrorMessage("Please complete the human verification check before submitting.");
      return;
    }

    setSubmitting(true);
    try {
      const response = await authFetch("/api/applications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jobId: job.id,
          candidateName,
          candidateEmail,
          candidatePhone,
          currentLocation,
          experienceYears,
          noticePeriod,
          cvSummary,
          consentAccepted,
          captchaToken: captchaFields.captchaToken,
          captchaAnswer: captchaFields.captchaAnswer,
          websiteUrl: captchaFields.websiteUrl,
        }),
      });
      const payload = (await response.json()) as {
        application?: JobApplicationRecord;
        error?: string;
      };

      if (!response.ok || !payload.application) {
        setCaptchaRefresh((n) => n + 1);
        setErrorMessage(
          payload.error ?? "Unable to submit application. Please check your details.",
        );
        return;
      }

      addApplicationRecord(payload.application);
      setSubmittedRecord(payload.application);
    } catch {
      setCaptchaRefresh((n) => n + 1);
      setErrorMessage("Network error while submitting application. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  if (activeRecord) {
    return (
      <div
        role="status"
        className="rounded-[var(--ycs-radius-card)] border border-[var(--ycs-color-border)] bg-white p-6"
      >
        <div className="flex items-center gap-2.5 text-[var(--ycs-color-success)]">
          <CheckIcon className="h-5 w-5 shrink-0" />
          <p className="text-sm font-semibold">Application active</p>
        </div>
        <h3 className="mt-3 font-display text-2xl font-semibold text-[var(--ycs-color-primary)]">
          Submitted for {job.title}
        </h3>
        <p className="mt-2 text-sm text-[var(--ycs-color-muted)]">
          Reference{" "}
          <span className="font-mono-tabular font-semibold text-[var(--ycs-color-primary)]">
            {activeRecord.referenceCode}
          </span>{" "}
          · Current stage: <strong className="text-[var(--ycs-color-primary)]">{activeRecord.stage}</strong>
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          <Link
            href="/portal?role=candidate"
            className="rounded-[var(--ycs-radius-control)] bg-[var(--ycs-color-primary)] px-4 py-2 text-xs font-semibold text-white hover:bg-[var(--ycs-color-primary-hover)] whitespace-nowrap"
          >
            Track in Candidate Portal
          </Link>
          <Link
            href="/jobs"
            className="rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-4 py-2 text-xs font-semibold text-[var(--ycs-color-primary)] whitespace-nowrap"
          >
            Browse more jobs
          </Link>
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="rounded-[var(--ycs-radius-card)] border border-[var(--ycs-color-border)] bg-white p-6"
    >
      <h2 className="font-display text-2xl font-semibold text-[var(--ycs-color-primary)]">
        Apply for this vacancy
      </h2>
      <p className="mt-1.5 text-xs text-[var(--ycs-color-muted)]">
        Pre-filled from your Candidate Workspace profile. Review and confirm before submission.
      </p>

      {errorMessage && (
        <div
          role="alert"
          className="mt-4 rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-danger)]/30 bg-red-50 px-4 py-3 text-xs text-[var(--ycs-color-danger)]"
        >
          {errorMessage}
        </div>
      )}

      <div className="mt-5 space-y-4">
        <div>
          <label
            htmlFor="apply-name"
            className="block text-xs font-semibold text-[var(--ycs-color-primary)]"
          >
            Full name <span className="text-[var(--ycs-color-danger)]">*</span>
          </label>
          <input
            id="apply-name"
            type="text"
            required
            value={candidateName}
            onChange={(e) => setCandidateName(e.target.value)}
            className="mt-1 w-full rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-3 py-2 text-sm text-[var(--ycs-color-text)] focus:border-[var(--ycs-color-primary)] focus:bg-white focus:outline-none"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="apply-email"
              className="block text-xs font-semibold text-[var(--ycs-color-primary)]"
            >
              Email <span className="text-[var(--ycs-color-danger)]">*</span>
            </label>
            <input
              id="apply-email"
              type="email"
              required
              value={candidateEmail}
              onChange={(e) => setCandidateEmail(e.target.value)}
              className="mt-1 w-full rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-3 py-2 text-sm text-[var(--ycs-color-text)] focus:border-[var(--ycs-color-primary)] focus:bg-white focus:outline-none"
            />
          </div>
          <div>
            <label
              htmlFor="apply-phone"
              className="block text-xs font-semibold text-[var(--ycs-color-primary)]"
            >
              Phone <span className="text-[var(--ycs-color-danger)]">*</span>
            </label>
            <input
              id="apply-phone"
              type="tel"
              required
              value={candidatePhone}
              onChange={(e) => setCandidatePhone(e.target.value)}
              className="mt-1 w-full rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-3 py-2 text-sm text-[var(--ycs-color-text)] focus:border-[var(--ycs-color-primary)] focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label
              htmlFor="apply-city"
              className="block text-xs font-semibold text-[var(--ycs-color-primary)]"
            >
              Current city <span className="text-[var(--ycs-color-danger)]">*</span>
            </label>
            <div className="mt-1">
              <YcsMapsScope>
                <PlaceLocationInput
                  id="apply-city"
                  required
                  value={currentLocation}
                  onChange={setCurrentLocation}
                  onPlaceSelect={(place) =>
                    setCurrentLocation(place.formattedAddress || place.label)
                  }
                  placeholder="e.g. Kolkata, West Bengal"
                  className="w-full rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-3 py-2 text-sm text-[var(--ycs-color-text)] focus:border-[var(--ycs-color-primary)] focus:bg-white focus:outline-none"
                />
              </YcsMapsScope>
            </div>
          </div>
          <div>
            <label
              htmlFor="apply-experience"
              className="block text-xs font-semibold text-[var(--ycs-color-primary)]"
            >
              Experience
            </label>
            <input
              id="apply-experience"
              type="text"
              value={experienceYears}
              onChange={(e) => setExperienceYears(e.target.value)}
              className="mt-1 w-full rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-3 py-2 text-sm text-[var(--ycs-color-text)] focus:border-[var(--ycs-color-primary)] focus:bg-white focus:outline-none"
            />
          </div>
          <div>
            <label
              htmlFor="apply-notice"
              className="block text-xs font-semibold text-[var(--ycs-color-primary)]"
            >
              Notice period
            </label>
            <input
              id="apply-notice"
              type="text"
              value={noticePeriod}
              onChange={(e) => setNoticePeriod(e.target.value)}
              className="mt-1 w-full rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-3 py-2 text-sm text-[var(--ycs-color-text)] focus:border-[var(--ycs-color-primary)] focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="apply-summary"
            className="block text-xs font-semibold text-[var(--ycs-color-primary)]"
          >
            CV &amp; role alignment summary <span className="text-[var(--ycs-color-danger)]">*</span>
          </label>
          <textarea
            id="apply-summary"
            rows={4}
            required
            value={cvSummary}
            onChange={(e) => setCvSummary(e.target.value)}
            className="mt-1 w-full rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-3 py-2 text-sm text-[var(--ycs-color-text)] focus:border-[var(--ycs-color-primary)] focus:bg-white focus:outline-none"
          />
        </div>

        <div className="flex items-start gap-2.5">
          <input
            id="apply-consent"
            type="checkbox"
            checked={consentAccepted}
            onChange={(e) => setConsentAccepted(e.target.checked)}
            className="mt-1 h-4 w-4 rounded border-[var(--ycs-color-border)] text-[var(--ycs-color-primary)]"
          />
          <label
            htmlFor="apply-consent"
            className="text-xs leading-relaxed text-[var(--ycs-color-muted)]"
          >
            I authorize YCS to review my profile and share relevant application details with the verified hiring organization for this role.
          </label>
        </div>

        <PublicFormCaptcha
          refreshSignal={captchaRefresh}
          onChange={handleCaptchaChange}
        />

        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-[var(--ycs-radius-control)] bg-[var(--ycs-color-primary)] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[var(--ycs-color-primary-hover)] disabled:opacity-60"
        >
          {submitting ? "Submitting Application..." : "Submit Application"}
        </button>
      </div>
    </form>
  );
}
