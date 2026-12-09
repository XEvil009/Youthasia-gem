"use client";

import { useState, type FormEvent } from "react";
import type { SupportTicketCategory } from "@/modules/platform/types";
import { CheckIcon } from "../icons";
import { useWorkspaceStore } from "../workspace-store-provider";
import { statusTone } from "./portal-helpers";

const CATEGORIES: readonly SupportTicketCategory[] = [
  "Application Support",
  "Account & Verification",
  "Employer Billing",
  "Technical Issue",
];

export function SupportHelpdeskPanel({
  requesterRole,
  defaultName,
  defaultEmail,
}: {
  requesterRole: "Candidate" | "Employer";
  defaultName: string;
  defaultEmail: string;
}) {
  const { supportTickets, submitSupportTicket } = useWorkspaceStore();
  const [requesterName, setRequesterName] = useState(defaultName);
  const [requesterEmail, setRequesterEmail] = useState(defaultEmail);
  const [category, setCategory] = useState<SupportTicketCategory>(
    requesterRole === "Employer" ? "Employer Billing" : "Application Support",
  );
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [createdCode, setCreatedCode] = useState<string | null>(null);

  const visibleTickets = supportTickets.filter(
    (t) => t.requesterRole === requesterRole || t.requesterEmail === requesterEmail,
  );

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMsg(null);
    setCreatedCode(null);
    setSubmitting(true);
    const res = await submitSupportTicket({
      requesterName,
      requesterEmail,
      requesterRole,
      category,
      subject,
      message,
    });
    setSubmitting(false);
    if (!res.ok) {
      setErrorMsg(res.error);
      return;
    }
    setCreatedCode(res.record.ticketCode);
    setSubject("");
    setMessage("");
  };

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <section className="rounded-[var(--ycs-radius-card)] border border-[var(--ycs-color-border)] bg-white p-6 lg:col-span-5">
        <h2 className="text-base font-semibold text-[var(--ycs-color-primary)]">
          Raise a Support Ticket
        </h2>
        <p className="mt-1 text-xs text-[var(--ycs-color-muted)]">
          Log an issue or compliance request for YCS coordination desk review.
        </p>

        {createdCode && (
          <div
            role="status"
            className="mt-4 flex items-center gap-2 rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-success)]/30 bg-emerald-50 px-3 py-2 text-xs font-medium text-[var(--ycs-color-success)]"
          >
            <CheckIcon className="h-4 w-4 shrink-0" />
            <span>
              Ticket <span className="font-mono-tabular font-semibold">{createdCode}</span> opened.
            </span>
          </div>
        )}

        {errorMsg && (
          <div
            role="alert"
            className="mt-4 rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-danger)]/30 bg-red-50 px-3 py-2 text-xs text-[var(--ycs-color-danger)]"
          >
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor={`sup-name-${requesterRole}`} className="block text-xs font-semibold text-[var(--ycs-color-primary)]">
                Name
              </label>
              <input
                id={`sup-name-${requesterRole}`}
                type="text"
                value={requesterName}
                onChange={(e) => setRequesterName(e.target.value)}
                className="mt-1 w-full rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-3 py-1.5 text-xs"
              />
            </div>
            <div>
              <label htmlFor={`sup-email-${requesterRole}`} className="block text-xs font-semibold text-[var(--ycs-color-primary)]">
                Email
              </label>
              <input
                id={`sup-email-${requesterRole}`}
                type="email"
                value={requesterEmail}
                onChange={(e) => setRequesterEmail(e.target.value)}
                className="mt-1 w-full rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-3 py-1.5 text-xs"
              />
            </div>
          </div>

          <div>
            <label htmlFor={`sup-cat-${requesterRole}`} className="block text-xs font-semibold text-[var(--ycs-color-primary)]">
              Category
            </label>
            <select
              id={`sup-cat-${requesterRole}`}
              value={category}
              onChange={(e) => setCategory(e.target.value as SupportTicketCategory)}
              className="mt-1 w-full rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-3 py-1.5 text-xs"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor={`sup-subj-${requesterRole}`} className="block text-xs font-semibold text-[var(--ycs-color-primary)]">
              Subject
            </label>
            <input
              id={`sup-subj-${requesterRole}`}
              type="text"
              required
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Concise summary of request"
              className="mt-1 w-full rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-3 py-1.5 text-xs"
            />
          </div>

          <div>
            <label htmlFor={`sup-msg-${requesterRole}`} className="block text-xs font-semibold text-[var(--ycs-color-primary)]">
              Details
            </label>
            <textarea
              id={`sup-msg-${requesterRole}`}
              rows={3}
              required
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Share reference codes or relevant context"
              className="mt-1 w-full rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-3 py-1.5 text-xs"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="rounded-[var(--ycs-radius-control)] bg-[var(--ycs-color-primary)] px-4 py-2 text-xs font-semibold text-white hover:bg-[var(--ycs-color-primary-hover)] disabled:opacity-60 whitespace-nowrap"
          >
            {submitting ? "Submitting..." : "Submit Ticket"}
          </button>
        </form>
      </section>

      <section className="rounded-[var(--ycs-radius-card)] border border-[var(--ycs-color-border)] bg-white lg:col-span-7">
        <div className="border-b border-[var(--ycs-color-border)] px-6 py-4">
          <h2 className="text-base font-semibold text-[var(--ycs-color-primary)]">
            {requesterRole} Support Tickets ({visibleTickets.length})
          </h2>
        </div>

        {visibleTickets.length === 0 ? (
          <p className="p-6 text-xs text-[var(--ycs-color-muted)]">
            No support tickets logged for this view yet.
          </p>
        ) : (
          <div className="divide-y divide-[var(--ycs-color-border)]">
            {visibleTickets.map((ticket) => (
              <div key={ticket.id} className="px-6 py-4 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-mono-tabular font-semibold text-[var(--ycs-color-primary)]">
                    {ticket.ticketCode} · {ticket.category}
                  </p>
                  <span className={`font-semibold ${statusTone(ticket.status)}`}>
                    {ticket.status}
                  </span>
                </div>
                <p className="mt-1 font-semibold text-[var(--ycs-color-primary)]">
                  {ticket.subject}
                </p>
                <p className="mt-1 text-[var(--ycs-color-muted)]">{ticket.message}</p>
                {ticket.staffReply && (
                  <p className="mt-2 rounded-[var(--ycs-radius-control)] border border-[var(--ycs-color-border)] bg-[var(--ycs-color-surface)] px-3 py-2 text-[var(--ycs-color-text)]">
                    <span className="font-semibold">YCS Coordinator:</span> {ticket.staffReply}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
