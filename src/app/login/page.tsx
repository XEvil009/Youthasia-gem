import type { Metadata } from "next";
import { AuthGatePanel } from "@/components/auth-gate-panel";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";

export const metadata: Metadata = {
  title: "Sign In & Account Access",
  description:
    "Sign in, register a Candidate or Employer account, or redeem a YCS staff onboarding invitation.",
  robots: { index: false, follow: false },
};

export default function LoginPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="flex-1 bg-[var(--ycs-color-ivory)] px-5 py-12 sm:px-8 sm:py-16">
        <AuthGatePanel redirectOnSuccess />
      </main>
      <SiteFooter />
    </div>
  );
}
