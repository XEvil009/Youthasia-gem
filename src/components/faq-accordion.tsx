"use client";

import { useState } from "react";
import { ChevronDownIcon } from "./icons";
import { YCS_FAQS } from "@/modules/platform/data";

type FaqFilter = "All" | "Candidates" | "Employers" | "Services";

const FILTERS: readonly FaqFilter[] = ["All", "Candidates", "Employers", "Services"];

export function FaqAccordion() {
  const [filter, setFilter] = useState<FaqFilter>("All");
  const [openId, setOpenId] = useState<string>(YCS_FAQS[0]?.id ?? "");

  const visibleFaqs =
    filter === "All"
      ? YCS_FAQS
      : YCS_FAQS.filter((item) => item.category === filter);

  return (
    <div>
      <div
        role="tablist"
        aria-label="Filter FAQ category"
        className="mb-6 inline-flex flex-wrap gap-1 rounded-[var(--ycs-radius-control)] bg-[var(--ycs-color-surface)] p-1 border border-[var(--ycs-color-border)]"
      >
        {FILTERS.map((item) => (
          <button
            key={item}
            type="button"
            role="tab"
            aria-selected={filter === item}
            onClick={() => {
              setFilter(item);
              const first = YCS_FAQS.find(
                (faq) => item === "All" || faq.category === item,
              );
              if (first) setOpenId(first.id);
            }}
            className={`rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              filter === item
                ? "bg-[var(--ycs-color-primary)] text-white"
                : "text-[var(--ycs-color-muted)] hover:text-[var(--ycs-color-primary)]"
            }`}
          >
            {item}
          </button>
        ))}
      </div>

      <div className="divide-y divide-[var(--ycs-color-border)] rounded-[var(--ycs-radius-card)] border border-[var(--ycs-color-border)] bg-white">
        {visibleFaqs.map((item) => {
          const isOpen = openId === item.id;
          return (
            <div key={item.id} className="px-6 py-5">
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => setOpenId(isOpen ? "" : item.id)}
                className="flex w-full items-start justify-between gap-4 text-left"
              >
                <div>
                  <span className="block text-xs font-medium text-[var(--ycs-color-muted)]">
                    {item.category}
                  </span>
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
                <p className="mt-3 max-w-3xl text-sm leading-relaxed text-[var(--ycs-color-muted)]">
                  {item.answer}
                </p>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
