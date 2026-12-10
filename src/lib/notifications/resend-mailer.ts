import "server-only";

import { syncOutboxEventToPostgres } from "@/lib/database/ycs-repository";
import {
  appendEmailOutboxEvent,
  updateOutboxEmailStatus,
} from "@/modules/platform/store";
import type {
  EmailDeliveryStatus,
  NotificationCategory,
  OutboxEventRecord,
} from "@/modules/platform/types";

export type TransactionalEmailLocale = "en" | "bn" | "hi";

export type TransactionalEmailTemplate =
  | {
      kind: "account_verification";
      recipientName: string;
      verificationCode: string;
    }
  | {
      kind: "application_stage";
      recipientName: string;
      referenceCode: string;
      jobTitle: string;
      stage: string;
    }
  | {
      kind: "interview_scheduled";
      recipientName: string;
      referenceCode: string;
      jobTitle: string;
      scheduledAt: string;
      mode: string;
    }
  | {
      kind: "invoice_issued";
      organizationName: string;
      invoiceNumber: string;
      totalInr: number;
      dueDate: string;
    }
  | {
      kind: "invoice_paid";
      organizationName: string;
      invoiceNumber: string;
      totalInr: number;
      paymentReference: string;
    }
  | {
      kind: "leave_reviewed";
      recipientName: string;
      referenceCode: string;
      leaveType: string;
      status: string;
    };

const globalForMailer = globalThis as typeof globalThis & {
  __ycsMailRateWindows?: Map<string, number[]>;
};

const RATE_WINDOW_MS = 60_000;
const MAX_EMAILS_PER_WINDOW = 5;

export function escapeEmailHtml(raw: string): string {
  return raw
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function checkRecipientEmailRateLimit(
  recipientEmail: string,
  nowMs = Date.now(),
): { allowed: boolean; recentCount: number } {
  if (!globalForMailer.__ycsMailRateWindows) {
    globalForMailer.__ycsMailRateWindows = new Map<string, number[]>();
  }
  const key = recipientEmail.trim().toLowerCase();
  const prev = globalForMailer.__ycsMailRateWindows.get(key) ?? [];
  const active = prev.filter((ts) => nowMs - ts < RATE_WINDOW_MS);
  if (active.length >= MAX_EMAILS_PER_WINDOW) {
    globalForMailer.__ycsMailRateWindows.set(key, active);
    return { allowed: false, recentCount: active.length };
  }
  active.push(nowMs);
  globalForMailer.__ycsMailRateWindows.set(key, active);
  return { allowed: true, recentCount: active.length };
}

export function renderTransactionalEmail(
  template: TransactionalEmailTemplate,
  locale: TransactionalEmailLocale = "en",
): { subject: string; text: string; html: string } {
  const brandHeader =
    locale === "bn"
      ? "ইউথএশিয়া কনসালটেন্সি সার্ভিসেস (YCS)"
      : locale === "hi"
        ? "यूथएशिया कंसल्टेंसी सर्विसेज (YCS)"
        : "Youthasia Consultancy Services (YCS)";

  let subject = "";
  let headline = "";
  let bodyLine = "";
  let detailLine = "";

  switch (template.kind) {
    case "account_verification": {
      subject =
        locale === "bn"
          ? "YCS অ্যাকাউন্ট যাচাইকরণ কোড"
          : locale === "hi"
            ? "YCS खाता सत्यापन कोड"
            : "YCS Portal Account Verification Code";
      headline = `Hello ${template.recipientName},`;
      bodyLine =
        "Use the one-time verification code below inside the YCS Portal to confirm your email address:";
      detailLine = `Verification Code: ${template.verificationCode}`;
      break;
    }
    case "application_stage": {
      subject = `YCS Application Update (${template.referenceCode}): ${template.stage}`;
      headline = `Hello ${template.recipientName},`;
      bodyLine = `Your application for ${template.jobTitle} (${template.referenceCode}) has moved to stage: ${template.stage}.`;
      detailLine = "Sign in to your YCS Candidate Portal to view updates.";
      break;
    }
    case "interview_scheduled": {
      subject = `YCS Interview Scheduled (${template.referenceCode})`;
      headline = `Hello ${template.recipientName},`;
      bodyLine = `An interview for ${template.jobTitle} is scheduled for ${template.scheduledAt} via ${template.mode}.`;
      detailLine = `Reference: ${template.referenceCode}`;
      break;
    }
    case "invoice_issued": {
      const formatted = `INR ${template.totalInr.toLocaleString("en-IN")}`;
      subject = `YCS GST Tax Invoice Issued — ${template.invoiceNumber}`;
      headline = `Billing Desk — ${template.organizationName},`;
      bodyLine = `Tax invoice ${template.invoiceNumber} for ${formatted} (incl. 18% GST) has been issued.`;
      detailLine = `Due Date: ${template.dueDate}. Complete payment inside the YCS Employer Portal.`;
      break;
    }
    case "invoice_paid": {
      const formatted = `INR ${template.totalInr.toLocaleString("en-IN")}`;
      subject = `YCS Payment Receipt — ${template.invoiceNumber}`;
      headline = `Billing Desk — ${template.organizationName},`;
      bodyLine = `Payment of ${formatted} for invoice ${template.invoiceNumber} is confirmed.`;
      detailLine = `Settlement Reference: ${template.paymentReference}`;
      break;
    }
    case "leave_reviewed": {
      subject = `YCS Leave Update (${template.referenceCode}): ${template.status}`;
      headline = `Hello ${template.recipientName},`;
      bodyLine = `Your ${template.leaveType} request (${template.referenceCode}) status is now ${template.status}.`;
      detailLine = "Review your updated schedule inside the YCS Portal.";
      break;
    }
  }

  const text = `${brandHeader}\n\n${headline}\n${bodyLine}\n${detailLine}\n\nSupport: hr@youthasia.example.org`;
  const html = [
    `<div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;color:#101D3A;border:1px solid #D9CFC0;padding:24px;background:#FFFFFF;">`,
    `<p style="margin:0 0 12px;font-size:12px;letter-spacing:0.08em;text-transform:uppercase;color:#8A6D1C;font-weight:700;">${escapeEmailHtml(brandHeader)}</p>`,
    `<h2 style="margin:0 0 12px;font-size:18px;color:#101D3A;">${escapeEmailHtml(subject)}</h2>`,
    `<p style="margin:0 0 10px;font-size:14px;line-height:1.5;">${escapeEmailHtml(headline)}</p>`,
    `<p style="margin:0 0 12px;font-size:14px;line-height:1.5;">${escapeEmailHtml(bodyLine)}</p>`,
    `<p style="margin:0 0 18px;padding:12px;background:#F5F0E6;border:1px solid #D9CFC0;font-family:monospace;font-size:13px;font-weight:700;color:#101D3A;">${escapeEmailHtml(detailLine)}</p>`,
    `<p style="margin:0;font-size:12px;color:#5A6275;">Youthasia Consultancy Services · Kolkata, West Bengal</p>`,
    `</div>`,
  ].join("");

  return { subject, text, html };
}

export async function dispatchTransactionalEmail(input: {
  recipientEmail: string;
  eventType: string;
  category: NotificationCategory;
  targetRef: string;
  recipientScope: string;
  outboxSummary: string;
  template: TransactionalEmailTemplate;
  locale?: TransactionalEmailLocale;
  updateExistingOutboxByTargetRef?: boolean;
}): Promise<{
  emailDeliveryStatus: EmailDeliveryStatus;
  providerMessageId?: string;
  outboxEvent: OutboxEventRecord;
}> {
  const cleanEmail = input.recipientEmail.trim().toLowerCase();
  const rateCheck = checkRecipientEmailRateLimit(cleanEmail);
  const apiKey = process.env.RESEND_API_KEY?.trim() ?? "";
  const fromAddress =
    process.env.YCS_EMAIL_FROM?.trim() ||
    "Youthasia Consultancy Services <notifications@ycs.org.in>";

  let emailDeliveryStatus: EmailDeliveryStatus = "QUEUED_FALLBACK";
  let providerMessageId: string | undefined;

  if (!rateCheck.allowed) {
    emailDeliveryStatus = "QUEUED_FALLBACK";
  } else if (apiKey) {
    const rendered = renderTransactionalEmail(input.template, input.locale ?? "en");
    try {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: fromAddress,
          to: [cleanEmail],
          subject: rendered.subject,
          html: rendered.html,
          text: rendered.text,
        }),
      });

      if (res.ok) {
        const data = (await res.json()) as { id?: string };
        emailDeliveryStatus = "SENT_RESEND";
        providerMessageId = data.id;
      } else {
        emailDeliveryStatus = "FAILED_RETRY";
      }
    } catch {
      emailDeliveryStatus = "FAILED_RETRY";
    }
  }

  let outboxEvent: OutboxEventRecord | null = null;
  if (input.updateExistingOutboxByTargetRef) {
    outboxEvent = updateOutboxEmailStatus({
      targetRef: input.targetRef,
      emailDeliveryStatus,
      ...(providerMessageId ? { providerMessageId } : {}),
    });
  }

  if (!outboxEvent) {
    outboxEvent = appendEmailOutboxEvent({
      eventType: input.eventType,
      category: input.category,
      targetRef: input.targetRef,
      recipientScope: input.recipientScope,
      emailDeliveryStatus,
      deliveryStatus: emailDeliveryStatus,
      ...(providerMessageId ? { providerMessageId } : {}),
      summary: input.outboxSummary,
    });
  }

  await syncOutboxEventToPostgres(outboxEvent);

  return {
    emailDeliveryStatus,
    ...(providerMessageId ? { providerMessageId } : {}),
    outboxEvent,
  };
}
