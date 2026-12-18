"use client";

import Link from "next/link";
import { useEffect } from "react";

export default function AppErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    const pathname =
      typeof window !== "undefined" ? window.location.pathname : "/";
    void fetch("/api/monitoring/incidents", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        source: "client",
        severity: "error",
        route: pathname,
        message: error.message || "Unexpected page error",
        digest: error.digest,
      }),
    }).catch(() => undefined);
  }, [error]);

  return (
    <div className="flex min-h-[70vh] items-center justify-center bg-[var(--ycs-color-ivory)] px-5 py-16">
      <div className="w-full max-w-lg rounded-[var(--ycs-radius-card)] border border-[var(--ycs-color-border)] bg-white p-8 shadow-sm">
        <p className="text-xs font-semibold tracking-wider text-[var(--ycs-color-accent-ink)] uppercase">
          Youthasia Consultancy Services
        </p>
        <h1 className="mt-2 font-display text-3xl font-semibold text-[var(--ycs-color-primary)]">
          Something went wrong while loading this view
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-[var(--ycs-color-muted)]">
          Our operations team has received an automated diagnostic reference without any personal details. Please retry this view or return to the main portal.
        </p>
        {error.digest && (
          <p className="mt-4 rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-3 py-2 font-mono-tabular text-xs text-[var(--ycs-color-muted)]">
            Reference Code: {error.digest}
          </p>
        )}
        <div className="mt-6 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => reset()}
            className="rounded-[var(--ycs-radius-control)] bg-[var(--ycs-color-primary)] px-4 py-2 text-xs font-semibold text-white hover:bg-[var(--ycs-color-primary-hover)]"
          >
            Try Again
          </button>
          <Link
            href="/"
            className="rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-white px-4 py-2 text-xs font-semibold text-[var(--ycs-color-primary)] hover:bg-[var(--ycs-color-surface)]"
          >
            Return Home
          </Link>
        </div>
      </div>
    </div>
  );
}
