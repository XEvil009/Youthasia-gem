"use client";

import type {
  InvoiceRecord,
  PayrollRecord,
  StaffingAssignmentRecord,
} from "@/modules/platform/types";
import { CloseIcon, PrinterIcon } from "../icons";
import { formatInr, statusTone } from "./portal-helpers";

type StatementTarget =
  | {
      kind: "payslip";
      payroll: PayrollRecord;
      assignment?: StaffingAssignmentRecord;
    }
  | {
      kind: "invoice";
      invoice: InvoiceRecord;
    };

function sanitizeCsvCell(raw: string | number): string {
  const str = String(raw);
  const formulaSafe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${formulaSafe.replaceAll('"', '""')}"`;
}

function downloadCsvRows(filename: string, rows: Array<Array<string | number>>) {
  const csvContent = rows
    .map((row) => row.map((cell) => sanitizeCsvCell(cell)).join(","))
    .join("\n");
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

export function DocumentStatementModal({
  target,
  onClose,
}: {
  target: StatementTarget | null;
  onClose: () => void;
}) {
  if (!target) return null;

  const handlePrint = () => {
    window.print();
  };

  const handleExportCsv = () => {
    if (target.kind === "payslip") {
      const p = target.payroll;
      downloadCsvRows(`${p.referenceCode.toLowerCase()}-payslip.csv`, [
        ["Document", "INR Workforce Payslip Statement"],
        ["Reference Code", p.referenceCode],
        ["Employee", p.workerName],
        ["Client Organization", p.clientOrganization],
        ["Period", p.periodLabel],
        ["Payable Days", p.payableDays],
        ["Present Days", p.presentDays],
        ["Gross INR", p.grossInr],
        ["Deductions INR", p.deductionsInr],
        ["Net Payable INR", p.netPayableInr],
        ["Status", p.status],
      ]);
      return;
    }

    const inv = target.invoice;
    downloadCsvRows(`${inv.invoiceNumber.replaceAll("/", "-").toLowerCase()}.csv`, [
      ["Document", "Tax Invoice (GST Itemized INR)"],
      ["Invoice Number", inv.invoiceNumber],
      ["Client Organization", inv.clientOrganization],
      ["Service Description", inv.serviceDescription],
      ["Taxable Subtotal INR", inv.subtotalInr],
      ["GST (18%) INR", inv.gstInr],
      ["Total Payable INR", inv.totalInr],
      ["Issued Date", inv.issuedAt],
      ["Due Date", inv.dueDate],
      ["Payment Reference", inv.paymentReference || "Pending"],
      ["Status", inv.status],
    ]);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={
        target.kind === "payslip"
          ? `INR Payslip ${target.payroll.referenceCode}`
          : `GST Tax Invoice ${target.invoice.invoiceNumber}`
      }
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B142B]/55 p-4 print:static print:bg-white print:p-0"
    >
      <div className="w-full max-w-2xl rounded-[var(--ycs-radius-card)] border border-[var(--ycs-color-border)] bg-white p-6 text-xs print:max-w-none print:border-0 print:p-0">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--ycs-color-border)] pb-4">
          <div>
            <p className="text-[11px] font-semibold tracking-wider text-[var(--ycs-color-muted)] uppercase">
              Youthasia Consultancy Services (YCS) · Kolkata, India
            </p>
            <h2 className="mt-1 font-display text-xl font-semibold text-[var(--ycs-color-primary)]">
              {target.kind === "payslip"
                ? `Workforce INR Payslip · ${target.payroll.referenceCode}`
                : `Commercial GST Invoice · ${target.invoice.invoiceNumber}`}
            </h2>
          </div>
          <div className="flex items-center gap-2 print:hidden">
            <button
              type="button"
              onClick={handleExportCsv}
              className="rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-3 py-1.5 font-semibold text-[var(--ycs-color-primary)] hover:border-[var(--ycs-color-primary)] whitespace-nowrap"
            >
              Download CSV
            </button>
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 rounded-[var(--ycs-radius-control)] bg-[var(--ycs-color-primary)] px-3 py-1.5 font-semibold text-white hover:bg-[var(--ycs-color-primary-hover)] whitespace-nowrap"
            >
              <PrinterIcon className="h-3.5 w-3.5" />
              <span>Print / PDF</span>
            </button>
            <button
              type="button"
              aria-label="Close statement"
              onClick={onClose}
              className="rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] p-1.5 text-[var(--ycs-color-muted)] hover:text-[var(--ycs-color-primary)]"
            >
              <CloseIcon className="h-4 w-4" />
            </button>
          </div>
        </div>

        {target.kind === "payslip" ? (
          <div className="mt-5 space-y-5">
            <div className="grid gap-3 rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] p-4 sm:grid-cols-2">
              <div>
                <p className="text-[var(--ycs-color-muted)]">Employee</p>
                <p className="mt-0.5 font-semibold text-[var(--ycs-color-primary)]">
                  {target.payroll.workerName}
                </p>
                {target.assignment && (
                  <p className="mt-0.5 text-[var(--ycs-color-muted)]">
                    {target.assignment.roleTitle} · {target.assignment.worksiteCity}
                  </p>
                )}
              </div>
              <div>
                <p className="text-[var(--ycs-color-muted)]">Client Assignment &amp; Cycle</p>
                <p className="mt-0.5 font-semibold text-[var(--ycs-color-primary)]">
                  {target.payroll.clientOrganization}
                </p>
                <p className="mt-0.5 font-mono-tabular text-[var(--ycs-color-muted)]">
                  Period: {target.payroll.periodLabel} · Verification:{" "}
                  <span className={`font-semibold ${statusTone(target.payroll.status)}`}>
                    {target.payroll.status}
                  </span>
                </p>
              </div>
            </div>

            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] text-[var(--ycs-color-muted)]">
                  <th className="px-4 py-2.5 font-semibold">Payroll Component</th>
                  <th className="px-4 py-2.5 font-semibold">Basis</th>
                  <th className="px-4 py-2.5 text-right font-semibold">Amount (INR)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--ycs-color-border)]">
                <tr>
                  <td className="px-4 py-3 font-medium text-[var(--ycs-color-primary)]">
                    Prorated Earned Earnings
                  </td>
                  <td className="px-4 py-3 font-mono-tabular text-[var(--ycs-color-muted)]">
                    {target.payroll.presentDays} / {target.payroll.payableDays} payable days
                  </td>
                  <td className="px-4 py-3 text-right font-mono-tabular font-semibold text-[var(--ycs-color-primary)]">
                    {formatInr(target.payroll.grossInr)}
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-medium text-[var(--ycs-color-primary)]">
                    Statutory &amp; Approved Deductions
                  </td>
                  <td className="px-4 py-3 text-[var(--ycs-color-muted)]">
                    PF / ESI / approved withholdings
                  </td>
                  <td className="px-4 py-3 text-right font-mono-tabular text-[var(--ycs-color-danger)]">
                    - {formatInr(target.payroll.deductionsInr)}
                  </td>
                </tr>
                <tr className="bg-[var(--ycs-color-surface)]">
                  <td className="px-4 py-3 font-semibold text-[var(--ycs-color-primary)]">
                    Net Payable Take-Home (INR)
                  </td>
                  <td className="px-4 py-3 text-[var(--ycs-color-muted)]">
                    {target.payroll.attendanceSourceNote ?? "Verified staffing cycle"}
                  </td>
                  <td className="px-4 py-3 text-right font-mono-tabular text-sm font-semibold text-[var(--ycs-color-primary)]">
                    {formatInr(target.payroll.netPayableInr)}
                  </td>
                </tr>
              </tbody>
            </table>

            {target.assignment && (
              <p className="text-[11px] leading-relaxed text-[var(--ycs-color-muted)]">
                Contractual Responsibility Scope: {target.assignment.employerOfRecordNote}
              </p>
            )}
          </div>
        ) : (
          <div className="mt-5 space-y-5">
            <div className="grid gap-3 rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] p-4 sm:grid-cols-2">
              <div>
                <p className="text-[var(--ycs-color-muted)]">Billed Organization</p>
                <p className="mt-0.5 font-semibold text-[var(--ycs-color-primary)]">
                  {target.invoice.clientOrganization}
                </p>
                <p className="mt-0.5 text-[var(--ycs-color-muted)]">
                  {target.invoice.serviceDescription}
                </p>
              </div>
              <div>
                <p className="text-[var(--ycs-color-muted)]">Dates &amp; Reconciliation</p>
                <p className="mt-0.5 font-mono-tabular text-[var(--ycs-color-primary)]">
                  Issued: {target.invoice.issuedAt} · Due: {target.invoice.dueDate}
                </p>
                <p className="mt-0.5 text-[var(--ycs-color-muted)]">
                  Status:{" "}
                  <span className={`font-semibold ${statusTone(target.invoice.status)}`}>
                    {target.invoice.status}
                  </span>
                  {target.invoice.paymentReference
                    ? ` · Ref: ${target.invoice.paymentReference}`
                    : ""}
                </p>
              </div>
            </div>

            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] text-[var(--ycs-color-muted)]">
                  <th className="px-4 py-2.5 font-semibold">Line Description</th>
                  <th className="px-4 py-2.5 font-semibold">Tax Treatment</th>
                  <th className="px-4 py-2.5 text-right font-semibold">Amount (INR)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--ycs-color-border)]">
                <tr>
                  <td className="px-4 py-3 font-medium text-[var(--ycs-color-primary)]">
                    {target.invoice.serviceDescription}
                  </td>
                  <td className="px-4 py-3 text-[var(--ycs-color-muted)]">
                    Taxable service value
                  </td>
                  <td className="px-4 py-3 text-right font-mono-tabular font-semibold text-[var(--ycs-color-primary)]">
                    {formatInr(target.invoice.subtotalInr)}
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-medium text-[var(--ycs-color-primary)]">
                    Goods &amp; Services Tax (18% GST)
                  </td>
                  <td className="px-4 py-3 text-[var(--ycs-color-muted)]">
                    Calculated per approved Indian billing schedule
                  </td>
                  <td className="px-4 py-3 text-right font-mono-tabular text-[var(--ycs-color-primary)]">
                    {formatInr(target.invoice.gstInr)}
                  </td>
                </tr>
                <tr className="bg-[var(--ycs-color-surface)]">
                  <td className="px-4 py-3 font-semibold text-[var(--ycs-color-primary)]">
                    Total Invoice Payable (INR)
                  </td>
                  <td className="px-4 py-3 text-[var(--ycs-color-muted)]">
                    Single INR settlement currency
                  </td>
                  <td className="px-4 py-3 text-right font-mono-tabular text-sm font-semibold text-[var(--ycs-color-primary)]">
                    {formatInr(target.invoice.totalInr)}
                  </td>
                </tr>
              </tbody>
            </table>

            <p className="text-[11px] leading-relaxed text-[var(--ycs-color-muted)]">
              Settlement &amp; statutory tax filing remain subject to confirmed payment clearance and official accounting review.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
