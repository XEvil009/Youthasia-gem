"use client";

import Link from "next/link";
import { useCallback, useState, type FormEvent } from "react";
import { YCS_SERVICES } from "@/modules/platform/data";
import type {
  EmployerRequirementRecord,
  WorkMode,
} from "@/modules/platform/types";
import { useAuth } from "./auth-provider";
import { CheckIcon } from "./icons";
import { YcsMapsScope } from "./maps/google-maps-provider";
import { PlaceLocationInput } from "./maps/place-location-input";
import {
  PublicFormCaptcha,
  type PublicCaptchaFields,
} from "./public-form-captcha";
import { useWorkspaceStore } from "./workspace-store-provider";

const WORK_MODES: readonly WorkMode[] = [
  "On-site",
  "Hybrid",
  "Remote",
  "Field-based",
];

export function EmployerRequirementForm() {
  const { authFetch } = useAuth();
  const { addRequirementRecord } = useWorkspaceStore();

  const [organizationName, setOrganizationName] = useState("");
  const [contactName, setContactName] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [roleTitle, setRoleTitle] = useState("");
  const [serviceModel, setServiceModel] = useState(YCS_SERVICES[0].title);
  const [workMode, setWorkMode] = useState<WorkMode>("On-site");
  const [headcount, setHeadcount] = useState("2");
  const [locationCity, setLocationCity] = useState("Kolkata, West Bengal");
  const [budgetSummary, setBudgetSummary] = useState("");
  const [notes, setNotes] = useState("");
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
  const [submitted, setSubmitted] = useState<EmployerRequirementRecord | null>(null);

  const handleCaptchaChange = useCallback((fields: PublicCaptchaFields) => {
    setCaptchaFields(fields);
  }, []);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage(null);

    if (organizationName.trim().length < 2) {
      setErrorMessage("Please enter your organization name.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactEmail.trim())) {
      setErrorMessage("Please enter a valid business email address.");
      return;
    }
    if (roleTitle.trim().length < 2) {
      setErrorMessage("Please specify the role or staffing requirement.");
      return;
    }
    if (!consentAccepted) {
      setErrorMessage("Please confirm the verification & service review acknowledgement.");
      return;
    }
    if (!captchaFields.ready) {
      setErrorMessage("Please complete the human verification check before submitting.");
      return;
    }

    setSubmitting(true);
    try {
      const response = await authFetch("/api/employer-requirements", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          organizationName,
          contactName,
          contactEmail,
          contactPhone,
          roleTitle,
          serviceModel,
          workMode,
          headcount: Number(headcount),
          locationCity,
          budgetSummary,
          notes,
          consentAccepted,
          captchaToken: captchaFields.captchaToken,
          captchaAnswer: captchaFields.captchaAnswer,
          websiteUrl: captchaFields.websiteUrl,
        }),
      });
      const payload = (await response.json()) as {
        requirement?: EmployerRequirementRecord;
        error?: string;
      };

      if (!response.ok || !payload.requirement) {
        setCaptchaRefresh((n) => n + 1);
        setErrorMessage(
          payload.error ?? "Unable to submit hiring requirement. Please check all required fields.",
        );
        return;
      }

      addRequirementRecord(payload.requirement);
      setSubmitted(payload.requirement);
      setOrganizationName("");
      setContactName("");
      setContactEmail("");
      setContactPhone("");
      setRoleTitle("");
      setBudgetSummary("");
      setNotes("");
      setConsentAccepted(false);
      setCaptchaRefresh((n) => n + 1);
    } catch {
      setCaptchaRefresh((n) => n + 1);
      setErrorMessage("Network error while submitting requirement. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <div
        role="status"
        className="rounded-[var(--ycs-radius-card)] border border-[var(--ycs-color-border)] bg-white p-8"
      >
        <div className="flex items-center gap-2.5 text-[var(--ycs-color-success)]">
          <CheckIcon className="h-5 w-5 shrink-0" />
          <p className="text-sm font-semibold">Requirement logged for review</p>
        </div>
        <h3 className="mt-3 font-display text-2xl font-semibold text-[var(--ycs-color-primary)]">
          {submitted.organizationName} — {submitted.roleTitle}
        </h3>
        <p className="mt-2 text-sm text-[var(--ycs-color-muted)]">
          Reference{" "}
          <span className="font-mono-tabular font-semibold text-[var(--ycs-color-primary)]">
            {submitted.referenceCode}
          </span>{" "}
          is currently <strong className="text-[var(--ycs-color-primary)]">{submitted.status}</strong>. Authorized YCS staff will verify organization credentials before publishing or initiating sourcing.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            href="/portal?role=employer"
            className="rounded-[var(--ycs-radius-control)] bg-[var(--ycs-color-primary)] px-4 py-2 text-xs font-semibold text-white whitespace-nowrap"
          >
            View in Employer Portal
          </Link>
          <button
            type="button"
            onClick={() => setSubmitted(null)}
            className="rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-4 py-2 text-xs font-semibold text-[var(--ycs-color-primary)] whitespace-nowrap"
          >
            Submit another requirement
          </button>
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="rounded-[var(--ycs-radius-card)] border border-[var(--ycs-color-border)] bg-white p-6 sm:p-8"
    >
      <h2 className="font-display text-2xl font-semibold text-[var(--ycs-color-primary)]">
        Hiring Requirement Intake
      </h2>
      <p className="mt-1.5 text-xs text-[var(--ycs-color-muted)]">
        Submitted mandates enter Pending Review until organization verification and service terms are confirmed.
      </p>

      {errorMessage && (
        <div
          role="alert"
          className="mt-4 rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-danger)]/30 bg-red-50 px-4 py-3 text-xs text-[var(--ycs-color-danger)]"
        >
          {errorMessage}
        </div>
      )}

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="req-org" className="block text-xs font-semibold text-[var(--ycs-color-primary)]">
            Organization name <span className="text-[var(--ycs-color-danger)]">*</span>
          </label>
          <input
            id="req-org"
            type="text"
            required
            value={organizationName}
            onChange={(e) => setOrganizationName(e.target.value)}
            placeholder="Registered business name"
            className="mt-1 w-full rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-3 py-2 text-sm text-[var(--ycs-color-text)] focus:border-[var(--ycs-color-primary)] focus:bg-white focus:outline-none"
          />
        </div>
        <div>
          <label htmlFor="req-contact" className="block text-xs font-semibold text-[var(--ycs-color-primary)]">
            Authorized contact person <span className="text-[var(--ycs-color-danger)]">*</span>
          </label>
          <input
            id="req-contact"
            type="text"
            required
            value={contactName}
            onChange={(e) => setContactName(e.target.value)}
            placeholder="HR lead or hiring manager"
            className="mt-1 w-full rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-3 py-2 text-sm text-[var(--ycs-color-text)] focus:border-[var(--ycs-color-primary)] focus:bg-white focus:outline-none"
          />
        </div>
        <div>
          <label htmlFor="req-email" className="block text-xs font-semibold text-[var(--ycs-color-primary)]">
            Business email <span className="text-[var(--ycs-color-danger)]">*</span>
          </label>
          <input
            id="req-email"
            type="email"
            required
            value={contactEmail}
            onChange={(e) => setContactEmail(e.target.value)}
            placeholder="hiring@company.in"
            className="mt-1 w-full rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-3 py-2 text-sm text-[var(--ycs-color-text)] focus:border-[var(--ycs-color-primary)] focus:bg-white focus:outline-none"
          />
        </div>
        <div>
          <label htmlFor="req-phone" className="block text-xs font-semibold text-[var(--ycs-color-primary)]">
            Business phone <span className="text-[var(--ycs-color-danger)]">*</span>
          </label>
          <input
            id="req-phone"
            type="tel"
            required
            value={contactPhone}
            onChange={(e) => setContactPhone(e.target.value)}
            placeholder="+91 98300 00000"
            className="mt-1 w-full rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-3 py-2 text-sm text-[var(--ycs-color-text)] focus:border-[var(--ycs-color-primary)] focus:bg-white focus:outline-none"
          />
        </div>
        <div>
          <label htmlFor="req-role" className="block text-xs font-semibold text-[var(--ycs-color-primary)]">
            Role title <span className="text-[var(--ycs-color-danger)]">*</span>
          </label>
          <input
            id="req-role"
            type="text"
            required
            value={roleTitle}
            onChange={(e) => setRoleTitle(e.target.value)}
            placeholder="e.g. Shift Supervisor, QA Engineer"
            className="mt-1 w-full rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-3 py-2 text-sm text-[var(--ycs-color-text)] focus:border-[var(--ycs-color-primary)] focus:bg-white focus:outline-none"
          />
        </div>
        <div>
          <label htmlFor="req-service" className="block text-xs font-semibold text-[var(--ycs-color-primary)]">
            Service model
          </label>
          <select
            id="req-service"
            value={serviceModel}
            onChange={(e) => setServiceModel(e.target.value)}
            className="mt-1 w-full rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-3 py-2 text-sm text-[var(--ycs-color-text)] focus:border-[var(--ycs-color-primary)] focus:bg-white focus:outline-none"
          >
            {YCS_SERVICES.map((srv) => (
              <option key={srv.id} value={srv.title}>
                {srv.title}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="req-mode" className="block text-xs font-semibold text-[var(--ycs-color-primary)]">
            Work mode
          </label>
          <select
            id="req-mode"
            value={workMode}
            onChange={(e) => setWorkMode(e.target.value as WorkMode)}
            className="mt-1 w-full rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-3 py-2 text-sm text-[var(--ycs-color-text)] focus:border-[var(--ycs-color-primary)] focus:bg-white focus:outline-none"
          >
            {WORK_MODES.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="req-headcount" className="block text-xs font-semibold text-[var(--ycs-color-primary)]">
            Headcount <span className="text-[var(--ycs-color-danger)]">*</span>
          </label>
          <input
            id="req-headcount"
            type="number"
            min={1}
            max={500}
            value={headcount}
            onChange={(e) => setHeadcount(e.target.value)}
            className="mt-1 w-full rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-3 py-2 text-sm font-mono-tabular text-[var(--ycs-color-text)] focus:border-[var(--ycs-color-primary)] focus:bg-white focus:outline-none"
          />
        </div>
        <div>
          <label htmlFor="req-city" className="block text-xs font-semibold text-[var(--ycs-color-primary)]">
            Work city / district <span className="text-[var(--ycs-color-danger)]">*</span>
          </label>
          <div className="mt-1">
            <YcsMapsScope>
              <PlaceLocationInput
                id="req-city"
                required
                value={locationCity}
                onChange={setLocationCity}
                onPlaceSelect={(place) =>
                  setLocationCity(place.formattedAddress || place.label)
                }
                placeholder="e.g. Salt Lake Sector V, Kolkata"
                className="w-full rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-3 py-2 text-sm text-[var(--ycs-color-text)] focus:border-[var(--ycs-color-primary)] focus:bg-white focus:outline-none"
              />
            </YcsMapsScope>
          </div>
        </div>
        <div>
          <label htmlFor="req-budget" className="block text-xs font-semibold text-[var(--ycs-color-primary)]">
            Compensation band (INR)
          </label>
          <input
            id="req-budget"
            type="text"
            value={budgetSummary}
            onChange={(e) => setBudgetSummary(e.target.value)}
            placeholder="e.g. INR 30,000 – 45,000 / month"
            className="mt-1 w-full rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-3 py-2 text-sm text-[var(--ycs-color-text)] focus:border-[var(--ycs-color-primary)] focus:bg-white focus:outline-none"
          />
        </div>
      </div>

      <div className="mt-4">
        <label htmlFor="req-notes" className="block text-xs font-semibold text-[var(--ycs-color-primary)]">
          Role scope &amp; shift notes
        </label>
        <textarea
          id="req-notes"
          rows={3}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Key qualifications, shift requirements, or contractual supervision expectations."
          className="mt-1 w-full rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-3 py-2 text-sm text-[var(--ycs-color-text)] focus:border-[var(--ycs-color-primary)] focus:bg-white focus:outline-none"
        />
      </div>

      <div className="mt-4 flex items-start gap-2.5">
        <input
          id="req-consent"
          type="checkbox"
          checked={consentAccepted}
          onChange={(e) => setConsentAccepted(e.target.checked)}
          className="mt-1 h-4 w-4 rounded border-[var(--ycs-color-border)] text-[var(--ycs-color-primary)]"
        />
        <label htmlFor="req-consent" className="text-xs leading-relaxed text-[var(--ycs-color-muted)]">
          I confirm I am authorized to submit this hiring requirement and understand YCS requires organization verification and scope approval before vacancy publication.
        </label>
      </div>

      <div className="mt-4">
        <PublicFormCaptcha
          refreshSignal={captchaRefresh}
          onChange={handleCaptchaChange}
        />
      </div>

      <div className="mt-6 flex justify-end">
        <button
          type="submit"
          disabled={submitting}
          className="rounded-[var(--ycs-radius-control)] bg-[var(--ycs-color-primary)] px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[var(--ycs-color-primary-hover)] disabled:opacity-60 whitespace-nowrap"
        >
          {submitting ? "Submitting..." : "Submit Hiring Requirement"}
        </button>
      </div>
    </form>
  );
}
