"use client";

import Link from "next/link";
import { useCookieConsent } from "./cookie-consent-provider";
import { useLocale } from "./locale-provider";
import type { LocaleCode } from "@/modules/platform/types";

const LOCALES: readonly { code: LocaleCode; label: string }[] = [
  { code: "en", label: "English" },
  { code: "bn", label: "বাংলা" },
  { code: "hi", label: "हिन्दी" },
];

export function SiteFooter() {
  const { locale, setLocale, copy } = useLocale();
  const { openPreferences } = useCookieConsent();
  const year = new Date().getFullYear();

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <footer className="border-t border-[var(--ycs-color-border)] bg-[var(--ycs-color-primary)] text-slate-200">
      <div className="mx-auto max-w-[1200px] px-5 py-14 sm:px-8">
        <div className="grid gap-10 md:grid-cols-12">
          <div className="md:col-span-4">
            <p className="font-display text-2xl font-semibold tracking-tight text-white">
              {copy.brandName}
            </p>
            <p className="mt-2 text-sm text-[var(--ycs-color-accent)]">
              {copy.tagline}
            </p>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-slate-300">
              {copy.footer.disclaimer}
            </p>

            <div className="mt-6 flex items-center gap-2">
              <span className="text-xs text-slate-400">Language:</span>
              <div className="inline-flex rounded-lg bg-white/10 p-1">
                {LOCALES.map((item) => (
                  <button
                    key={item.code}
                    type="button"
                    onClick={() => setLocale(item.code)}
                    className={`rounded-md px-2.5 py-1 text-xs font-medium whitespace-nowrap transition-colors ${
                      locale === item.code
                        ? "bg-white text-[var(--ycs-color-primary)]"
                        : "text-slate-300 hover:text-white"
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="md:col-span-3">
            <h2 className="text-xs font-semibold tracking-wider text-slate-400 uppercase">
              {copy.footer.explore}
            </h2>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link href="/about" className="hover:text-white hover:underline underline-offset-4">
                  About YCS
                </Link>
              </li>
              <li>
                <Link href="/services" className="hover:text-white hover:underline underline-offset-4">
                  {copy.nav.services}
                </Link>
              </li>
              <li>
                <Link href="/industries" className="hover:text-white hover:underline underline-offset-4">
                  Industries
                </Link>
              </li>
              <li>
                <Link href="/jobs" className="hover:text-white hover:underline underline-offset-4">
                  {copy.nav.jobs}
                </Link>
              </li>
              <li>
                <Link href="/training" className="hover:text-white hover:underline underline-offset-4">
                  {copy.nav.training}
                </Link>
              </li>
              <li>
                <Link href="/blog" className="hover:text-white hover:underline underline-offset-4">
                  Insights &amp; Blog
                </Link>
              </li>
              <li>
                <Link href="/faq" className="hover:text-white hover:underline underline-offset-4">
                  FAQ
                </Link>
              </li>
              <li>
                <Link href="/contact" className="hover:text-white hover:underline underline-offset-4">
                  {copy.nav.contact}
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-3">
            <h2 className="text-xs font-semibold tracking-wider text-slate-400 uppercase">
              {copy.footer.portals}
            </h2>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link href="/for-job-seekers" className="hover:text-white hover:underline underline-offset-4">
                  For Job Seekers
                </Link>
              </li>
              <li>
                <Link href="/for-employers" className="hover:text-white hover:underline underline-offset-4">
                  {copy.nav.forEmployers}
                </Link>
              </li>
              <li>
                <Link href="/corporate-solutions" className="hover:text-white hover:underline underline-offset-4">
                  Corporate Solutions
                </Link>
              </li>
              <li>
                <Link href="/recruitment-process" className="hover:text-white hover:underline underline-offset-4">
                  Recruitment Process
                </Link>
              </li>
              <li>
                <Link href="/partners" className="hover:text-white hover:underline underline-offset-4">
                  Partners &amp; Placement Cells
                </Link>
              </li>
              <li>
                <Link href="/login" className="hover:text-white hover:underline underline-offset-4">
                  Sign In &amp; Register
                </Link>
              </li>
              <li>
                <Link href="/portal" className="hover:text-white hover:underline underline-offset-4">
                  Role Workspace Portal
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-2">
            <h2 className="text-xs font-semibold tracking-wider text-slate-400 uppercase">
              {copy.footer.policies}
            </h2>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link href="/privacy-policy" className="hover:text-white hover:underline underline-offset-4">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link href="/terms" className="hover:text-white hover:underline underline-offset-4">
                  Terms of Use
                </Link>
              </li>
              <li>
                <Link href="/cookie-policy" className="hover:text-white hover:underline underline-offset-4">
                  Cookie Policy
                </Link>
              </li>
              <li>
                <Link href="/accessibility" className="hover:text-white hover:underline underline-offset-4">
                  Accessibility
                </Link>
              </li>
              <li>
                <button
                  type="button"
                  onClick={openPreferences}
                  className="text-left hover:text-white hover:underline underline-offset-4"
                >
                  Cookie Preferences
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-4 border-t border-white/15 pt-6 text-xs text-slate-400 sm:flex-row sm:items-center">
          <p>© {year} Youthasia Consultancy Services. All rights reserved.</p>
          <button
            type="button"
            onClick={scrollToTop}
            className="text-xs font-medium text-slate-300 underline-offset-4 hover:text-white hover:underline whitespace-nowrap"
          >
            {copy.footer.backToTop}
          </button>
        </div>
      </div>
    </footer>
  );
}
