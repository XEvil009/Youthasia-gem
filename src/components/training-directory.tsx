"use client";

import { useState } from "react";
import { YCS_TRAINING_PROGRAMMES } from "@/modules/platform/data";
import { EnquiryForm } from "./enquiry-form";
import { MediaFrame } from "./media-frame";

type ModeFilter = "All" | "Classroom · Kolkata" | "Live Online" | "Blended";

const MODES: readonly ModeFilter[] = [
  "All",
  "Classroom · Kolkata",
  "Live Online",
  "Blended",
];

export function TrainingDirectory() {
  const [mode, setMode] = useState<ModeFilter>("All");

  const visible =
    mode === "All"
      ? YCS_TRAINING_PROGRAMMES
      : YCS_TRAINING_PROGRAMMES.filter((item) => item.deliveryMode === mode);

  return (
    <div className="mx-auto max-w-[1200px] px-5 py-12 sm:px-8">
      <div className="grid items-stretch gap-8 lg:grid-cols-12">
        <div className="flex flex-col justify-between lg:col-span-7">
          <div>
            <p className="text-xs font-semibold tracking-wider text-[var(--ycs-color-accent-ink)] uppercase">
              Training &amp; Skill Development
            </p>
            <h1 className="mt-2 font-display text-4xl font-semibold tracking-tight text-[var(--ycs-color-primary)] sm:text-5xl">
              Workforce Readiness Programmes
            </h1>
            <p className="mt-4 text-base leading-relaxed text-[var(--ycs-color-muted)]">
              Structured training cohorts designed around practical workplace operations in accounts, software engineering, industrial QA, and business coordination.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Filter training delivery mode"
            className="mt-6 inline-flex w-fit flex-wrap gap-1 rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-white p-1"
          >
            {MODES.map((m) => (
              <button
                key={m}
                type="button"
                role="tab"
                aria-selected={mode === m}
                onClick={() => setMode(m)}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  mode === m
                    ? "bg-[var(--ycs-color-primary)] text-white"
                    : "text-[var(--ycs-color-muted)] hover:text-[var(--ycs-color-primary)]"
                }`}
              >
                {m}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-hidden rounded-[var(--ycs-radius-card)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-primary)] lg:col-span-5">
          <MediaFrame
            variant="training"
            className="aspect-[4/3] h-full w-full object-cover"
          />
        </div>
      </div>

      <div className="mt-10 grid gap-5 md:grid-cols-2">
        {visible.map((prog) => (
          <article
            key={prog.id}
            className="flex flex-col justify-between rounded-[var(--ycs-radius-card)] border border-[var(--ycs-color-border)] bg-white p-6"
          >
            <div>
              <p className="text-xs text-[var(--ycs-color-muted)]">
                <span>{prog.category}</span>
                <span aria-hidden="true"> · </span>
                <span>{prog.deliveryMode}</span>
                <span aria-hidden="true"> · </span>
                <span>{prog.duration}</span>
              </p>
              <h2 className="mt-2 font-display text-2xl font-semibold text-[var(--ycs-color-primary)]">
                {prog.title}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[var(--ycs-color-muted)]">
                {prog.summary}
              </p>

              <ul className="mt-4 list-disc space-y-1 pl-5 text-xs text-[var(--ycs-color-muted)]">
                {prog.objectives.map((obj) => (
                  <li key={obj}>{obj}</li>
                ))}
              </ul>
            </div>

            <div className="mt-5 border-t border-[var(--ycs-color-border)] pt-4 text-xs">
              <p className="text-[var(--ycs-color-muted)]">
                Eligibility: <span className="font-medium text-[var(--ycs-color-primary)]">{prog.eligibility}</span>
              </p>
              <p className="mt-1 font-medium text-[var(--ycs-color-accent-ink)]">
                {prog.scheduleStatus}
              </p>
            </div>
          </article>
        ))}
      </div>

      <div className="mt-14 grid gap-8 border-t border-[var(--ycs-color-border)] pt-12 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <h2 className="font-display text-3xl font-semibold text-[var(--ycs-color-primary)]">
            Request Cohort Syllabus or Seat Availability
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-[var(--ycs-color-muted)]">
            Submit a training enquiry to confirm upcoming cohort dates, fee terms, and eligibility prerequisites prior to enrolment.
          </p>
        </div>
        <div className="lg:col-span-7">
          <EnquiryForm defaultCategory="Training Programme" />
        </div>
      </div>
    </div>
  );
}
