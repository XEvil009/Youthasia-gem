"use client";

import { useCallback, useState, type FormEvent } from "react";
import { YCS_TRAINING_PROGRAMMES } from "@/modules/platform/data";
import { EnquiryForm } from "./enquiry-form";
import { CheckIcon } from "./icons";
import { MediaFrame } from "./media-frame";
import {
  PublicFormCaptcha,
  type PublicCaptchaFields,
} from "./public-form-captcha";
import { useWorkspaceStore } from "./workspace-store-provider";

type ModeFilter = "All" | "Classroom · Kolkata" | "Live Online" | "Blended";

const MODES: readonly ModeFilter[] = [
  "All",
  "Classroom · Kolkata",
  "Live Online",
  "Blended",
];

export function TrainingDirectory() {
  const { candidateProfile, registerForTraining } = useWorkspaceStore();
  const [mode, setMode] = useState<ModeFilter>("All");
  const [selectedProgrammeId, setSelectedProgrammeId] = useState(
    YCS_TRAINING_PROGRAMMES[0].id,
  );
  const [learnerName, setLearnerName] = useState(candidateProfile.fullName);
  const [learnerEmail, setLearnerEmail] = useState(candidateProfile.email);
  const [learnerPhone, setLearnerPhone] = useState(candidateProfile.phone);
  const [city, setCity] = useState(candidateProfile.city);
  const [captchaFields, setCaptchaFields] = useState<PublicCaptchaFields>({
    captchaToken: "",
    captchaAnswer: "",
    websiteUrl: "",
    ready: false,
  });
  const [captchaRefresh, setCaptchaRefresh] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmedRef, setConfirmedRef] = useState<string | null>(null);

  const handleCaptchaChange = useCallback((fields: PublicCaptchaFields) => {
    setCaptchaFields(fields);
  }, []);

  const visible =
    mode === "All"
      ? YCS_TRAINING_PROGRAMMES
      : YCS_TRAINING_PROGRAMMES.filter((item) => item.deliveryMode === mode);

  const handleSelectCohort = (programmeId: string) => {
    setSelectedProgrammeId(programmeId);
    setConfirmedRef(null);
    setErrorMsg(null);
    const el = document.getElementById("cohort-registration");
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const handleRegistrationSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!captchaFields.ready) {
      setErrorMsg("Please complete the human verification check before submitting.");
      return;
    }
    setSubmitting(true);
    const result = await registerForTraining({
      programmeId: selectedProgrammeId,
      learnerName,
      learnerEmail,
      learnerPhone,
      city,
      captchaToken: captchaFields.captchaToken,
      captchaAnswer: captchaFields.captchaAnswer,
      websiteUrl: captchaFields.websiteUrl,
    });
    setSubmitting(false);
    setCaptchaRefresh((n) => n + 1);
    if (!result.ok) {
      setErrorMsg(result.error);
      return;
    }
    setConfirmedRef(result.record.referenceCode);
  };

  return (
    <div className="mx-auto max-w-[1200px] px-5 py-12 sm:px-8">
      <div className="grid items-stretch gap-8 lg:grid-cols-12">
        <div className="flex flex-col justify-between lg:col-span-7">
          <div>
            <p className="text-xs font-semibold tracking-wider text-[var(--ycs-color-accent-ink)] uppercase">
              Training &amp; Skill Development
            </p>
            <h1 className="mt-2 font-display text-4xl font-semibold tracking-tight text-[var(--ycs-color-primary)] sm:text-5xl">
              Workforce Readiness Programmes
            </h1>
            <p className="mt-4 text-base leading-relaxed text-[var(--ycs-color-muted)]">
              Structured training cohorts designed around practical workplace operations in accounts, software engineering, industrial QA, and business coordination.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Filter training delivery mode"
            className="mt-6 inline-flex w-fit flex-wrap gap-1 rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-white p-1"
          >
            {MODES.map((m) => (
              <button
                key={m}
                type="button"
                role="tab"
                aria-selected={mode === m}
                onClick={() => setMode(m)}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  mode === m
                    ? "bg-[var(--ycs-color-primary)] text-white"
                    : "text-[var(--ycs-color-muted)] hover:text-[var(--ycs-color-primary)]"
                }`}
              >
                {m}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-hidden rounded-[var(--ycs-radius-card)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-primary)] lg:col-span-5">
          <MediaFrame
            variant="training"
            className="aspect-[4/3] h-full w-full object-cover"
          />
        </div>
      </div>

      <div className="mt-10 grid gap-5 md:grid-cols-2">
        {visible.map((prog) => (
          <article
            key={prog.id}
            className="flex flex-col justify-between rounded-[var(--ycs-radius-card)] border border-[var(--ycs-color-border)] bg-white p-6"
          >
            <div>
              <p className="text-xs text-[var(--ycs-color-muted)]">
                <span>{prog.category}</span>
                <span aria-hidden="true"> · </span>
                <span>{prog.deliveryMode}</span>
                <span aria-hidden="true"> · </span>
                <span>{prog.duration}</span>
              </p>
              <h2 className="mt-2 font-display text-2xl font-semibold text-[var(--ycs-color-primary)]">
                {prog.title}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[var(--ycs-color-muted)]">
                {prog.summary}
              </p>

              <ul className="mt-4 list-disc space-y-1 pl-5 text-xs text-[var(--ycs-color-muted)]">
                {prog.objectives.map((obj) => (
                  <li key={obj}>{obj}</li>
                ))}
              </ul>
            </div>

            <div className="mt-5 flex flex-wrap items-end justify-between gap-4 border-t border-[var(--ycs-color-border)] pt-4 text-xs">
              <div>
                <p className="text-[var(--ycs-color-muted)]">
                  Eligibility:{" "}
                  <span className="font-medium text-[var(--ycs-color-primary)]">
                    {prog.eligibility}
                  </span>
                </p>
                <p className="mt-1 font-medium text-[var(--ycs-color-accent-ink)]">
                  {prog.scheduleStatus}
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleSelectCohort(prog.id)}
                className="rounded-[var(--ycs-radius-control)] bg-[var(--ycs-color-primary)] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[var(--ycs-color-primary-hover)] whitespace-nowrap shrink-0"
              >
                Register for Cohort
              </button>
            </div>
          </article>
        ))}
      </div>

      {/* Direct Cohort Registration */}
      <div
        id="cohort-registration"
        className="mt-14 grid gap-8 border-t border-[var(--ycs-color-border)] pt-12 lg:grid-cols-12"
      >
        <div className="lg:col-span-5">
          <p className="text-xs font-semibold tracking-wider text-[var(--ycs-color-accent-ink)] uppercase">
            Direct Cohort Intake
          </p>
          <h2 className="mt-2 font-display text-3xl font-semibold text-[var(--ycs-color-primary)]">
            Register for an Upcoming Training Batch
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-[var(--ycs-color-muted)]">
            Reserve a seat assessment for your chosen cohort. Our training coordinator confirms eligibility, exact Kolkata or live-online batch timings, and written fee terms before final enrolment.
          </p>
        </div>

        <div className="lg:col-span-7">
          {confirmedRef ? (
            <div
              role="status"
              className="rounded-[var(--ycs-radius-card)] border border-[var(--ycs-color-border)] bg-white p-6"
            >
              <div className="flex items-center gap-2 text-[var(--ycs-color-success)]">
                <CheckIcon className="h-5 w-5" />
                <p className="text-sm font-semibold">Cohort registration logged</p>
              </div>
              <p className="mt-2 text-sm text-[var(--ycs-color-muted)]">
                Reference{" "}
                <span className="font-mono-tabular font-semibold text-[var(--ycs-color-primary)]">
                  {confirmedRef}
                </span>{" "}
                has been queued for coordinator review and seat confirmation.
              </p>
              <button
                type="button"
                onClick={() => setConfirmedRef(null)}
                className="mt-4 rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-4 py-2 text-xs font-semibold text-[var(--ycs-color-primary)]"
              >
                Register another learner
              </button>
            </div>
          ) : (
            <form
              onSubmit={handleRegistrationSubmit}
              className="rounded-[var(--ycs-radius-card)] border border-[var(--ycs-color-border)] bg-white p-6 space-y-4"
            >
              {errorMsg && (
                <div
                  role="alert"
                  className="rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-danger)]/30 bg-red-50 px-4 py-3 text-xs text-[var(--ycs-color-danger)]"
                >
                  {errorMsg}
                </div>
              )}

              <div>
                <label
                  htmlFor="trn-prog"
                  className="block text-xs font-semibold text-[var(--ycs-color-primary)]"
                >
                  Training programme
                </label>
                <select
                  id="trn-prog"
                  value={selectedProgrammeId}
                  onChange={(e) => setSelectedProgrammeId(e.target.value)}
                  className="mt-1 w-full rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-3 py-2 text-sm"
                >
                  {YCS_TRAINING_PROGRAMMES.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.title} ({p.deliveryMode})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="trn-name"
                    className="block text-xs font-semibold text-[var(--ycs-color-primary)]"
                  >
                    Learner full name
                  </label>
                  <input
                    id="trn-name"
                    type="text"
                    required
                    value={learnerName}
                    onChange={(e) => setLearnerName(e.target.value)}
                    className="mt-1 w-full rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label
                    htmlFor="trn-email"
                    className="block text-xs font-semibold text-[var(--ycs-color-primary)]"
                  >
                    Email address
                  </label>
                  <input
                    id="trn-email"
                    type="email"
                    required
                    value={learnerEmail}
                    onChange={(e) => setLearnerEmail(e.target.value)}
                    className="mt-1 w-full rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label
                    htmlFor="trn-phone"
                    className="block text-xs font-semibold text-[var(--ycs-color-primary)]"
                  >
                    Phone number
                  </label>
                  <input
                    id="trn-phone"
                    type="tel"
                    required
                    value={learnerPhone}
                    onChange={(e) => setLearnerPhone(e.target.value)}
                    className="mt-1 w-full rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label
                    htmlFor="trn-city"
                    className="block text-xs font-semibold text-[var(--ycs-color-primary)]"
                  >
                    City / District
                  </label>
                  <input
                    id="trn-city"
                    type="text"
                    required
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="mt-1 w-full rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <PublicFormCaptcha
                refreshSignal={captchaRefresh}
                onChange={handleCaptchaChange}
              />

              <button
                type="submit"
                disabled={submitting}
                className="rounded-[var(--ycs-radius-control)] bg-[var(--ycs-color-primary)] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[var(--ycs-color-primary-hover)] disabled:opacity-60 whitespace-nowrap"
              >
                {submitting ? "Logging Registration..." : "Submit Cohort Registration"}
              </button>
            </form>
          )}
        </div>
      </div>

      {/* General Syllabus Enquiry */}
      <div className="mt-14 grid gap-8 border-t border-[var(--ycs-color-border)] pt-12 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <h2 className="font-display text-3xl font-semibold text-[var(--ycs-color-primary)]">
            Request Corporate Group Training or Syllabus
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-[var(--ycs-color-muted)]">
            Submit a general enquiry if your organization would like custom cohort delivery or written syllabus documentation.
          </p>
        </div>
        <div className="lg:col-span-7">
          <EnquiryForm defaultCategory="Training Programme" />
        </div>
      </div>
    </div>
  );
}
