import Link from "next/link";
import { ArrowRightIcon } from "@/components/icons";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";

export default function NotFoundPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[var(--ycs-color-ivory)]">
      <SiteHeader />
      <main className="mx-auto flex w-full max-w-[780px] flex-1 flex-col justify-center px-5 py-16 sm:px-8">
        <p className="font-mono-tabular text-xs font-semibold tracking-wider text-[var(--ycs-color-accent-ink)] uppercase">
          404 · Page Not Found
        </p>
        <h1 className="mt-2 font-display text-4xl font-semibold text-[var(--ycs-color-primary)] sm:text-5xl">
          The requested page or listing is unavailable.
        </h1>
        <p className="mt-4 text-sm leading-relaxed text-[var(--ycs-color-muted)]">
          Vacancies may have closed past their deadline, editorial articles may still be under review, or the URL may have changed.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-[var(--ycs-radius-control)] bg-[var(--ycs-color-primary)] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[var(--ycs-color-primary-hover)] whitespace-nowrap"
          >
            <span>Return to Homepage</span>
            <ArrowRightIcon className="h-4 w-4" />
          </Link>
          <Link
            href="/jobs"
            className="inline-flex items-center justify-center rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-white px-5 py-2.5 text-sm font-semibold text-[var(--ycs-color-primary)] hover:bg-[var(--ycs-color-surface)] whitespace-nowrap"
          >
            Browse Open Jobs
          </Link>
          <Link
            href="/blog"
            className="inline-flex items-center justify-center rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-white px-5 py-2.5 text-sm font-semibold text-[var(--ycs-color-primary)] hover:bg-[var(--ycs-color-surface)] whitespace-nowrap"
          >
            Read Insights
          </Link>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
