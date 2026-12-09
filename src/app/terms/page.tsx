import type { Metadata } from "next";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";

export const metadata: Metadata = {
  title: "Terms of Use",
  description: "Youthasia Consultancy Services platform terms of use baseline.",
};

export default function TermsPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[var(--ycs-color-ivory)]">
      <SiteHeader />
      <main className="mx-auto w-full max-w-[780px] flex-1 px-5 py-14 sm:px-8">
        <p className="text-xs font-semibold tracking-wider text-[var(--ycs-color-accent-ink)] uppercase">
          Governance Baseline
        </p>
        <h1 className="mt-2 font-display text-4xl font-semibold text-[var(--ycs-color-primary)]">
          Terms of Use
        </h1>
        <div className="mt-6 space-y-5 rounded-[var(--ycs-radius-card)] border border-[var(--ycs-color-border)] bg-white p-6 text-sm leading-relaxed text-[var(--ycs-color-muted)] sm:p-8">
          <p>
            Vacancies published on the YCS platform reflect employer-authorized roles and do not constitute an automatic guarantee of interview, salary, or placement.
          </p>
          <p>
            Employer staffing, payroll, and employer-of-record responsibilities are governed strictly by individual signed client service agreements.
          </p>
          <p>
            International recruitment remains inactive until formal licensing and jurisdiction-specific legal review are completed.
          </p>
          <p>
            Interactive location maps, address suggestions, and commute estimates integrate Google Maps Platform features. By using map and location tools on this platform, you are bound by the{" "}
            <a
              href="https://maps.google.com/help/terms_maps/"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-[var(--ycs-color-primary)] underline underline-offset-4"
            >
              Google Maps/Google Earth Additional Terms of Service
            </a>{" "}
            and{" "}
            <a
              href="https://policies.google.com/privacy"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-[var(--ycs-color-primary)] underline underline-offset-4"
            >
              Google Privacy Policy
            </a>
            .
          </p>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
