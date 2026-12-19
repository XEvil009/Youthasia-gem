import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ArrowRightIcon } from "@/components/icons";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { dbListJobs } from "@/lib/database/scoped-queries";
import { YCS_INDUSTRIES } from "@/modules/platform/data";
import { formatJobCompensation } from "@/modules/platform/salary";
import { listJobs } from "@/modules/platform/store";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const industry = YCS_INDUSTRIES.find((item) => item.slug === slug);
  if (!industry) {
    return { title: "Industry Not Found" };
  }
  return {
    title: industry.name,
    description: `${industry.description} Focused on ${industry.regionFocus}.`,
    alternates: { canonical: `/industries/${industry.slug}` },
  };
}

export default async function IndustryDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const industry = YCS_INDUSTRIES.find((item) => item.slug === slug);

  if (!industry) {
    notFound();
  }

  const dbRes = await dbListJobs({ includeUnpublished: false });
  const publishedJobs = dbRes.configured
    ? dbRes.jobs
    : listJobs().filter((job) => job.status === "Published");
  const sectorJobs = publishedJobs.filter(
    (job) => job.industry === industry.name,
  );

  return (
    <div className="flex min-h-screen flex-col bg-[var(--ycs-color-ivory)]">
      <SiteHeader />
      <main className="flex-1">
        <section className="border-b border-[var(--ycs-color-border)] bg-[var(--ycs-color-ivory)] py-12 sm:py-14">
          <div className="mx-auto max-w-[1200px] px-5 sm:px-8">
            <nav aria-label="Breadcrumb" className="text-xs text-[var(--ycs-color-muted)]">
              <Link href="/" className="hover:underline underline-offset-4">
                Home
              </Link>
              <span aria-hidden="true"> / </span>
              <Link href="/industries" className="hover:underline underline-offset-4">
                Industries
              </Link>
              <span aria-hidden="true"> / </span>
              <span className="text-[var(--ycs-color-primary)]">{industry.name}</span>
            </nav>

            <div className="mt-6 max-w-3xl">
              <p className="text-xs font-medium text-[var(--ycs-color-muted)]">
                {industry.regionFocus}
              </p>
              <h1 className="mt-2 font-display text-4xl font-semibold tracking-tight text-[var(--ycs-color-primary)] sm:text-5xl text-balance">
                {industry.name}
              </h1>
              <p className="mt-4 text-base leading-relaxed text-[var(--ycs-color-muted)]">
                {industry.description}
              </p>
            </div>
          </div>
        </section>

        <section className="border-b border-[var(--ycs-color-border)] bg-white py-12 sm:py-14">
          <div className="mx-auto max-w-[1200px] px-5 sm:px-8">
            <div className="grid gap-8 lg:grid-cols-12">
              <div className="lg:col-span-4">
                <div className="rounded-[var(--ycs-radius-card)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] p-6">
                  <h2 className="text-base font-semibold text-[var(--ycs-color-primary)]">
                    Commonly Sourced Roles
                  </h2>
                  <ul className="mt-4 list-disc space-y-2 pl-4 text-sm text-[var(--ycs-color-muted)]">
                    {industry.typicalRoles.map((role) => (
                      <li key={role}>{role}</li>
                    ))}
                  </ul>
                  <div className="mt-6 border-t border-[var(--ycs-color-border)] pt-5">
                    <Link
                      href="/for-employers"
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--ycs-color-primary)] hover:underline underline-offset-4"
                    >
                      <span>Submit {industry.name} mandate</span>
                      <ArrowRightIcon className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-8">
                <div className="flex items-center justify-between gap-4">
                  <h2 className="font-display text-2xl font-semibold text-[var(--ycs-color-primary)]">
                    Active Approved Vacancies ({sectorJobs.length})
                  </h2>
                  <Link
                    href="/jobs"
                    className="text-xs font-semibold text-[var(--ycs-color-primary)] hover:underline underline-offset-4 whitespace-nowrap"
                  >
                    View all vacancies
                  </Link>
                </div>

                {sectorJobs.length === 0 ? (
                  <div className="mt-5 rounded-[var(--ycs-radius-card)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] p-8">
                    <p className="text-sm text-[var(--ycs-color-muted)]">
                      No public roles are currently active in {industry.name}. Submit an enquiry or register in the Candidate Portal to be notified when verified mandates open.
                    </p>
                  </div>
                ) : (
                  <div className="mt-5 space-y-4">
                    {sectorJobs.map((job) => (
                      <article
                        key={job.id}
                        className="group ycs-job-card-motion rounded-[var(--ycs-radius-card)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] p-6 hover:bg-white"
                      >
                        <p className="text-xs font-medium text-[var(--ycs-color-muted)]">
                          <span>{job.employerDisplay}</span>
                          <span aria-hidden="true"> · </span>
                          <span>
                            {job.city}, {job.state}
                          </span>
                          <span aria-hidden="true"> · </span>
                          <span>{job.workMode}</span>
                        </p>
                        <h3 className="mt-1.5 font-display text-2xl font-semibold text-[var(--ycs-color-primary)]">
                          <Link
                            href={`/jobs/${job.slug}`}
                            className="transition-colors duration-200 hover:text-[var(--ycs-color-accent-ink)] hover:underline underline-offset-4"
                          >
                            {job.title}
                          </Link>
                        </h3>
                        <p className="mt-2 text-sm text-[var(--ycs-color-muted)]">
                          {job.summary}
                        </p>
                        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--ycs-color-border)] pt-3 text-xs">
                          <span className="font-mono-tabular font-semibold text-[var(--ycs-color-primary)]">
                            {formatJobCompensation(job)}
                          </span>
                          <Link
                            href={`/jobs/${job.slug}`}
                            className="inline-flex items-center gap-1.5 font-semibold text-[var(--ycs-color-primary)] transition-colors duration-200 hover:text-[var(--ycs-color-accent-ink)] hover:underline underline-offset-4 whitespace-nowrap"
                          >
                            <span>View &amp; Apply</span>
                            <ArrowRightIcon className="h-3.5 w-3.5 transition-transform duration-200 ease-out group-hover:translate-x-0.5" />
                          </Link>
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
