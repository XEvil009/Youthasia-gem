import Link from "next/link";
import type { Metadata } from "next";
import { ArrowRightIcon } from "@/components/icons";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";

export const metadata: Metadata = {
  title: "Corporate Workforce Solutions",
  description:
    "Managed staffing deployments, explicit Employer-of-Record accountability, INR payroll preparation, and 18% GST corporate invoicing through Youthasia Consultancy Services.",
  alternates: { canonical: "/corporate-solutions" },
};

const SOLUTIONS = [
  {
    code: "01",
    title: "Contract & Multi-Site Workforce Staffing",
    summary:
      "Deploy verified operational, technical, and finance personnel with signed master service agreements defining worksite supervision, safety ownership, and replacement terms.",
    href: "/services/staffing-solutions",
  },
  {
    code: "02",
    title: "INR Attendance-Linked Payroll Preparation",
    summary:
      "Monthly payable-day vs. present-day reconciliation, prorated INR salary computation, and itemized deduction verification prior to cycle sign-off.",
    href: "/services/payroll-workforce-management",
  },
  {
    code: "03",
    title: "HR Policy & Documentation Administration",
    summary:
      "Standardize onboarding checklists, leave and grievance registers, and role-scoped access to confidential personnel files for growing business units.",
    href: "/services/hr-outsourcing-consulting",
  },
  {
    code: "04",
    title: "Project & Branch Expansion Hiring",
    summary:
      "Coordinate structured ramp-ups for new regional facilities, warehousing corridors, or seasonal operational capacity with transparent milestone reporting.",
    href: "/services/custom-services",
  },
] as const;

export default function CorporateSolutionsPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[var(--ycs-color-ivory)]">
      <SiteHeader />
      <main className="flex-1">
        <section className="border-b border-[var(--ycs-color-border)] bg-[var(--ycs-color-ivory)] py-14 sm:py-16">
          <div className="mx-auto max-w-[1200px] px-5 sm:px-8">
            <div className="max-w-3xl">
              <p className="text-xs font-semibold tracking-wider text-[var(--ycs-color-accent-ink)] uppercase">
                Enterprise &amp; Operations
              </p>
              <h1 className="mt-2 font-display text-4xl font-semibold tracking-tight text-[var(--ycs-color-primary)] sm:text-5xl text-balance">
                Corporate Workforce &amp; Staffing Solutions
              </h1>
              <p className="mt-4 text-base leading-relaxed text-[var(--ycs-color-muted)]">
                Designed for industrial facilities, commercial offices, and multi-branch enterprises seeking auditable staffing assignments, clear contractual employer-of-record scope, and GST-compliant billing in INR.
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                <Link
                  href="/for-employers"
                  className="inline-flex items-center gap-2 rounded-[var(--ycs-radius-control)] bg-[var(--ycs-color-primary)] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[var(--ycs-color-primary-hover)] whitespace-nowrap"
                >
                  <span>Submit Corporate Mandate</span>
                  <ArrowRightIcon className="h-4 w-4" />
                </Link>
                <Link
                  href="/portal?role=employer"
                  className="inline-flex items-center justify-center rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-white px-5 py-2.5 text-sm font-semibold text-[var(--ycs-color-primary)] hover:bg-[var(--ycs-color-surface)] whitespace-nowrap"
                >
                  Open Employer Portal
                </Link>
              </div>
            </div>
          </div>
        </section>

        <section className="bg-white py-14 sm:py-16">
          <div className="mx-auto max-w-[1200px] px-5 sm:px-8">
            <div className="grid gap-6 md:grid-cols-2">
              {SOLUTIONS.map((item) => (
                <article
                  key={item.code}
                  className="flex flex-col justify-between rounded-[var(--ycs-radius-card)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] p-6 sm:p-8"
                >
                  <div>
                    <p className="font-mono-tabular text-xs font-semibold text-[var(--ycs-color-accent-ink)]">
                      {item.code}
                    </p>
                    <h2 className="mt-2 font-display text-2xl font-semibold text-[var(--ycs-color-primary)]">
                      {item.title}
                    </h2>
                    <p className="mt-3 text-sm leading-relaxed text-[var(--ycs-color-muted)]">
                      {item.summary}
                    </p>
                  </div>
                  <div className="mt-6 border-t border-[var(--ycs-color-border)] pt-4">
                    <Link
                      href={item.href}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--ycs-color-primary)] hover:underline underline-offset-4 whitespace-nowrap"
                    >
                      <span>View service specification</span>
                      <ArrowRightIcon className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
