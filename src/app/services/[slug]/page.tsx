import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ArrowRightIcon } from "@/components/icons";
import { MediaFrame } from "@/components/media-frame";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { YCS_SERVICES } from "@/modules/platform/data";

export async function generateStaticParams() {
  return YCS_SERVICES.map((service) => ({ slug: service.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const service = YCS_SERVICES.find((item) => item.slug === slug);
  if (!service) {
    return { title: "Service Not Found" };
  }
  return {
    title: service.title,
    description: service.summary,
    alternates: { canonical: `/services/${service.slug}` },
  };
}

export default async function ServiceDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const service = YCS_SERVICES.find((item) => item.slug === slug);

  if (!service) {
    notFound();
  }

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
              <Link href="/services" className="hover:underline underline-offset-4">
                Services
              </Link>
              <span aria-hidden="true"> / </span>
              <span className="text-[var(--ycs-color-primary)]">{service.title}</span>
            </nav>

            <div className="mt-6 grid items-stretch gap-8 lg:grid-cols-12">
              <div className={service.imageKey ? "lg:col-span-7" : "lg:col-span-10"}>
                <p className="text-xs font-medium text-[var(--ycs-color-muted)]">
                  <span>
                    {service.orderNumber}. {service.category}
                  </span>
                  <span aria-hidden="true"> · </span>
                  <span>{service.engagementModel}</span>
                </p>
                <h1 className="mt-2 font-display text-4xl font-semibold tracking-tight text-[var(--ycs-color-primary)] sm:text-5xl text-balance">
                  {service.title}
                </h1>
                <p className="mt-4 max-w-2xl text-base leading-relaxed text-[var(--ycs-color-muted)]">
                  {service.summary}
                </p>
                <div className="mt-7 flex flex-wrap gap-3">
                  <Link
                    href="/for-employers"
                    className="inline-flex items-center gap-2 rounded-[var(--ycs-radius-control)] bg-[var(--ycs-color-primary)] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[var(--ycs-color-primary-hover)] whitespace-nowrap"
                  >
                    <span>Request Scope Review</span>
                    <ArrowRightIcon className="h-4 w-4" />
                  </Link>
                  <Link
                    href="/services"
                    className="inline-flex items-center justify-center rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-white px-5 py-2.5 text-sm font-semibold text-[var(--ycs-color-primary)] hover:bg-[var(--ycs-color-surface)] whitespace-nowrap"
                  >
                    All Services
                  </Link>
                </div>
              </div>

              {service.imageKey && (
                <div className="overflow-hidden rounded-[var(--ycs-radius-card)] border border-[var(--ycs-color-border)] bg-white lg:col-span-5">
                  <MediaFrame
                    variant={service.imageKey}
                    className="aspect-[4/3] w-full object-cover lg:h-full"
                  />
                </div>
              )}
            </div>
          </div>
        </section>

        <section className="bg-white py-12 sm:py-14">
          <div className="mx-auto grid max-w-[1200px] gap-8 px-5 sm:px-8 lg:grid-cols-12">
            <div className="rounded-[var(--ycs-radius-card)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] p-6 sm:p-8 lg:col-span-5">
              <h2 className="text-sm font-semibold text-[var(--ycs-color-primary)] uppercase tracking-wider">
                Intended Organizations
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[var(--ycs-color-muted)]">
                {service.audience}
              </p>
              <div className="mt-6 border-t border-[var(--ycs-color-border)] pt-5">
                <h3 className="text-xs font-semibold text-[var(--ycs-color-primary)] uppercase tracking-wider">
                  Commercial Engagement Model
                </h3>
                <p className="mt-2 text-sm text-[var(--ycs-color-muted)]">
                  {service.engagementModel} with written scope definition and INR invoicing.
                </p>
              </div>
            </div>

            <div className="rounded-[var(--ycs-radius-card)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] p-6 sm:p-8 lg:col-span-7">
              <h2 className="text-sm font-semibold text-[var(--ycs-color-primary)] uppercase tracking-wider">
                Core Operational Deliverables
              </h2>
              <ul className="mt-4 list-disc space-y-3 pl-5 text-sm leading-relaxed text-[var(--ycs-color-muted)]">
                {service.deliverables.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
