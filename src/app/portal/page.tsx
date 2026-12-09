import type { Metadata } from "next";
import { PortalWorkspace } from "@/components/portal-workspace";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";

export const metadata: Metadata = {
  title: "Workspace Portal",
  description:
    "Candidate, Employer, and Staff Operations portal for Youthasia Consultancy Services.",
  robots: { index: false, follow: false },
};

export default function PortalPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[var(--ycs-color-surface)]">
      <SiteHeader />
      <main className="flex-1">
        <PortalWorkspace />
      </main>
      <SiteFooter />
    </div>
  );
}
