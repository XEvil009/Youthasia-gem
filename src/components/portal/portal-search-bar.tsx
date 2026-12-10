"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import type { AuthRole } from "@/components/auth-provider";
import type {
  PortalSearchDomain,
  PortalSearchResult,
} from "@/modules/platform/types";
import { SearchIcon } from "../icons";
import { useWorkspaceStore } from "../workspace-store-provider";
import { statusTone } from "./portal-helpers";

const DOMAIN_OPTIONS_BY_ROLE: Record<
  AuthRole,
  readonly { value: PortalSearchDomain; label: string }[]
> = {
  candidate: [
    { value: "all", label: "All accessible records" },
    { value: "jobs", label: "Published jobs" },
    { value: "applications", label: "My applications" },
    { value: "interviews", label: "My interviews" },
    { value: "attendance", label: "My attendance & shifts" },
    { value: "leave", label: "My leave requests" },
    { value: "training", label: "My training cohorts" },
    { value: "support", label: "My support tickets" },
    { value: "blog", label: "Published guides" },
  ],
  employer: [
    { value: "all", label: "All organization records" },
    { value: "requirements", label: "Hiring requirements" },
    { value: "applications", label: "Shortlisted candidates" },
    { value: "interviews", label: "Interviews" },
    { value: "assignments", label: "Staffing assignments" },
    { value: "attendance", label: "Team attendance" },
    { value: "leave", label: "Team leave" },
    { value: "payroll", label: "Payroll summaries" },
    { value: "invoices", label: "GST invoices" },
    { value: "support", label: "Support tickets" },
    { value: "jobs", label: "Published jobs" },
  ],
  staff: [
    { value: "all", label: "All operational domains" },
    { value: "jobs", label: "Vacancies" },
    { value: "applications", label: "Applications" },
    { value: "interviews", label: "Interviews" },
    { value: "requirements", label: "Employer mandates" },
    { value: "assignments", label: "Staffing assignments" },
    { value: "attendance", label: "Attendance ledger" },
    { value: "leave", label: "Leave queue" },
    { value: "payroll", label: "INR payroll runs" },
    { value: "invoices", label: "GST invoices" },
    { value: "enquiries", label: "Enquiries" },
    { value: "support", label: "Support tickets" },
    { value: "training", label: "Training cohorts" },
    { value: "partners", label: "Partners" },
    { value: "blog", label: "Editorial articles" },
  ],
  admin: [
    { value: "all", label: "All governance & operations" },
    { value: "jobs", label: "Vacancies" },
    { value: "applications", label: "Applications" },
    { value: "interviews", label: "Interviews" },
    { value: "requirements", label: "Employer mandates" },
    { value: "assignments", label: "Staffing assignments" },
    { value: "attendance", label: "Attendance ledger" },
    { value: "leave", label: "Leave queue" },
    { value: "payroll", label: "INR payroll runs" },
    { value: "invoices", label: "GST invoices" },
    { value: "enquiries", label: "Enquiries" },
    { value: "support", label: "Support tickets" },
    { value: "training", label: "Training cohorts" },
    { value: "partners", label: "Partners" },
    { value: "blog", label: "Editorial articles" },
  ],
};

const DOMAIN_LABELS: Record<Exclude<PortalSearchDomain, "all">, string> = {
  jobs: "Vacancy",
  applications: "Application",
  interviews: "Interview",
  requirements: "Mandate",
  assignments: "Assignment",
  payroll: "Payroll",
  invoices: "Invoice",
  attendance: "Attendance",
  leave: "Leave",
  support: "Support",
  training: "Training",
  partners: "Partner",
  blog: "Insights",
  enquiries: "Enquiry",
};

interface PortalSearchBarProps {
  role: AuthRole;
  onSelectPortalResult?: (result: PortalSearchResult) => void;
}

export function PortalSearchBar({
  role,
  onSelectPortalResult,
}: PortalSearchBarProps) {
  const { searchWorkspace } = useWorkspaceStore();
  const [query, setQuery] = useState("");
  const [domain, setDomain] = useState<PortalSearchDomain>("all");
  const [results, setResults] = useState<PortalSearchResult[]>([]);
  const [hasSearched, setHasSearched] = useState(false);
  const [isSearching, setIsSearching] = useState(false);

  const options = DOMAIN_OPTIONS_BY_ROLE[role];

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) return;
    let active = true;
    const timer = window.setTimeout(async () => {
      setIsSearching(true);
      const nextResults = await searchWorkspace(trimmed, domain);
      if (active) {
        setResults(nextResults);
        setHasSearched(true);
        setIsSearching(false);
      }
    }, 240);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [domain, query, searchWorkspace]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setResults([]);
      setHasSearched(false);
      return;
    }
    setIsSearching(true);
    const nextResults = await searchWorkspace(trimmed, domain);
    setResults(nextResults);
    setHasSearched(true);
    setIsSearching(false);
  };

  const handleClear = () => {
    setQuery("");
    setResults([]);
    setHasSearched(false);
  };

  return (
    <section
      aria-label="Workspace record search"
      className="rounded-[var(--ycs-radius-card)] border border-[var(--ycs-color-border)] bg-white p-4 sm:p-5"
    >
      <form
        onSubmit={handleSubmit}
        className="flex flex-col gap-3 sm:flex-row sm:items-center"
      >
        <div className="relative flex-1">
          <SearchIcon className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[var(--ycs-color-muted)]" />
          <input
            type="search"
            aria-label="Search authorized workspace records"
            value={query}
            onChange={(e) => {
              const nextVal = e.target.value;
              setQuery(nextVal);
              if (nextVal.trim().length < 2) {
                setResults([]);
                setHasSearched(false);
              }
            }}
            placeholder="Search reference codes, roles, organizations, attendance, or invoices (min 2 characters)..."
            className="w-full rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] py-2 pr-3 pl-9 text-xs text-[var(--ycs-color-primary)] placeholder:text-[var(--ycs-color-muted)] focus:border-[var(--ycs-color-primary)] focus:outline-none"
          />
        </div>

        <select
          aria-label="Filter search domain"
          value={domain}
          onChange={(e) => setDomain(e.target.value as PortalSearchDomain)}
          className="rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-3 py-2 text-xs font-semibold text-[var(--ycs-color-primary)]"
        >
          {options.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>

        <div className="flex items-center gap-2">
          <button
            type="submit"
            disabled={query.trim().length < 2 || isSearching}
            className="rounded-[var(--ycs-radius-control)] bg-[var(--ycs-color-primary)] px-4 py-2 text-xs font-semibold text-white hover:bg-[var(--ycs-color-primary-hover)] disabled:opacity-50 whitespace-nowrap"
          >
            {isSearching ? "Searching..." : "Search"}
          </button>
          {(query.length > 0 || hasSearched) && (
            <button
              type="button"
              onClick={handleClear}
              className="rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] px-3 py-2 text-xs font-semibold text-[var(--ycs-color-muted)] hover:text-[var(--ycs-color-primary)] whitespace-nowrap"
            >
              Clear
            </button>
          )}
        </div>
      </form>

      {hasSearched && query.trim().length >= 2 && (
        <div className="mt-4 border-t border-[var(--ycs-color-border)] pt-3">
          <div className="flex items-center justify-between text-xs text-[var(--ycs-color-muted)]">
            <span>
              {results.length === 0
                ? `No authorized records matched "${query.trim()}".`
                : `Showing ${results.length} authorized match${results.length === 1 ? "" : "es"}`}
            </span>
            <span className="font-mono-tabular">Scope: {role}</span>
          </div>

          {results.length > 0 && (
            <ul className="mt-2 divide-y divide-[var(--ycs-color-border)]">
              {results.map((item) => (
                <li
                  key={`${item.domain}-${item.id}`}
                  className="flex flex-wrap items-center justify-between gap-3 py-2.5 text-xs"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-[var(--ycs-color-muted)] uppercase">
                        {DOMAIN_LABELS[item.domain]}
                      </span>
                      <span className="font-mono-tabular font-semibold text-[var(--ycs-color-primary)]">
                        {item.referenceCode}
                      </span>
                    </div>
                    <p className="mt-0.5 font-semibold text-[var(--ycs-color-primary)]">
                      {item.title}
                    </p>
                    <p className="text-[var(--ycs-color-muted)]">{item.subtitle}</p>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className={`font-semibold ${statusTone(item.statusLabel)}`}>
                      {item.statusLabel}
                    </span>
                    {item.href !== "/portal" ? (
                      <Link
                        href={item.href}
                        className="font-semibold text-[var(--ycs-color-primary)] underline underline-offset-4 whitespace-nowrap"
                      >
                        Open
                      </Link>
                    ) : onSelectPortalResult ? (
                      <button
                        type="button"
                        onClick={() => onSelectPortalResult(item)}
                        className="font-semibold text-[var(--ycs-color-primary)] underline underline-offset-4 whitespace-nowrap"
                      >
                        Inspect
                      </button>
                    ) : null}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </section>
  );
}
