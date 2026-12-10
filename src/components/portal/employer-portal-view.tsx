"use client";

import Link from "next/link";
import { useState } from "react";
import type { InvoiceRecord } from "@/modules/platform/types";
import { useAuth } from "../auth-provider";
import { useWorkspaceStore } from "../workspace-store-provider";
import { DocumentStatementModal } from "./document-statement-modal";
import { formatInr, statusTone } from "./portal-helpers";
import { SupportHelpdeskPanel } from "./support-helpdesk-panel";

export function EmployerPortalView() {
  const { user } = useAuth();
  const {
    requirements,
    jobs,
    applications,
    interviews,
    invoices,
    assignments,
    attendanceRecords,
    leaveRequests,
  } = useWorkspaceStore();

  const [selectedInvoice, setSelectedInvoice] = useState<InvoiceRecord | null>(null);

  const publishedVacancies = jobs.filter((j) => j.status === "Published");
  const shortlistedApps = applications.filter(
    (a) => a.stage === "Shortlisted" || a.stage === "Interview Scheduled",
  );

  return (
    <div className="space-y-8">
      {/* Hiring Mandates */}
      <section className="rounded-[var(--ycs-radius-card)] border border-[var(--ycs-color-border)] bg-white">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--ycs-color-border)] px-6 py-4">
          <div>
            <h2 className="text-base font-semibold text-[var(--ycs-color-primary)]">
              Submitted Hiring Requirements
            </h2>
            <p className="text-xs text-[var(--ycs-color-muted)]">
              Mandates move from Pending Review to Verified and Approved before public listing.
            </p>
          </div>
          <Link
            href="/for-employers"
            className="rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-3.5 py-2 text-xs font-semibold text-[var(--ycs-color-primary)] whitespace-nowrap"
          >
            Submit Requirement
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] text-[var(--ycs-color-muted)]">
                <th className="px-6 py-3 font-semibold">Reference</th>
                <th className="px-4 py-3 font-semibold">Organization</th>
                <th className="px-4 py-3 font-semibold">Role</th>
                <th className="px-4 py-3 font-semibold">Service Model</th>
                <th className="px-4 py-3 text-right font-semibold">Headcount</th>
                <th className="px-6 py-3 font-semibold">Verification Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--ycs-color-border)]">
              {requirements.map((req) => (
                <tr key={req.id} className="hover:bg-[var(--ycs-color-surface)]/70">
                  <td className="px-6 py-3 font-mono-tabular font-medium text-[var(--ycs-color-primary)]">
                    {req.referenceCode}
                  </td>
                  <td className="px-4 py-3 font-medium text-[var(--ycs-color-primary)]">
                    {req.organizationName}
                  </td>
                  <td className="px-4 py-3 text-[var(--ycs-color-text)]">
                    {req.roleTitle}
                  </td>
                  <td className="px-4 py-3 text-[var(--ycs-color-muted)]">
                    {req.serviceModel}
                  </td>
                  <td className="px-4 py-3 text-right font-mono-tabular text-[var(--ycs-color-primary)]">
                    {req.headcount}
                  </td>
                  <td className={`px-6 py-3 font-semibold ${statusTone(req.status)}`}>
                    {req.status}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Shortlisted Candidates & Scheduled Interviews */}
      <div className="grid gap-6 lg:grid-cols-12">
        <section className="rounded-[var(--ycs-radius-card)] border border-[var(--ycs-color-border)] bg-white lg:col-span-6">
          <div className="border-b border-[var(--ycs-color-border)] px-6 py-4">
            <h2 className="text-base font-semibold text-[var(--ycs-color-primary)]">
              Shortlisted Candidates ({shortlistedApps.length})
            </h2>
            <p className="text-xs text-[var(--ycs-color-muted)]">
              Vetted applicants shared for client interview feedback across {publishedVacancies.length} live vacancies.
            </p>
          </div>
          {shortlistedApps.length === 0 ? (
            <p className="p-6 text-xs text-[var(--ycs-color-muted)]">
              No candidates shortlisted yet. YCS recruiters update candidate stages after verification.
            </p>
          ) : (
            <div className="divide-y divide-[var(--ycs-color-border)]">
              {shortlistedApps.map((app) => (
                <div key={app.id} className="px-6 py-4 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[var(--ycs-color-primary)]">
                      {app.candidateName} ({app.experienceYears})
                    </span>
                    <span className={`font-semibold ${statusTone(app.stage)}`}>
                      {app.stage}
                    </span>
                  </div>
                  <p className="mt-1 text-[var(--ycs-color-muted)]">
                    {app.jobTitle} · Notice: {app.noticePeriod} · {app.currentLocation}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-[var(--ycs-radius-card)] border border-[var(--ycs-color-border)] bg-white lg:col-span-6">
          <div className="border-b border-[var(--ycs-color-border)] px-6 py-4">
            <h2 className="text-base font-semibold text-[var(--ycs-color-primary)]">
              Client Interview Schedule ({interviews.length})
            </h2>
            <p className="text-xs text-[var(--ycs-color-muted)]">
              Coordinated video, phone, and worksite interviews.
            </p>
          </div>
          <div className="divide-y divide-[var(--ycs-color-border)]">
            {interviews.map((item) => (
              <div key={item.id} className="px-6 py-4 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono-tabular font-semibold text-[var(--ycs-color-primary)]">
                    {item.referenceCode} · {item.scheduledAt.replace("T", " ")}
                  </span>
                  <span className={`font-semibold ${statusTone(item.status)}`}>
                    {item.status}
                  </span>
                </div>
                <p className="mt-1 font-medium text-[var(--ycs-color-primary)]">
                  {item.candidateName} — {item.jobTitle}
                </p>
                <p className="mt-0.5 text-[var(--ycs-color-muted)]">
                  {item.mode} · Panel: {item.interviewer}
                </p>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Active Deployments & Invoices */}
      <div className="grid gap-6 lg:grid-cols-12">
        <section className="rounded-[var(--ycs-radius-card)] border border-[var(--ycs-color-border)] bg-white lg:col-span-6">
          <div className="border-b border-[var(--ycs-color-border)] px-6 py-4">
            <h2 className="text-base font-semibold text-[var(--ycs-color-primary)]">
              Active Staffing Assignments ({assignments.length})
            </h2>
            <p className="text-xs text-[var(--ycs-color-muted)]">
              Includes explicit contractual employer-of-record responsibility notes.
            </p>
          </div>
          <div className="divide-y divide-[var(--ycs-color-border)]">
            {assignments.map((asg) => (
              <div key={asg.id} className="px-6 py-4 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-[var(--ycs-color-primary)]">
                    {asg.workerName} · {asg.roleTitle}
                  </span>
                  <span className={`font-semibold ${statusTone(asg.status)}`}>
                    {asg.status}
                  </span>
                </div>
                <p className="mt-1 text-[var(--ycs-color-muted)]">
                  {asg.clientOrganization} · {asg.worksiteCity}
                </p>
                <p className="mt-1 text-[var(--ycs-color-text)]">
                  {asg.employerOfRecordNote}
                </p>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-[var(--ycs-radius-card)] border border-[var(--ycs-color-border)] bg-white lg:col-span-6">
          <div className="border-b border-[var(--ycs-color-border)] px-6 py-4">
            <h2 className="text-base font-semibold text-[var(--ycs-color-primary)]">
              Client Billing &amp; GST Invoices ({invoices.length})
            </h2>
            <p className="text-xs text-[var(--ycs-color-muted)]">
              All amounts in INR with 18% GST itemized.
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] text-[var(--ycs-color-muted)]">
                  <th className="px-6 py-2.5 font-semibold">Invoice #</th>
                  <th className="px-4 py-2.5 font-semibold">Organization</th>
                  <th className="px-4 py-2.5 text-right font-semibold">Total (incl. GST)</th>
                  <th className="px-4 py-2.5 font-semibold">Status</th>
                  <th className="px-6 py-2.5 text-right font-semibold">Statement</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--ycs-color-border)]">
                {invoices.map((inv) => (
                  <tr key={inv.id}>
                    <td className="px-6 py-3 font-mono-tabular font-semibold text-[var(--ycs-color-primary)]">
                      {inv.invoiceNumber}
                    </td>
                    <td className="px-4 py-3 text-[var(--ycs-color-muted)]">
                      {inv.clientOrganization}
                    </td>
                    <td className="px-4 py-3 text-right font-mono-tabular font-semibold text-[var(--ycs-color-primary)]">
                      {formatInr(inv.totalInr)}
                    </td>
                    <td className={`px-4 py-3 font-semibold ${statusTone(inv.status)}`}>
                      {inv.status}
                    </td>
                    <td className="px-6 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => setSelectedInvoice(inv)}
                        className="font-semibold text-[var(--ycs-color-info)] hover:underline underline-offset-4 whitespace-nowrap"
                      >
                        View GST Bill
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      {/* Team Attendance & Approved Leave Register */}
      <section className="rounded-[var(--ycs-radius-card)] border border-[var(--ycs-color-border)] bg-white">
        <div className="border-b border-[var(--ycs-color-border)] px-6 py-4">
          <h2 className="text-base font-semibold text-[var(--ycs-color-primary)]">
            Team Attendance &amp; Approved Leave ({attendanceRecords.length} entries ·{" "}
            {leaveRequests.length} leave records)
          </h2>
          <p className="text-xs text-[var(--ycs-color-muted)]">
            Organization-scoped attendance verification and scheduled leave visible after employer account activation.
          </p>
        </div>
        {attendanceRecords.length === 0 && leaveRequests.length === 0 ? (
          <p className="p-6 text-xs text-[var(--ycs-color-muted)]">
            No staffing attendance entries recorded for your organization yet.
          </p>
        ) : (
          <div className="grid gap-6 p-6 lg:grid-cols-2">
            <div>
              <h3 className="text-xs font-semibold tracking-wider text-[var(--ycs-color-muted)] uppercase">
                Verified Shift Log
              </h3>
              <ul className="mt-3 divide-y divide-[var(--ycs-color-border)] text-xs">
                {attendanceRecords.slice(0, 6).map((rec) => (
                  <li key={rec.id} className="flex items-center justify-between gap-3 py-2.5">
                    <div>
                      <span className="font-medium text-[var(--ycs-color-primary)]">
                        {rec.workerName}
                      </span>
                      <span className="block text-[var(--ycs-color-muted)]">
                        {rec.workDate} · {rec.referenceCode}
                      </span>
                    </div>
                    <span className={`font-semibold ${statusTone(rec.status)}`}>
                      {rec.status}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="text-xs font-semibold tracking-wider text-[var(--ycs-color-muted)] uppercase">
                Scheduled Leave
              </h3>
              <ul className="mt-3 divide-y divide-[var(--ycs-color-border)] text-xs">
                {leaveRequests.slice(0, 6).map((lev) => (
                  <li key={lev.id} className="flex items-center justify-between gap-3 py-2.5">
                    <div>
                      <span className="font-medium text-[var(--ycs-color-primary)]">
                        {lev.workerName} · {lev.leaveType}
                      </span>
                      <span className="block font-mono-tabular text-[var(--ycs-color-muted)]">
                        {lev.startDate} → {lev.endDate} ({lev.daysRequested}d)
                      </span>
                    </div>
                    <span className={`font-semibold ${statusTone(lev.status)}`}>
                      {lev.status}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </section>

      <SupportHelpdeskPanel
        requesterRole="Employer"
        defaultName={user?.fullName ?? ""}
        defaultEmail={user?.email ?? ""}
      />

      <DocumentStatementModal
        target={selectedInvoice ? { kind: "invoice", invoice: selectedInvoice } : null}
        onClose={() => setSelectedInvoice(null)}
      />
    </div>
  );
}
