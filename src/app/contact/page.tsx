import Link from "next/link";
import type { Metadata } from "next";
import { EnquiryForm } from "@/components/enquiry-form";
import { ArrowRightIcon } from "@/components/icons";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";

export const metadata: Metadata = {
  title: "Contact & Coordination Desk",
  description:
    "Contact Youthasia Consultancy Services for job seeker questions, employer hiring requirements, corporate workforce solutions, training enquiries, or partner collaborations.",
  alternates: { canonical: "/contact" },
};

export default function ContactPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[var(--ycs-color-ivory)]">
      <SiteHeader />
      <main className="flex-1">
        <section className="border-b border-[var(--ycs-color-border)] bg-[var(--ycs-color-ivory)] py-14 sm:py-16">
          <div className="mx-auto grid max-w-[1200px] gap-10 px-5 sm:px-8 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <p className="text-xs font-semibold tracking-wider text-[var(--ycs-color-accent-ink)] uppercase">
                Contact YCS
              </p>
              <h1 className="mt-2 font-display text-4xl font-semibold tracking-tight text-[var(--ycs-color-primary)] sm:text-5xl text-balance">
                Speak with our Kolkata &amp; Regional Coordination Desk.
              </h1>
              <p className="mt-4 text-sm leading-relaxed text-[var(--ycs-color-muted)]">
                Every submitted enquiry returns an immediate reference code and enters our Staff Operations review queue. Dedicated portals remain separate for active candidates and verified corporate clients.
              </p>

              <div className="mt-8 space-y-5 border-t border-[var(--ycs-color-border)] pt-6 text-xs">
                <div>
                  <h2 className="font-semibold text-[var(--ycs-color-primary)] uppercase tracking-wider">
                    Primary Service Hubs
                  </h2>
                  <p className="mt-1.5 text-sm text-[var(--ycs-color-muted)]">
                    Kolkata (Salt Lake Sector V &amp; Central Hub) · Howrah · Durgapur · Dankuni · Haldia · Siliguri
                  </p>
                </div>

                <div>
                  <h2 className="font-semibold text-[var(--ycs-color-primary)] uppercase tracking-wider">
                    Direct Workflow Portals
                  </h2>
                  <div className="mt-2 flex flex-col gap-2">
                    <Link
                      href="/for-employers"
                      className="inline-flex items-center gap-1.5 font-semibold text-[var(--ycs-color-primary)] hover:underline underline-offset-4"
                    >
                      <span>Submit verified employer mandate</span>
                      <ArrowRightIcon className="h-3.5 w-3.5" />
                    </Link>
                    <Link
                      href="/jobs"
                      className="inline-flex items-center gap-1.5 font-semibold text-[var(--ycs-color-primary)] hover:underline underline-offset-4"
                    >
                      <span>Browse approved job openings</span>
                      <ArrowRightIcon className="h-3.5 w-3.5" />
                    </Link>
                    <Link
                      href="/portal"
                      className="inline-flex items-center gap-1.5 font-semibold text-[var(--ycs-color-primary)] hover:underline underline-offset-4"
                    >
                      <span>Open Candidate / Employer Support Portal</span>
                      <ArrowRightIcon className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-7">
              <EnquiryForm />
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
