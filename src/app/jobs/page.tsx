import type { Metadata } from "next";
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
        <JobsBoard />
      </main>
      <SiteFooter />
    </div>
  );
}
