import {
  YCS_TRAINING_PROGRAMMES,
} from "../data";
import type {
  AuditLogEntry,
  BlogArticleCategory,
  BlogArticleRecord,
  BlogArticleStatus,
  BlogContentBlock,
  PartnerReferralRecord,
  PartnerStatus,
  SupportTicketCategory,
  SupportTicketRecord,
  SupportTicketStatus,
  TrainingRegistrationRecord,
  TrainingRegistrationStatus,
} from "../types";
import {
  getSupportStore,
  getTrainingRegStore,
  getPartnerStore,
  getAuditStore,
  getBlogStore,
  VALID_EMAIL_RE,
  ALLOWED_SUPPORT_CATEGORIES,
  nextEntityId,
  nextReferenceCode,
  appendAuditLog,
  dispatchNotificationEvent,
} from "./state";

export function listSupportTickets(): SupportTicketRecord[] {
  return [...getSupportStore()];
}

export function createSupportTicket(input: {
  requesterName?: unknown;
  requesterEmail?: unknown;
  requesterRole?: unknown;
  category?: unknown;
  subject?: unknown;
  message?: unknown;
  skipStoreInsert?: boolean;
}): { ok: true; record: SupportTicketRecord } | { ok: false; error: string } {
  const requesterName =
    typeof input.requesterName === "string" ? input.requesterName.trim() : "";
  const requesterEmail =
    typeof input.requesterEmail === "string" ? input.requesterEmail.trim() : "";
  const requesterRole =
    input.requesterRole === "Employer" ||
    input.requesterRole === "Partner" ||
    input.requesterRole === "Staff"
      ? input.requesterRole
      : "Candidate";
  const category =
    typeof input.category === "string"
      ? (input.category as SupportTicketCategory)
      : "Application Support";
  const subject = typeof input.subject === "string" ? input.subject.trim() : "";
  const message = typeof input.message === "string" ? input.message.trim() : "";

  if (requesterName.length < 2) {
    return { ok: false, error: "Requester name is required." };
  }
  if (!VALID_EMAIL_RE.test(requesterEmail)) {
    return { ok: false, error: "Please enter a valid email address." };
  }
  if (!ALLOWED_SUPPORT_CATEGORIES.includes(category)) {
    return { ok: false, error: "Invalid support category." };
  }
  if (subject.length < 4) {
    return { ok: false, error: "Ticket subject must be at least 4 characters." };
  }
  if (message.length < 10) {
    return { ok: false, error: "Please provide details (at least 10 characters)." };
  }

  const record: SupportTicketRecord = {
    id: nextEntityId("sup"),
    ticketCode: nextReferenceCode("YCS-SUP"),
    requesterName,
    requesterEmail,
    requesterRole,
    category,
    subject,
    message,
    staffReply: "",
    status: "Open",
    createdAt: new Date().toISOString(),
  };

  if (!input.skipStoreInsert) {
    getSupportStore().unshift(record);
  }
  appendAuditLog(
    record.requesterRole,
    "SUPPORT_TICKET_OPENED",
    record.ticketCode,
    `${record.requesterName} opened ticket "${record.subject}".`,
  );
  return { ok: true, record };
}

export function updateSupportTicket(
  id: string,
  updates: { status?: SupportTicketStatus; staffReply?: string },
  targetOverride?: SupportTicketRecord | null,
): SupportTicketRecord | null {
  const target =
    targetOverride !== undefined
      ? targetOverride
        ? { ...targetOverride }
        : null
      : getSupportStore().find((item) => item.id === id) ?? null;
  if (!target) return null;
  if (updates.status) target.status = updates.status;
  if (typeof updates.staffReply === "string") {
    target.staffReply = updates.staffReply.trim();
  }
  appendAuditLog(
    "Staff Support",
    "SUPPORT_TICKET_UPDATED",
    target.ticketCode,
    `Updated support ticket ${target.ticketCode} to ${target.status}.`,
  );
  dispatchNotificationEvent({
    eventType: "SUPPORT_TICKET_UPDATED",
    category: "SUPPORT",
    priority: "normal",
    title: `Support Ticket ${target.ticketCode} — ${target.status}`,
    message: target.staffReply
      ? `Coordinator replied: ${target.staffReply.slice(0, 140)}`
      : `Ticket status updated to ${target.status}.`,
    relatedRef: target.ticketCode,
    recipientEmail: target.requesterEmail,
    recipientScopeLabel: `${target.requesterRole} Requester`,
    outboxSummary: `Notified ${target.requesterRole} on ticket ${target.ticketCode} (${target.status}).`,
  });
  return target;
}

/* ==================== TRAINING REGISTRATIONS ==================== */

export function listTrainingRegistrations(): TrainingRegistrationRecord[] {
  return [...getTrainingRegStore()];
}

export function createTrainingRegistration(input: {
  programmeId?: unknown;
  learnerName?: unknown;
  learnerEmail?: unknown;
  learnerPhone?: unknown;
  city?: unknown;
  skipStoreInsert?: boolean;
}): { ok: true; record: TrainingRegistrationRecord } | { ok: false; error: string } {
  const programmeId =
    typeof input.programmeId === "string" ? input.programmeId.trim() : "";
  const programme = YCS_TRAINING_PROGRAMMES.find((p) => p.id === programmeId);
  if (!programme) {
    return { ok: false, error: "Please select a valid training programme." };
  }

  const learnerName =
    typeof input.learnerName === "string" ? input.learnerName.trim() : "";
  const learnerEmail =
    typeof input.learnerEmail === "string" ? input.learnerEmail.trim().toLowerCase() : "";
  const learnerPhone =
    typeof input.learnerPhone === "string" ? input.learnerPhone.trim() : "";
  const city = typeof input.city === "string" ? input.city.trim() : "";

  if (learnerName.length < 2) {
    return { ok: false, error: "Learner full name is required." };
  }
  if (!VALID_EMAIL_RE.test(learnerEmail)) {
    return { ok: false, error: "Please enter a valid email address." };
  }
  if (learnerPhone.length < 7) {
    return { ok: false, error: "Please enter a valid phone number." };
  }
  if (city.length < 2) {
    return { ok: false, error: "City or district is required." };
  }

  const record: TrainingRegistrationRecord = {
    id: nextEntityId("treg"),
    referenceCode: nextReferenceCode("YCS-TRN"),
    programmeId: programme.id,
    programmeTitle: programme.title,
    learnerName,
    learnerEmail,
    learnerPhone,
    city,
    status: "Enquiry Logged",
    submittedAt: new Date().toISOString(),
  };

  if (!input.skipStoreInsert) {
    getTrainingRegStore().unshift(record);
  }
  appendAuditLog(
    "Training Intake",
    "TRAINING_REGISTERED",
    record.referenceCode,
    `${record.learnerName} registered for "${record.programmeTitle}".`,
  );
  return { ok: true, record };
}

export function updateTrainingRegistrationStatus(
  id: string,
  status: TrainingRegistrationStatus,
  targetOverride?: TrainingRegistrationRecord | null,
): TrainingRegistrationRecord | null {
  const target =
    targetOverride !== undefined
      ? targetOverride
        ? { ...targetOverride }
        : null
      : getTrainingRegStore().find((item) => item.id === id) ?? null;
  if (!target) return null;
  target.status = status;
  appendAuditLog(
    "Staff Coordinator",
    "TRAINING_STATUS_UPDATED",
    target.referenceCode,
    `Updated training registration ${target.referenceCode} to ${status}.`,
  );
  dispatchNotificationEvent({
    eventType: "TRAINING_STATUS_UPDATED",
    category: "TRAINING",
    priority: "normal",
    title: `Training Cohort ${target.referenceCode} — ${status}`,
    message: `Your registration for ${target.programmeTitle} is now ${status}.`,
    relatedRef: target.referenceCode,
    recipientEmail: target.learnerEmail,
    recipientScopeLabel: "Training Applicant",
    outboxSummary: `Sent training update (${status}) for ${target.referenceCode}.`,
  });
  return target;
}

/* ==================== PARTNER REFERRALS & AUDIT LOG ==================== */

export function listPartners(): PartnerReferralRecord[] {
  return [...getPartnerStore()];
}

export function createPartnerReferral(input: {
  partnerName?: unknown;
  contactEmail?: unknown;
  region?: unknown;
  referredEntity?: unknown;
  commissionModel?: unknown;
  skipStoreInsert?: boolean;
}): { ok: true; record: PartnerReferralRecord } | { ok: false; error: string } {
  const partnerName =
    typeof input.partnerName === "string" ? input.partnerName.trim() : "";
  const contactEmail =
    typeof input.contactEmail === "string" ? input.contactEmail.trim() : "";
  const region = typeof input.region === "string" ? input.region.trim() : "";
  const referredEntity =
    typeof input.referredEntity === "string" ? input.referredEntity.trim() : "";
  const commissionModel =
    typeof input.commissionModel === "string" && input.commissionModel.trim()
      ? input.commissionModel.trim()
      : "Standard Partner Referral Schedule";

  if (partnerName.length < 2) {
    return { ok: false, error: "Partner or placement organization name is required." };
  }
  if (!VALID_EMAIL_RE.test(contactEmail)) {
    return { ok: false, error: "Valid partner contact email is required." };
  }
  if (region.length < 2) {
    return { ok: false, error: "Partner operating region is required." };
  }
  if (referredEntity.length < 2) {
    return { ok: false, error: "Referred organization or cohort summary is required." };
  }

  const record: PartnerReferralRecord = {
    id: nextEntityId("prt"),
    referenceCode: nextReferenceCode("YCS-PRT"),
    partnerName,
    contactEmail,
    region,
    referredEntity,
    commissionModel,
    status: "Pending Review",
    createdAt: new Date().toISOString(),
  };

  if (!input.skipStoreInsert) {
    getPartnerStore().unshift(record);
  }
  appendAuditLog(
    "Partner Portal",
    "PARTNER_REFERRAL_LOGGED",
    record.referenceCode,
    `${record.partnerName} logged referral: ${record.referredEntity}.`,
  );
  return { ok: true, record };
}

export function updatePartnerStatus(
  id: string,
  status: PartnerStatus,
  targetOverride?: PartnerReferralRecord | null,
): PartnerReferralRecord | null {
  const target =
    targetOverride !== undefined
      ? targetOverride
        ? { ...targetOverride }
        : null
      : getPartnerStore().find((item) => item.id === id) ?? null;
  if (!target) return null;
  target.status = status;
  appendAuditLog(
    "Admin Governance",
    "PARTNER_STATUS_UPDATED",
    target.referenceCode,
    `Updated partner referral ${target.referenceCode} to ${status}.`,
  );
  return target;
}

export function listAuditLogs(): AuditLogEntry[] {
  return [...getAuditStore()];
}

export function recordAuditEvent(
  actorRole: string,
  action: string,
  targetRef: string,
  summary: string,
): AuditLogEntry {
  return appendAuditLog(actorRole, action, targetRef, summary);
}

/* ==================== EDITORIAL & BLOG CMS ==================== */

const ALLOWED_BLOG_CATEGORIES: readonly BlogArticleCategory[] = [
  "Hiring Governance",
  "Candidate Readiness",
  "Workforce & Payroll",
  "Training & Skills",
];

const ALLOWED_BLOG_STATUSES: readonly BlogArticleStatus[] = [
  "draft",
  "in_review",
  "published",
  "archived",
];

function slugifyBlogTitle(
  title: string,
  existingSlugsOverride?: readonly string[],
): string {
  const base = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 72);
  const existing = existingSlugsOverride
    ? new Set(existingSlugsOverride)
    : new Set(getBlogStore().map((item) => item.slug));
  let candidate = base || `insight-${Date.now()}`;
  let counter = 2;
  while (existing.has(candidate)) {
    candidate = `${base}-${counter}`;
    counter += 1;
  }
  return candidate;
}

function normalizeBlogBlocks(raw: unknown, bodyFallback: string): BlogContentBlock[] {
  if (Array.isArray(raw)) {
    const cleaned: BlogContentBlock[] = [];
    for (const block of raw) {
      if (!block || typeof block !== "object") continue;
      const typed = block as { type?: unknown; text?: unknown; items?: unknown };
      if (typed.type === "heading" && typeof typed.text === "string" && typed.text.trim()) {
        cleaned.push({ type: "heading", text: typed.text.trim() });
      } else if (
        typed.type === "paragraph" &&
        typeof typed.text === "string" &&
        typed.text.trim()
      ) {
        cleaned.push({ type: "paragraph", text: typed.text.trim() });
      } else if (typed.type === "list" && Array.isArray(typed.items)) {
        const items = typed.items
          .filter((item): item is string => typeof item === "string" && item.trim().length > 0)
          .map((item) => item.trim());
        if (items.length > 0) {
          cleaned.push({ type: "list", items });
        }
      }
    }
    if (cleaned.length > 0) return cleaned;
  }

  return bodyFallback
    .split(/\n{2,}/)
    .map((chunk) => chunk.trim())
    .filter((chunk) => chunk.length > 0)
    .map((text) => ({ type: "paragraph" as const, text }));
}

export function listBlogArticles(options?: {
  includeUnpublished?: boolean;
}): BlogArticleRecord[] {
  const includeUnpublished = options?.includeUnpublished === true;
  const items = getBlogStore();
  return includeUnpublished
    ? [...items]
    : items.filter((article) => article.status === "published");
}

export function getBlogArticleBySlug(
  slug: string,
  options?: { includeUnpublished?: boolean },
): BlogArticleRecord | null {
  const found = getBlogStore().find((article) => article.slug === slug);
  if (!found) return null;
  if (!options?.includeUnpublished && found.status !== "published") {
    return null;
  }
  return found;
}

export function createBlogArticle(input: {
  title?: unknown;
  category?: unknown;
  summary?: unknown;
  bodyText?: unknown;
  blocks?: unknown;
  authorName?: unknown;
  authorRole?: unknown;
  status?: unknown;
  featured?: unknown;
  existingSlugsOverride?: readonly string[];
  skipStoreInsert?: boolean;
}): { ok: true; record: BlogArticleRecord } | { ok: false; error: string } {
  const title = typeof input.title === "string" ? input.title.trim() : "";
  const category =
    typeof input.category === "string"
      ? (input.category as BlogArticleCategory)
      : "Hiring Governance";
  const summary = typeof input.summary === "string" ? input.summary.trim() : "";
  const bodyText = typeof input.bodyText === "string" ? input.bodyText.trim() : "";
  const authorName =
    typeof input.authorName === "string" && input.authorName.trim()
      ? input.authorName.trim()
      : "YCS Editorial Desk";
  const authorRole =
    typeof input.authorRole === "string" && input.authorRole.trim()
      ? input.authorRole.trim()
      : "Recruitment Advisory";
  const status =
    typeof input.status === "string" &&
    ALLOWED_BLOG_STATUSES.includes(input.status as BlogArticleStatus)
      ? (input.status as BlogArticleStatus)
      : "draft";

  if (title.length < 6 || title.length > 160) {
    return {
      ok: false,
      error: "Article title must be between 6 and 160 characters.",
    };
  }
  if (!ALLOWED_BLOG_CATEGORIES.includes(category)) {
    return { ok: false, error: "Selected editorial category is invalid." };
  }
  if (summary.length < 20 || summary.length > 400) {
    return {
      ok: false,
      error: "Article summary must be between 20 and 400 characters.",
    };
  }

  const blocks = normalizeBlogBlocks(input.blocks, bodyText);
  if (blocks.length === 0) {
    return {
      ok: false,
      error: "Please provide at least one content paragraph or structured section.",
    };
  }

  const wordCount = blocks
    .map((block) => (block.type === "list" ? block.items.join(" ") : block.text))
    .join(" ")
    .split(/\s+/)
    .filter(Boolean).length;
  const minutes = Math.max(1, Math.ceil(wordCount / 180));
  const nowIso = new Date().toISOString();

  const record: BlogArticleRecord = {
    id: nextEntityId("blog"),
    slug: slugifyBlogTitle(title, input.existingSlugsOverride),
    title,
    category,
    summary,
    authorName,
    authorRole,
    publishedAt: nowIso.slice(0, 10),
    readTimeLabel: `${minutes} min read`,
    status,
    featured: input.featured === true,
    blocks,
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  if (!input.skipStoreInsert) {
    getBlogStore().unshift(record);
  }
  appendAuditLog(
    "Staff Editor",
    "BLOG_CREATED",
    record.slug,
    `Created ${record.status} article "${record.title}".`,
  );

  return { ok: true, record };
}

export function updateBlogArticleStatus(
  id: string,
  status: BlogArticleStatus,
  actorLabel = "Staff Editor",
  targetOverride?: BlogArticleRecord | null,
): BlogArticleRecord | null {
  if (!ALLOWED_BLOG_STATUSES.includes(status)) return null;
  const target =
    targetOverride !== undefined
      ? targetOverride
        ? { ...targetOverride }
        : null
      : getBlogStore().find((article) => article.id === id) ?? null;
  if (!target) return null;
  target.status = status;
  target.updatedAt = new Date().toISOString();
  if (status === "published") {
    target.publishedAt = target.updatedAt.slice(0, 10);
  }
  appendAuditLog(
    actorLabel,
    "BLOG_STATUS_UPDATED",
    target.slug,
    `Transitioned article "${target.title}" to ${status}.`,
  );
  return target;
}

/* ==================== HR ATTENDANCE & LEAVE LEDGER ==================== */
