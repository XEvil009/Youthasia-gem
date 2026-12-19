"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  YCS_INDUSTRIES,
  YCS_SERVICES,
  YCS_TRAINING_PROGRAMMES,
} from "@/modules/platform/data";
import { formatJobCompensation } from "@/modules/platform/salary";
import type { LocaleCode, WorkMode } from "@/modules/platform/types";
import { EnquiryForm } from "./enquiry-form";
import { FaqAccordion } from "./faq-accordion";
import { ArrowRightIcon, BookmarkIcon } from "./icons";
import { useLocale } from "./locale-provider";
import { OfficeCoverageMap } from "./maps/office-coverage-map";
import { MediaFrame } from "./media-frame";
import { MetricStatsGrid, type MetricStatItem } from "./metric-stats-grid";
import { useWorkspaceStore } from "./workspace-store-provider";

const WORK_MODE_FILTERS: readonly ("All" | WorkMode)[] = [
  "All",
  "On-site",
  "Hybrid",
  "Remote",
  "Field-based",
];

const LOCALE_OPTIONS: readonly { code: LocaleCode; label: string }[] = [
  { code: "en", label: "English" },
  { code: "bn", label: "বাংলা" },
  { code: "hi", label: "हिन्दी" },
];

export function HomeView() {
  const { locale, setLocale, copy } = useLocale();
  const { jobs, savedJobIds, toggleSavedJob } = useWorkspaceStore();

  const [workModeFilter, setWorkModeFilter] = useState<"All" | WorkMode>("All");
  const [journeyTab, setJourneyTab] = useState<"candidate" | "employer">("candidate");

  const featuredJobs = useMemo(() => {
    const published = jobs.filter((job) => job.status === "Published");
    if (workModeFilter === "All") {
      return published.slice(0, 4);
    }
    return published.filter((job) => job.workMode === workModeFilter);
  }, [jobs, workModeFilter]);

  const publishedJobsCount = useMemo(
    () => jobs.filter((job) => job.status === "Published").length,
    [jobs],
  );

  const homeMetrics = useMemo<readonly MetricStatItem[]>(
    () => [
      {
        id: "metric-jobs",
        label: "Approved Vacancies",
        value: publishedJobsCount,
        detail: "Verified employer-authorized openings accepting applications.",
      },
      {
        id: "metric-services",
        label: "Workforce Services",
        value: YCS_SERVICES.length,
        detail: "Recruitment, contract staffing, payroll, HR, and training lines.",
      },
      {
        id: "metric-industries",
        label: "Sector Practices",
        value: YCS_INDUSTRIES.length,
        detail: "IT, Manufacturing, BFSI & Finance, and Logistics corridors.",
      },
      {
        id: "metric-corridors",
        label: "Regional Corridors",
        value: 6,
        detail: "Kolkata, Howrah, Durgapur, Dankuni, Haldia, and Siliguri.",
      },
    ],
    [publishedJobsCount],
  );

  const activeSteps =
    journeyTab === "candidate"
      ? copy.processSteps.candidate
      : copy.processSteps.employer;

  return (
    <main className="bg-[var(--ycs-color-ivory)]">
      {/* 1. Hero Section */}
      <section className="border-b border-[var(--ycs-color-border)] bg-[var(--ycs-color-ivory)]">
        <div className="mx-auto max-w-[1200px] px-5 pt-8 pb-16 sm:px-8 sm:pt-10 sm:pb-20">
          {/* Regional Trust & Language Bar (kept in Hero, never in Top Bar) */}
          <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-[var(--ycs-color-border)] pb-4">
            <p className="text-xs font-medium text-[var(--ycs-color-muted)]">
              {copy.hero.regionNote}
            </p>
            <div
              role="group"
              aria-label="Language switcher"
              className="inline-flex items-center gap-1 rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-white p-1"
            >
              {LOCALE_OPTIONS.map((item) => (
                <button
                  key={item.code}
                  type="button"
                  onClick={() => setLocale(item.code)}
                  className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    locale === item.code
                      ? "bg-[var(--ycs-color-primary)] text-white"
                      : "text-[var(--ycs-color-muted)] hover:text-[var(--ycs-color-primary)]"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid items-stretch gap-10 lg:grid-cols-12">
            <div className="flex flex-col justify-between lg:col-span-6">
              <div>
                <p className="text-xs font-semibold tracking-wider text-[var(--ycs-color-accent-ink)] uppercase">
                  Recruitment Agency &amp; Workforce Solutions
                </p>
                <h1 className="mt-4 font-display text-4xl leading-[1.06] font-semibold tracking-tight text-[var(--ycs-color-primary)] sm:text-5xl lg:text-[3.5rem]">
                  {copy.hero.headline}
                </h1>
                <p className="mt-5 max-w-xl text-base leading-relaxed text-[var(--ycs-color-muted)] sm:text-lg">
                  {copy.hero.subheadline}
                </p>

                <div className="mt-8 flex flex-wrap items-center gap-4">
                  <Link
                    href="/jobs"
                    className="inline-flex items-center gap-2 rounded-[var(--ycs-radius-control)] bg-[var(--ycs-color-primary)] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[var(--ycs-color-primary-hover)] whitespace-nowrap shrink-0"
                  >
                    <span>{copy.hero.primaryCta}</span>
                    <ArrowRightIcon className="h-4 w-4" />
                  </Link>
                  <Link
                    href="/for-employers"
                    className="inline-flex items-center gap-2 rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-primary)] bg-white px-5 py-3 text-sm font-semibold text-[var(--ycs-color-primary)] transition-colors hover:bg-[var(--ycs-color-surface)] whitespace-nowrap shrink-0"
                  >
                    <span>{copy.hero.secondaryCta}</span>
                  </Link>
                </div>
              </div>

              <p className="mt-8 border-t border-[var(--ycs-color-border)] pt-4 text-xs text-[var(--ycs-color-muted)]">
                {copy.hero.trustCaption}
              </p>
            </div>

            <div className="lg:col-span-6">
              <div className="h-full overflow-hidden rounded-[var(--ycs-radius-card)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-primary)]">
                <MediaFrame
                  variant="hero"
                  priority
                  className="aspect-[16/9] w-full object-cover lg:h-full"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Platform Metrics Strip */}
      <section
        aria-label="Key platform metrics"
        className="border-b border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] py-10 sm:py-12"
      >
        <div className="mx-auto max-w-[1200px] px-5 sm:px-8">
          <MetricStatsGrid
            items={homeMetrics}
            surface="white"
            ariaLabel="YCS platform statistics"
          />
        </div>
      </section>

      {/* 2. Core Services Bento Grid */}
      <section className="bg-white py-16 sm:py-20 border-b border-[var(--ycs-color-border)]">
        <div className="mx-auto max-w-[1200px] px-5 sm:px-8">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold tracking-wider text-[var(--ycs-color-accent-ink)] uppercase">
                {copy.sections.servicesKicker}
              </p>
              <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight text-[var(--ycs-color-primary)] sm:text-4xl">
                {copy.sections.servicesTitle}
              </h2>
              <p className="mt-3 text-base text-[var(--ycs-color-muted)]">
                {copy.sections.servicesIntro}
              </p>
            </div>
            <Link
              href="/services"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--ycs-color-primary)] underline-offset-4 hover:underline whitespace-nowrap shrink-0"
            >
              <span>{copy.sections.viewAllServices}</span>
              <ArrowRightIcon className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-10 grid gap-5 md:grid-cols-12">
            {/* Marquee Service 1 with Executive Photography */}
            <article className="flex flex-col overflow-hidden rounded-[var(--ycs-radius-card)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] md:col-span-7">
              <div className="grid h-full sm:grid-cols-12">
                <div className="flex flex-col justify-between p-6 sm:col-span-7 sm:p-7">
                  <div>
                    <p className="text-xs font-medium text-[var(--ycs-color-muted)]">
                      {YCS_SERVICES[1].orderNumber}. {YCS_SERVICES[1].category}
                    </p>
                    <h3 className="mt-2 font-display text-2xl font-semibold text-[var(--ycs-color-primary)]">
                      {YCS_SERVICES[1].title}
                    </h3>
                    <p className="mt-2.5 text-sm leading-relaxed text-[var(--ycs-color-muted)]">
                      {YCS_SERVICES[1].summary}
                    </p>
                  </div>
                  <Link
                    href={`/services#${YCS_SERVICES[1].slug}`}
                    className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--ycs-color-primary)] hover:underline underline-offset-4"
                  >
                    <span>Inspect mandate scope</span>
                    <ArrowRightIcon className="h-3.5 w-3.5" />
                  </Link>
                </div>
                <div className="sm:col-span-5">
                  <MediaFrame
                    variant="executive"
                    className="aspect-[4/3] h-full w-full object-cover"
                  />
                </div>
              </div>
            </article>

            {/* Marquee Service 2: Staffing Solutions */}
            <article className="flex flex-col justify-between rounded-[var(--ycs-radius-card)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-primary)] p-6 text-white sm:p-7 md:col-span-5">
              <div>
                <p className="text-xs font-medium text-[var(--ycs-color-accent)]">
                  {YCS_SERVICES[0].orderNumber}. {YCS_SERVICES[0].category}
                </p>
                <h3 className="mt-2 font-display text-2xl font-semibold text-white">
                  {YCS_SERVICES[0].title}
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-slate-300">
                  {YCS_SERVICES[0].summary}
                </p>
              </div>
              <Link
                href={`/services#${YCS_SERVICES[0].slug}`}
                className="mt-6 inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--ycs-color-accent)] hover:underline underline-offset-4"
              >
                <span>Review staffing deliverables</span>
                <ArrowRightIcon className="h-3.5 w-3.5" />
              </Link>
            </article>

            {/* Marquee Service 3 with Technical Photography */}
            <article className="flex flex-col overflow-hidden rounded-[var(--ycs-radius-card)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] md:col-span-5">
              <MediaFrame
                variant="technical"
                className="aspect-[4/3] max-h-48 w-full object-cover"
              />
              <div className="flex flex-1 flex-col justify-between p-6">
                <div>
                  <p className="text-xs font-medium text-[var(--ycs-color-muted)]">
                    {YCS_SERVICES[2].orderNumber}. {YCS_SERVICES[2].category}
                  </p>
                  <h3 className="mt-1.5 font-display text-2xl font-semibold text-[var(--ycs-color-primary)]">
                    {YCS_SERVICES[2].title}
                  </h3>
                  <p className="mt-2 text-sm text-[var(--ycs-color-muted)]">
                    {YCS_SERVICES[2].summary}
                  </p>
                </div>
                <Link
                  href={`/services#${YCS_SERVICES[2].slug}`}
                  className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--ycs-color-primary)] hover:underline underline-offset-4"
                >
                  <span>Explore technical hiring</span>
                  <ArrowRightIcon className="h-3.5 w-3.5" />
                </Link>
              </div>
            </article>

            {/* Remaining 5 Services cleanly structured */}
            <div className="grid gap-4 sm:grid-cols-2 md:col-span-7">
              {YCS_SERVICES.slice(3).map((service) => (
                <article
                  key={service.id}
                  className="flex flex-col justify-between rounded-[var(--ycs-radius-card)] border border-[var(--ycs-color-border)] bg-white p-5 transition-colors hover:border-[var(--ycs-color-primary)]/40"
                >
                  <div>
                    <p className="text-xs font-medium text-[var(--ycs-color-muted)]">
                      {service.orderNumber}. {service.category}
                    </p>
                    <h3 className="mt-1.5 text-base font-semibold text-[var(--ycs-color-primary)]">
                      {service.title}
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-[var(--ycs-color-muted)]">
                      {service.summary}
                    </p>
                  </div>
                  <Link
                    href={`/services#${service.slug}`}
                    className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[var(--ycs-color-primary)] hover:underline underline-offset-4"
                  >
                    <span>Details</span>
                    <ArrowRightIcon className="h-3.5 w-3.5" />
                  </Link>
                </article>
              ))}
            </div>
          </div>

          {/* Supported Industries Strip */}
          <div className="mt-14 border-t border-[var(--ycs-color-border)] pt-10">
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {YCS_INDUSTRIES.map((industry) => (
                <div key={industry.id} className="space-y-1.5">
                  <p className="text-xs font-medium text-[var(--ycs-color-muted)]">
                    {industry.regionFocus}
                  </p>
                  <h3 className="text-sm font-semibold text-[var(--ycs-color-primary)]">
                    {industry.name}
                  </h3>
                  <p className="text-xs leading-relaxed text-[var(--ycs-color-muted)]">
                    {industry.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 3. Featured Approved Jobs */}
      <section className="bg-[var(--ycs-color-ivory)] py-16 sm:py-20 border-b border-[var(--ycs-color-border)]">
        <div className="mx-auto max-w-[1200px] px-5 sm:px-8">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold tracking-wider text-[var(--ycs-color-accent-ink)] uppercase">
                {copy.sections.jobsKicker}
              </p>
              <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight text-[var(--ycs-color-primary)] sm:text-4xl">
                {copy.sections.jobsTitle}
              </h2>
              <p className="mt-3 text-base text-[var(--ycs-color-muted)]">
                {copy.sections.jobsIntro}
              </p>
            </div>

            <div
              role="tablist"
              aria-label="Filter featured vacancies by work mode"
              className="inline-flex flex-wrap gap-1 rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-white p-1"
            >
              {WORK_MODE_FILTERS.map((mode) => (
                <button
                  key={mode}
                  type="button"
                  role="tab"
                  aria-selected={workModeFilter === mode}
                  onClick={() => setWorkModeFilter(mode)}
                  className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    workModeFilter === mode
                      ? "bg-[var(--ycs-color-primary)] text-white"
                      : "text-[var(--ycs-color-muted)] hover:text-[var(--ycs-color-primary)]"
                  }`}
                >
                  {mode}
                </button>
              ))}
            </div>
          </div>

          {featuredJobs.length === 0 ? (
            <div className="mt-8 rounded-[var(--ycs-radius-card)] border border-[var(--ycs-color-border)] bg-white p-8 text-center">
              <p className="text-sm font-medium text-[var(--ycs-color-primary)]">
                No featured roles match &ldquo;{workModeFilter}&rdquo; right now.
              </p>
              <button
                type="button"
                onClick={() => setWorkModeFilter("All")}
                className="mt-4 rounded-[var(--ycs-radius-control)] bg-[var(--ycs-color-primary)] px-4 py-2 text-xs font-semibold text-white"
              >
                Reset filter
              </button>
            </div>
          ) : (
            <div className="mt-8 grid gap-5 md:grid-cols-2">
              {featuredJobs.map((job) => {
                const isSaved = savedJobIds.includes(job.id);
                return (
                  <article
                    key={job.id}
                    className="flex flex-col justify-between rounded-[var(--ycs-radius-card)] border border-[var(--ycs-color-border)] bg-white p-6"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <p className="text-xs text-[var(--ycs-color-muted)]">
                            <span>{job.employerDisplay}</span>
                            <span aria-hidden="true"> · </span>
                            <span>{job.city}</span>
                          </p>
                          <h3 className="mt-1.5 text-lg font-semibold text-[var(--ycs-color-primary)]">
                            <Link
                              href={`/jobs/${job.slug}`}
                              className="hover:underline underline-offset-4"
                            >
                              {job.title}
                            </Link>
                          </h3>
                        </div>

                        <button
                          type="button"
                          onClick={() => toggleSavedJob(job.id)}
                          aria-label={isSaved ? `Remove ${job.title} from saved jobs` : `Save ${job.title}`}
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
                      <div className="space-y-0.5">
                        <p className="text-[var(--ycs-color-muted)]">
                          <span>{job.workMode}</span>
                          <span aria-hidden="true"> · </span>
                          <span>{job.employmentType}</span>
                          <span aria-hidden="true"> · </span>
                          <span>{job.experienceRange}</span>
                        </p>
                        <p className="font-mono-tabular font-medium text-[var(--ycs-color-primary)]">
                          {formatJobCompensation(job)}
                        </p>
                      </div>

                      <Link
                        href={`/jobs/${job.slug}`}
                        className="inline-flex items-center gap-1 rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-3.5 py-2 text-xs font-semibold text-[var(--ycs-color-primary)] hover:bg-slate-100 whitespace-nowrap shrink-0"
                      >
                        <span>View Job</span>
                        <ArrowRightIcon className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          <div className="mt-8 flex flex-wrap items-center justify-end gap-6">
            <Link
              href="/jobs?view=map"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--ycs-color-accent-ink)] hover:underline underline-offset-4"
            >
              <span>Explore Job Locations on Map</span>
              <ArrowRightIcon className="h-4 w-4" />
            </Link>
            <Link
              href="/jobs"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--ycs-color-primary)] hover:underline underline-offset-4"
            >
              <span>{copy.sections.browseAllJobs}</span>
              <ArrowRightIcon className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* 4. Recruitment Process & Dual Audience Pathways */}
      <section className="bg-white py-16 sm:py-20 border-b border-[var(--ycs-color-border)]">
        <div className="mx-auto max-w-[1200px] px-5 sm:px-8">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold tracking-wider text-[var(--ycs-color-accent-ink)] uppercase">
                {copy.sections.processKicker}
              </p>
              <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight text-[var(--ycs-color-primary)] sm:text-4xl">
                {copy.sections.processTitle}
              </h2>
            </div>

            <div
              role="tablist"
              aria-label="Select process perspective"
              className="inline-flex rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] p-1"
            >
              <button
                type="button"
                role="tab"
                aria-selected={journeyTab === "candidate"}
                onClick={() => setJourneyTab("candidate")}
                className={`rounded-md px-4 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  journeyTab === "candidate"
                    ? "bg-[var(--ycs-color-primary)] text-white"
                    : "text-[var(--ycs-color-muted)] hover:text-[var(--ycs-color-primary)]"
                }`}
              >
                {copy.sections.candidatePathTab}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={journeyTab === "employer"}
                onClick={() => setJourneyTab("employer")}
                className={`rounded-md px-4 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  journeyTab === "employer"
                    ? "bg-[var(--ycs-color-primary)] text-white"
                      : "text-[var(--ycs-color-muted)] hover:text-[var(--ycs-color-primary)]"
                }`}
              >
                {copy.sections.employerPathTab}
              </button>
            </div>
          </div>

          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {activeSteps.map((item) => (
              <div
                key={item.step}
                className="rounded-[var(--ycs-radius-card)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] p-6"
              >
                <p className="font-mono-tabular text-xs font-semibold text-[var(--ycs-color-accent-ink)]">
                  Step {item.step}
                </p>
                <h3 className="mt-2 text-base font-semibold text-[var(--ycs-color-primary)]">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[var(--ycs-color-muted)]">
                  {item.detail}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-2">
            <div className="flex flex-col justify-between rounded-[var(--ycs-radius-card)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-ivory)] p-7">
              <div>
                <p className="text-xs font-semibold text-[var(--ycs-color-muted)]">
                  For Organizations
                </p>
                <h3 className="mt-2 font-display text-2xl font-semibold text-[var(--ycs-color-primary)]">
                  Submit a verified hiring requirement
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[var(--ycs-color-muted)]">
                  Outline role requirements, headcount, and contractual staffing scope. YCS reviews authorization before opening sourcing or public listings.
                </p>
              </div>
              <div className="mt-6">
                <Link
                  href="/for-employers"
                  className="inline-flex items-center gap-2 rounded-[var(--ycs-radius-control)] bg-[var(--ycs-color-primary)] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[var(--ycs-color-primary-hover)] whitespace-nowrap"
                >
                  <span>Go to Employer Intake</span>
                  <ArrowRightIcon className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>

            <div className="flex flex-col justify-between rounded-[var(--ycs-radius-card)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-ivory)] p-7">
              <div>
                <p className="text-xs font-semibold text-[var(--ycs-color-muted)]">
                  For Candidates &amp; Staff
                </p>
                <h3 className="mt-2 font-display text-2xl font-semibold text-[var(--ycs-color-primary)]">
                  Manage applications &amp; operations in Portal
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[var(--ycs-color-muted)]">
                  Track submitted applications, update your candidate profile, review employer requirements, or process incoming enquiries in one unified workspace.
                </p>
              </div>
              <div className="mt-6">
                <Link
                  href="/portal"
                  className="inline-flex items-center gap-2 rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-primary)] bg-white px-5 py-2.5 text-xs font-semibold text-[var(--ycs-color-primary)] hover:bg-[var(--ycs-color-surface)] whitespace-nowrap"
                >
                  <span>Open YCS Portal</span>
                  <ArrowRightIcon className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5. Training & Future International Governance */}
      <section className="bg-[var(--ycs-color-ivory)] py-16 sm:py-20 border-b border-[var(--ycs-color-border)]">
        <div className="mx-auto max-w-[1200px] px-5 sm:px-8">
          <div className="grid items-stretch gap-8 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <div className="h-full overflow-hidden rounded-[var(--ycs-radius-card)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-primary)]">
                <MediaFrame
                  variant="training"
                  className="aspect-[4/3] h-full w-full object-cover"
                />
              </div>
            </div>

            <div className="flex flex-col justify-between lg:col-span-7">
              <div>
                <p className="text-xs font-semibold tracking-wider text-[var(--ycs-color-accent-ink)] uppercase">
                  {copy.sections.trainingKicker}
                </p>
                <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight text-[var(--ycs-color-primary)]">
                  {copy.sections.trainingTitle}
                </h2>
                <div className="mt-6 grid gap-4 sm:grid-cols-2">
                  {YCS_TRAINING_PROGRAMMES.slice(0, 2).map((prog) => (
                    <div
                      key={prog.id}
                      className="rounded-[var(--ycs-radius-card)] border border-[var(--ycs-color-border)] bg-white p-5"
                    >
                      <p className="text-xs text-[var(--ycs-color-muted)]">
                        <span>{prog.category}</span>
                        <span aria-hidden="true"> · </span>
                        <span>{prog.deliveryMode}</span>
                      </p>
                      <h3 className="mt-1.5 text-sm font-semibold text-[var(--ycs-color-primary)]">
                        {prog.title}
                      </h3>
                      <p className="mt-2 text-xs leading-relaxed text-[var(--ycs-color-muted)]">
                        {prog.duration} · {prog.eligibility}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-[var(--ycs-radius-card)] border border-[var(--ycs-color-border)] bg-white p-5">
                <div className="max-w-lg">
                  <p className="text-xs font-semibold text-[var(--ycs-color-warning)]">
                    {copy.sections.internationalTitle}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-[var(--ycs-color-muted)]">
                    {copy.sections.internationalNotice}
                  </p>
                </div>
                <Link
                  href="/training"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--ycs-color-primary)] hover:underline underline-offset-4 whitespace-nowrap shrink-0"
                >
                  <span>View Training Programmes</span>
                  <ArrowRightIcon className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 6. Candidate & Employer Onboarding FAQ Accordion */}
      <section
        id="onboarding-faq"
        className="border-b border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] py-16 sm:py-20"
      >
        <div className="mx-auto max-w-[1200px] px-5 sm:px-8">
          <div className="grid gap-10 lg:grid-cols-12">
            <div className="lg:col-span-4">
              <p className="text-xs font-semibold tracking-wider text-[var(--ycs-color-accent-ink)] uppercase">
                {copy.sections.faqKicker}
              </p>
              <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight text-[var(--ycs-color-primary)]">
                {copy.sections.faqTitle}
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[var(--ycs-color-muted)]">
                Review practical answers on candidate document readiness, placement fee policies, employer verification timelines, and INR GST staffing scope before submitting your onboarding request.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link
                  href="/portal?role=candidate"
                  className="inline-flex items-center gap-1.5 rounded-[var(--ycs-radius-control)] bg-[var(--ycs-color-primary)] px-4 py-2 text-xs font-semibold text-white hover:bg-[var(--ycs-color-primary-hover)] whitespace-nowrap shrink-0"
                >
                  <span>Candidate Onboarding</span>
                  <ArrowRightIcon className="h-3.5 w-3.5" />
                </Link>
                <Link
                  href="/for-employers"
                  className="inline-flex items-center gap-1.5 rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-primary)] bg-white px-4 py-2 text-xs font-semibold text-[var(--ycs-color-primary)] hover:bg-[var(--ycs-color-ivory)] whitespace-nowrap shrink-0"
                >
                  <span>Employer Onboarding</span>
                </Link>
              </div>
            </div>

            <div className="lg:col-span-8">
              <FaqAccordion />
            </div>
          </div>
        </div>
      </section>

      {/* 7. Direct Enquiry & Regional Office Coverage */}
      <section
        id="contact-enquiry"
        className="bg-white py-16 sm:py-20"
      >
        <div className="mx-auto max-w-[1200px] px-5 sm:px-8">
          <div className="grid gap-12 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <p className="text-xs font-semibold tracking-wider text-[var(--ycs-color-accent-ink)] uppercase">
                {copy.sections.enquiryKicker}
              </p>
              <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight text-[var(--ycs-color-primary)]">
                {copy.sections.enquiryTitle}
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[var(--ycs-color-muted)]">
                {copy.sections.enquiryIntro}
              </p>
            </div>

            <div className="lg:col-span-7">
              <EnquiryForm />
            </div>
          </div>

          <div className="mt-14 border-t border-[var(--ycs-color-border)] pt-12">
            <OfficeCoverageMap />
          </div>
        </div>
      </section>
    </main>
  );
}
