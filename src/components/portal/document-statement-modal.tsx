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
      const sb = p.statutoryBreakdown;
      downloadCsvRows(`${p.referenceCode.toLowerCase()}-payslip.csv`, [
        ["Document", "INR Workforce Payslip Statement"],
        ["Reference Code", p.referenceCode],
        ["Employee", p.workerName],
        ["Client Organization", p.clientOrganization],
        ["Period", p.periodLabel],
        ["Payable Days", p.payableDays],
        ["Present Days", p.presentDays],
        ...(sb
          ? ([
              ["Basic Wage (50%) INR", sb.basicWageInr],
              ["HRA & Allowances INR", sb.hraAndAllowancesInr],
              ["Gross Earned INR", p.grossInr],
              ["EPF Wage Base INR", sb.epfWageBaseInr],
              ["Employee EPF (12%) INR", sb.employeeEpfInr],
              [
                sb.esicApplicable
                  ? "Employee ESIC (0.75%) INR"
                  : "Employee ESIC (Exempt > 21,000)",
                sb.employeeEsicInr,
              ],
              [`Professional Tax (${sb.ptState}) INR`, sb.professionalTaxInr],
              ["TDS INR", sb.tdsInr],
              ["Other Deductions INR", sb.otherDeductionsInr],
              ["Total Deductions INR", p.deductionsInr],
              ["Net Payable INR", p.netPayableInr],
              ["Employer EPF + EPS (12%) INR", sb.employerEpfInr + sb.employerEpsInr],
              ["Employer ESIC (3.25%) INR", sb.employerEsicInr],
              ["Employer Monthly CTC INR", sb.employerCtcInr],
            ] satisfies Array<[string, string | number]>)
          : ([
              ["Gross INR", p.grossInr],
              ["Deductions INR", p.deductionsInr],
              ["Net Payable INR", p.netPayableInr],
            ] satisfies Array<[string, string | number]>)),
        ["Status", p.status],
      ]);
      return;
    }

    const inv = target.invoice;
    const ratePct = inv.gstRatePct ?? 18;
    const isInterState = inv.taxRegime === "INTER_STATE";
    const cgstInr =
      inv.cgstInr ?? (isInterState ? 0 : Math.round((inv.gstInr / 2) * 100) / 100);
    const sgstInr =
      inv.sgstInr ?? (isInterState ? 0 : Math.round((inv.gstInr - cgstInr) * 100) / 100);
    const igstInr = inv.igstInr ?? (isInterState ? inv.gstInr : 0);

    downloadCsvRows(`${inv.invoiceNumber.replaceAll("/", "-").toLowerCase()}.csv`, [
      ["Document", "Tax Invoice (Indian GST Itemized INR)"],
      ["Invoice Number", inv.invoiceNumber],
      ["SAC Code", inv.sacCode ?? "998519"],
      ["Seller State", inv.sellerState ?? "West Bengal"],
      ["Place of Supply", inv.placeOfSupplyState ?? "West Bengal"],
      ["Tax Regime", isInterState ? "Inter-State (IGST)" : "Intra-State (CGST + SGST)"],
      ...(inv.buyerGstin ? [["Buyer GSTIN", inv.buyerGstin]] : []),
      ["Client Organization", inv.clientOrganization],
      ["Service Description", inv.serviceDescription],
      ["Taxable Subtotal INR", inv.subtotalInr],
      ...(isInterState
        ? ([
            [`IGST (${ratePct}%) INR`, igstInr],
          ] satisfies Array<[string, string | number]>)
        : ([
            [`CGST (${ratePct / 2}%) INR`, cgstInr],
            [`SGST (${ratePct / 2}%) INR`, sgstInr],
          ] satisfies Array<[string, string | number]>)),
      ["Total GST INR", inv.gstInr],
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
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-[var(--ycs-radius-card)] border border-[var(--ycs-color-border)] bg-white p-6 text-xs print:max-h-none print:max-w-none print:overflow-visible print:border-0 print:p-0">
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
          (() => {
            const sb = target.payroll.statutoryBreakdown;
            return (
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
                    {sb ? (
                      <>
                        <tr>
                          <td className="px-4 py-2.5 font-medium text-[var(--ycs-color-primary)]">
                            Basic Wage (50% of Gross)
                          </td>
                          <td className="px-4 py-2.5 font-mono-tabular text-[var(--ycs-color-muted)]">
                            {target.payroll.presentDays} / {target.payroll.payableDays} payable days
                          </td>
                          <td className="px-4 py-2.5 text-right font-mono-tabular text-[var(--ycs-color-primary)]">
                            {formatInr(sb.basicWageInr)}
                          </td>
                        </tr>
                        <tr>
                          <td className="px-4 py-2.5 font-medium text-[var(--ycs-color-primary)]">
                            HRA &amp; Allowances
                          </td>
                          <td className="px-4 py-2.5 text-[var(--ycs-color-muted)]">
                            Balance earned component
                          </td>
                          <td className="px-4 py-2.5 text-right font-mono-tabular text-[var(--ycs-color-primary)]">
                            {formatInr(sb.hraAndAllowancesInr)}
                          </td>
                        </tr>
                        <tr className="bg-[var(--ycs-color-surface)]/50">
                          <td className="px-4 py-2.5 font-semibold text-[var(--ycs-color-primary)]">
                            Prorated Gross Earnings
                          </td>
                          <td className="px-4 py-2.5 text-[var(--ycs-color-muted)]">
                            Total earned before withholdings
                          </td>
                          <td className="px-4 py-2.5 text-right font-mono-tabular font-semibold text-[var(--ycs-color-primary)]">
                            {formatInr(target.payroll.grossInr)}
                          </td>
                        </tr>
                        <tr>
                          <td className="px-4 py-2.5 font-medium text-[var(--ycs-color-primary)]">
                            Employee EPF Contribution (12%)
                          </td>
                          <td className="px-4 py-2.5 font-mono-tabular text-[var(--ycs-color-muted)]">
                            PF wage base {formatInr(sb.epfWageBaseInr)}
                          </td>
                          <td className="px-4 py-2.5 text-right font-mono-tabular text-[var(--ycs-color-danger)]">
                            - {formatInr(sb.employeeEpfInr)}
                          </td>
                        </tr>
                        <tr>
                          <td className="px-4 py-2.5 font-medium text-[var(--ycs-color-primary)]">
                            Employee ESIC Contribution (0.75%)
                          </td>
                          <td className="px-4 py-2.5 text-[var(--ycs-color-muted)]">
                            {sb.esicApplicable
                              ? "Eligible (monthly gross ≤ ₹21,000)"
                              : "Exempt (monthly gross > ₹21,000)"}
                          </td>
                          <td className="px-4 py-2.5 text-right font-mono-tabular text-[var(--ycs-color-danger)]">
                            - {formatInr(sb.employeeEsicInr)}
                          </td>
                        </tr>
                        <tr>
                          <td className="px-4 py-2.5 font-medium text-[var(--ycs-color-primary)]">
                            Professional Tax ({sb.ptState})
                          </td>
                          <td className="px-4 py-2.5 text-[var(--ycs-color-muted)]">
                            State monthly slab deduction
                          </td>
                          <td className="px-4 py-2.5 text-right font-mono-tabular text-[var(--ycs-color-danger)]">
                            - {formatInr(sb.professionalTaxInr)}
                          </td>
                        </tr>
                        {(sb.tdsInr > 0 || sb.otherDeductionsInr > 0) && (
                          <tr>
                            <td className="px-4 py-2.5 font-medium text-[var(--ycs-color-primary)]">
                              TDS &amp; Approved Withholdings
                            </td>
                            <td className="px-4 py-2.5 font-mono-tabular text-[var(--ycs-color-muted)]">
                              TDS {formatInr(sb.tdsInr)} · Other {formatInr(sb.otherDeductionsInr)}
                            </td>
                            <td className="px-4 py-2.5 text-right font-mono-tabular text-[var(--ycs-color-danger)]">
                              - {formatInr(sb.tdsInr + sb.otherDeductionsInr)}
                            </td>
                          </tr>
                        )}
                      </>
                    ) : (
                      <>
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
                            PF / ESI / PT / approved withholdings
                          </td>
                          <td className="px-4 py-3 text-right font-mono-tabular text-[var(--ycs-color-danger)]">
                            - {formatInr(target.payroll.deductionsInr)}
                          </td>
                        </tr>
                      </>
                    )}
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

                {sb && (
                  <div className="rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] p-3 font-mono-tabular text-[11px] text-[var(--ycs-color-muted)]">
                    Employer Statutory Contributions: EPF {formatInr(sb.employerEpfInr)} + EPS{" "}
                    {formatInr(sb.employerEpsInr)} + ESIC {formatInr(sb.employerEsicInr)} ={" "}
                    <span className="font-semibold text-[var(--ycs-color-primary)]">
                      {formatInr(sb.employerTotalContributionInr)}
                    </span>{" "}
                    · Total Monthly Cost-to-Company (CTC):{" "}
                    <span className="font-semibold text-[var(--ycs-color-primary)]">
                      {formatInr(sb.employerCtcInr)}
                    </span>
                  </div>
                )}

                {target.assignment && (
                  <p className="text-[11px] leading-relaxed text-[var(--ycs-color-muted)]">
                    Contractual Responsibility Scope: {target.assignment.employerOfRecordNote}
                  </p>
                )}
              </div>
            );
          })()
        ) : (
          (() => {
            const inv = target.invoice;
            const ratePct = inv.gstRatePct ?? 18;
            const isInterState = inv.taxRegime === "INTER_STATE";
            const cgstInr =
              inv.cgstInr ??
              (isInterState ? 0 : Math.round((inv.gstInr / 2) * 100) / 100);
            const sgstInr =
              inv.sgstInr ??
              (isInterState ? 0 : Math.round((inv.gstInr - cgstInr) * 100) / 100);
            const igstInr = inv.igstInr ?? (isInterState ? inv.gstInr : 0);

            return (
              <div className="mt-5 space-y-5">
                <div className="grid gap-3 rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] p-4 sm:grid-cols-2">
                  <div>
                    <p className="text-[var(--ycs-color-muted)]">Billed Organization</p>
                    <p className="mt-0.5 font-semibold text-[var(--ycs-color-primary)]">
                      {inv.clientOrganization}
                    </p>
                    <p className="mt-0.5 text-[var(--ycs-color-muted)]">
                      Place of Supply: {inv.placeOfSupplyState ?? "West Bengal"} (Seller:{" "}
                      {inv.sellerState ?? "West Bengal"})
                    </p>
                    {inv.buyerGstin && (
                      <p className="mt-0.5 font-mono-tabular text-[var(--ycs-color-primary)]">
                        Buyer GSTIN: {inv.buyerGstin}
                      </p>
                    )}
                  </div>
                  <div>
                    <p className="text-[var(--ycs-color-muted)]">Tax Regime, SAC &amp; Dates</p>
                    <p className="mt-0.5 font-mono-tabular text-[var(--ycs-color-primary)]">
                      SAC {inv.sacCode ?? "998519"} · Issued: {inv.issuedAt} · Due: {inv.dueDate}
                    </p>
                    <p className="mt-0.5 text-[var(--ycs-color-muted)]">
                      Status:{" "}
                      <span className={`font-semibold ${statusTone(inv.status)}`}>
                        {inv.status}
                      </span>
                      {inv.paymentReference ? ` · Ref: ${inv.paymentReference}` : ""}
                    </p>
                  </div>
                </div>

                <table className="w-full border-collapse text-left">
                  <thead>
                    <tr className="border-b border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] text-[var(--ycs-color-muted)]">
                      <th className="px-4 py-2.5 font-semibold">Line Description</th>
                      <th className="px-4 py-2.5 font-semibold">SAC / Tax Treatment</th>
                      <th className="px-4 py-2.5 text-right font-semibold">Amount (INR)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--ycs-color-border)]">
                    <tr>
                      <td className="px-4 py-3 font-medium text-[var(--ycs-color-primary)]">
                        {inv.serviceDescription}
                      </td>
                      <td className="px-4 py-3 font-mono-tabular text-[var(--ycs-color-muted)]">
                        SAC {inv.sacCode ?? "998519"} · Taxable value
                      </td>
                      <td className="px-4 py-3 text-right font-mono-tabular font-semibold text-[var(--ycs-color-primary)]">
                        {formatInr(inv.subtotalInr)}
                      </td>
                    </tr>
                    {isInterState ? (
                      <tr>
                        <td className="px-4 py-2.5 font-medium text-[var(--ycs-color-primary)]">
                          Integrated GST (IGST @ {ratePct}%)
                        </td>
                        <td className="px-4 py-2.5 text-[var(--ycs-color-muted)]">
                          Inter-state supply ({inv.placeOfSupplyState ?? "Out of state"})
                        </td>
                        <td className="px-4 py-2.5 text-right font-mono-tabular text-[var(--ycs-color-primary)]">
                          {formatInr(igstInr)}
                        </td>
                      </tr>
                    ) : (
                      <>
                        <tr>
                          <td className="px-4 py-2.5 font-medium text-[var(--ycs-color-primary)]">
                            Central GST (CGST @ {ratePct / 2}%)
                          </td>
                          <td className="px-4 py-2.5 text-[var(--ycs-color-muted)]">
                            Intra-state supply (West Bengal)
                          </td>
                          <td className="px-4 py-2.5 text-right font-mono-tabular text-[var(--ycs-color-primary)]">
                            {formatInr(cgstInr)}
                          </td>
                        </tr>
                        <tr>
                          <td className="px-4 py-2.5 font-medium text-[var(--ycs-color-primary)]">
                            State GST (SGST @ {ratePct / 2}%)
                          </td>
                          <td className="px-4 py-2.5 text-[var(--ycs-color-muted)]">
                            Intra-state supply (West Bengal)
                          </td>
                          <td className="px-4 py-2.5 text-right font-mono-tabular text-[var(--ycs-color-primary)]">
                            {formatInr(sgstInr)}
                          </td>
                        </tr>
                      </>
                    )}
                    <tr className="bg-[var(--ycs-color-surface)]">
                      <td className="px-4 py-3 font-semibold text-[var(--ycs-color-primary)]">
                        Total Invoice Payable (INR)
                      </td>
                      <td className="px-4 py-3 text-[var(--ycs-color-muted)]">
                        Single INR settlement currency
                      </td>
                      <td className="px-4 py-3 text-right font-mono-tabular text-sm font-semibold text-[var(--ycs-color-primary)]">
                        {formatInr(inv.totalInr)}
                      </td>
                    </tr>
                  </tbody>
                </table>

                <p className="text-[11px] leading-relaxed text-[var(--ycs-color-muted)]">
                  Settlement &amp; statutory GST filing remain subject to confirmed payment clearance and official accounting review.
                </p>
              </div>
            );
          })()
        )}
      </div>
    </div>
  );
}
