import Link from "next/link";
import type { Metadata } from "next";
import { ArrowRightIcon } from "@/components/icons";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";

export const metadata: Metadata = {
  title: "Recruitment & Verification Process",
  description:
    "Four-stage verified hiring workflow at Youthasia Consultancy Services—from employer mandate authorization to shortlist interviews and onboarding governance.",
  alternates: { canonical: "/recruitment-process" },
};

const WORKFLOW_STAGES = [
  {
    step: "01",
    title: "Employer Intake & Credential Verification",
    owner: "Employer & YCS Intake Coordinator",
    summary:
      "Hiring organizations submit headcount, role scope, work mode, and compensation guidelines. YCS verifies business identity and service scope before public publication.",
  },
  {
    step: "02",
    title: "Structured Sourcing & Suitability Screening",
    owner: "YCS Recruitment Specialists",
    summary:
      "Candidates apply cleanly online or through verified sourcing drives. Consultants review domain skills, notice period alignment, and regional readiness.",
  },
  {
    step: "03",
    title: "Authorized Shortlists & Interview Coordination",
    owner: "YCS & Employer Hiring Panel",
    summary:
      "Only authorized shortlisted profiles reach employers. Video, phone, or in-person interviews are logged with clear dates, panels, and candidate notifications.",
  },
  {
    step: "04",
    title: "Offer Closure, Staffing Assignment & Billing",
    owner: "Employer, Candidate & YCS Finance",
    summary:
      "Direct hires conclude with formal employer offers; staffing deployments register explicit employer-of-record scope, INR payroll cycles, and 18% GST tax invoices.",
  },
] as const;

export default function RecruitmentProcessPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[var(--ycs-color-ivory)]">
      <SiteHeader />
      <main className="flex-1">
        <section className="border-b border-[var(--ycs-color-border)] bg-[var(--ycs-color-ivory)] py-14 sm:py-16">
          <div className="mx-auto max-w-[1200px] px-5 sm:px-8">
            <div className="max-w-3xl">
              <p className="text-xs font-semibold tracking-wider text-[var(--ycs-color-accent-ink)] uppercase">
                Hiring Governance
              </p>
              <h1 className="mt-2 font-display text-4xl font-semibold tracking-tight text-[var(--ycs-color-primary)] sm:text-5xl text-balance">
                End-to-End Recruitment Verification Process
              </h1>
              <p className="mt-4 text-base leading-relaxed text-[var(--ycs-color-muted)]">
                Every stage between requirement intake and onboarding is recorded with reference codes and role-scoped visibility inside the YCS Portal.
              </p>
            </div>
          </div>
        </section>

        <section className="bg-white py-14 sm:py-16">
          <div className="mx-auto max-w-[1200px] px-5 sm:px-8">
            <div className="grid gap-6 md:grid-cols-2">
              {WORKFLOW_STAGES.map((stage) => (
                <article
                  key={stage.step}
                  className="rounded-[var(--ycs-radius-card)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] p-6 sm:p-8"
                >
                  <p className="text-xs font-medium text-[var(--ycs-color-muted)]">
                    <span className="font-mono-tabular font-semibold text-[var(--ycs-color-accent-ink)]">
                      Stage {stage.step}
                    </span>
                    <span aria-hidden="true"> · </span>
                    <span>{stage.owner}</span>
                  </p>
                  <h2 className="mt-2 font-display text-2xl font-semibold text-[var(--ycs-color-primary)]">
                    {stage.title}
                  </h2>
                  <p className="mt-3 text-sm leading-relaxed text-[var(--ycs-color-muted)]">
                    {stage.summary}
                  </p>
                </article>
              ))}
            </div>

            <div className="mt-10 flex flex-wrap gap-3 border-t border-[var(--ycs-color-border)] pt-8">
              <Link
                href="/for-employers"
                className="inline-flex items-center gap-2 rounded-[var(--ycs-radius-control)] bg-[var(--ycs-color-primary)] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[var(--ycs-color-primary-hover)] whitespace-nowrap"
              >
                <span>Start Employer Intake</span>
                <ArrowRightIcon className="h-4 w-4" />
              </Link>
              <Link
                href="/jobs"
                className="inline-flex items-center justify-center rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-5 py-2.5 text-sm font-semibold text-[var(--ycs-color-primary)] hover:bg-slate-100 whitespace-nowrap"
              >
                View Open Vacancies
              </Link>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
