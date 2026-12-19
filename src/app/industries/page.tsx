import Link from "next/link";
import type { Metadata } from "next";
import { ArrowRightIcon } from "@/components/icons";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { dbListJobs } from "@/lib/database/scoped-queries";
import { YCS_INDUSTRIES } from "@/modules/platform/data";
import { listJobs } from "@/modules/platform/store";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Industries We Serve",
  description:
    "Domain recruitment and workforce deployment across Information Technology, Manufacturing, BFSI & Finance, and Logistics corridors in West Bengal and India.",
  alternates: { canonical: "/industries" },
};

export default async function IndustriesPage() {
  const dbRes = await dbListJobs({ includeUnpublished: false });
  const publishedJobs = dbRes.configured
    ? dbRes.jobs
    : listJobs().filter((job) => job.status === "Published");

  return (
    <div className="flex min-h-screen flex-col bg-[var(--ycs-color-ivory)]">
      <SiteHeader />
      <main className="flex-1">
        <section className="border-b border-[var(--ycs-color-border)] bg-[var(--ycs-color-ivory)] py-14 sm:py-16">
          <div className="mx-auto max-w-[1200px] px-5 sm:px-8">
            <div className="max-w-3xl">
              <p className="text-xs font-semibold tracking-wider text-[var(--ycs-color-accent-ink)] uppercase">
                Sector Specialization
              </p>
              <h1 className="mt-2 font-display text-4xl font-semibold tracking-tight text-[var(--ycs-color-primary)] sm:text-5xl text-balance">
                Industries &amp; Regional Talent Corridors
              </h1>
              <p className="mt-4 text-base leading-relaxed text-[var(--ycs-color-muted)]">
                YCS structures candidate sourcing and client mandates around domain-specific screening criteria—spanning enterprise technology centres, manufacturing plants, financial compliance offices, and logistics hubs.
              </p>
            </div>
          </div>
        </section>

        <section className="bg-white py-14 sm:py-16">
          <div className="mx-auto max-w-[1200px] px-5 sm:px-8">
            <div className="grid gap-6 md:grid-cols-2">
              {YCS_INDUSTRIES.map((industry) => {
                const openRolesCount = publishedJobs.filter(
                  (job) => job.industry === industry.name,
                ).length;

                return (
                  <article
                    key={industry.id}
                    className="group ycs-job-card-motion flex flex-col justify-between rounded-[var(--ycs-radius-card)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] p-6 hover:bg-white sm:p-8"
                  >
                    <div>
                      <p className="text-xs font-medium text-[var(--ycs-color-muted)]">
                        <span>{industry.regionFocus}</span>
                        <span aria-hidden="true"> · </span>
                        <span className="font-mono-tabular">
                          {openRolesCount} active{" "}
                          {openRolesCount === 1 ? "vacancy" : "vacancies"}
                        </span>
                      </p>
                      <h2 className="mt-2 font-display text-2xl font-semibold text-[var(--ycs-color-primary)] sm:text-3xl">
                        <Link
                          href={`/industries/${industry.slug}`}
                          className="transition-colors duration-200 hover:text-[var(--ycs-color-accent-ink)] hover:underline underline-offset-4"
                        >
                          {industry.name}
                        </Link>
                      </h2>
                      <p className="mt-3 text-sm leading-relaxed text-[var(--ycs-color-muted)]">
                        {industry.description}
                      </p>
                      <div className="mt-5 border-t border-[var(--ycs-color-border)] pt-4">
                        <p className="text-xs font-semibold text-[var(--ycs-color-primary)]">
                          Typical Roles Sourced
                        </p>
                        <p className="mt-1.5 text-xs text-[var(--ycs-color-muted)]">
                          {industry.typicalRoles.join(" · ")}
                        </p>
                      </div>
                    </div>

                    <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-[var(--ycs-color-border)] pt-4 text-xs">
                      <Link
                        href={`/industries/${industry.slug}`}
                        className="inline-flex items-center gap-1.5 font-semibold text-[var(--ycs-color-primary)] transition-colors duration-200 hover:text-[var(--ycs-color-accent-ink)] hover:underline underline-offset-4 whitespace-nowrap"
                      >
                        <span>Inspect sector details &amp; jobs</span>
                        <ArrowRightIcon className="h-3.5 w-3.5 transition-transform duration-200 ease-out group-hover:translate-x-0.5" />
                      </Link>
                      <Link
                        href="/for-employers"
                        className="font-medium text-[var(--ycs-color-muted)] hover:text-[var(--ycs-color-primary)] hover:underline underline-offset-4 whitespace-nowrap"
                      >
                        Request sector hiring
                      </Link>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
