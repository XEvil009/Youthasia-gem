"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { CloseIcon, MenuIcon } from "./icons";
import { useLocale } from "./locale-provider";
import type { LocaleCode } from "@/modules/platform/types";

const LOCALES: readonly { code: LocaleCode; label: string }[] = [
  { code: "en", label: "EN" },
  { code: "bn", label: "বাংলা" },
  { code: "hi", label: "हिन्दी" },
];

export function SiteHeader() {
  const pathname = usePathname();
  const { locale, setLocale, copy } = useLocale();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems = [
    { href: "/services", label: copy.nav.services },
    { href: "/jobs", label: copy.nav.jobs },
    { href: "/for-employers", label: copy.nav.forEmployers },
    { href: "/training", label: copy.nav.training },
    { href: "/#contact-enquiry", label: copy.nav.contact },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--ycs-color-border)] bg-[var(--ycs-color-ivory)]/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-8 px-5 sm:px-8">
        {/* Zone 1: Single text element wordmark (Top Bar Contract) */}
        <Link
          href="/"
          className="font-display text-xl font-semibold tracking-tight text-[var(--ycs-color-primary)] whitespace-nowrap shrink-0"
        >
          {copy.brandName}
        </Link>

        {/* Zone 2: 5 concise single-line navigation links */}
        <nav
          aria-label="Primary navigation"
          className="hidden lg:flex items-center gap-7 text-sm font-medium text-[var(--ycs-color-muted)]"
        >
          {navItems.map((item) => {
            const isActive =
              item.href !== "/#contact-enquiry" &&
              (pathname === item.href || pathname.startsWith(`${item.href}/`));
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`whitespace-nowrap shrink-0 py-1 transition-colors duration-150 ${
                  isActive
                    ? "text-[var(--ycs-color-primary)] underline decoration-[var(--ycs-color-accent)] decoration-2 underline-offset-8"
                    : "hover:text-[var(--ycs-color-primary)] hover:underline hover:decoration-[var(--ycs-color-border)] hover:underline-offset-8"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary action button (+ mobile menu button on small screens) */}
        <div className="flex items-center gap-3 shrink-0">
          <Link
            href="/portal"
            className="hidden sm:inline-flex items-center justify-center rounded-[var(--ycs-radius-control)] bg-[var(--ycs-color-primary)] px-4 py-2 text-xs font-semibold text-white transition-colors duration-150 hover:bg-[var(--ycs-color-primary-hover)] whitespace-nowrap shrink-0"
          >
            {copy.nav.openPortal}
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen((open) => !open)}
            aria-expanded={mobileOpen}
            aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
            className="inline-flex h-10 w-10 items-center justify-center rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-white text-[var(--ycs-color-primary)] lg:hidden"
          >
            {mobileOpen ? <CloseIcon className="h-5 w-5" /> : <MenuIcon className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="border-t border-[var(--ycs-color-border)] bg-white px-5 py-5 lg:hidden">
          <nav aria-label="Mobile navigation" className="flex flex-col gap-3">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="py-2 text-sm font-medium text-[var(--ycs-color-text)] hover:text-[var(--ycs-color-primary)]"
              >
                {item.label}
              </Link>
            ))}
            <Link
              href="/portal"
              onClick={() => setMobileOpen(false)}
              className="mt-1 inline-flex items-center justify-center rounded-[var(--ycs-radius-control)] bg-[var(--ycs-color-primary)] px-4 py-2.5 text-sm font-semibold text-white"
            >
              {copy.nav.openPortal}
            </Link>
          </nav>

          <div className="mt-5 flex items-center gap-2 border-t border-[var(--ycs-color-border)] pt-4">
            <span className="text-xs text-[var(--ycs-color-muted)]">Language:</span>
            <div className="inline-flex rounded-lg bg-[var(--ycs-color-surface)] p-1">
              {LOCALES.map((item) => (
                <button
                  key={item.code}
                  type="button"
                  onClick={() => setLocale(item.code)}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium whitespace-nowrap transition-colors ${
                    locale === item.code
                      ? "bg-white text-[var(--ycs-color-primary)] shadow-sm"
                      : "text-[var(--ycs-color-muted)] hover:text-[var(--ycs-color-primary)]"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
