import Link from "next/link";
import type { Metadata } from "next";
import { ArrowRightIcon, CheckIcon } from "@/components/icons";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { dbListJobs } from "@/lib/database/scoped-queries";
import { listJobs } from "@/modules/platform/store";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "For Job Seekers",
  description:
    "Explore approved vacancies, apply for free without unapproved placement fees, and track application stages and interviews through the YCS Candidate Portal.",
  alternates: { canonical: "/for-job-seekers" },
};

const CANDIDATE_COMMITMENTS = [
  "Free public job discovery and Candidate Portal onboarding with zero unapproved placement charges.",
  "Every active listing passes employer mandate verification and stops accepting submissions automatically after its closing date.",
  "Initial public application collects only role suitability and CV summary; sensitive identity proofs wait until verified shortlisting.",
  "Track application status codes, scheduled video or in-person interviews, or withdraw active applications inside the Candidate Portal.",
] as const;

export default async function ForJobSeekersPage() {
  const dbRes = await dbListJobs({ includeUnpublished: false });
  const activeCount = dbRes.configured
    ? dbRes.jobs.length
    : listJobs().filter((j) => j.status === "Published").length;

  return (
    <div className="flex min-h-screen flex-col bg-[var(--ycs-color-ivory)]">
      <SiteHeader />
      <main className="flex-1">
        <section className="border-b border-[var(--ycs-color-border)] bg-[var(--ycs-color-ivory)] py-14 sm:py-16">
          <div className="mx-auto max-w-[1200px] px-5 sm:px-8">
            <div className="max-w-3xl">
              <p className="text-xs font-medium text-[var(--ycs-color-muted)]">
                <span>Candidate Journey</span>
                <span aria-hidden="true"> · </span>
                <span className="font-mono-tabular">
                  {activeCount} active approved vacancies
                </span>
              </p>
              <h1 className="mt-2 font-display text-4xl font-semibold tracking-tight text-[var(--ycs-color-primary)] sm:text-5xl text-balance">
                Apply to verified roles with clear communication at every stage.
              </h1>
              <p className="mt-4 text-base leading-relaxed text-[var(--ycs-color-muted)]">
                Youthasia Consultancy Services connects professionals across Kolkata, Howrah, Durgapur, Dankuni, Siliguri, and remote Indian hubs with verified employers across IT, Manufacturing, BFSI, and Logistics.
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                <Link
                  href="/jobs"
                  className="inline-flex items-center gap-2 rounded-[var(--ycs-radius-control)] bg-[var(--ycs-color-primary)] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[var(--ycs-color-primary-hover)] whitespace-nowrap"
                >
                  <span>Browse Approved Jobs</span>
                  <ArrowRightIcon className="h-4 w-4" />
                </Link>
                <Link
                  href="/portal?role=candidate"
                  className="inline-flex items-center justify-center rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-white px-5 py-2.5 text-sm font-semibold text-[var(--ycs-color-primary)] hover:bg-[var(--ycs-color-surface)] whitespace-nowrap"
                >
                  Open Candidate Portal
                </Link>
              </div>
            </div>
          </div>
        </section>

        <section className="border-b border-[var(--ycs-color-border)] bg-white py-14 sm:py-16">
          <div className="mx-auto grid max-w-[1200px] gap-10 px-5 sm:px-8 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <h2 className="font-display text-3xl font-semibold text-[var(--ycs-color-primary)]">
                What Candidates Can Expect from YCS
              </h2>
              <ul className="mt-6 space-y-4">
                {CANDIDATE_COMMITMENTS.map((item) => (
                  <li key={item} className="flex items-start gap-3 text-sm text-[var(--ycs-color-muted)]">
                    <CheckIcon className="mt-0.5 h-4 w-4 shrink-0 text-[var(--ycs-color-success)]" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-[var(--ycs-radius-card)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] p-6 sm:p-8 lg:col-span-6">
              <h2 className="text-base font-semibold text-[var(--ycs-color-primary)]">
                Preparing for Shortlisting or Upskilling
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[var(--ycs-color-muted)]">
                Alongside active placements, YCS offers structured practical cohorts in GST &amp; Accounts, TypeScript Web Engineering, Industrial QA Safety, and Workplace Communication. All training fee schedules—where applicable—are confirmed in writing before seat confirmation.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link
                  href="/training"
                  className="inline-flex items-center gap-1.5 rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-primary)] bg-white px-4 py-2 text-xs font-semibold text-[var(--ycs-color-primary)] hover:bg-slate-50 whitespace-nowrap"
                >
                  <span>Explore Training Cohorts</span>
                  <ArrowRightIcon className="h-3.5 w-3.5" />
                </Link>
                <Link
                  href="/faq"
                  className="inline-flex items-center rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-white px-4 py-2 text-xs font-semibold text-[var(--ycs-color-muted)] hover:text-[var(--ycs-color-primary)] whitespace-nowrap"
                >
                  Read Candidate FAQs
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
