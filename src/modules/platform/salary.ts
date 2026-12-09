import { formatIndianCurrency } from "@/lib/format";
import type { YcsJob } from "./types";

export function formatJobCompensation(job: Pick<
  YcsJob,
  "salaryDisclosed" | "salaryMinInr" | "salaryMaxInr" | "compensationPeriod"
>): string {
  if (!job.salaryDisclosed || job.salaryMinInr === null) {
    return "Compensation discussed during shortlist";
  }

  const minLabel = formatIndianCurrency(job.salaryMinInr).replace(/\.00$/, "");

  if (job.salaryMaxInr !== null && job.salaryMaxInr > job.salaryMinInr) {
    const maxLabel = formatIndianCurrency(job.salaryMaxInr).replace(/\.00$/, "");
    return `${minLabel} – ${maxLabel} · ${job.compensationPeriod}`;
  }

  return `${minLabel} · ${job.compensationPeriod}`;
}
