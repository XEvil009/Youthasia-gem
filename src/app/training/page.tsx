import type { Metadata } from "next";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { TrainingDirectory } from "@/components/training-directory";

export const metadata: Metadata = {
  title: "Training Programmes",
  description:
    "Explore YCS workforce readiness and skill development cohorts across Kolkata and online.",
};

export default function TrainingPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[var(--ycs-color-ivory)]">
      <SiteHeader />
      <main className="flex-1">
        <TrainingDirectory />
      </main>
      <SiteFooter />
    </div>
  );
}
