"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import type { BlogArticleCategory, BlogArticleRecord } from "@/modules/platform/types";
import { ArrowRightIcon, SearchIcon } from "./icons";

type BlogFilter = "All" | BlogArticleCategory;

const CATEGORIES: readonly BlogFilter[] = [
  "All",
  "Hiring Governance",
  "Candidate Readiness",
  "Workforce & Payroll",
  "Training & Skills",
];

export function BlogDirectory({
  initialArticles,
}: {
  initialArticles: readonly BlogArticleRecord[];
}) {
  const [category, setCategory] = useState<BlogFilter>("All");
  const [query, setQuery] = useState("");

  const visibleArticles = useMemo(() => {
    const q = query.trim().toLowerCase();
    return initialArticles.filter((article) => {
      if (article.status !== "published") return false;
      if (category !== "All" && article.category !== category) return false;
      if (!q) return true;
      return (
        article.title.toLowerCase().includes(q) ||
        article.summary.toLowerCase().includes(q) ||
        article.category.toLowerCase().includes(q)
      );
    });
  }, [category, initialArticles, query]);

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div
          role="tablist"
          aria-label="Filter insights category"
          className="inline-flex w-fit flex-wrap gap-1 rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-white p-1"
        >
          {CATEGORIES.map((item) => (
            <button
              key={item}
              type="button"
              role="tab"
              aria-selected={category === item}
              onClick={() => setCategory(item)}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                category === item
                  ? "bg-[var(--ycs-color-primary)] text-white"
                  : "text-[var(--ycs-color-muted)] hover:text-[var(--ycs-color-primary)]"
              }`}
            >
              {item}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <SearchIcon className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[var(--ycs-color-muted)]" />
          <input
            type="search"
            aria-label="Search YCS insights articles"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search workforce briefings..."
            className="w-full rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-white py-2 pr-3 pl-9 text-xs text-[var(--ycs-color-text)] focus:border-[var(--ycs-color-primary)] focus:outline-none"
          />
        </div>
      </div>

      {visibleArticles.length === 0 ? (
        <div className="rounded-[var(--ycs-radius-card)] border border-[var(--ycs-color-border)] bg-white p-10 text-center">
          <p className="text-sm font-medium text-[var(--ycs-color-primary)]">
            No published insights match your filter criteria.
          </p>
          <button
            type="button"
            onClick={() => {
              setCategory("All");
              setQuery("");
            }}
            className="mt-4 rounded-[var(--ycs-radius-control)] bg-[var(--ycs-color-primary)] px-4 py-2 text-xs font-semibold text-white whitespace-nowrap"
          >
            Show all insights
          </button>
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {visibleArticles.map((article) => (
            <article
              key={article.id}
              className="flex flex-col justify-between rounded-[var(--ycs-radius-card)] border border-[var(--ycs-color-border)] bg-white p-6"
            >
              <div>
                <p className="text-xs font-medium text-[var(--ycs-color-muted)]">
                  <span>{article.category}</span>
                  <span aria-hidden="true"> · </span>
                  <span className="font-mono-tabular">{article.publishedAt}</span>
                  <span aria-hidden="true"> · </span>
                  <span>{article.readTimeLabel}</span>
                </p>
                <h2 className="mt-2.5 font-display text-2xl font-semibold leading-snug text-[var(--ycs-color-primary)]">
                  <Link
                    href={`/blog/${article.slug}`}
                    className="hover:underline underline-offset-4"
                  >
                    {article.title}
                  </Link>
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-[var(--ycs-color-muted)]">
                  {article.summary}
                </p>
              </div>

              <div className="mt-6 flex items-center justify-between border-t border-[var(--ycs-color-border)] pt-4 text-xs">
                <span className="text-[var(--ycs-color-muted)]">
                  {article.authorName}
                </span>
                <Link
                  href={`/blog/${article.slug}`}
                  className="inline-flex items-center gap-1 font-semibold text-[var(--ycs-color-primary)] hover:underline underline-offset-4 whitespace-nowrap shrink-0"
                >
                  <span>Read briefing</span>
                  <ArrowRightIcon className="h-3.5 w-3.5" />
                </Link>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
