import type { Metadata } from "next";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "Youthasia Consultancy Services privacy baseline and candidate data handling policy.",
};

export default function PrivacyPolicyPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[var(--ycs-color-ivory)]">
      <SiteHeader />
      <main className="mx-auto w-full max-w-[780px] flex-1 px-5 py-14 sm:px-8">
        <p className="text-xs font-semibold tracking-wider text-[var(--ycs-color-accent-ink)] uppercase">
          Governance Baseline
        </p>
        <h1 className="mt-2 font-display text-4xl font-semibold text-[var(--ycs-color-primary)]">
          Privacy Policy
        </h1>
        <div className="mt-6 space-y-5 rounded-[var(--ycs-radius-card)] border border-[var(--ycs-color-border)] bg-white p-6 text-sm leading-relaxed text-[var(--ycs-color-muted)] sm:p-8">
          <p>
            Youthasia Consultancy Services (YCS) collects only information necessary to respond to enquiries, evaluate candidate applications for authorized vacancies, and verify employer mandates.
          </p>
          <p>
            Candidate CV summaries and contact details are not shared publicly and are disclosed only to verified hiring organizations for roles you explicitly authorize.
          </p>
          <p>
            Location search, job hub maps, and commute estimators on the platform use Google Maps Platform services. Location queries submitted through map controls are subject to the{" "}
            <a
              href="https://policies.google.com/privacy"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-[var(--ycs-color-primary)] underline underline-offset-4"
            >
              Google Privacy Policy
            </a>
            . YCS does not retain map coordinates permanently or use mapping data for automated candidate eligibility scoring.
          </p>
          <p>
            This policy represents a baseline governance draft pending final legal sign-off prior to full production deployment.
          </p>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
