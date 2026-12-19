"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { formatJobCompensation } from "@/modules/platform/salary";
import type {
  EmploymentType,
  ExperienceLevel,
  WorkMode,
} from "@/modules/platform/types";
import { ArrowRightIcon, BookmarkIcon, SearchIcon } from "./icons";
import { JobAlertsBox } from "./job-alerts-box";
import { JobsLocationMap } from "./maps/jobs-location-map";
import { useWorkspaceStore } from "./workspace-store-provider";

const WORK_MODES: readonly ("All" | WorkMode)[] = [
  "All",
  "On-site",
  "Hybrid",
  "Remote",
  "Field-based",
];

const EMPLOYMENT_TYPES: readonly ("All" | EmploymentType)[] = [
  "All",
  "Permanent",
  "Full-time",
  "Contract",
  "Temporary",
];

const EXPERIENCE_LEVELS: readonly ("All" | ExperienceLevel)[] = [
  "All",
  "Entry-level",
  "Junior",
  "Mid-level",
  "Senior",
];

export function JobsBoard() {
  const searchParams = useSearchParams();
  const initialView =
    searchParams.get("view") === "map" ? "map" : "list";

  const { jobs, savedJobIds, toggleSavedJob, applications } = useWorkspaceStore();

  const [viewModeOverride, setViewModeOverride] = useState<
    "list" | "map" | null
  >(null);
  const [keyword, setKeyword] = useState("");
  const [workMode, setWorkMode] = useState<"All" | WorkMode>("All");
  const [employmentType, setEmploymentType] = useState<"All" | EmploymentType>("All");
  const [experienceLevel, setExperienceLevel] = useState<"All" | ExperienceLevel>("All");
  const [savedOnly, setSavedOnly] = useState(false);
  const [sortOrder, setSortOrder] = useState<"newest" | "closing">("newest");

  const activeView = viewModeOverride ?? initialView;

  const appliedJobIds = useMemo(
    () =>
      new Set(
        applications
          .filter((a) => a.stage !== "Withdrawn")
          .map((a) => a.jobId),
      ),
    [applications],
  );

  const filteredJobs = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    const list = jobs.filter((job) => {
      if (job.status !== "Published") return false;
      if (workMode !== "All" && job.workMode !== workMode) return false;
      if (employmentType !== "All" && job.employmentType !== employmentType) return false;
      if (experienceLevel !== "All" && job.experienceLevel !== experienceLevel) return false;
      if (savedOnly && !savedJobIds.includes(job.id)) return false;

      if (!q) return true;
      return (
        job.title.toLowerCase().includes(q) ||
        job.employerDisplay.toLowerCase().includes(q) ||
        job.city.toLowerCase().includes(q) ||
        job.industry.toLowerCase().includes(q) ||
        job.summary.toLowerCase().includes(q)
      );
    });

    return [...list].sort((a, b) => {
      if (sortOrder === "closing") {
        return a.closingDate.localeCompare(b.closingDate);
      }
      return b.publishedAt.localeCompare(a.publishedAt);
    });
  }, [
    jobs,
    keyword,
    workMode,
    employmentType,
    experienceLevel,
    savedOnly,
    savedJobIds,
    sortOrder,
  ]);

  const clearAll = () => {
    setKeyword("");
    setWorkMode("All");
    setEmploymentType("All");
    setExperienceLevel("All");
    setSavedOnly(false);
    setSortOrder("newest");
  };

  const hasActiveFilters =
    keyword !== "" ||
    workMode !== "All" ||
    employmentType !== "All" ||
    experienceLevel !== "All" ||
    savedOnly;

  return (
    <div className="mx-auto max-w-[1200px] px-5 py-12 sm:px-8">
      <div className="max-w-2xl">
        <p className="text-xs font-semibold tracking-wider text-[var(--ycs-color-accent-ink)] uppercase">
          Approved Vacancies
        </p>
        <h1 className="mt-2 font-display text-4xl font-semibold tracking-tight text-[var(--ycs-color-primary)] sm:text-5xl">
          Published Job Opportunities
        </h1>
        <p className="mt-3 text-base text-[var(--ycs-color-muted)]">
          Every listing below has passed employer verification and vacancy authorization. Closed or expired vacancies are excluded automatically.
        </p>
      </div>

      {/* Filter Bar */}
      <div className="mt-8 rounded-[var(--ycs-radius-card)] border border-[var(--ycs-color-border)] bg-white p-5 sm:p-6">
        <div className="grid gap-4 md:grid-cols-12">
          <div className="md:col-span-5">
            <label
              htmlFor="job-search"
              className="block text-xs font-semibold text-[var(--ycs-color-primary)]"
            >
              Keyword, role, or city
            </label>
            <div className="relative mt-1.5">
              <SearchIcon className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[var(--ycs-color-muted)]" />
              <input
                id="job-search"
                type="search"
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                placeholder="e.g. Engineer, Kolkata, GST, Howrah"
                className="w-full rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] py-2 pr-3 pl-9 text-sm text-[var(--ycs-color-text)] focus:border-[var(--ycs-color-primary)] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div className="md:col-span-2">
            <label
              htmlFor="filter-work-mode"
              className="block text-xs font-semibold text-[var(--ycs-color-primary)]"
            >
              Work mode
            </label>
            <select
              id="filter-work-mode"
              value={workMode}
              onChange={(e) => setWorkMode(e.target.value as "All" | WorkMode)}
              className="mt-1.5 w-full rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-3 py-2 text-sm text-[var(--ycs-color-text)] focus:border-[var(--ycs-color-primary)] focus:bg-white focus:outline-none"
            >
              {WORK_MODES.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <label
              htmlFor="filter-employment-type"
              className="block text-xs font-semibold text-[var(--ycs-color-primary)]"
            >
              Employment
            </label>
            <select
              id="filter-employment-type"
              value={employmentType}
              onChange={(e) =>
                setEmploymentType(e.target.value as "All" | EmploymentType)
              }
              className="mt-1.5 w-full rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-3 py-2 text-sm text-[var(--ycs-color-text)] focus:border-[var(--ycs-color-primary)] focus:bg-white focus:outline-none"
            >
              {EMPLOYMENT_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3">
            <label
              htmlFor="filter-experience"
              className="block text-xs font-semibold text-[var(--ycs-color-primary)]"
            >
              Experience level
            </label>
            <select
              id="filter-experience"
              value={experienceLevel}
              onChange={(e) =>
                setExperienceLevel(e.target.value as "All" | ExperienceLevel)
              }
              className="mt-1.5 w-full rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-3 py-2 text-sm text-[var(--ycs-color-text)] focus:border-[var(--ycs-color-primary)] focus:bg-white focus:outline-none"
            >
              {EXPERIENCE_LEVELS.map((lvl) => (
                <option key={lvl} value={lvl}>
                  {lvl}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--ycs-color-border)] pt-4 text-xs">
          <div className="flex flex-wrap items-center gap-4">
            <span className="font-mono-tabular font-medium text-[var(--ycs-color-primary)]">
              {filteredJobs.length} approved{" "}
              {filteredJobs.length === 1 ? "vacancy" : "vacancies"}
            </span>

            <button
              type="button"
              onClick={() => setSavedOnly((prev) => !prev)}
              aria-pressed={savedOnly}
              className={`rounded-md px-2.5 py-1 font-semibold transition-colors whitespace-nowrap ${
                savedOnly
                  ? "bg-[var(--ycs-color-primary)] text-white"
                  : "bg-[var(--ycs-color-surface)] text-[var(--ycs-color-muted)] hover:text-[var(--ycs-color-primary)]"
              }`}
            >
              Saved only ({savedJobIds.length})
            </button>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearAll}
                className="font-semibold text-[var(--ycs-color-info)] hover:underline underline-offset-4 whitespace-nowrap"
              >
                Clear filters
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div
              role="tablist"
              aria-label="Job results view"
              className="inline-flex rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] p-0.5"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeView === "list"}
                onClick={() => setViewModeOverride("list")}
                className={`rounded-md px-3 py-1 text-xs font-semibold transition-colors whitespace-nowrap ${
                  activeView === "list"
                    ? "bg-[var(--ycs-color-primary)] text-white"
                    : "text-[var(--ycs-color-muted)] hover:text-[var(--ycs-color-primary)]"
                }`}
              >
                List View
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeView === "map"}
                onClick={() => setViewModeOverride("map")}
                className={`rounded-md px-3 py-1 text-xs font-semibold transition-colors whitespace-nowrap ${
                  activeView === "map"
                    ? "bg-[var(--ycs-color-primary)] text-white"
                    : "text-[var(--ycs-color-muted)] hover:text-[var(--ycs-color-primary)]"
                }`}
              >
                Map &amp; Commute View
              </button>
            </div>

            <div className="flex items-center gap-2">
              <label htmlFor="job-sort" className="text-[var(--ycs-color-muted)]">
                Sort:
              </label>
              <select
                id="job-sort"
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value as "newest" | "closing")}
                className="rounded-md border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-2.5 py-1 text-xs font-medium text-[var(--ycs-color-primary)]"
              >
                <option value="newest">Newest published</option>
                <option value="closing">Closing soonest</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* Results List or Map */}
      {activeView === "map" ? (
        <JobsLocationMap jobs={filteredJobs} />
      ) : filteredJobs.length === 0 ? (
        <div className="mt-8 rounded-[var(--ycs-radius-card)] border border-[var(--ycs-color-border)] bg-white p-10 text-center">
          <h2 className="font-display text-2xl font-semibold text-[var(--ycs-color-primary)]">
            No matching approved vacancies
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-[var(--ycs-color-muted)]">
            Try clearing one or more filters, or submit a general candidate enquiry to be notified when relevant roles are approved.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={clearAll}
              className="rounded-[var(--ycs-radius-control)] bg-[var(--ycs-color-primary)] px-4 py-2 text-xs font-semibold text-white"
            >
              Reset all filters
            </button>
            <Link
              href="/#contact-enquiry"
              className="rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-4 py-2 text-xs font-semibold text-[var(--ycs-color-primary)]"
            >
              Submit candidate enquiry
            </Link>
          </div>
        </div>
      ) : (
        <div className="mt-8 grid gap-5 md:grid-cols-2">
          {filteredJobs.map((job) => {
            const isSaved = savedJobIds.includes(job.id);
            const hasApplied = appliedJobIds.has(job.id);

            return (
              <article
                key={job.id}
                className="group ycs-job-card-motion flex flex-col justify-between rounded-[var(--ycs-radius-card)] border border-[var(--ycs-color-border)] bg-white p-6"
              >
                <div>
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="text-xs text-[var(--ycs-color-muted)]">
                        <span>{job.employerDisplay}</span>
                        <span aria-hidden="true"> · </span>
                        <span>{job.city}</span>
                      </p>
                      <h2 className="mt-1.5 text-lg font-semibold text-[var(--ycs-color-primary)]">
                        <Link
                          href={`/jobs/${job.slug}`}
                          className="transition-colors duration-200 hover:text-[var(--ycs-color-accent-ink)] hover:underline underline-offset-4"
                        >
                          {job.title}
                        </Link>
                      </h2>
                    </div>

                    <button
                      type="button"
                      onClick={() => toggleSavedJob(job.id)}
                      aria-label={isSaved ? `Unsave ${job.title}` : `Save ${job.title}`}
                      aria-pressed={isSaved}
                      className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--ycs-radius-control)] border transition-colors ${
                        isSaved
                          ? "border-[var(--ycs-color-primary)] bg-[var(--ycs-color-primary)] text-white"
                          : "border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] text-[var(--ycs-color-muted)] hover:text-[var(--ycs-color-primary)]"
                      }`}
                    >
                      <BookmarkIcon filled={isSaved} className="h-4 w-4" />
                    </button>
                  </div>

                  <p className="mt-3 text-sm leading-relaxed text-[var(--ycs-color-muted)]">
                    {job.summary}
                  </p>
                </div>

                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--ycs-color-border)] pt-4 text-xs">
                  <div className="space-y-1">
                    <p className="text-[var(--ycs-color-muted)]">
                      <span>{job.workMode}</span>
                      <span aria-hidden="true"> · </span>
                      <span>{job.employmentType}</span>
                      <span aria-hidden="true"> · </span>
                      <span>{job.experienceLevel} ({job.experienceRange})</span>
                    </p>
                    <p className="font-mono-tabular font-medium text-[var(--ycs-color-primary)]">
                      {formatJobCompensation(job)}
                    </p>
                    <p className="font-mono-tabular text-[var(--ycs-color-muted)]">
                      Closes {job.closingDate}
                      {hasApplied ? " · Application submitted" : ""}
                    </p>
                  </div>

                  <Link
                    href={`/jobs/${job.slug}`}
                    className="inline-flex items-center gap-1 rounded-[var(--ycs-radius-control)] bg-[var(--ycs-color-primary)] px-4 py-2 text-xs font-semibold text-white transition-colors duration-200 hover:bg-[var(--ycs-color-primary-hover)] whitespace-nowrap shrink-0"
                  >
                    <span>{hasApplied ? "View Application" : "View & Apply"}</span>
                    <ArrowRightIcon className="h-3.5 w-3.5 transition-transform duration-200 ease-out group-hover:translate-x-0.5" />
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <JobAlertsBox />
    </div>
  );
}
