"use client";

import { useEffect } from "react";

export default function GlobalErrorBoundary({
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
        severity: "fatal",
        route: pathname,
        message: error.message || "Unexpected global application error",
        digest: error.digest,
      }),
    }).catch(() => undefined);
  }, [error]);

  return (
    <html lang="en">
      <body className="flex min-h-screen items-center justify-center bg-[#FAF9F5] px-5 py-16 text-[#1E293B] antialiased">
        <div className="w-full max-w-lg rounded-xl border border-[#E2E8F0] bg-white p-8 shadow-sm">
          <p className="text-xs font-semibold tracking-wider text-[#B45309] uppercase">
            Youthasia Consultancy Services
          </p>
          <h1 className="mt-2 text-2xl font-semibold text-[#0F172A]">
            Service interruption encountered
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-[#475569]">
            We could not complete this request right now. The incident has been logged for review.
          </p>
          {error.digest && (
            <p className="mt-4 rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 font-mono text-xs text-[#475569]">
              Reference Code: {error.digest}
            </p>
          )}
          <div className="mt-6 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => reset()}
              className="rounded-md bg-[#0F172A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1E293B]"
            >
              Reload Application
            </button>
          </div>
        </div>
      </body>
    </html>
  );
}
