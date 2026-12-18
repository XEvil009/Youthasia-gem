"use client";

import { useEffect, useState, type FormEvent } from "react";
import type {
  AccountVerificationState,
  PublicAuthUser,
} from "@/lib/auth/session-auth";
import {
  ALLOWED_SAC_CODES,
  INDIAN_GST_STATES,
} from "@/modules/platform/compliance";
import type {
  InvoiceRecord,
  InvoiceStatus,
  OrganizationRecord,
  SupportTicketStatus,
} from "@/modules/platform/types";
import { useAuth } from "../auth-provider";
import { CheckIcon } from "../icons";
import { useWorkspaceStore } from "../workspace-store-provider";
import { DocumentStatementModal } from "./document-statement-modal";
import { formatInr, statusTone } from "./portal-helpers";

interface StaffInviteSummary {
  id: string;
  email: string;
  role: "staff";
  organizationName: string;
  createdByEmail: string;
  expiresAt: string;
  consumedAt: string | null;
}

const INVOICE_STATUSES: readonly InvoiceStatus[] = [
  "Draft",
  "Issued",
  "Paid",
  "Overdue",
];

const TICKET_STATUSES: readonly SupportTicketStatus[] = [
  "Open",
  "In Progress",
  "Resolved",
];

const ACCOUNT_STATES: readonly AccountVerificationState[] = [
  "active",
  "pending_verification",
  "pending_review",
  "suspended",
];

export function AdminGovernanceView() {
  const { user, authFetch } = useAuth();
  const {
    jobs,
    organizations,
    applications,
    assignments,
    payrollRuns,
    invoices,
    paymentOrders,
    supportTickets,
    auditLogs,
    outboxEvents,
    createClientInvoice,
    updateClientInvoice,
    replySupportTicket,
  } = useWorkspaceStore();

  const [selectedInvoice, setSelectedInvoice] = useState<InvoiceRecord | null>(null);
  const [invOrgId, setInvOrgId] = useState("");
  const [invClient, setInvClient] = useState("Bengal Precision Components");
  const [invDesc, setInvDesc] = useState(
    "Recruitment Mandate Milestone & Verification Fee",
  );
  const [invSubtotal, setInvSubtotal] = useState("35000");
  const [invPlaceOfSupply, setInvPlaceOfSupply] = useState("West Bengal");
  const [invSacCode, setInvSacCode] = useState("998519");
  const [invBuyerGstin, setInvBuyerGstin] = useState("");
  const [payRefDrafts, setPayRefDrafts] = useState<Record<string, string>>({});
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Access Governance: staff invitations & account lifecycle
  const [accounts, setAccounts] = useState<PublicAuthUser[]>([]);
  const [invites, setInvites] = useState<StaffInviteSummary[]>([]);
  const [governanceOrgs, setGovernanceOrgs] = useState<OrganizationRecord[]>([]);
  const [inviteEmail, setInviteEmail] = useState("");
  const [latestInvitePath, setLatestInvitePath] = useState<string | null>(null);
  const orgDirectory = governanceOrgs.length > 0 ? governanceOrgs : organizations;

  useEffect(() => {
    if (!user || user.role !== "admin") return;
    let active = true;
    const fetchAccounts = async () => {
      try {
        const res = await authFetch("/api/auth/invitations");
        if (!active || !res.ok) return;
        const data = (await res.json()) as {
          accounts?: PublicAuthUser[];
          invites?: StaffInviteSummary[];
          organizations?: OrganizationRecord[];
        };
        if (!active) return;
        if (Array.isArray(data.accounts)) setAccounts(data.accounts);
        if (Array.isArray(data.invites)) setInvites(data.invites);
        if (Array.isArray(data.organizations)) setGovernanceOrgs(data.organizations);
      } catch {
        // Ignore network hiccup
      }
    };
    void fetchAccounts();
    return () => {
      active = false;
    };
  }, [authFetch, user]);

  const handleIssueStaffInvite = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMsg(null);
    setNotice(null);
    setLatestInvitePath(null);
    const res = await authFetch("/api/auth/invitations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: inviteEmail }),
    });
    const data = (await res.json()) as {
      invite?: StaffInviteSummary;
      inviteUrlPath?: string;
      error?: string;
    };
    if (!res.ok || !data.invite) {
      setErrorMsg(data.error ?? "Unable to create staff invitation.");
      return;
    }
    setInviteEmail("");
    setLatestInvitePath(data.inviteUrlPath ?? null);
    setInvites((prev) => [data.invite!, ...prev]);
    setNotice(`Single-use staff invitation created for ${data.invite.email}.`);
  };

  const handleUpdateAccountStatus = async (
    userId: string,
    accountStatus: AccountVerificationState,
    organizationId?: string,
  ) => {
    setErrorMsg(null);
    const res = await authFetch("/api/auth/invitations", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        userId,
        accountStatus,
        ...(organizationId ? { organizationId } : {}),
      }),
    });
    const data = (await res.json()) as {
      account?: PublicAuthUser;
      error?: string;
    };
    if (!res.ok || !data.account) {
      setErrorMsg(data.error ?? "Unable to update account status.");
      return;
    }
    setAccounts((prev) =>
      prev.map((item) => (item.id === userId ? data.account! : item)),
    );
    setNotice(
      `Account ${data.account.email} updated to ${data.account.accountStatus}.`,
    );
  };

  const handleIssueInvoice = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMsg(null);
    const trimmedGstin = invBuyerGstin.trim().toUpperCase();
    const res = await createClientInvoice({
      ...(invOrgId ? { organizationId: invOrgId } : {}),
      clientOrganization: invClient,
      serviceDescription: invDesc,
      subtotalInr: Number(invSubtotal),
      placeOfSupplyState: invPlaceOfSupply,
      sacCode: invSacCode,
      ...(trimmedGstin ? { buyerGstin: trimmedGstin } : {}),
    });
    if (!res.ok) {
      setErrorMsg(res.error);
      return;
    }
    const taxLabel =
      res.record.taxRegime === "INTER_STATE"
        ? `IGST ${res.record.gstRatePct ?? 18}%`
        : `CGST ${(res.record.gstRatePct ?? 18) / 2}% + SGST ${(res.record.gstRatePct ?? 18) / 2}%`;
    setNotice(
      `Issued ${res.record.invoiceNumber} (${formatInr(res.record.totalInr)} incl. ${taxLabel}, SAC ${res.record.sacCode ?? invSacCode}).`,
    );
  };

  const sanitizeCsvCell = (value: string): string => {
    const escaped = value.replace(/"/g, '""');
    const safe = /^[=+\-@\t\r]/.test(escaped) ? `'${escaped}` : escaped;
    return `"${safe}"`;
  };

  const handleExportCsv = () => {
    const rows: string[][] = [
      ["Timestamp", "Actor Role", "Action", "Target Ref", "Summary"],
      ...auditLogs.map((entry) => [
        entry.timestamp,
        entry.actorRole,
        entry.action,
        entry.targetRef,
        entry.summary,
      ]),
    ];
    const csv = rows.map((r) => r.map(sanitizeCsvCell).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `ycs-operational-audit-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const collectedInr = invoices
    .filter((i) => i.status === "Paid")
    .reduce((acc, i) => acc + i.totalInr, 0);
  const pendingInr = invoices
    .filter((i) => i.status === "Issued" || i.status === "Overdue")
    .reduce((acc, i) => acc + i.totalInr, 0);

  return (
    <div className="space-y-8">
      {/* Real Store Governance Metrics */}
      <div className="grid gap-4 sm:grid-cols-4">
        <div className="rounded-[var(--ycs-radius-card)] border border-[var(--ycs-color-border)] bg-white p-4">
          <p className="text-xs text-[var(--ycs-color-muted)]">Live Vacancies</p>
          <p className="mt-1 font-mono-tabular text-xl font-semibold text-[var(--ycs-color-primary)]">
            {jobs.filter((j) => j.status === "Published").length} / {jobs.length}
          </p>
        </div>
        <div className="rounded-[var(--ycs-radius-card)] border border-[var(--ycs-color-border)] bg-white p-4">
          <p className="text-xs text-[var(--ycs-color-muted)]">Active Staffing / Payroll</p>
          <p className="mt-1 font-mono-tabular text-xl font-semibold text-[var(--ycs-color-primary)]">
            {assignments.length} / {payrollRuns.length}
          </p>
        </div>
        <div className="rounded-[var(--ycs-radius-card)] border border-[var(--ycs-color-border)] bg-white p-4">
          <p className="text-xs text-[var(--ycs-color-muted)]">GST Invoices Paid</p>
          <p className="mt-1 font-mono-tabular text-xl font-semibold text-[var(--ycs-color-success)]">
            {formatInr(collectedInr)}
          </p>
        </div>
        <div className="rounded-[var(--ycs-radius-card)] border border-[var(--ycs-color-border)] bg-white p-4">
          <p className="text-xs text-[var(--ycs-color-muted)]">Receivables Open</p>
          <p className="mt-1 font-mono-tabular text-xl font-semibold text-[var(--ycs-color-warning)]">
            {formatInr(pendingInr)}
          </p>
        </div>
      </div>

      {notice && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-success)]/30 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-[var(--ycs-color-success)]"
        >
          <CheckIcon className="h-4 w-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {/* Account Verification Approvals & Staff Onboarding Invites */}
      <div className="grid gap-6 lg:grid-cols-12">
        <section className="rounded-[var(--ycs-radius-card)] border border-[var(--ycs-color-border)] bg-white p-6 lg:col-span-5">
          <h2 className="text-base font-semibold text-[var(--ycs-color-primary)]">
            Invite Staff Coordinator
          </h2>
          <p className="mt-1 text-xs text-[var(--ycs-color-muted)]">
            Internal YCS staff coordinators onboard strictly via single-use administrator invitations.
          </p>
          <form onSubmit={handleIssueStaffInvite} className="mt-4 space-y-3 text-xs">
            <div>
              <label
                htmlFor="gov-invite-email"
                className="block font-semibold text-[var(--ycs-color-primary)]"
              >
                Staff work email
              </label>
              <input
                id="gov-invite-email"
                type="email"
                required
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
                placeholder="coordinator@youthasiaconsultancy.com"
                className="mt-1 w-full rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-3 py-1.5"
              />
            </div>
            <button
              type="submit"
              className="rounded-[var(--ycs-radius-control)] bg-[var(--ycs-color-primary)] px-4 py-2 font-semibold text-white hover:bg-[var(--ycs-color-primary-hover)] whitespace-nowrap"
            >
              Generate Staff Invitation
            </button>
          </form>

          {latestInvitePath && (
            <div className="mt-4 rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] p-3 text-xs">
              <p className="font-semibold text-[var(--ycs-color-primary)]">
                Single-use Staff Onboarding Link:
              </p>
              <p className="mt-1 break-all font-mono-tabular text-[11px] text-[var(--ycs-color-info)]">
                {latestInvitePath}
              </p>
            </div>
          )}

          {invites.length > 0 && (
            <ul className="mt-4 divide-y divide-[var(--ycs-color-border)] text-xs">
              {invites.slice(0, 5).map((inv) => (
                <li key={inv.id} className="flex items-center justify-between py-2">
                  <span className="font-medium text-[var(--ycs-color-primary)]">
                    {inv.email}
                  </span>
                  <span
                    className={`font-semibold ${
                      inv.consumedAt
                        ? "text-[var(--ycs-color-success)]"
                        : "text-[var(--ycs-color-warning)]"
                    }`}
                  >
                    {inv.consumedAt ? "Accepted" : "Pending"}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-[var(--ycs-radius-card)] border border-[var(--ycs-color-border)] bg-white lg:col-span-7">
          <div className="border-b border-[var(--ycs-color-border)] px-6 py-4">
            <h2 className="text-base font-semibold text-[var(--ycs-color-primary)]">
              Registered Accounts &amp; Employer Approvals ({accounts.length})
            </h2>
            <p className="text-xs text-[var(--ycs-color-muted)]">
              Activate pending Employer registrations or suspend compromised accounts.
            </p>
          </div>
          {accounts.length === 0 ? (
            <p className="p-6 text-xs text-[var(--ycs-color-muted)]">
              No registered user accounts recorded in this instance yet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] text-[var(--ycs-color-muted)]">
                    <th className="px-6 py-3 font-semibold">User</th>
                    <th className="px-4 py-3 font-semibold">Role</th>
                    <th className="px-6 py-3 font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--ycs-color-border)]">
                  {accounts.map((acc) => (
                    <tr key={acc.id}>
                      <td className="px-6 py-3">
                        <span className="block font-medium text-[var(--ycs-color-primary)]">
                          {acc.fullName}
                        </span>
                        <span className="text-[var(--ycs-color-muted)]">
                          {acc.email}
                          {acc.organizationName ? ` · ${acc.organizationName}` : ""}
                        </span>
                        {acc.organizationId && acc.role === "employer" && (
                          <span className="mt-0.5 block font-mono-tabular text-[11px] text-[var(--ycs-color-muted)]">
                            Org ID: {acc.organizationId}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 capitalize font-medium text-[var(--ycs-color-primary)]">
                        {acc.role}
                      </td>
                      <td className="px-6 py-3">
                        <select
                          aria-label={`Account status for ${acc.email}`}
                          value={acc.accountStatus}
                          onChange={(e) =>
                            void handleUpdateAccountStatus(
                              acc.id,
                              e.target.value as AccountVerificationState,
                              acc.role === "employer" ? acc.organizationId : undefined,
                            )
                          }
                          className="rounded-md border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-2 py-1 text-xs font-semibold text-[var(--ycs-color-primary)]"
                        >
                          {ACCOUNT_STATES.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-danger)]/30 bg-red-50 px-4 py-2.5 text-xs text-[var(--ycs-color-danger)]"
        >
          {errorMsg}
        </div>
      )}

      {/* Billing & 18% GST Invoices */}
      <div className="grid gap-6 lg:grid-cols-12">
        <section className="rounded-[var(--ycs-radius-card)] border border-[var(--ycs-color-border)] bg-white p-6 lg:col-span-4">
          <h2 className="text-base font-semibold text-[var(--ycs-color-primary)]">
            Issue Client GST Invoice
          </h2>
          <p className="mt-1 text-xs text-[var(--ycs-color-muted)]">
            Computes Indian CGST+SGST (West Bengal) or IGST (inter-state) with SAC validation.
          </p>
          <form onSubmit={handleIssueInvoice} className="mt-4 space-y-3 text-xs">
            {orgDirectory.length > 0 && (
              <div>
                <label htmlFor="inv-org" className="block font-semibold text-[var(--ycs-color-primary)]">
                  Client organization tenant (ID)
                </label>
                <select
                  id="inv-org"
                  value={invOrgId}
                  onChange={(e) => {
                    const nextId = e.target.value;
                    setInvOrgId(nextId);
                    const matched = orgDirectory.find((org) => org.id === nextId);
                    if (matched) {
                      setInvClient(matched.displayName);
                    }
                  }}
                  className="mt-1 w-full rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-3 py-1.5"
                >
                  <option value="">Manual client name</option>
                  {orgDirectory.map((org) => (
                    <option key={org.id} value={org.id}>
                      {org.displayName} ({org.id}) · {org.status}
                    </option>
                  ))}
                </select>
              </div>
            )}
            <div>
              <label htmlFor="inv-client" className="block font-semibold text-[var(--ycs-color-primary)]">
                Client organization
              </label>
              <input
                id="inv-client"
                type="text"
                required
                value={invClient}
                onChange={(e) => setInvClient(e.target.value)}
                className="mt-1 w-full rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-3 py-1.5"
              />
            </div>
            <div>
              <label htmlFor="inv-desc" className="block font-semibold text-[var(--ycs-color-primary)]">
                Service description
              </label>
              <input
                id="inv-desc"
                type="text"
                required
                value={invDesc}
                onChange={(e) => setInvDesc(e.target.value)}
                className="mt-1 w-full rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-3 py-1.5"
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="inv-pos" className="block font-semibold text-[var(--ycs-color-primary)]">
                  Place of Supply
                </label>
                <select
                  id="inv-pos"
                  value={invPlaceOfSupply}
                  onChange={(e) => setInvPlaceOfSupply(e.target.value)}
                  className="mt-1 w-full rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-2.5 py-1.5"
                >
                  {INDIAN_GST_STATES.map((stateName) => (
                    <option key={stateName} value={stateName}>
                      {stateName}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="inv-sac" className="block font-semibold text-[var(--ycs-color-primary)]">
                  SAC Code (18%)
                </label>
                <select
                  id="inv-sac"
                  value={invSacCode}
                  onChange={(e) => setInvSacCode(e.target.value)}
                  className="mt-1 w-full rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-2.5 py-1.5"
                >
                  {ALLOWED_SAC_CODES.map((sac) => (
                    <option key={sac.code} value={sac.code}>
                      {sac.code} · {sac.label.split(",")[0]}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="inv-sub" className="block font-semibold text-[var(--ycs-color-primary)]">
                  Taxable Subtotal INR
                </label>
                <input
                  id="inv-sub"
                  type="number"
                  required
                  value={invSubtotal}
                  onChange={(e) => setInvSubtotal(e.target.value)}
                  className="mt-1 w-full rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-3 py-1.5"
                />
              </div>
              <div>
                <label htmlFor="inv-gstin" className="block font-semibold text-[var(--ycs-color-primary)]">
                  Buyer GSTIN (optional)
                </label>
                <input
                  id="inv-gstin"
                  type="text"
                  maxLength={15}
                  placeholder="19ABCDE1234F1Z5"
                  value={invBuyerGstin}
                  onChange={(e) => setInvBuyerGstin(e.target.value.toUpperCase())}
                  className="mt-1 w-full rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-3 py-1.5 font-mono-tabular uppercase"
                />
              </div>
            </div>
            <p className="text-[11px] text-[var(--ycs-color-muted)]">
              {invPlaceOfSupply === "West Bengal"
                ? "Intra-state supply (West Bengal): splits into 9% CGST + 9% SGST."
                : `Inter-state supply (${invPlaceOfSupply}): charges 18% IGST.`}
            </p>
            <button
              type="submit"
              className="rounded-[var(--ycs-radius-control)] bg-[var(--ycs-color-primary)] px-4 py-2 font-semibold text-white hover:bg-[var(--ycs-color-primary-hover)] whitespace-nowrap"
            >
              Issue GST Invoice
            </button>
          </form>
        </section>

        <section className="rounded-[var(--ycs-radius-card)] border border-[var(--ycs-color-border)] bg-white lg:col-span-8">
          <div className="border-b border-[var(--ycs-color-border)] px-6 py-4">
            <h2 className="text-base font-semibold text-[var(--ycs-color-primary)]">
              Invoices &amp; Payment Reconciliation ({invoices.length})
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] text-[var(--ycs-color-muted)]">
                  <th className="px-6 py-3 font-semibold">Invoice #</th>
                  <th className="px-4 py-3 font-semibold">Client</th>
                  <th className="px-4 py-3 text-right font-semibold">Total INR</th>
                  <th className="px-4 py-3 font-semibold">Payment Ref</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-6 py-3 text-right font-semibold">Bill</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--ycs-color-border)]">
                {invoices.map((inv) => (
                  <tr key={inv.id}>
                    <td className="px-6 py-3 font-mono-tabular font-semibold text-[var(--ycs-color-primary)]">
                      <span className="block">{inv.invoiceNumber}</span>
                      <span className="block text-[11px] font-normal text-[var(--ycs-color-muted)]">
                        SAC {inv.sacCode ?? "998519"} ·{" "}
                        {inv.taxRegime === "INTER_STATE" ? "IGST" : "CGST+SGST"}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className="block font-medium text-[var(--ycs-color-primary)]">
                        {inv.clientOrganization}
                      </span>
                      <span className="text-[var(--ycs-color-muted)]">
                        Due {inv.dueDate} · {inv.placeOfSupplyState ?? "West Bengal"}
                        {inv.organizationId ? ` · ${inv.organizationId}` : ""}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right font-mono-tabular font-semibold text-[var(--ycs-color-primary)]">
                      {formatInr(inv.totalInr)}
                    </td>
                    <td className="px-4 py-3">
                      <input
                        aria-label={`Payment reference for ${inv.invoiceNumber}`}
                        type="text"
                        placeholder="NEFT / UTR ref"
                        value={payRefDrafts[inv.id] ?? inv.paymentReference}
                        onChange={(e) =>
                          setPayRefDrafts((prev) => ({
                            ...prev,
                            [inv.id]: e.target.value,
                          }))
                        }
                        onBlur={() => {
                          const val = payRefDrafts[inv.id];
                          if (val !== undefined && val !== inv.paymentReference) {
                            void updateClientInvoice(inv.id, { paymentReference: val });
                          }
                        }}
                        className="w-32 rounded-md border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-2 py-1 text-xs"
                      />
                    </td>
                    <td className="px-4 py-3">
                      <select
                        aria-label={`Status for ${inv.invoiceNumber}`}
                        value={inv.status}
                        onChange={(e) =>
                          void updateClientInvoice(inv.id, {
                            status: e.target.value as InvoiceStatus,
                            paymentReference: payRefDrafts[inv.id] ?? inv.paymentReference,
                          })
                        }
                        className={`rounded-md border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-2 py-1 text-xs font-semibold ${statusTone(inv.status)}`}
                      >
                        {INVOICE_STATUSES.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-6 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => setSelectedInvoice(inv)}
                        className="font-semibold text-[var(--ycs-color-info)] hover:underline underline-offset-4 whitespace-nowrap"
                      >
                        View
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      {/* Razorpay INR Payment Reconciliation Ledger */}
      <section className="rounded-[var(--ycs-radius-card)] border border-[var(--ycs-color-border)] bg-white">
        <div className="border-b border-[var(--ycs-color-border)] px-6 py-4">
          <h2 className="text-base font-semibold text-[var(--ycs-color-primary)]">
            Razorpay INR Payment Reconciliation ({paymentOrders.length})
          </h2>
          <p className="text-xs text-[var(--ycs-color-muted)]">
            Server-created INR orders and HMAC-SHA256 webhook settlement confirmations.
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] text-[var(--ycs-color-muted)]">
                <th className="px-6 py-2.5 font-semibold">Order ID</th>
                <th className="px-4 py-2.5 font-semibold">Invoice #</th>
                <th className="px-4 py-2.5 font-semibold">Client</th>
                <th className="px-4 py-2.5 text-right font-semibold">Amount INR</th>
                <th className="px-4 py-2.5 font-semibold">Webhook Verification</th>
                <th className="px-6 py-2.5 font-semibold">State</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--ycs-color-border)]">
              {paymentOrders.map((ord) => (
                <tr key={ord.id}>
                  <td className="px-6 py-2.5 font-mono-tabular font-semibold text-[var(--ycs-color-primary)]">
                    {ord.razorpayOrderId}
                  </td>
                  <td className="px-4 py-2.5 font-mono-tabular text-[var(--ycs-color-primary)]">
                    {ord.invoiceNumber}
                  </td>
                  <td className="px-4 py-2.5 text-[var(--ycs-color-muted)]">
                    {ord.clientOrganization}
                    {ord.organizationId ? ` (${ord.organizationId})` : ""}
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono-tabular font-semibold text-[var(--ycs-color-primary)]">
                    {formatInr(ord.amountPaise / 100)}
                  </td>
                  <td className="px-4 py-2.5 font-mono-tabular text-[var(--ycs-color-muted)]">
                    {ord.signatureVerified ? "HMAC_VERIFIED" : "AWAITING_WEBHOOK"} · {ord.mode}
                  </td>
                  <td className={`px-6 py-2.5 font-mono-tabular font-semibold ${statusTone(ord.status)}`}>
                    {ord.status.toUpperCase()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Support Helpdesk Resolution Queue */}
      <section className="rounded-[var(--ycs-radius-card)] border border-[var(--ycs-color-border)] bg-white">
        <div className="border-b border-[var(--ycs-color-border)] px-6 py-4">
          <h2 className="text-base font-semibold text-[var(--ycs-color-primary)]">
            Support Helpdesk Queue ({supportTickets.length})
          </h2>
        </div>
        <div className="divide-y divide-[var(--ycs-color-border)]">
          {supportTickets.map((ticket) => (
            <div key={ticket.id} className="space-y-2 px-6 py-4 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="font-mono-tabular font-semibold text-[var(--ycs-color-primary)]">
                  {ticket.ticketCode} · {ticket.requesterName} ({ticket.requesterRole}) · {ticket.category}
                </p>
                <select
                  aria-label={`Ticket status for ${ticket.ticketCode}`}
                  value={ticket.status}
                  onChange={(e) =>
                    void replySupportTicket(ticket.id, {
                      status: e.target.value as SupportTicketStatus,
                      staffReply: replyDrafts[ticket.id] ?? ticket.staffReply,
                    })
                  }
                  className="rounded-md border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-2 py-1 text-xs font-semibold text-[var(--ycs-color-primary)]"
                >
                  {TICKET_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
              <p className="font-semibold text-[var(--ycs-color-primary)]">
                {ticket.subject}
              </p>
              <p className="text-[var(--ycs-color-muted)]">{ticket.message}</p>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <input
                  aria-label={`Reply to ${ticket.ticketCode}`}
                  type="text"
                  placeholder="Write official coordinator response"
                  value={replyDrafts[ticket.id] ?? ticket.staffReply}
                  onChange={(e) =>
                    setReplyDrafts((prev) => ({
                      ...prev,
                      [ticket.id]: e.target.value,
                    }))
                  }
                  className="min-w-[240px] flex-1 rounded-md border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-3 py-1.5 text-xs"
                />
                <button
                  type="button"
                  onClick={() =>
                    void replySupportTicket(ticket.id, {
                      status: "Resolved",
                      staffReply: replyDrafts[ticket.id] ?? ticket.staffReply,
                    })
                  }
                  className="rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-primary)] px-3 py-1.5 text-xs font-semibold text-[var(--ycs-color-primary)] hover:bg-[var(--ycs-color-surface)] whitespace-nowrap"
                >
                  Save Reply &amp; Resolve
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Immutable Governance Audit Trail + CSV Export */}
      <section className="rounded-[var(--ycs-radius-card)] border border-[var(--ycs-color-border)] bg-white">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--ycs-color-border)] px-6 py-4">
          <div>
            <h2 className="text-base font-semibold text-[var(--ycs-color-primary)]">
              Immutable Audit Log &amp; Compliance Export ({auditLogs.length} entries · {applications.length} applications tracked)
            </h2>
            <p className="text-xs text-[var(--ycs-color-muted)]">
              Every vacancy publication, interview scheduling, payroll verification, and invoice action is logged.
            </p>
          </div>
          <button
            type="button"
            onClick={handleExportCsv}
            className="rounded-[var(--ycs-radius-control)] bg-[var(--ycs-color-primary)] px-4 py-2 text-xs font-semibold text-white hover:bg-[var(--ycs-color-primary-hover)] whitespace-nowrap shrink-0"
          >
            Download Audit CSV
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] text-[var(--ycs-color-muted)]">
                <th className="px-6 py-3 font-semibold">Timestamp</th>
                <th className="px-4 py-3 font-semibold">Actor</th>
                <th className="px-4 py-3 font-semibold">Action</th>
                <th className="px-4 py-3 font-semibold">Target</th>
                <th className="px-6 py-3 font-semibold">Summary</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--ycs-color-border)]">
              {auditLogs.slice(0, 20).map((entry) => (
                <tr key={entry.id}>
                  <td className="px-6 py-2.5 font-mono-tabular text-[var(--ycs-color-muted)]">
                    {entry.timestamp.slice(0, 19).replace("T", " ")}
                  </td>
                  <td className="px-4 py-2.5 font-medium text-[var(--ycs-color-primary)]">
                    {entry.actorRole}
                  </td>
                  <td className="px-4 py-2.5 font-mono-tabular text-[var(--ycs-color-primary)]">
                    {entry.action}
                  </td>
                  <td className="px-4 py-2.5 font-mono-tabular text-[var(--ycs-color-muted)]">
                    {entry.targetRef}
                  </td>
                  <td className="px-6 py-2.5 text-[var(--ycs-color-text)]">
                    {entry.summary}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Notification Outbox Dispatch Log */}
      <section className="rounded-[var(--ycs-radius-card)] border border-[var(--ycs-color-border)] bg-white">
        <div className="border-b border-[var(--ycs-color-border)] px-6 py-4">
          <h2 className="text-base font-semibold text-[var(--ycs-color-primary)]">
            Transactional Notification Outbox ({outboxEvents.length} dispatched events)
          </h2>
          <p className="text-xs text-[var(--ycs-color-muted)]">
            Event-driven delivery status without storing private secrets, OTPs, or applicant documents.
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] text-[var(--ycs-color-muted)]">
                <th className="px-6 py-2.5 font-semibold">Timestamp</th>
                <th className="px-4 py-2.5 font-semibold">Event Type</th>
                <th className="px-4 py-2.5 font-semibold">Target Ref</th>
                <th className="px-4 py-2.5 font-semibold">Recipient Scope</th>
                <th className="px-4 py-2.5 font-semibold">Email Adapter</th>
                <th className="px-6 py-2.5 font-semibold">Delivery</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--ycs-color-border)]">
              {outboxEvents.slice(0, 12).map((evt) => (
                <tr key={evt.id}>
                  <td className="px-6 py-2.5 font-mono-tabular text-[var(--ycs-color-muted)]">
                    {evt.createdAt.slice(0, 19).replace("T", " ")}
                  </td>
                  <td className="px-4 py-2.5 font-mono-tabular font-semibold text-[var(--ycs-color-primary)]">
                    {evt.eventType}
                  </td>
                  <td className="px-4 py-2.5 font-mono-tabular text-[var(--ycs-color-primary)]">
                    {evt.targetRef}
                  </td>
                  <td className="px-4 py-2.5 text-[var(--ycs-color-muted)]">
                    {evt.recipientScope}
                  </td>
                  <td className="px-4 py-2.5 font-mono-tabular text-[var(--ycs-color-primary)]">
                    {evt.emailDeliveryStatus ?? "IN_APP_ONLY"}
                  </td>
                  <td className="px-6 py-2.5 font-mono-tabular font-semibold text-[var(--ycs-color-success)]">
                    {evt.deliveryStatus}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <DocumentStatementModal
        target={selectedInvoice ? { kind: "invoice", invoice: selectedInvoice } : null}
        onClose={() => setSelectedInvoice(null)}
      />
    </div>
  );
}
