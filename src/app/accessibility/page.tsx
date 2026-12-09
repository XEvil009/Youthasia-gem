import type { Metadata } from "next";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";

export const metadata: Metadata = {
  title: "Accessibility Statement",
  description: "Youthasia Consultancy Services WCAG 2.2 AA accessibility commitment.",
};

export default function AccessibilityPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[var(--ycs-color-ivory)]">
      <SiteHeader />
      <main className="mx-auto w-full max-w-[780px] flex-1 px-5 py-14 sm:px-8">
        <p className="text-xs font-semibold tracking-wider text-[var(--ycs-color-accent-ink)] uppercase">
          Governance Baseline
        </p>
        <h1 className="mt-2 font-display text-4xl font-semibold text-[var(--ycs-color-primary)]">
          Accessibility Statement
        </h1>
        <div className="mt-6 space-y-5 rounded-[var(--ycs-radius-card)] border border-[var(--ycs-color-border)] bg-white p-6 text-sm leading-relaxed text-[var(--ycs-color-muted)] sm:p-8">
          <p>
            Youthasia Consultancy Services targets WCAG 2.2 AA accessibility across public pages and operational portals, including full keyboard navigation, visible focus indicators, semantic headings, and reduced-motion support.
          </p>
          <p>
            Interface layouts are tested for English, Bengali (বাংলা), and Hindi (हिन्दी) scripts across mobile, tablet, and desktop viewports.
          </p>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
