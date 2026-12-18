"use client";

import Link from "next/link";
import { useState } from "react";
import type { InvoiceRecord, PaymentOrderRecord } from "@/modules/platform/types";
import { useAuth } from "../auth-provider";
import { useWorkspaceStore } from "../workspace-store-provider";
import { DocumentStatementModal } from "./document-statement-modal";
import { formatInr, statusTone } from "./portal-helpers";
import { PrivateDocumentsPanel } from "./private-documents-panel";
import { SupportHelpdeskPanel } from "./support-helpdesk-panel";

export function EmployerPortalView() {
  const { user } = useAuth();
  const {
    requirements,
    jobs,
    applications,
    interviews,
    invoices,
    paymentOrders,
    assignments,
    attendanceRecords,
    leaveRequests,
    initiateInvoicePayment,
    refreshInvoicesAndPayments,
  } = useWorkspaceStore();

  const [selectedInvoice, setSelectedInvoice] = useState<InvoiceRecord | null>(null);
  const [checkoutInvoice, setCheckoutInvoice] = useState<InvoiceRecord | null>(null);
  const [activeOrder, setActiveOrder] = useState<{
    paymentOrder: PaymentOrderRecord;
    checkoutKeyId: string | null;
  } | null>(null);
  const [checkoutBusy, setCheckoutBusy] = useState(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);

  const publishedVacancies = jobs.filter((j) => j.status === "Published");
  const shortlistedApps = applications.filter(
    (a) => a.stage === "Shortlisted" || a.stage === "Interview Scheduled",
  );

  const handleStartCheckout = async (invoice: InvoiceRecord) => {
    setCheckoutError(null);
    setCheckoutBusy(true);
    const res = await initiateInvoicePayment(invoice.id);
    setCheckoutBusy(false);
    if (!res.ok) {
      setCheckoutError(res.error);
      return;
    }
    setActiveOrder({
      paymentOrder: res.paymentOrder,
      checkoutKeyId: res.checkoutKeyId,
    });
  };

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
        <section className="rounded-[var(--ycs-radius-card)] border border-[var(--ycs-color-border)] bg-white lg:col-span-5">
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

        <section className="rounded-[var(--ycs-radius-card)] border border-[var(--ycs-color-border)] bg-white lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--ycs-color-border)] px-6 py-4">
            <div>
              <h2 className="text-base font-semibold text-[var(--ycs-color-primary)]">
                Client Billing &amp; GST Invoices ({invoices.length})
              </h2>
              <p className="text-xs text-[var(--ycs-color-muted)]">
                All amounts in INR with 18% GST itemized. Online settlement transitions upon signed webhook verification.
              </p>
            </div>
            <button
              type="button"
              onClick={() => void refreshInvoicesAndPayments()}
              className="rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--ycs-color-primary)] whitespace-nowrap"
            >
              Refresh Status
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] text-[var(--ycs-color-muted)]">
                  <th className="px-6 py-2.5 font-semibold">Invoice #</th>
                  <th className="px-4 py-2.5 font-semibold">Organization</th>
                  <th className="px-4 py-2.5 text-right font-semibold">Total (incl. GST)</th>
                  <th className="px-4 py-2.5 font-semibold">Status</th>
                  <th className="px-6 py-2.5 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--ycs-color-border)]">
                {invoices.map((inv) => {
                  const payable = inv.status === "Issued" || inv.status === "Overdue";
                  return (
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
                        <div className="inline-flex items-center justify-end gap-3">
                          {payable && (
                            <button
                              type="button"
                              onClick={() => {
                                setCheckoutError(null);
                                setActiveOrder(null);
                                setCheckoutInvoice(inv);
                              }}
                              className="rounded-[var(--ycs-radius-control)] bg-[var(--ycs-color-primary)] px-2.5 py-1 font-semibold text-white hover:bg-[var(--ycs-color-primary-hover)] whitespace-nowrap"
                            >
                              Pay Now (INR)
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setSelectedInvoice(inv)}
                            className="font-semibold text-[var(--ycs-color-info)] hover:underline underline-offset-4 whitespace-nowrap"
                          >
                            View GST Bill
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {paymentOrders.length > 0 && (
            <div className="border-t border-[var(--ycs-color-border)] px-6 py-3 text-xs text-[var(--ycs-color-muted)]">
              <span className="font-semibold text-[var(--ycs-color-primary)]">
                Recent Razorpay Orders:
              </span>{" "}
              {paymentOrders
                .slice(0, 3)
                .map(
                  (ord) =>
                    `${ord.invoiceNumber} · ${ord.razorpayOrderId} (${ord.status.toUpperCase()})`,
                )
                .join(" · ")}
            </div>
          )}
        </section>
      </div>

      {/* Private Compliance Contracts & Shortlisted Candidate CVs */}
      <PrivateDocumentsPanel
        defaultCategory="compliance_contract"
        heading="Compliance Agreements &amp; Shortlisted CVs"
        description="Private master service agreements for your organization and time-limited signed CV links for shortlisted applicants."
        allowUpload={user?.accountStatus === "active"}
        defaultRelatedRef={requirements[0]?.referenceCode ?? ""}
      />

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

      {checkoutInvoice && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="razorpay-checkout-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
        >
          <div className="w-full max-w-lg rounded-[var(--ycs-radius-card)] border border-[var(--ycs-color-border)] bg-white p-6">
            <div className="flex items-start justify-between gap-4 border-b border-[var(--ycs-color-border)] pb-4">
              <div>
                <h3
                  id="razorpay-checkout-title"
                  className="text-base font-semibold text-[var(--ycs-color-primary)]"
                >
                  Razorpay INR GST Invoice Checkout
                </h3>
                <p className="mt-0.5 font-mono-tabular text-xs text-[var(--ycs-color-muted)]">
                  {checkoutInvoice.invoiceNumber} · {checkoutInvoice.clientOrganization}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCheckoutInvoice(null)}
                className="text-xs font-semibold text-[var(--ycs-color-muted)] hover:text-[var(--ycs-color-primary)]"
              >
                Close
              </button>
            </div>

            <dl className="mt-4 space-y-2 border-b border-[var(--ycs-color-border)] pb-4 text-xs">
              <div className="flex justify-between">
                <dt className="text-[var(--ycs-color-muted)]">Taxable Service Subtotal</dt>
                <dd className="font-mono-tabular font-semibold text-[var(--ycs-color-primary)]">
                  {formatInr(checkoutInvoice.subtotalInr)}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[var(--ycs-color-muted)]">
                  {checkoutInvoice.taxRegime === "INTER_STATE"
                    ? `IGST (${checkoutInvoice.gstRatePct ?? 18}%)`
                    : `CGST ${(checkoutInvoice.gstRatePct ?? 18) / 2}% + SGST ${(checkoutInvoice.gstRatePct ?? 18) / 2}%`}{" "}
                  · SAC {checkoutInvoice.sacCode ?? "998519"} (
                  {checkoutInvoice.placeOfSupplyState ?? "West Bengal"})
                </dt>
                <dd className="font-mono-tabular font-semibold text-[var(--ycs-color-primary)]">
                  {formatInr(checkoutInvoice.gstInr)}
                </dd>
              </div>
              <div className="flex justify-between pt-1 text-sm font-bold text-[var(--ycs-color-primary)]">
                <dt>Authoritative Payable Total</dt>
                <dd className="font-mono-tabular">{formatInr(checkoutInvoice.totalInr)}</dd>
              </div>
            </dl>

            {checkoutError && (
              <div
                role="alert"
                className="mt-4 rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-danger)]/30 bg-red-50 px-3 py-2 text-xs font-medium text-[var(--ycs-color-danger)]"
              >
                {checkoutError}
              </div>
            )}

            {activeOrder ? (
              <div className="mt-4 space-y-3 rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] p-4 text-xs">
                <p className="font-semibold text-[var(--ycs-color-primary)]">
                  Payment Attempt Pending Webhook Confirmation
                </p>
                <p className="font-mono-tabular text-[var(--ycs-color-primary)]">
                  Order ID: {activeOrder.paymentOrder.razorpayOrderId} · Amount:{" "}
                  {formatInr(activeOrder.paymentOrder.amountPaise / 100)} (
                  {activeOrder.paymentOrder.mode})
                </p>
                <p className="text-[var(--ycs-color-muted)]">
                  Invoice settlement transitions to Paid strictly after signed Razorpay webhook verification (HMAC-SHA256).
                </p>
                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => void refreshInvoicesAndPayments()}
                    className="rounded-[var(--ycs-radius-control)] bg-[var(--ycs-color-primary)] px-3.5 py-2 font-semibold text-white whitespace-nowrap"
                  >
                    Check Webhook Confirmation
                  </button>
                  <button
                    type="button"
                    onClick={() => setCheckoutInvoice(null)}
                    className="rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-white px-3.5 py-2 font-semibold text-[var(--ycs-color-primary)] whitespace-nowrap"
                  >
                    Done
                  </button>
                </div>
              </div>
            ) : (
              <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-[var(--ycs-color-muted)]">
                  Amount is calculated on the server directly from your GST invoice.
                </p>
                <button
                  type="button"
                  disabled={checkoutBusy}
                  onClick={() => void handleStartCheckout(checkoutInvoice)}
                  className="rounded-[var(--ycs-radius-control)] bg-[var(--ycs-color-primary)] px-4 py-2 text-xs font-semibold text-white hover:bg-[var(--ycs-color-primary-hover)] disabled:opacity-60 whitespace-nowrap"
                >
                  {checkoutBusy ? "Creating Order..." : "Create Razorpay INR Order"}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

