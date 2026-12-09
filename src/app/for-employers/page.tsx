import type { Metadata } from "next";
import { EmployerRequirementForm } from "@/components/employer-requirement-form";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";

export const metadata: Metadata = {
  title: "For Employers",
  description:
    "Submit verified hiring requirements, review YCS employer onboarding and contractual scope, and coordinate staffing across West Bengal and India.",
};

export default function ForEmployersPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[var(--ycs-color-ivory)]">
      <SiteHeader />
      <main className="flex-1">
        <div className="mx-auto max-w-[1200px] px-5 py-12 sm:px-8">
          <div className="grid gap-10 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <p className="text-xs font-semibold tracking-wider text-[var(--ycs-color-accent-ink)] uppercase">
                Employer &amp; Corporate Intake
              </p>
              <h1 className="mt-2 font-display text-4xl font-semibold tracking-tight text-[var(--ycs-color-primary)]">
                Structured hiring with accountable verification.
              </h1>
              <p className="mt-4 text-sm leading-relaxed text-[var(--ycs-color-muted)]">
                YCS separates requirement submission from public job publication. Every employer mandate goes through organization verification, scope confirmation, and explicit vacancy authorization.
              </p>

              <div className="mt-8 space-y-5 border-t border-[var(--ycs-color-border)] pt-6">
                <div>
                  <h2 className="text-sm font-semibold text-[var(--ycs-color-primary)]">
                    01. Organization Verification
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-[var(--ycs-color-muted)]">
                    Company identity and authorized representative credentials are checked before any vacancy goes live.
                  </p>
                </div>
                <div>
                  <h2 className="text-sm font-semibold text-[var(--ycs-color-primary)]">
                    02. Contractual Responsibility Clarity
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-[var(--ycs-color-muted)]">
                    Staffing vs. direct placement terms define employer-of-record, payroll, and worksite supervision responsibilities upfront.
                  </p>
                </div>
                <div>
                  <h2 className="text-sm font-semibold text-[var(--ycs-color-primary)]">
                    03. Privacy-Respecting Shortlists
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-[var(--ycs-color-muted)]">
                    Employers view only candidate profiles and documents authorized for their active recruitment mandate.
                  </p>
                </div>
              </div>
            </div>

            <div className="lg:col-span-7">
              <EmployerRequirementForm />
            </div>
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
