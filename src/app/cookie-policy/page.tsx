import Link from "next/link";
import type { Metadata } from "next";
import { CookiePreferencesPanel } from "@/components/cookie-consent-provider";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";

export const metadata: Metadata = {
  title: "Cookie & Browser Storage Policy",
  description:
    "How Youthasia Consultancy Services uses strictly necessary authentication storage and optional interface preferences.",
  alternates: { canonical: "/cookie-policy" },
};

export default function CookiePolicyPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[var(--ycs-color-ivory)]">
      <SiteHeader />
      <main className="mx-auto w-full max-w-[780px] flex-1 px-5 py-14 sm:px-8">
        <p className="text-xs font-semibold tracking-wider text-[var(--ycs-color-accent-ink)] uppercase">
          Governance Baseline
        </p>
        <h1 className="mt-2 font-display text-4xl font-semibold text-[var(--ycs-color-primary)]">
          Cookie &amp; Browser Storage Policy
        </h1>
        <div className="mt-6 space-y-5 rounded-[var(--ycs-radius-card)] border border-[var(--ycs-color-border)] bg-white p-6 text-sm leading-relaxed text-[var(--ycs-color-muted)] sm:p-8">
          <p>
            Youthasia Consultancy Services limits browser cookies and local storage strictly to functional session security, user language selection, and bookmarked vacancy preferences.
          </p>
          <p>
            <strong className="font-semibold text-[var(--ycs-color-primary)]">
              Strictly Necessary Security Storage:
            </strong>{" "}
            Authenticated workspace access uses short-lived cryptographic tokens held in memory and, when Supabase Auth is active, HttpOnly / SameSite session cookies configured for your login context. Authentication tokens are never placed inside marketing trackers.
          </p>
          <p>
            <strong className="font-semibold text-[var(--ycs-color-primary)]">
              Functional Preferences:
            </strong>{" "}
            Selected display language (English, Bengali, or Hindi) and saved public job bookmarks are stored locally in your browser so your browsing preferences remain intact across visits.
          </p>
          <p>
            <strong className="font-semibold text-[var(--ycs-color-primary)]">
              Maps &amp; Third-Party Services:
            </strong>{" "}
            Interactive regional coverage and commute map views load Google Maps Platform scripts, which operate under Google&apos;s privacy terms. For questions about data handling or deletion, review our{" "}
            <Link
              href="/privacy-policy"
              className="font-semibold text-[var(--ycs-color-primary)] underline underline-offset-4"
            >
              Privacy Policy
            </Link>{" "}
            or reach our support desk via{" "}
            <Link
              href="/contact"
              className="font-semibold text-[var(--ycs-color-primary)] underline underline-offset-4"
            >
              Contact
            </Link>
            .
          </p>
        </div>

        <div className="mt-8">
          <CookiePreferencesPanel />
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
