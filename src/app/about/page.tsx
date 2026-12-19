import Link from "next/link";
import type { Metadata } from "next";
import { ArrowRightIcon } from "@/components/icons";
import { MediaFrame } from "@/components/media-frame";
import { MetricStatsGrid, type MetricStatItem } from "@/components/metric-stats-grid";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { YCS_SERVICES, YCS_TRAINING_PROGRAMMES } from "@/modules/platform/data";

export const metadata: Metadata = {
  title: "About YCS",
  description:
    "Learn how Youthasia Consultancy Services approaches verified recruitment, accountable staffing, HR advisory, and workforce training across West Bengal and India.",
  alternates: { canonical: "/about" },
};

const PRINCIPLES = [
  {
    number: "01",
    title: "Verified Mandates & Honest Vacancies",
    detail:
      "Every vacancy published on our job board originates from an organization that completes contact verification and written scope confirmation. Expired or closed listings stop accepting applications automatically.",
  },
  {
    number: "02",
    title: "Explicit Contractual Accountability",
    detail:
      "Direct placement, contract staffing, and managed payroll are distinct operating engagements. Client agreements specify supervision boundaries, INR salary structures, and employer-of-record allocation clearly.",
  },
  {
    number: "03",
    title: "Candidate Respect & Data Restraint",
    detail:
      "Candidates never pay unapproved placement fees, and public application forms collect only suitability details. Sensitive verification records stay confined to role-authorized portal workflows.",
  },
] as const;

const ABOUT_METRICS: readonly MetricStatItem[] = [
  {
    id: "about-corridors",
    label: "Regional Corridors",
    value: 6,
    detail: "Kolkata, Howrah, Durgapur, Dankuni, Haldia, and Siliguri hubs.",
  },
  {
    id: "about-services",
    label: "Workforce Services",
    value: YCS_SERVICES.length,
    detail: "Dedicated hiring, staffing, payroll, and compliance disciplines.",
  },
  {
    id: "about-programmes",
    label: "Training Programmes",
    value: YCS_TRAINING_PROGRAMMES.length,
    detail: "Structured skill-readiness and placement preparation cohorts.",
  },
  {
    id: "about-gst",
    label: "GST Billing Standard",
    value: 18,
    suffix: "%",
    detail: "Transparent INR tax invoicing with full statutory breakup.",
  },
];

export default function AboutPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[var(--ycs-color-ivory)]">
      <SiteHeader />
      <main className="flex-1">
        <section className="border-b border-[var(--ycs-color-border)] bg-[var(--ycs-color-ivory)] py-14 sm:py-16">
          <div className="mx-auto grid max-w-[1200px] items-stretch gap-10 px-5 sm:px-8 lg:grid-cols-12">
            <div className="flex flex-col justify-center lg:col-span-7">
              <p className="text-xs font-semibold tracking-wider text-[var(--ycs-color-accent-ink)] uppercase">
                About Youthasia Consultancy Services
              </p>
              <h1 className="mt-2 font-display text-4xl font-semibold tracking-tight text-[var(--ycs-color-primary)] sm:text-5xl text-balance">
                Building workforce reliability through transparent governance.
              </h1>
              <p className="mt-4 max-w-2xl text-base leading-relaxed text-[var(--ycs-color-muted)]">
                Youthasia Consultancy Services (YCS) serves employers and job seekers across Kolkata, Howrah, Durgapur, Dankuni, Haldia, Siliguri, and selected Indian commercial corridors. We combine structured recruitment screening, contract workforce administration, INR payroll coordination, and practical skills cohorts inside one unified platform.
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                <Link
                  href="/for-employers"
                  className="inline-flex items-center gap-2 rounded-[var(--ycs-radius-control)] bg-[var(--ycs-color-primary)] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[var(--ycs-color-primary-hover)] whitespace-nowrap"
                >
                  <span>Submit Hiring Requirement</span>
                  <ArrowRightIcon className="h-4 w-4" />
                </Link>
                <Link
                  href="/jobs"
                  className="inline-flex items-center justify-center rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-white px-5 py-2.5 text-sm font-semibold text-[var(--ycs-color-primary)] hover:bg-[var(--ycs-color-surface)] whitespace-nowrap"
                >
                  Browse Approved Jobs
                </Link>
              </div>
            </div>

            <div className="overflow-hidden rounded-[var(--ycs-radius-card)] border border-[var(--ycs-color-border)] bg-white lg:col-span-5">
              <MediaFrame
                variant="executive"
                className="aspect-[4/3] w-full object-cover lg:h-full"
              />
            </div>
          </div>
        </section>

        <section
          aria-label="Operational coverage metrics"
          className="border-b border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] py-10 sm:py-12"
        >
          <div className="mx-auto max-w-[1200px] px-5 sm:px-8">
            <MetricStatsGrid
              items={ABOUT_METRICS}
              surface="white"
              ariaLabel="Youthasia operational statistics"
            />
          </div>
        </section>

        <section className="border-b border-[var(--ycs-color-border)] bg-white py-14 sm:py-16">
          <div className="mx-auto max-w-[1200px] px-5 sm:px-8">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold tracking-wider text-[var(--ycs-color-accent-ink)] uppercase">
                Operating Principles
              </p>
              <h2 className="mt-2 font-display text-3xl font-semibold text-[var(--ycs-color-primary)]">
                How YCS protects both candidates and corporate teams.
              </h2>
            </div>

            <div className="mt-10 grid gap-6 md:grid-cols-3">
              {PRINCIPLES.map((item) => (
                <article
                  key={item.number}
                  className="ycs-stat-card-motion rounded-[var(--ycs-radius-card)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] p-6 hover:bg-white"
                >
                  <p className="font-mono-tabular text-xs font-semibold text-[var(--ycs-color-accent-ink)]">
                    {item.number}
                  </p>
                  <h3 className="mt-2 text-lg font-semibold text-[var(--ycs-color-primary)]">
                    {item.title}
                  </h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-[var(--ycs-color-muted)]">
                    {item.detail}
                  </p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="bg-[var(--ycs-color-ivory)] py-14 sm:py-16">
          <div className="mx-auto max-w-[1200px] px-5 sm:px-8">
            <div className="grid gap-8 rounded-[var(--ycs-radius-card)] border border-[var(--ycs-color-border)] bg-white p-6 sm:p-8 lg:grid-cols-12">
              <div className="lg:col-span-7">
                <h2 className="font-display text-2xl font-semibold text-[var(--ycs-color-primary)] sm:text-3xl">
                  Regional Coverage &amp; Service Disciplines
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-[var(--ycs-color-muted)]">
                  Our recruitment and staffing operations focus on verified commercial belts in West Bengal while supporting remote and distributed specialist placements across India. Public communication supports English, Bengali, and Hindi, with transparent INR compensation and 18% GST billing records.
                </p>
                <p className="mt-3 text-xs leading-relaxed text-[var(--ycs-color-muted)]">
                  Note: International recruitment remains inactive on this platform until formal jurisdiction-specific licensing approvals are published.
                </p>
              </div>
              <div className="flex flex-col justify-center gap-3 border-t border-[var(--ycs-color-border)] pt-5 lg:col-span-5 lg:border-t-0 lg:border-l lg:pl-8 lg:pt-0">
                <Link
                  href="/services"
                  className="inline-flex items-center justify-between rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-4 py-3 text-xs font-semibold text-[var(--ycs-color-primary)] hover:bg-slate-100"
                >
                  <span>Explore 8 Workforce Services</span>
                  <ArrowRightIcon className="h-4 w-4" />
                </Link>
                <Link
                  href="/industries"
                  className="inline-flex items-center justify-between rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-4 py-3 text-xs font-semibold text-[var(--ycs-color-primary)] hover:bg-slate-100"
                >
                  <span>View Industry Practice Areas</span>
                  <ArrowRightIcon className="h-4 w-4" />
                </Link>
                <Link
                  href="/recruitment-process"
                  className="inline-flex items-center justify-between rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-4 py-3 text-xs font-semibold text-[var(--ycs-color-primary)] hover:bg-slate-100"
                >
                  <span>Inspect Hiring Verification Steps</span>
                  <ArrowRightIcon className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
