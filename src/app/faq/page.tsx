import Link from "next/link";
import type { Metadata } from "next";
import { FaqAccordion } from "@/components/faq-accordion";
import { JsonLd } from "@/components/seo/json-ld";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { buildFaqPageSchema } from "@/lib/seo/structured-data";
import { YCS_FAQS } from "@/modules/platform/data";

export const metadata: Metadata = {
  title: "Onboarding & Recruitment FAQ",
  description:
    "Answers to candidate onboarding, vacancy verification, employer-of-record staffing, INR GST billing, and regional coverage questions at Youthasia Consultancy Services.",
  alternates: { canonical: "/faq" },
};

export default function FaqPage() {
  const faqSchema = buildFaqPageSchema(YCS_FAQS);

  return (
    <div className="flex min-h-screen flex-col bg-[var(--ycs-color-ivory)]">
      <JsonLd data={faqSchema} />
      <SiteHeader />
      <main className="flex-1">
        <section className="border-b border-[var(--ycs-color-border)] bg-[var(--ycs-color-ivory)] py-14 sm:py-16">
          <div className="mx-auto max-w-[1200px] px-5 sm:px-8">
            <div className="max-w-3xl">
              <p className="text-xs font-semibold tracking-wider text-[var(--ycs-color-accent-ink)] uppercase">
                Frequently Asked Questions
              </p>
              <h1 className="mt-2 font-display text-4xl font-semibold tracking-tight text-[var(--ycs-color-primary)] sm:text-5xl text-balance">
                Candidate &amp; Employer Onboarding FAQ
              </h1>
              <p className="mt-4 text-base leading-relaxed text-[var(--ycs-color-muted)]">
                Clear operational answers regarding zero unapproved candidate placement fees, organization verification, staffing accountability, and regional support.
              </p>
            </div>
          </div>
        </section>

        <section className="bg-[var(--ycs-color-surface)] py-12 sm:py-16">
          <div className="mx-auto max-w-[1200px] px-5 sm:px-8">
            <FaqAccordion />
            <div className="mt-8 text-xs text-[var(--ycs-color-muted)]">
              Need an answer specific to your hiring mandate or application?{" "}
              <Link
                href="/contact"
                className="font-semibold text-[var(--ycs-color-primary)] underline underline-offset-4"
              >
                Send an enquiry to our Kolkata coordination desk
              </Link>
              .
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
