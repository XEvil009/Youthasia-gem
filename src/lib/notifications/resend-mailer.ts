import "server-only";

import { createHash } from "node:crypto";
import { isProductionStrictMode } from "@/lib/config/production-guard";
import {
  dbGetNotificationPreferencesForEmail,
  dbUpdateOutboxStatusByTargetRef,
} from "@/lib/database/scoped-queries";
import {
  DatabasePersistenceError,
  dbRecordRateLimitFailure,
  isDatabaseConfigured,
  syncOutboxEventToPostgres,
} from "@/lib/database/ycs-repository";
import {
  appendEmailOutboxEvent,
  getNotificationPreferences,
  updateOutboxEmailStatus,
} from "@/modules/platform/store";
import type {
  EmailDeliveryStatus,
  NotificationCategory,
  NotificationPreferenceRecord,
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
      kind: "password_reset";
      recipientName: string;
      resetCode: string;
    }
  | {
      kind: "application_submitted";
      recipientName: string;
      referenceCode: string;
      jobTitle: string;
      employerDisplay: string;
    }
  | {
      kind: "application_stage";
      recipientName: string;
      referenceCode: string;
      jobTitle: string;
      stage: string;
      employerDisplay?: string;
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
      kind: "enquiry_confirmation";
      recipientName: string;
      referenceCode: string;
      category: string;
    }
  | {
      kind: "enquiry_status_updated";
      recipientName: string;
      referenceCode: string;
      category: string;
      status: string;
    }
  | {
      kind: "invoice_issued";
      organizationName: string;
      invoiceNumber: string;
      totalInr: number;
      dueDate: string;
      gstRatePct?: number;
      taxRegime?: "INTRA_STATE" | "INTER_STATE";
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
    }
  | {
      kind: "job_alert_subscription_confirmed";
      industry: string;
      preferredCity?: string;
      unsubscribeUrl: string;
    }
  | {
      kind: "job_alert_new_vacancy";
      jobTitle: string;
      employerDisplay: string;
      industry: string;
      city: string;
      compensationLabel: string;
      jobUrl: string;
      unsubscribeUrl: string;
    };

const globalForMailer = globalThis as typeof globalThis & {
  __ycsMailRateWindows?: Map<string, number[]>;
};

const RATE_WINDOW_MS = 60_000;
const MAX_EMAILS_PER_WINDOW = 5;
const VALID_EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function escapeEmailHtml(raw: string): string {
  return raw
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function sanitizeHeaderText(raw: string): string {
  return raw.replace(/[\r\n]+/g, " ").trim();
}

function sanitizeResendTagValue(raw: string): string {
  const cleaned = raw.replace(/[^A-Za-z0-9_-]+/g, "_").replace(/^_+|_+$/g, "");
  return cleaned.slice(0, 64) || "general";
}

export function resolveEmailLocale(
  raw?: unknown,
  acceptLanguage?: string | null,
): TransactionalEmailLocale {
  const candidate =
    typeof raw === "string"
      ? raw.trim().toLowerCase()
      : (acceptLanguage ?? "").split(",")[0]?.trim().toLowerCase() ?? "";
  if (candidate === "bn" || candidate.startsWith("bn-")) return "bn";
  if (candidate === "hi" || candidate.startsWith("hi-")) return "hi";
  return "en";
}

function isEmailCategoryEnabled(
  prefs: NotificationPreferenceRecord,
  category: NotificationCategory,
): boolean {
  switch (category) {
    case "SECURITY":
      return true;
    case "RECRUITMENT":
      return prefs.recruitmentUpdates;
    case "HR":
      return prefs.hrPayrollUpdates;
    case "PAYROLL_FINANCE":
      return prefs.billingNotices;
    case "TRAINING":
      return prefs.trainingNotices;
    default:
      return true;
  }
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

export async function enforceRecipientEmailRateLimit(
  recipientEmail: string,
  nowMs = Date.now(),
): Promise<{ allowed: boolean; retryAfterSeconds: number }> {
  const emailHash = createHash("sha256")
    .update(recipientEmail.trim().toLowerCase(), "utf8")
    .digest("hex")
    .slice(0, 24);
  const dbRes = await dbRecordRateLimitFailure({
    scopeKey: `mail:recipient:${emailHash}`,
    windowMs: RATE_WINDOW_MS,
    maxAttempts: MAX_EMAILS_PER_WINDOW + 1,
    lockoutMs: RATE_WINDOW_MS,
    nowMs,
  });
  if (dbRes) {
    return dbRes;
  }
  if (isProductionStrictMode()) {
    throw new DatabasePersistenceError(
      "email_rate_limit",
      "PostgreSQL is required for cross-isolate email rate limiting in production.",
    );
  }
  const local = checkRecipientEmailRateLimit(recipientEmail, nowMs);
  return {
    allowed: local.allowed,
    retryAfterSeconds: local.allowed ? 0 : Math.ceil(RATE_WINDOW_MS / 1000),
  };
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

  const footerLine =
    locale === "bn"
      ? "ইউথএশিয়া কনসালটেন্সি সার্ভিসেস · কলকাতা, পশ্চিমবঙ্গ"
      : locale === "hi"
        ? "यूथएशिया कंसल्टेंसी सर्विसेज · कोलकाता, पश्चिम बंगाल"
        : "Youthasia Consultancy Services · Kolkata, West Bengal";

  let subject = "";
  let headline = "";
  let bodyLine = "";
  let detailLine = "";

  switch (template.kind) {
    case "account_verification": {
      if (locale === "bn") {
        subject = "YCS অ্যাকাউন্ট যাচাইকরণ কোড";
        headline = `নমস্কার ${template.recipientName},`;
        bodyLine =
          "আপনার ইমেইল যাচাই করতে YCS পোর্টালে নিচের ওয়ান-টাইম যাচাইকরণ কোডটি লিখুন:";
        detailLine = `যাচাইকরণ কোড: ${template.verificationCode}`;
      } else if (locale === "hi") {
        subject = "YCS खाता सत्यापन कोड";
        headline = `नमस्ते ${template.recipientName},`;
        bodyLine =
          "अपना ईमेल सत्यापित करने के लिए YCS पोर्टल में नीचे दिया गया वन-टाइम सत्यापन कोड दर्ज करें:";
        detailLine = `सत्यापन कोड: ${template.verificationCode}`;
      } else {
        subject = "YCS Portal Account Verification Code";
        headline = `Hello ${template.recipientName},`;
        bodyLine =
          "Use the one-time verification code below inside the YCS Portal to confirm your email address:";
        detailLine = `Verification Code: ${template.verificationCode}`;
      }
      break;
    }
    case "password_reset": {
      if (locale === "bn") {
        subject = "YCS পাসওয়ার্ড রিসেট কোড";
        headline = `নমস্কার ${template.recipientName},`;
        bodyLine =
          "আপনার YCS পোর্টালের পাসওয়ার্ড রিসেট করতে নিচের ৬-অঙ্কের কোডটি ব্যবহার করুন (১৫ মিনিটের জন্য বৈধ)। আপনি অনুরোধ না করলে এই ইমেইলটি উপেক্ষা করুন।";
        detailLine = `পাসওয়ার্ড রিসেট কোড: ${template.resetCode}`;
      } else if (locale === "hi") {
        subject = "YCS पासवर्ड रीसेट कोड";
        headline = `नमस्ते ${template.recipientName},`;
        bodyLine =
          "अपना YCS पोर्टल पासवर्ड रीसेट करने के लिए नीचे दिए गए 6-अंकीय कोड का उपयोग करें (15 मिनट के लिए मान्य)। यदि आपने यह अनुरोध नहीं किया है तो इस ईमेल को अनदेखा करें।";
        detailLine = `पासवर्ड रीसेट कोड: ${template.resetCode}`;
      } else {
        subject = "YCS Portal Password Reset Code";
        headline = `Hello ${template.recipientName},`;
        bodyLine =
          "Use the 6-digit security code below inside the YCS Portal to reset your password (expires in 15 minutes). Ignore this message if you did not request a reset.";
        detailLine = `Password Reset Code: ${template.resetCode}`;
      }
      break;
    }
    case "application_submitted": {
      if (locale === "bn") {
        subject = `YCS আবেদন গৃহীত হয়েছে (${template.referenceCode})`;
        headline = `নমস্কার ${template.recipientName},`;
        bodyLine = `${template.employerDisplay}-এ ${template.jobTitle} পদের জন্য আপনার আবেদনটি সফলভাবে জমা হয়েছে এবং রিক্রুটার স্ক্রিনিংয়ের জন্য নথিভুক্ত হয়েছে।`;
        detailLine = `আবেদন রেফারেন্স: ${template.referenceCode} · বর্তমান ধাপ: Submitted`;
      } else if (locale === "hi") {
        subject = `YCS आवेदन प्राप्त हुआ (${template.referenceCode})`;
        headline = `नमस्ते ${template.recipientName},`;
        bodyLine = `${template.employerDisplay} में ${template.jobTitle} पद के लिए आपका आवेदन सफलतापूर्वक प्राप्त हो गया है और रिक्रूटर स्क्रीनिंग के लिए पंजीकृत है।`;
        detailLine = `आवेदन संदर्भ: ${template.referenceCode} · वर्तमान चरण: Submitted`;
      } else {
        subject = `YCS Application Received (${template.referenceCode}) — ${template.jobTitle}`;
        headline = `Hello ${template.recipientName},`;
        bodyLine = `Your application for ${template.jobTitle} at ${template.employerDisplay} has been received and queued for recruiter screening.`;
        detailLine = `Reference: ${template.referenceCode} · Track progress in the YCS Candidate Portal.`;
      }
      break;
    }
    case "application_stage": {
      const orgSuffix = template.employerDisplay ? ` (${template.employerDisplay})` : "";
      if (locale === "bn") {
        subject = `YCS আবেদনের আপডেট (${template.referenceCode}): ${template.stage}`;
        headline = `নমস্কার ${template.recipientName},`;
        bodyLine = `${template.jobTitle}${orgSuffix} পদের জন্য আপনার আবেদন (${template.referenceCode}) এখন "${template.stage}" ধাপে রয়েছে।`;
        detailLine = "বিস্তারিত আপডেট দেখতে YCS Candidate Portal-এ সাইন ইন করুন।";
      } else if (locale === "hi") {
        subject = `YCS आवेदन अपडेट (${template.referenceCode}): ${template.stage}`;
        headline = `नमस्ते ${template.recipientName},`;
        bodyLine = `${template.jobTitle}${orgSuffix} के लिए आपका आवेदन (${template.referenceCode}) अब "${template.stage}" चरण में है।`;
        detailLine = "नवीनतम स्थिति देखने के लिए YCS Candidate Portal में साइन इन करें।";
      } else {
        subject = `YCS Application Update (${template.referenceCode}): ${template.stage}`;
        headline = `Hello ${template.recipientName},`;
        bodyLine = `Your application for ${template.jobTitle}${orgSuffix} (${template.referenceCode}) has moved to stage: ${template.stage}.`;
        detailLine = "Sign in to your YCS Candidate Portal to view updates.";
      }
      break;
    }
    case "interview_scheduled": {
      if (locale === "bn") {
        subject = `YCS সাক্ষাৎকার নির্ধারিত (${template.referenceCode})`;
        headline = `নমস্কার ${template.recipientName},`;
        bodyLine = `${template.jobTitle} পদের জন্য আপনার সাক্ষাৎকার ${template.scheduledAt} তারিখে ${template.mode} মাধ্যমে নির্ধারিত হয়েছে।`;
        detailLine = `রেফারেন্স: ${template.referenceCode} · স্থানের বা লিঙ্কের তথ্য পোর্টালে দেখুন।`;
      } else if (locale === "hi") {
        subject = `YCS साक्षात्कार निर्धारित (${template.referenceCode})`;
        headline = `नमस्ते ${template.recipientName},`;
        bodyLine = `${template.jobTitle} के लिए आपका साक्षात्कार ${template.scheduledAt} को ${template.mode} के माध्यम से निर्धारित किया गया है।`;
        detailLine = `संदर्भ: ${template.referenceCode} · विवरण YCS पोर्टल में देखें।`;
      } else {
        subject = `YCS Interview Scheduled (${template.referenceCode})`;
        headline = `Hello ${template.recipientName},`;
        bodyLine = `An interview for ${template.jobTitle} is scheduled for ${template.scheduledAt} via ${template.mode}.`;
        detailLine = `Reference: ${template.referenceCode}`;
      }
      break;
    }
    case "enquiry_confirmation": {
      if (locale === "bn") {
        subject = `YCS অনুসন্ধান নিশ্চিতকরণ (${template.referenceCode})`;
        headline = `নমস্কার ${template.recipientName},`;
        bodyLine = `আমরা "${template.category}" বিভাগে আপনার অনুসন্ধানটি পেয়েছি। আমাদের সমন্বয়কারী দল শীঘ্রই আপনার সঙ্গে যোগাযোগ করবে।`;
        detailLine = `অনুসন্ধান রেফারেন্স: ${template.referenceCode}`;
      } else if (locale === "hi") {
        subject = `YCS पूछताछ पुष्टि (${template.referenceCode})`;
        headline = `नमस्ते ${template.recipientName},`;
        bodyLine = `हमें "${template.category}" श्रेणी के अंतर्गत आपकी पूछताछ प्राप्त हो गई है। हमारी समन्वयक टीम शीघ्र ही आपसे संपर्क करेगी।`;
        detailLine = `पूछताछ संदर्भ: ${template.referenceCode}`;
      } else {
        subject = `YCS Enquiry Confirmation (${template.referenceCode})`;
        headline = `Hello ${template.recipientName},`;
        bodyLine = `Thank you for contacting Youthasia Consultancy Services. Your ${template.category} enquiry has been logged for coordinator review.`;
        detailLine = `Reference: ${template.referenceCode} · Standard response time: 1 business day.`;
      }
      break;
    }
    case "enquiry_status_updated": {
      if (locale === "bn") {
        subject = `YCS অনুসন্ধানের অবস্থা আপডেট (${template.referenceCode}): ${template.status}`;
        headline = `নমস্কার ${template.recipientName},`;
        bodyLine = `আপনার ${template.category} অনুসন্ধান (${template.referenceCode})-এর বর্তমান অবস্থা এখন: ${template.status}।`;
        detailLine = `রেফারেন্স: ${template.referenceCode}`;
      } else if (locale === "hi") {
        subject = `YCS पूछताछ स्थिति अपडेट (${template.referenceCode}): ${template.status}`;
        headline = `नमस्ते ${template.recipientName},`;
        bodyLine = `आपकी ${template.category} पूछताछ (${template.referenceCode}) की स्थिति अब "${template.status}" है।`;
        detailLine = `संदर्भ: ${template.referenceCode}`;
      } else {
        subject = `YCS Enquiry Update (${template.referenceCode}): ${template.status}`;
        headline = `Hello ${template.recipientName},`;
        bodyLine = `Your ${template.category} enquiry (${template.referenceCode}) status has been updated to: ${template.status}.`;
        detailLine = `Reference: ${template.referenceCode} · Reply to this email or contact YCS Desk if further details are needed.`;
      }
      break;
    }
    case "invoice_issued": {
      const formatted = `INR ${template.totalInr.toLocaleString("en-IN")}`;
      const rateLabel = template.gstRatePct ?? 18;
      const regimeText =
        template.taxRegime === "INTER_STATE" ? "IGST" : "CGST+SGST";
      subject = `YCS GST Tax Invoice Issued — ${template.invoiceNumber}`;
      headline = `Billing Desk — ${template.organizationName},`;
      bodyLine = `Tax invoice ${template.invoiceNumber} for ${formatted} (incl. ${rateLabel}% GST · ${regimeText}) has been issued.`;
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
    case "job_alert_subscription_confirmed": {
      const cityNote = template.preferredCity ? ` (${template.preferredCity})` : "";
      if (locale === "bn") {
        subject = `YCS জব অ্যালার্ট সক্রিয় হয়েছে — ${template.industry}`;
        headline = "নমস্কার,";
        bodyLine = `আপনি "${template.industry}"${cityNote} বিভাগের নতুন অনুমোদিত চাকরির বিজ্ঞপ্তির ইমেইল অ্যালার্টে সফলভাবে সাবস্ক্রাইব করেছেন।`;
        detailLine = `আনসাবস্ক্রাইব করতে ভিজিট করুন: ${template.unsubscribeUrl}`;
      } else if (locale === "hi") {
        subject = `YCS जॉब अलर्ट सक्रिय — ${template.industry}`;
        headline = "नमस्ते,";
        bodyLine = `आपने "${template.industry}"${cityNote} क्षेत्र की नई स्वीकृत रिक्तियों के लिए ईमेल अलर्ट की सदस्यता सफलतापूर्वक ले ली है।`;
        detailLine = `सदस्यता समाप्त करने के लिए लिंक: ${template.unsubscribeUrl}`;
      } else {
        subject = `YCS Job Alerts Active — ${template.industry}`;
        headline = "Hello,";
        bodyLine = `You are subscribed to email alerts when new verified vacancies open in ${template.industry}${cityNote}.`;
        detailLine = `Unsubscribe anytime: ${template.unsubscribeUrl}`;
      }
      break;
    }
    case "job_alert_new_vacancy": {
      if (locale === "bn") {
        subject = `নতুন চাকরি (${template.industry}): ${template.jobTitle} — ${template.city}`;
        headline = "নতুন অনুমোদিত শূন্যপদ";
        bodyLine = `${template.employerDisplay} "${template.jobTitle}" (${template.city}) পদের জন্য আবেদন গ্রহণ করছে। বেতন: ${template.compensationLabel}।`;
        detailLine = `বিস্তারিত দেখুন ও আবেদন করুন: ${template.jobUrl} · আনসাবস্ক্রাইব: ${template.unsubscribeUrl}`;
      } else if (locale === "hi") {
        subject = `नई रिक्ति (${template.industry}): ${template.jobTitle} — ${template.city}`;
        headline = "नई स्वीकृत रिक्ति";
        bodyLine = `${template.employerDisplay} "${template.jobTitle}" (${template.city}) पद के लिए आवेदन आमंत्रित कर रहा है। वेतन: ${template.compensationLabel}।`;
        detailLine = `देखें और आवेदन करें: ${template.jobUrl} · अनसब्सक्राइब: ${template.unsubscribeUrl}`;
      } else {
        subject = `New ${template.industry} Vacancy: ${template.jobTitle} (${template.city})`;
        headline = `New approved role in ${template.industry}`;
        bodyLine = `${template.employerDisplay} is hiring a ${template.jobTitle} in ${template.city}. Compensation: ${template.compensationLabel}.`;
        detailLine = `View & Apply: ${template.jobUrl} · Unsubscribe: ${template.unsubscribeUrl}`;
      }
      break;
    }
  }

  const safeSubject = sanitizeHeaderText(subject);
  const text = `${brandHeader}\n\n${headline}\n${bodyLine}\n${detailLine}\n\nSupport: hr@youthasia.example.org`;
  const html = [
    `<div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;color:#101D3A;border:1px solid #D9CFC0;padding:24px;background:#FFFFFF;">`,
    `<p style="margin:0 0 12px;font-size:12px;letter-spacing:0.08em;text-transform:uppercase;color:#8A6D1C;font-weight:700;">${escapeEmailHtml(brandHeader)}</p>`,
    `<h2 style="margin:0 0 12px;font-size:18px;color:#101D3A;">${escapeEmailHtml(safeSubject)}</h2>`,
    `<p style="margin:0 0 10px;font-size:14px;line-height:1.5;">${escapeEmailHtml(headline)}</p>`,
    `<p style="margin:0 0 12px;font-size:14px;line-height:1.5;">${escapeEmailHtml(bodyLine)}</p>`,
    `<p style="margin:0 0 18px;padding:12px;background:#F5F0E6;border:1px solid #D9CFC0;font-family:monospace;font-size:13px;font-weight:700;color:#101D3A;">${escapeEmailHtml(detailLine)}</p>`,
    `<p style="margin:0;font-size:12px;color:#5A6275;">${escapeEmailHtml(footerLine)}</p>`,
    `</div>`,
  ].join("");

  return { subject: safeSubject, text, html };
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
  respectPreference?: boolean;
  updateExistingOutboxByTargetRef?: boolean;
}): Promise<{
  emailDeliveryStatus: EmailDeliveryStatus;
  providerMessageId?: string;
  outboxEvent: OutboxEventRecord;
}> {
  const cleanEmail = sanitizeHeaderText(input.recipientEmail).toLowerCase();
  const apiKey = process.env.RESEND_API_KEY?.trim() ?? "";
  const fromAddress =
    process.env.YCS_EMAIL_FROM?.trim() ||
    "Youthasia Consultancy Services <notifications@ycs.org.in>";
  const replyToRaw = process.env.YCS_REPLY_TO?.trim() ?? "";
  const replyTo = VALID_EMAIL_RE.test(replyToRaw) ? replyToRaw : undefined;

  let emailDeliveryStatus: EmailDeliveryStatus = "QUEUED_FALLBACK";
  let providerMessageId: string | undefined;

  const dbActive = await isDatabaseConfigured();
  const resolvedPrefs = dbActive
    ? (await dbGetNotificationPreferencesForEmail(cleanEmail)).preferences
    : getNotificationPreferences(cleanEmail);

  const preferenceOptedOut =
    input.respectPreference === true &&
    !isEmailCategoryEnabled(resolvedPrefs, input.category);

  if (preferenceOptedOut) {
    emailDeliveryStatus = "NOT_APPLICABLE";
  } else if (!VALID_EMAIL_RE.test(cleanEmail)) {
    emailDeliveryStatus = "FAILED_RETRY";
  } else {
    const rateCheck = await enforceRecipientEmailRateLimit(cleanEmail);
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
            ...(replyTo ? { reply_to: replyTo } : {}),
            tags: [
              { name: "event_type", value: sanitizeResendTagValue(input.eventType) },
              { name: "category", value: sanitizeResendTagValue(input.category) },
            ],
          }),
        });

        if (res.ok) {
          const data = (await res.json().catch(() => ({}))) as { id?: string };
          emailDeliveryStatus = "SENT_RESEND";
          if (typeof data.id === "string" && data.id.trim()) {
            providerMessageId = data.id.trim();
          }
        } else {
          emailDeliveryStatus = "FAILED_RETRY";
        }
      } catch {
        emailDeliveryStatus = "FAILED_RETRY";
      }
    }
  }

  let outboxEvent: OutboxEventRecord | null = null;
  let updatedDirectlyInPostgres = false;
  if (input.updateExistingOutboxByTargetRef) {
    const nextDeliveryStatus =
      emailDeliveryStatus === "NOT_APPLICABLE"
        ? "DELIVERED_IN_APP"
        : emailDeliveryStatus;

    if (dbActive) {
      outboxEvent = await dbUpdateOutboxStatusByTargetRef({
        targetRef: input.targetRef,
        emailDeliveryStatus,
        deliveryStatus: nextDeliveryStatus,
        ...(providerMessageId ? { providerMessageId } : {}),
      });
      if (outboxEvent) {
        updatedDirectlyInPostgres = true;
      }
    } else {
      outboxEvent = updateOutboxEmailStatus({
        targetRef: input.targetRef,
        emailDeliveryStatus,
        ...(emailDeliveryStatus === "SENT_RESEND"
          ? { deliveryStatus: "SENT_RESEND" }
          : emailDeliveryStatus === "FAILED_RETRY"
            ? { deliveryStatus: "FAILED_RETRY" }
            : {}),
        ...(providerMessageId ? { providerMessageId } : {}),
      });
    }
  }

  if (!outboxEvent) {
    outboxEvent = appendEmailOutboxEvent({
      eventType: input.eventType,
      category: input.category,
      targetRef: input.targetRef,
      recipientScope: input.recipientScope,
      emailDeliveryStatus,
      deliveryStatus:
        emailDeliveryStatus === "NOT_APPLICABLE" ? "DELIVERED_IN_APP" : emailDeliveryStatus,
      ...(providerMessageId ? { providerMessageId } : {}),
      summary: input.outboxSummary,
    });
  }

  if (!updatedDirectlyInPostgres) {
    await syncOutboxEventToPostgres(outboxEvent);
  }

  return {
    emailDeliveryStatus,
    ...(providerMessageId ? { providerMessageId } : {}),
    outboxEvent,
  };
}
