import Link from "next/link";
import type { Metadata } from "next";
import { ArrowRightIcon } from "@/components/icons";
import { MediaFrame } from "@/components/media-frame";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { YCS_INDUSTRIES, YCS_SERVICES } from "@/modules/platform/data";

export const metadata: Metadata = {
  title: "Services & Industries",
  description:
    "Explore Youthasia Consultancy Services staffing, executive search, technical recruitment, HR outsourcing, payroll coordination, and training programmes.",
  alternates: { canonical: "/services" },
};

export default function ServicesPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[var(--ycs-color-ivory)]">
      <SiteHeader />
      <main className="flex-1">
        <section className="border-b border-[var(--ycs-color-border)] bg-[var(--ycs-color-ivory)] py-14 sm:py-16">
          <div className="mx-auto max-w-[1200px] px-5 sm:px-8">
            <div className="max-w-3xl">
              <p className="text-xs font-semibold tracking-wider text-[var(--ycs-color-accent-ink)] uppercase">
                Service Catalogue
              </p>
              <h1 className="mt-2 font-display text-4xl font-semibold tracking-tight text-[var(--ycs-color-primary)] sm:text-5xl">
                Recruitment, Staffing &amp; Workforce Management
              </h1>
              <p className="mt-4 text-base leading-relaxed text-[var(--ycs-color-muted)]">
                YCS operates under documented service scopes and client responsibility agreements. We distinguish permanent placement, contract staffing, and HR/payroll administration clearly in every mandate.
              </p>
            </div>
          </div>
        </section>

        <section className="bg-white py-14 sm:py-16 border-b border-[var(--ycs-color-border)]">
          <div className="mx-auto max-w-[1200px] px-5 sm:px-8">
            <div className="space-y-8">
              {YCS_SERVICES.map((service) => (
                <article
                  key={service.id}
                  id={service.slug}
                  className="grid gap-6 rounded-[var(--ycs-radius-card)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] p-6 sm:p-8 lg:grid-cols-12"
                >
                  <div className={service.imageKey ? "lg:col-span-8" : "lg:col-span-12"}>
                    <p className="text-xs font-medium text-[var(--ycs-color-muted)]">
                      <span>{service.orderNumber}. {service.category}</span>
                      <span aria-hidden="true"> · </span>
                      <span>{service.engagementModel}</span>
                    </p>
                    <h2 className="mt-2 font-display text-2xl font-semibold text-[var(--ycs-color-primary)] sm:text-3xl">
                      {service.title}
                    </h2>
                    <p className="mt-2.5 max-w-2xl text-sm leading-relaxed text-[var(--ycs-color-muted)]">
                      {service.summary}
                    </p>

                    <div className="mt-5 grid gap-6 border-t border-[var(--ycs-color-border)] pt-5 sm:grid-cols-2">
                      <div>
                        <h3 className="text-xs font-semibold tracking-wider text-[var(--ycs-color-primary)] uppercase">
                          Intended For
                        </h3>
                        <p className="mt-1.5 text-sm text-[var(--ycs-color-muted)]">
                          {service.audience}
                        </p>
                      </div>
                      <div>
                        <h3 className="text-xs font-semibold tracking-wider text-[var(--ycs-color-primary)] uppercase">
                          Core Deliverables
                        </h3>
                        <ul className="mt-1.5 list-disc space-y-1 pl-4 text-sm text-[var(--ycs-color-muted)]">
                          {service.deliverables.map((item) => (
                            <li key={item}>{item}</li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    <div className="mt-6 flex flex-wrap items-center gap-5">
                      <Link
                        href={`/services/${service.slug}`}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--ycs-color-primary)] hover:underline underline-offset-4"
                      >
                        <span>View full service details</span>
                        <ArrowRightIcon className="h-3.5 w-3.5" />
                      </Link>
                      <Link
                        href="/for-employers"
                        className="text-xs font-medium text-[var(--ycs-color-muted)] hover:text-[var(--ycs-color-primary)] hover:underline underline-offset-4"
                      >
                        Request scope review
                      </Link>
                    </div>
                  </div>

                  {service.imageKey && (
                    <div className="overflow-hidden rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] lg:col-span-4">
                      <MediaFrame
                        variant={service.imageKey}
                        className="aspect-[4/3] h-full w-full object-cover"
                      />
                    </div>
                  )}
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="bg-[var(--ycs-color-ivory)] py-14 sm:py-16">
          <div className="mx-auto max-w-[1200px] px-5 sm:px-8">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <h2 className="font-display text-3xl font-semibold text-[var(--ycs-color-primary)]">
                Primary Industry Focus
              </h2>
              <Link
                href="/industries"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--ycs-color-primary)] hover:underline underline-offset-4"
              >
                <span>Explore all industries</span>
                <ArrowRightIcon className="h-3.5 w-3.5" />
              </Link>
            </div>
            <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {YCS_INDUSTRIES.map((industry) => (
                <Link
                  key={industry.id}
                  href={`/industries/${industry.slug}`}
                  className="block rounded-[var(--ycs-radius-card)] border border-[var(--ycs-color-border)] bg-white p-6 transition-colors hover:border-[var(--ycs-color-primary)]"
                >
                  <p className="text-xs text-[var(--ycs-color-muted)]">
                    {industry.regionFocus}
                  </p>
                  <h3 className="mt-1.5 text-base font-semibold text-[var(--ycs-color-primary)]">
                    {industry.name}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-[var(--ycs-color-muted)]">
                    {industry.description}
                  </p>
                  <p className="mt-4 border-t border-[var(--ycs-color-border)] pt-3 text-xs text-[var(--ycs-color-primary)]">
                    {industry.typicalRoles.join(" · ")}
                  </p>
                </Link>
              ))}
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
