"use client";

import { useCallback, useState, type FormEvent } from "react";
import { useAuth } from "./auth-provider";
import { CheckIcon } from "./icons";
import {
  PublicFormCaptcha,
  type PublicCaptchaFields,
} from "./public-form-captcha";
import { useWorkspaceStore } from "./workspace-store-provider";
import type { EnquiryCategory, EnquiryRecord } from "@/modules/platform/types";

const CATEGORIES: readonly EnquiryCategory[] = [
  "General Enquiry",
  "Job Seeker Enquiry",
  "Employer Hiring Requirement",
  "Corporate Workforce Solution",
  "Recruitment Partner",
  "Training Programme",
];

export function EnquiryForm({
  defaultCategory = "General Enquiry",
}: {
  defaultCategory?: EnquiryCategory;
}) {
  const { authFetch } = useAuth();
  const { addEnquiryRecord } = useWorkspaceStore();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [category, setCategory] = useState<EnquiryCategory>(defaultCategory);
  const [message, setMessage] = useState("");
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
  const [submittedRecord, setSubmittedRecord] = useState<EnquiryRecord | null>(null);

  const handleCaptchaChange = useCallback((fields: PublicCaptchaFields) => {
    setCaptchaFields(fields);
  }, []);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage(null);

    if (name.trim().length < 2) {
      setErrorMessage("Please enter your full name.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setErrorMessage("Please enter a valid email address.");
      return;
    }
    if (phone.trim().length < 7) {
      setErrorMessage("Please enter a valid phone number.");
      return;
    }
    if (message.trim().length < 10) {
      setErrorMessage("Please provide a brief enquiry message (at least 10 characters).");
      return;
    }
    if (!consentAccepted) {
      setErrorMessage("Please confirm the privacy consent notice before submitting.");
      return;
    }
    if (!captchaFields.ready) {
      setErrorMessage("Please complete the human verification check before submitting.");
      return;
    }

    setSubmitting(true);
    try {
      const response = await authFetch("/api/enquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email,
          phone,
          category,
          message,
          consentAccepted,
          captchaToken: captchaFields.captchaToken,
          captchaAnswer: captchaFields.captchaAnswer,
          websiteUrl: captchaFields.websiteUrl,
        }),
      });
      const payload = (await response.json()) as {
        enquiry?: EnquiryRecord;
        error?: string;
      };

      if (!response.ok || !payload.enquiry) {
        setCaptchaRefresh((n) => n + 1);
        setErrorMessage(
          payload.error ?? "Unable to record your enquiry. Please review the fields and try again.",
        );
        return;
      }

      addEnquiryRecord(payload.enquiry);
      setSubmittedRecord(payload.enquiry);
      setName("");
      setEmail("");
      setPhone("");
      setMessage("");
      setConsentAccepted(false);
      setCaptchaRefresh((n) => n + 1);
    } catch {
      setCaptchaRefresh((n) => n + 1);
      setErrorMessage("Network error while submitting enquiry. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  if (submittedRecord) {
    return (
      <div
        role="status"
        className="rounded-[var(--ycs-radius-card)] border border-[var(--ycs-color-border)] bg-white p-8"
      >
        <div className="flex items-center gap-3 text-[var(--ycs-color-success)]">
          <CheckIcon className="h-5 w-5 shrink-0" />
          <p className="text-sm font-semibold">Enquiry recorded</p>
        </div>
        <h3 className="mt-3 font-display text-2xl font-semibold text-[var(--ycs-color-primary)]">
          Thank you, {submittedRecord.name}.
        </h3>
        <p className="mt-2 text-sm text-[var(--ycs-color-muted)]">
          Reference number{" "}
          <span className="font-mono-tabular font-medium text-[var(--ycs-color-primary)]">
            {submittedRecord.referenceCode}
          </span>{" "}
          has been logged under {submittedRecord.category}. You can also review it inside the Staff Operations Queue in the Portal.
        </p>
        <button
          type="button"
          onClick={() => setSubmittedRecord(null)}
          className="mt-6 rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-4 py-2 text-xs font-semibold text-[var(--ycs-color-primary)] hover:bg-slate-100 whitespace-nowrap"
        >
          Submit another enquiry
        </button>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="rounded-[var(--ycs-radius-card)] border border-[var(--ycs-color-border)] bg-white p-6 sm:p-8"
    >
      {errorMessage && (
        <div
          role="alert"
          className="mb-5 rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-danger)]/30 bg-red-50 px-4 py-3 text-sm text-[var(--ycs-color-danger)]"
        >
          {errorMessage}
        </div>
      )}

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label
            htmlFor="enquiry-name"
            className="block text-xs font-semibold text-[var(--ycs-color-primary)]"
          >
            Full name <span className="text-[var(--ycs-color-danger)]">*</span>
          </label>
          <input
            id="enquiry-name"
            type="text"
            required
            autoComplete="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Your full name"
            className="mt-1.5 w-full rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-3.5 py-2.5 text-sm text-[var(--ycs-color-text)] focus:border-[var(--ycs-color-primary)] focus:bg-white focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="enquiry-category"
            className="block text-xs font-semibold text-[var(--ycs-color-primary)]"
          >
            Enquiry category <span className="text-[var(--ycs-color-danger)]">*</span>
          </label>
          <select
            id="enquiry-category"
            value={category}
            onChange={(e) => setCategory(e.target.value as EnquiryCategory)}
            className="mt-1.5 w-full rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-3.5 py-2.5 text-sm text-[var(--ycs-color-text)] focus:border-[var(--ycs-color-primary)] focus:bg-white focus:outline-none"
          >
            {CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="enquiry-email"
            className="block text-xs font-semibold text-[var(--ycs-color-primary)]"
          >
            Email address <span className="text-[var(--ycs-color-danger)]">*</span>
          </label>
          <input
            id="enquiry-email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="name@company.com"
            className="mt-1.5 w-full rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-3.5 py-2.5 text-sm text-[var(--ycs-color-text)] focus:border-[var(--ycs-color-primary)] focus:bg-white focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="enquiry-phone"
            className="block text-xs font-semibold text-[var(--ycs-color-primary)]"
          >
            Phone number <span className="text-[var(--ycs-color-danger)]">*</span>
          </label>
          <input
            id="enquiry-phone"
            type="tel"
            required
            autoComplete="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+91 98300 00000"
            className="mt-1.5 w-full rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-3.5 py-2.5 text-sm text-[var(--ycs-color-text)] focus:border-[var(--ycs-color-primary)] focus:bg-white focus:outline-none"
          />
        </div>
      </div>

      <div className="mt-5">
        <label
          htmlFor="enquiry-message"
          className="block text-xs font-semibold text-[var(--ycs-color-primary)]"
        >
          Enquiry details <span className="text-[var(--ycs-color-danger)]">*</span>
        </label>
        <textarea
          id="enquiry-message"
          rows={4}
          required
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Briefly describe your hiring need, role interest, or training question."
          className="mt-1.5 w-full rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-3.5 py-2.5 text-sm text-[var(--ycs-color-text)] focus:border-[var(--ycs-color-primary)] focus:bg-white focus:outline-none"
        />
        <p className="mt-1.5 text-xs text-[var(--ycs-color-muted)]">
          Do not include identity numbers, passwords, or bank account details here.
        </p>
      </div>

      <div className="mt-5 flex items-start gap-2.5">
        <input
          id="enquiry-consent"
          type="checkbox"
          checked={consentAccepted}
          onChange={(e) => setConsentAccepted(e.target.checked)}
          className="mt-1 h-4 w-4 rounded border-[var(--ycs-color-border)] text-[var(--ycs-color-primary)]"
        />
        <label htmlFor="enquiry-consent" className="text-xs leading-relaxed text-[var(--ycs-color-muted)]">
          I consent to Youthasia Consultancy Services processing this enquiry for recruitment or service response in line with the YCS Privacy Policy.
        </label>
      </div>

      <div className="mt-5">
        <PublicFormCaptcha
          refreshSignal={captchaRefresh}
          onChange={handleCaptchaChange}
        />
      </div>

      <div className="mt-6 flex items-center justify-end">
        <button
          type="submit"
          disabled={submitting}
          className="rounded-[var(--ycs-radius-control)] bg-[var(--ycs-color-primary)] px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[var(--ycs-color-primary-hover)] disabled:opacity-60 whitespace-nowrap"
        >
          {submitting ? "Submitting..." : "Submit Enquiry"}
        </button>
      </div>
    </form>
  );
}
