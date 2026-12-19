"use client";

import { useCallback, useState, type FormEvent } from "react";
import { useSearchParams } from "next/navigation";
import { YCS_INDUSTRIES } from "@/modules/platform/data";
import { useAuth } from "./auth-provider";
import { ArrowRightIcon, BellIcon, CheckIcon } from "./icons";
import { useLocale } from "./locale-provider";
import {
  PublicFormCaptcha,
  type PublicCaptchaFields,
} from "./public-form-captcha";

const INDUSTRY_OPTIONS: readonly string[] = [
  "All Industries",
  ...YCS_INDUSTRIES.map((ind) => ind.name),
];

interface SubscribedState {
  email: string;
  industry: string;
  preferredCity: string;
  alreadySubscribed: boolean;
  unsubscribeToken?: string;
}

export function JobAlertsBox() {
  const { user, authFetch } = useAuth();
  const { locale } = useLocale();
  const searchParams = useSearchParams();
  const queryUnsubToken = searchParams.get("unsubscribe_alert")?.trim() ?? "";

  const [email, setEmail] = useState(user?.email ?? "");
  const [industry, setIndustry] = useState<string>("All Industries");
  const [preferredCity, setPreferredCity] = useState("");
  const [consentAccepted, setConsentAccepted] = useState(false);
  const [captchaFields, setCaptchaFields] = useState<PublicCaptchaFields>({
    captchaToken: "",
    captchaAnswer: "",
    websiteUrl: "",
    ready: false,
  });
  const [captchaRefresh, setCaptchaRefresh] = useState(0);

  const [submitting, setSubmitting] = useState(false);
  const [unsubscribing, setUnsubscribing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [subscribed, setSubscribed] = useState<SubscribedState | null>(null);
  const [unsubscribedNotice, setUnsubscribedNotice] = useState<string | null>(null);

  const handleCaptchaChange = useCallback((fields: PublicCaptchaFields) => {
    setCaptchaFields(fields);
  }, []);

  const resolvedEmail = email || user?.email || "";

  const handleSubscribe = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage(null);
    setUnsubscribedNotice(null);

    const trimmedEmail = resolvedEmail.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setErrorMessage("Please enter a valid email address to receive job alerts.");
      return;
    }
    if (!consentAccepted) {
      setErrorMessage("Please confirm your consent to receive vacancy alert emails.");
      return;
    }
    if (!captchaFields.ready) {
      setErrorMessage("Please complete the human verification check before subscribing.");
      return;
    }

    setSubmitting(true);
    try {
      const response = await authFetch("/api/job-alerts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: trimmedEmail,
          industry,
          preferredCity: preferredCity.trim(),
          consentAccepted,
          locale,
          captchaToken: captchaFields.captchaToken,
          captchaAnswer: captchaFields.captchaAnswer,
          websiteUrl: captchaFields.websiteUrl,
        }),
      });

      const payload = (await response.json()) as {
        subscription?: {
          email: string;
          industry: string;
          preferredCity: string;
        };
        alreadySubscribed?: boolean;
        unsubscribeToken?: string;
        error?: string;
      };

      if (!response.ok || !payload.subscription) {
        setCaptchaRefresh((n) => n + 1);
        setErrorMessage(
          payload.error ?? "Unable to activate your job alert right now. Please try again.",
        );
        return;
      }

      setSubscribed({
        email: payload.subscription.email,
        industry: payload.subscription.industry,
        preferredCity: payload.subscription.preferredCity,
        alreadySubscribed: Boolean(payload.alreadySubscribed),
        unsubscribeToken: payload.unsubscribeToken,
      });
      setPreferredCity("");
      setConsentAccepted(false);
      setCaptchaRefresh((n) => n + 1);
    } catch {
      setCaptchaRefresh((n) => n + 1);
      setErrorMessage("Network error while activating job alerts. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleUnsubscribe = async (token: string) => {
    setErrorMessage(null);
    setUnsubscribing(true);
    try {
      const response = await fetch(
        `/api/job-alerts?token=${encodeURIComponent(token)}`,
        { method: "DELETE" },
      );
      const payload = (await response.json()) as {
        ok?: boolean;
        subscription?: { email: string; industry: string };
        error?: string;
      };

      if (!response.ok || !payload.ok) {
        setErrorMessage(
          payload.error ?? "This unsubscribe link is invalid or already used.",
        );
        return;
      }

      setSubscribed(null);
      setUnsubscribedNotice(
        payload.subscription
          ? `Job alerts for ${payload.subscription.industry} (${payload.subscription.email}) have been cancelled.`
          : "Your job alert subscription has been cancelled.",
      );
    } catch {
      setErrorMessage("Network error while cancelling alert. Please try again.");
    } finally {
      setUnsubscribing(false);
    }
  };

  return (
    <section
      id="job-alerts"
      aria-labelledby="job-alerts-heading"
      className="ycs-job-card-motion relative mt-10 overflow-hidden rounded-[var(--ycs-radius-card)] border border-[var(--ycs-color-border)] bg-white p-6 sm:p-8"
    >
      <span
        aria-hidden="true"
        className="absolute inset-x-0 top-0 h-1 bg-[var(--ycs-color-primary)]"
      />

      <div className="grid gap-8 lg:grid-cols-12">
        <div className="flex flex-col justify-between lg:col-span-5">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-semibold tracking-wider text-[var(--ycs-color-accent-ink)] uppercase">
              <BellIcon className="h-4 w-4" />
              <span>Vacancy Email Alerts</span>
            </div>
            <h2
              id="job-alerts-heading"
              className="mt-2 font-display text-2xl font-semibold tracking-tight text-[var(--ycs-color-primary)] sm:text-3xl"
            >
              Get notified when new roles open in your industry.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[var(--ycs-color-muted)]">
              Subscribe to verified job alerts filtered by sector and preferred corridor. We only send messages when newly authorized vacancies match your preference—never third-party marketing.
            </p>
          </div>

          <p className="mt-6 border-t border-[var(--ycs-color-border)] pt-4 text-xs text-[var(--ycs-color-muted)]">
            DPDP-aligned consent · Cancel in one click from any email alert.
          </p>
        </div>

        <div className="lg:col-span-7">
          {queryUnsubToken && !unsubscribedNotice && !subscribed && (
            <div
              role="region"
              aria-label="Unsubscribe confirmation"
              className="mb-5 rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] p-4"
            >
              <p className="text-sm font-semibold text-[var(--ycs-color-primary)]">
                Cancel your job alert subscription?
              </p>
              <p className="mt-1 text-xs text-[var(--ycs-color-muted)]">
                Confirm below to stop receiving email notifications for this alert.
              </p>
              <button
                type="button"
                disabled={unsubscribing}
                onClick={() => handleUnsubscribe(queryUnsubToken)}
                className="mt-3 rounded-[var(--ycs-radius-control)] bg-[var(--ycs-color-primary)] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[var(--ycs-color-primary-hover)] disabled:opacity-60"
              >
                {unsubscribing ? "Cancelling..." : "Confirm Unsubscribe"}
              </button>
            </div>
          )}

          {unsubscribedNotice && (
            <div
              role="status"
              className="mb-5 flex items-start gap-2.5 rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-4 py-3 text-sm text-[var(--ycs-color-primary)]"
            >
              <CheckIcon className="mt-0.5 h-4 w-4 shrink-0 text-[var(--ycs-color-success)]" />
              <span>{unsubscribedNotice}</span>
            </div>
          )}

          {errorMessage && (
            <div
              role="alert"
              className="mb-5 rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-danger)]/30 bg-red-50 px-4 py-3 text-sm text-[var(--ycs-color-danger)]"
            >
              {errorMessage}
            </div>
          )}

          {subscribed ? (
            <div
              role="status"
              className="rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] p-6"
            >
              <div className="flex items-center gap-2 text-[var(--ycs-color-success)]">
                <CheckIcon className="h-5 w-5 shrink-0" />
                <p className="text-sm font-semibold">
                  {subscribed.alreadySubscribed
                    ? "Alert preferences updated"
                    : "Job alert activated"}
                </p>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-[var(--ycs-color-muted)]">
                We will email{" "}
                <span className="font-semibold text-[var(--ycs-color-primary)]">
                  {subscribed.email}
                </span>{" "}
                when new approved roles are published in{" "}
                <span className="font-semibold text-[var(--ycs-color-primary)]">
                  {subscribed.industry}
                </span>
                {subscribed.preferredCity ? ` (${subscribed.preferredCity})` : ""}.
              </p>

              <div className="mt-5 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => setSubscribed(null)}
                  className="rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-white px-4 py-2 text-xs font-semibold text-[var(--ycs-color-primary)] transition-colors hover:bg-slate-100 whitespace-nowrap"
                >
                  Add another industry
                </button>
                {subscribed.unsubscribeToken && (
                  <button
                    type="button"
                    disabled={unsubscribing}
                    onClick={() => handleUnsubscribe(subscribed.unsubscribeToken!)}
                    className="text-xs font-semibold text-[var(--ycs-color-muted)] transition-colors hover:text-[var(--ycs-color-danger)] hover:underline underline-offset-4 disabled:opacity-60 whitespace-nowrap"
                  >
                    {unsubscribing ? "Cancelling..." : "Cancel this alert"}
                  </button>
                )}
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubscribe} noValidate className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label
                    htmlFor="job-alert-email"
                    className="block text-xs font-semibold text-[var(--ycs-color-primary)]"
                  >
                    Email address <span className="text-[var(--ycs-color-danger)]">*</span>
                  </label>
                  <input
                    id="job-alert-email"
                    type="email"
                    required
                    autoComplete="email"
                    value={resolvedEmail}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="mt-1.5 w-full rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-3.5 py-2.5 text-sm text-[var(--ycs-color-text)] focus:border-[var(--ycs-color-primary)] focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="job-alert-industry"
                    className="block text-xs font-semibold text-[var(--ycs-color-primary)]"
                  >
                    Preferred industry <span className="text-[var(--ycs-color-danger)]">*</span>
                  </label>
                  <select
                    id="job-alert-industry"
                    value={industry}
                    onChange={(e) => setIndustry(e.target.value)}
                    className="mt-1.5 w-full rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-3.5 py-2.5 text-sm text-[var(--ycs-color-text)] focus:border-[var(--ycs-color-primary)] focus:bg-white focus:outline-none"
                  >
                    {INDUSTRY_OPTIONS.map((ind) => (
                      <option key={ind} value={ind}>
                        {ind}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="job-alert-city"
                    className="block text-xs font-semibold text-[var(--ycs-color-primary)]"
                  >
                    Preferred city (optional)
                  </label>
                  <input
                    id="job-alert-city"
                    type="text"
                    value={preferredCity}
                    onChange={(e) => setPreferredCity(e.target.value)}
                    placeholder="e.g. Kolkata, Howrah, Durgapur"
                    className="mt-1.5 w-full rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-3.5 py-2.5 text-sm text-[var(--ycs-color-text)] focus:border-[var(--ycs-color-primary)] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <input
                  id="job-alert-consent"
                  type="checkbox"
                  checked={consentAccepted}
                  onChange={(e) => setConsentAccepted(e.target.checked)}
                  className="mt-1 h-4 w-4 rounded border-[var(--ycs-color-border)] text-[var(--ycs-color-primary)]"
                />
                <label
                  htmlFor="job-alert-consent"
                  className="text-xs leading-relaxed text-[var(--ycs-color-muted)]"
                >
                  I consent to Youthasia Consultancy Services emailing me when new approved vacancies open in my selected industry.
                </label>
              </div>

              <PublicFormCaptcha
                refreshSignal={captchaRefresh}
                onChange={handleCaptchaChange}
              />

              <div className="flex justify-end pt-1">
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-2 rounded-[var(--ycs-radius-control)] bg-[var(--ycs-color-primary)] px-6 py-2.5 text-sm font-semibold text-white transition-colors duration-200 hover:bg-[var(--ycs-color-primary-hover)] disabled:opacity-60 whitespace-nowrap"
                >
                  <span>{submitting ? "Subscribing..." : "Subscribe to Job Alerts"}</span>
                  <ArrowRightIcon className="h-4 w-4" />
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
