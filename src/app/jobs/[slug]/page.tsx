import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { JobApplyForm } from "@/components/job-apply-form";
import { JobSingleLocationMap } from "@/components/maps/job-single-location-map";
import { JsonLd } from "@/components/seo/json-ld";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { dbGetPublishedJobBySlug } from "@/lib/database/scoped-queries";
import { buildJobPostingSchema } from "@/lib/seo/structured-data";
import { formatJobCompensation } from "@/modules/platform/salary";
import { listJobs } from "@/modules/platform/store";

export const dynamic = "force-dynamic";

async function loadPublishedJob(slug: string) {
  const dbRes = await dbGetPublishedJobBySlug(slug);
  if (dbRes.configured) {
    return dbRes.job;
  }
  return (
    listJobs().find((item) => item.slug === slug && item.status === "Published") ?? null
  );
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const job = await loadPublishedJob(slug);
  if (!job) {
    return { title: "Vacancy Not Found" };
  }
  return {
    title: `${job.title} — ${job.city}`,
    description: job.summary,
    alternates: { canonical: `/jobs/${job.slug}` },
    openGraph: {
      title: `${job.title} (${job.city})`,
      description: job.summary,
    },
  };
}

export default async function JobDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const job = await loadPublishedJob(slug);

  if (!job) {
    notFound();
  }

  const jobPostingSchema = buildJobPostingSchema(job);

  return (
    <div className="flex min-h-screen flex-col bg-[var(--ycs-color-ivory)]">
      <JsonLd data={jobPostingSchema} />
      <SiteHeader />
      <main className="flex-1">
        <div className="mx-auto max-w-[1200px] px-5 py-12 sm:px-8">
          <nav aria-label="Breadcrumb" className="text-xs text-[var(--ycs-color-muted)]">
            <Link href="/" className="hover:underline underline-offset-4">
              Home
            </Link>
            <span aria-hidden="true"> / </span>
            <Link href="/jobs" className="hover:underline underline-offset-4">
              Jobs
            </Link>
            <span aria-hidden="true"> / </span>
            <span className="text-[var(--ycs-color-primary)]">{job.title}</span>
          </nav>

          <div className="mt-8 grid gap-10 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <div className="rounded-[var(--ycs-radius-card)] border border-[var(--ycs-color-border)] bg-white p-6 sm:p-8">
                <p className="text-xs font-medium text-[var(--ycs-color-muted)]">
                  <span>{job.employerDisplay}</span>
                  <span aria-hidden="true"> · </span>
                  <span>{job.industry}</span>
                </p>

                <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight text-[var(--ycs-color-primary)] sm:text-4xl">
                  {job.title}
                </h1>

                <div className="mt-5 grid gap-4 border-y border-[var(--ycs-color-border)] py-4 text-xs sm:grid-cols-2">
                  <div>
                    <span className="block text-[var(--ycs-color-muted)]">Location &amp; Mode</span>
                    <span className="mt-0.5 block font-semibold text-[var(--ycs-color-primary)]">
                      {job.city}, {job.state} · {job.workMode}
                    </span>
                  </div>
                  <div>
                    <span className="block text-[var(--ycs-color-muted)]">
                      Employment &amp; Experience
                    </span>
                    <span className="mt-0.5 block font-semibold text-[var(--ycs-color-primary)]">
                      {job.employmentType} · {job.experienceLevel} ({job.experienceRange})
                    </span>
                  </div>
                  <div>
                    <span className="block text-[var(--ycs-color-muted)]">Compensation</span>
                    <span className="mt-0.5 block font-mono-tabular font-semibold text-[var(--ycs-color-primary)]">
                      {formatJobCompensation(job)}
                    </span>
                  </div>
                  <div>
                    <span className="block text-[var(--ycs-color-muted)]">
                      Publication Dates
                    </span>
                    <span className="mt-0.5 block font-mono-tabular font-semibold text-[var(--ycs-color-primary)]">
                      Published {job.publishedAt} · Closes {job.closingDate}
                    </span>
                  </div>
                </div>

                <div className="mt-6 space-y-6">
                  <section>
                    <h2 className="text-base font-semibold text-[var(--ycs-color-primary)]">
                      Role Summary
                    </h2>
                    <p className="mt-2 text-sm leading-relaxed text-[var(--ycs-color-muted)]">
                      {job.summary}
                    </p>
                  </section>

                  <section>
                    <h2 className="text-base font-semibold text-[var(--ycs-color-primary)]">
                      Key Responsibilities
                    </h2>
                    <ul className="mt-2.5 list-disc space-y-1.5 pl-5 text-sm text-[var(--ycs-color-muted)]">
                      {job.responsibilities.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  </section>

                  <section>
                    <h2 className="text-base font-semibold text-[var(--ycs-color-primary)]">
                      Required Qualifications
                    </h2>
                    <ul className="mt-2.5 list-disc space-y-1.5 pl-5 text-sm text-[var(--ycs-color-muted)]">
                      {job.qualifications.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  </section>

                  <section>
                    <h2 className="text-base font-semibold text-[var(--ycs-color-primary)]">
                      Application Documents
                    </h2>
                    <ul className="mt-2.5 list-disc space-y-1.5 pl-5 text-sm text-[var(--ycs-color-muted)]">
                      {job.requiredDocuments.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  </section>
                </div>
              </div>

              <JobSingleLocationMap job={job} />
            </div>

            <div className="lg:col-span-5">
              <JobApplyForm job={job} />
            </div>
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
