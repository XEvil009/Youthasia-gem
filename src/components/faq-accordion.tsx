"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { YCS_FAQS } from "@/modules/platform/data";
import { ArrowRightIcon, ChevronDownIcon, SearchIcon } from "./icons";

type FaqFilter = "All" | "Candidates" | "Employers" | "Services";

const FILTERS: readonly FaqFilter[] = ["All", "Candidates", "Employers", "Services"];

export function FaqAccordion() {
  const [filter, setFilter] = useState<FaqFilter>("All");
  const [query, setQuery] = useState("");
  const [openIds, setOpenIds] = useState<string[]>([
    YCS_FAQS[0]?.id ?? "faq-1",
    "faq-5",
  ]);

  const categoryCounts = useMemo(() => {
    const counts: Record<FaqFilter, number> = {
      All: YCS_FAQS.length,
      Candidates: 0,
      Employers: 0,
      Services: 0,
    };
    for (const faq of YCS_FAQS) {
      counts[faq.category] += 1;
    }
    return counts;
  }, []);

  const visibleFaqs = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return YCS_FAQS.filter((item) => {
      if (filter !== "All" && item.category !== filter) return false;
      if (!normalized) return true;
      return (
        item.question.toLowerCase().includes(normalized) ||
        item.answer.toLowerCase().includes(normalized) ||
        item.category.toLowerCase().includes(normalized)
      );
    });
  }, [filter, query]);

  const visibleIds = useMemo(
    () => visibleFaqs.map((item) => item.id),
    [visibleFaqs],
  );
  const allVisibleExpanded =
    visibleIds.length > 0 && visibleIds.every((id) => openIds.includes(id));

  const toggleItem = (id: string) => {
    setOpenIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const handleToggleAll = () => {
    if (allVisibleExpanded) {
      setOpenIds((prev) => prev.filter((id) => !visibleIds.includes(id)));
    } else {
      setOpenIds((prev) => Array.from(new Set([...prev, ...visibleIds])));
    }
  };

  const handleSelectFilter = (nextFilter: FaqFilter) => {
    setFilter(nextFilter);
    const firstMatch = YCS_FAQS.find(
      (faq) => nextFilter === "All" || faq.category === nextFilter,
    );
    if (firstMatch && !openIds.includes(firstMatch.id)) {
      setOpenIds((prev) => [...prev, firstMatch.id]);
    }
  };

  return (
    <div>
      {/* Filter & Search Toolbar */}
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div
          role="tablist"
          aria-label="Filter onboarding FAQ category"
          className="inline-flex w-fit flex-wrap gap-1 rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] p-1"
        >
          {FILTERS.map((item) => (
            <button
              key={item}
              type="button"
              role="tab"
              aria-selected={filter === item}
              onClick={() => handleSelectFilter(item)}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                filter === item
                  ? "bg-[var(--ycs-color-primary)] text-white"
                  : "text-[var(--ycs-color-muted)] hover:text-[var(--ycs-color-primary)]"
              }`}
            >
              <span>{item}</span>{" "}
              <span className="font-mono-tabular opacity-80">
                ({categoryCounts[item]})
              </span>
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3">
          <div className="relative flex-1 sm:w-56">
            <SearchIcon className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[var(--ycs-color-muted)]" />
            <input
              type="search"
              aria-label="Search onboarding questions"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search onboarding topics..."
              className="w-full rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-white py-1.5 pr-3 pl-8 text-xs text-[var(--ycs-color-text)] focus:border-[var(--ycs-color-primary)] focus:outline-none"
            />
          </div>

          {visibleFaqs.length > 0 && (
            <button
              type="button"
              onClick={handleToggleAll}
              className="rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-white px-3 py-1.5 text-xs font-semibold text-[var(--ycs-color-primary)] hover:bg-[var(--ycs-color-surface)] whitespace-nowrap shrink-0"
            >
              {allVisibleExpanded ? "Collapse all" : "Expand all"}
            </button>
          )}
        </div>
      </div>

      {/* Accordion List */}
      {visibleFaqs.length === 0 ? (
        <div className="rounded-[var(--ycs-radius-card)] border border-[var(--ycs-color-border)] bg-white p-8 text-center">
          <p className="text-sm font-medium text-[var(--ycs-color-primary)]">
            No onboarding questions match &ldquo;{query}&rdquo;.
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setFilter("All");
            }}
            className="mt-3 rounded-[var(--ycs-radius-control)] bg-[var(--ycs-color-primary)] px-4 py-2 text-xs font-semibold text-white whitespace-nowrap"
          >
            Reset search
          </button>
        </div>
      ) : (
        <div className="divide-y divide-[var(--ycs-color-border)] rounded-[var(--ycs-radius-card)] border border-[var(--ycs-color-border)] bg-white">
          {visibleFaqs.map((item, idx) => {
            const isOpen = openIds.includes(item.id);
            const triggerId = `faq-trigger-${item.id}`;
            const panelId = `faq-panel-${item.id}`;
            const orderLabel = String(idx + 1).padStart(2, "0");

            return (
              <div key={item.id} className="px-6 py-5">
                <button
                  id={triggerId}
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={panelId}
                  onClick={() => toggleItem(item.id)}
                  className="flex w-full items-start justify-between gap-4 text-left"
                >
                  <div>
                    <p className="text-xs font-medium text-[var(--ycs-color-muted)]">
                      <span className="font-mono-tabular">{orderLabel}</span>
                      <span aria-hidden="true"> · </span>
                      <span>{item.category}</span>
                    </p>
                    <span className="mt-1 block text-base font-semibold text-[var(--ycs-color-primary)]">
                      {item.question}
                    </span>
                  </div>
                  <ChevronDownIcon
                    className={`mt-1 h-5 w-5 shrink-0 text-[var(--ycs-color-muted)] transition-transform duration-150 ${
                      isOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>

                {isOpen && (
                  <div
                    id={panelId}
                    role="region"
                    aria-labelledby={triggerId}
                    className="mt-3 max-w-3xl space-y-3"
                  >
                    <p className="text-sm leading-relaxed text-[var(--ycs-color-muted)]">
                      {item.answer}
                    </p>
                    {item.actionHref && item.actionLabel && (
                      <div>
                        <Link
                          href={item.actionHref}
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--ycs-color-primary)] hover:underline underline-offset-4 whitespace-nowrap"
                        >
                          <span>{item.actionLabel}</span>
                          <ArrowRightIcon className="h-3.5 w-3.5" />
                        </Link>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
