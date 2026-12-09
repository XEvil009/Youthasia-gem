import type { Metadata } from "next";
import { Suspense } from "react";
import { JobsBoard } from "@/components/jobs-board";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";

export const metadata: Metadata = {
  title: "Approved Jobs",
  description:
    "Browse verified and employer-authorized job vacancies across Kolkata, West Bengal, and India.",
};

export default function JobsPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[var(--ycs-color-ivory)]">
      <SiteHeader />
      <main className="flex-1">
        <Suspense
          fallback={
            <div className="mx-auto max-w-[1200px] px-5 py-12 text-sm text-[var(--ycs-color-muted)] sm:px-8">
              Loading approved vacancies...
            </div>
          }
        >
          <JobsBoard />
        </Suspense>
      </main>
      <SiteFooter />
    </div>
  );
}
