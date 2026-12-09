import Link from "next/link";
import type { Metadata } from "next";
import { EnquiryForm } from "@/components/enquiry-form";
import { ArrowRightIcon } from "@/components/icons";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";

export const metadata: Metadata = {
  title: "Partners & Placement Cells",
  description:
    "Collaborate with Youthasia Consultancy Services as a verified campus placement cell, training partner, or regional sourcing associate under written milestone terms.",
  alternates: { canonical: "/partners" },
};

const PARTNER_TRACKS = [
  {
    code: "01",
    title: "College & Technical Placement Cells",
    description:
      "Coordinate fresher screening drives and job-readiness workshops with verified employer mandates across West Bengal and metro hubs.",
  },
  {
    code: "02",
    title: "Regional Sourcing & Field Associates",
    description:
      "Refer verified employer mandates or domain candidate cohorts with clear written commercial milestone terms and transparent referral tracking codes.",
  },
  {
    code: "03",
    title: "Institutional & Safety Training Faculty",
    description:
      "Deliver structured classroom or blended curriculum modules under approved YCS syllabi and learner attendance records.",
  },
] as const;

export default function PartnersPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[var(--ycs-color-ivory)]">
      <SiteHeader />
      <main className="flex-1">
        <section className="border-b border-[var(--ycs-color-border)] bg-[var(--ycs-color-ivory)] py-14 sm:py-16">
          <div className="mx-auto max-w-[1200px] px-5 sm:px-8">
            <div className="max-w-3xl">
              <p className="text-xs font-semibold tracking-wider text-[var(--ycs-color-accent-ink)] uppercase">
                Partner &amp; Institutional Network
              </p>
              <h1 className="mt-2 font-display text-4xl font-semibold tracking-tight text-[var(--ycs-color-primary)] sm:text-5xl text-balance">
                Partner Programme &amp; Placement Collaboration
              </h1>
              <p className="mt-4 text-base leading-relaxed text-[var(--ycs-color-muted)]">
                YCS collaborates with technical institutes, placement coordinators, and regional corporate referrers under explicit verification and milestone agreements. Commercial fee schedules are finalized per signed partner agreement with zero implied volume or payout guarantees.
              </p>
            </div>
          </div>
        </section>

        <section className="border-b border-[var(--ycs-color-border)] bg-white py-14 sm:py-16">
          <div className="mx-auto grid max-w-[1200px] gap-10 px-5 sm:px-8 lg:grid-cols-12">
            <div className="space-y-5 lg:col-span-5">
              <h2 className="font-display text-2xl font-semibold text-[var(--ycs-color-primary)] sm:text-3xl">
                Collaboration Tracks
              </h2>
              {PARTNER_TRACKS.map((track) => (
                <article
                  key={track.code}
                  className="rounded-[var(--ycs-radius-card)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] p-5"
                >
                  <p className="font-mono-tabular text-xs font-semibold text-[var(--ycs-color-accent-ink)]">
                    {track.code}
                  </p>
                  <h3 className="mt-1 text-base font-semibold text-[var(--ycs-color-primary)]">
                    {track.title}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[var(--ycs-color-muted)]">
                    {track.description}
                  </p>
                </article>
              ))}

              <div className="pt-2">
                <Link
                  href="/portal"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--ycs-color-primary)] hover:underline underline-offset-4"
                >
                  <span>Authorized Staff manage referrals in the Portal</span>
                  <ArrowRightIcon className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>

            <div className="lg:col-span-7">
              <EnquiryForm defaultCategory="Recruitment Partner" />
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
