import "server-only";

import { createHash, randomBytes, randomUUID, timingSafeEqual } from "node:crypto";
import type { QueryResultRow } from "pg";
import {
  executeParameterizedSql,
  isDatabaseConfigured,
  isDatabasePersistenceError,
  toIsoTimestamp,
} from "@/lib/database/ycs-repository";
import {
  dispatchTransactionalEmail,
  type TransactionalEmailLocale,
} from "@/lib/notifications/resend-mailer";
import { YCS_INDUSTRIES } from "@/modules/platform/data";
import { formatJobCompensation } from "@/modules/platform/salary";
import type { YcsJob } from "@/modules/platform/types";

export const JOB_ALERT_ALL_INDUSTRIES = "All Industries";

export const ALLOWED_JOB_ALERT_INDUSTRIES: readonly string[] = [
  JOB_ALERT_ALL_INDUSTRIES,
  ...YCS_INDUSTRIES.map((industry) => industry.name),
];

export interface JobAlertSubscriptionRecord {
  id: string;
  email: string;
  industry: string;
  preferredCity: string;
  locale: TransactionalEmailLocale;
  consentAccepted: boolean;
  status: "active" | "unsubscribed";
  createdAt: string;
  updatedAt: string;
}

interface StoredJobAlertRow extends JobAlertSubscriptionRecord {
  unsubscribeTokenHash: string;
}

interface DbJobAlertRow extends QueryResultRow {
  id: string;
  email: string;
  industry: string;
  preferred_city: string;
  locale: TransactionalEmailLocale;
  consent_accepted: boolean;
  status: "active" | "unsubscribed";
  unsubscribe_token_hash: string;
  created_at: string | Date;
  updated_at: string | Date;
}

const VALID_EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_ALERT_EMAILS_PER_PUBLISH = 50;

const globalForJobAlerts = globalThis as typeof globalThis & {
  __ycsJobAlertSubscriptions?: StoredJobAlertRow[];
};

function getMemoryJobAlerts(): StoredJobAlertRow[] {
  if (!globalForJobAlerts.__ycsJobAlertSubscriptions) {
    globalForJobAlerts.__ycsJobAlertSubscriptions = [];
  }
  return globalForJobAlerts.__ycsJobAlertSubscriptions;
}

function hashUnsubscribeToken(token: string): string {
  return createHash("sha256").update(`job_alert_unsub:${token.trim()}`, "utf8").digest("hex");
}

function mapDbRow(row: DbJobAlertRow): JobAlertSubscriptionRecord {
  return {
    id: row.id,
    email: row.email,
    industry: row.industry,
    preferredCity: row.preferred_city ?? "",
    locale: row.locale === "bn" || row.locale === "hi" ? row.locale : "en",
    consentAccepted: Boolean(row.consent_accepted),
    status: row.status === "unsubscribed" ? "unsubscribed" : "active",
    createdAt: toIsoTimestamp(row.created_at),
    updatedAt: toIsoTimestamp(row.updated_at),
  };
}

function stripHash(row: StoredJobAlertRow): JobAlertSubscriptionRecord {
  return {
    id: row.id,
    email: row.email,
    industry: row.industry,
    preferredCity: row.preferredCity,
    locale: row.locale,
    consentAccepted: row.consentAccepted,
    status: row.status,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

export function validateJobAlertInput(input: {
  email?: unknown;
  industry?: unknown;
  preferredCity?: unknown;
  consentAccepted?: unknown;
  locale?: unknown;
}):
  | {
      ok: true;
      email: string;
      industry: string;
      preferredCity: string;
      locale: TransactionalEmailLocale;
    }
  | { ok: false; error: string } {
  const email = typeof input.email === "string" ? input.email.trim().toLowerCase() : "";
  if (!VALID_EMAIL_RE.test(email) || email.length > 180) {
    return { ok: false, error: "Please enter a valid email address." };
  }

  const industry = typeof input.industry === "string" ? input.industry.trim() : "";
  if (!ALLOWED_JOB_ALERT_INDUSTRIES.includes(industry)) {
    return {
      ok: false,
      error: "Please select a valid preferred industry.",
    };
  }

  const preferredCity =
    typeof input.preferredCity === "string"
      ? input.preferredCity.trim().slice(0, 80)
      : "";

  if (input.consentAccepted !== true) {
    return {
      ok: false,
      error: "Please confirm your consent to receive job alert emails.",
    };
  }

  const locale: TransactionalEmailLocale =
    input.locale === "bn" || input.locale === "hi" ? input.locale : "en";

  return { ok: true, email, industry, preferredCity, locale };
}

export async function upsertJobAlertSubscription(input: {
  email: string;
  industry: string;
  preferredCity: string;
  locale: TransactionalEmailLocale;
}): Promise<{
  subscription: JobAlertSubscriptionRecord;
  alreadySubscribed: boolean;
  unsubscribeToken: string;
}> {
  const nowIso = new Date().toISOString();
  const id = `alert-${Date.now()}-${randomUUID().slice(0, 8)}`;
  const unsubscribeToken = randomBytes(24).toString("base64url");
  const unsubscribeTokenHash = hashUnsubscribeToken(unsubscribeToken);

  if (await isDatabaseConfigured()) {
    const existingRes = await executeParameterizedSql<Pick<DbJobAlertRow, "id" | "status">>(
      `SELECT id, status
       FROM private.ycs_job_alert_subscriptions
       WHERE email = $1 AND industry = $2
       LIMIT 1`,
      [input.email, input.industry],
      { operation: "job_alerts_find_existing" },
    );
    const wasAlreadyActive =
      existingRes.ok && existingRes.rows[0]?.status === "active";

    const upsertRes = await executeParameterizedSql<DbJobAlertRow>(
      `INSERT INTO private.ycs_job_alert_subscriptions (
         id, email, industry, preferred_city, locale, consent_accepted,
         status, unsubscribe_token_hash, created_at, updated_at
       ) VALUES ($1, $2, $3, $4, $5, true, 'active', $6, $7::timestamptz, $7::timestamptz)
       ON CONFLICT (email, industry) DO UPDATE SET
         preferred_city = EXCLUDED.preferred_city,
         locale = EXCLUDED.locale,
         consent_accepted = true,
         status = 'active',
         unsubscribe_token_hash = EXCLUDED.unsubscribe_token_hash,
         updated_at = $7::timestamptz
       RETURNING id, email, industry, preferred_city, locale, consent_accepted,
                 status, unsubscribe_token_hash, created_at, updated_at`,
      [
        id,
        input.email,
        input.industry,
        input.preferredCity,
        input.locale,
        unsubscribeTokenHash,
        nowIso,
      ],
      { operation: "job_alerts_upsert" },
    );
    if (!upsertRes.ok || !upsertRes.rows[0]) {
      throw new Error("Unable to persist job alert subscription.");
    }
    return {
      subscription: mapDbRow(upsertRes.rows[0]),
      alreadySubscribed: Boolean(wasAlreadyActive),
      unsubscribeToken,
    };
  }

  const store = getMemoryJobAlerts();
  const existingIdx = store.findIndex(
    (item) => item.email === input.email && item.industry === input.industry,
  );
  if (existingIdx >= 0) {
    const existing = store[existingIdx];
    const wasAlreadyActive = existing.status === "active";
    const updated: StoredJobAlertRow = {
      ...existing,
      preferredCity: input.preferredCity,
      locale: input.locale,
      consentAccepted: true,
      status: "active",
      unsubscribeTokenHash,
      updatedAt: nowIso,
    };
    store[existingIdx] = updated;
    return {
      subscription: stripHash(updated),
      alreadySubscribed: wasAlreadyActive,
      unsubscribeToken,
    };
  }

  const created: StoredJobAlertRow = {
    id,
    email: input.email,
    industry: input.industry,
    preferredCity: input.preferredCity,
    locale: input.locale,
    consentAccepted: true,
    status: "active",
    unsubscribeTokenHash,
    createdAt: nowIso,
    updatedAt: nowIso,
  };
  store.unshift(created);
  return {
    subscription: stripHash(created),
    alreadySubscribed: false,
    unsubscribeToken,
  };
}

export async function unsubscribeJobAlertByToken(
  rawToken: string,
): Promise<{ ok: true; subscription: JobAlertSubscriptionRecord } | { ok: false }> {
  const token = rawToken.trim();
  if (token.length < 16 || token.length > 128) {
    return { ok: false };
  }
  const tokenHash = hashUnsubscribeToken(token);
  const nowIso = new Date().toISOString();

  if (await isDatabaseConfigured()) {
    const res = await executeParameterizedSql<DbJobAlertRow>(
      `UPDATE private.ycs_job_alert_subscriptions
       SET status = 'unsubscribed', updated_at = $2::timestamptz
       WHERE unsubscribe_token_hash = $1
       RETURNING id, email, industry, preferred_city, locale, consent_accepted,
                 status, unsubscribe_token_hash, created_at, updated_at`,
      [tokenHash, nowIso],
      { operation: "job_alerts_unsubscribe" },
    );
    if (!res.ok || !res.rows[0]) {
      return { ok: false };
    }
    return { ok: true, subscription: mapDbRow(res.rows[0]) };
  }

  const store = getMemoryJobAlerts();
  const targetBuf = Buffer.from(tokenHash, "hex");
  const idx = store.findIndex((item) => {
    const itemBuf = Buffer.from(item.unsubscribeTokenHash, "hex");
    return itemBuf.length === targetBuf.length && timingSafeEqual(itemBuf, targetBuf);
  });
  if (idx < 0) return { ok: false };

  store[idx] = {
    ...store[idx],
    status: "unsubscribed",
    updatedAt: nowIso,
  };
  return { ok: true, subscription: stripHash(store[idx]) };
}

export async function listJobAlertSubscriptions(): Promise<JobAlertSubscriptionRecord[]> {
  if (await isDatabaseConfigured()) {
    const res = await executeParameterizedSql<DbJobAlertRow>(
      `SELECT id, email, industry, preferred_city, locale, consent_accepted,
              status, unsubscribe_token_hash, created_at, updated_at
       FROM private.ycs_job_alert_subscriptions
       ORDER BY created_at DESC
       LIMIT 200`,
      [],
      { operation: "job_alerts_list" },
    );
    return res.ok ? res.rows.map(mapDbRow) : [];
  }

  return getMemoryJobAlerts().map(stripHash);
}

export function buildUnsubscribeUrl(baseUrl: string, token: string): string {
  const safeBase = baseUrl.replace(/\/+$/, "");
  return `${safeBase}/jobs?unsubscribe_alert=${encodeURIComponent(token)}#job-alerts`;
}

export async function notifyJobAlertSubscribersForJob(
  job: YcsJob,
  originUrl?: string,
): Promise<{ notifiedCount: number }> {
  if (job.status !== "Published") {
    return { notifiedCount: 0 };
  }

  const baseUrl =
    originUrl?.trim() ||
    process.env.NEXT_PUBLIC_APP_URL?.trim() ||
    "https://youthasia.in";
  const jobUrl = `${baseUrl.replace(/\/+$/, "")}/jobs/${encodeURIComponent(job.slug)}`;
  const compensationLabel = formatJobCompensation(job);

  let subscribers: Array<{
    id: string;
    email: string;
    locale: TransactionalEmailLocale;
    preferredCity: string;
  }> = [];

  try {
    if (await isDatabaseConfigured()) {
      const res = await executeParameterizedSql<DbJobAlertRow>(
        `SELECT id, email, industry, preferred_city, locale, consent_accepted,
                status, unsubscribe_token_hash, created_at, updated_at
         FROM private.ycs_job_alert_subscriptions
         WHERE status = 'active'
           AND (industry = $1 OR industry = $2)
         ORDER BY updated_at DESC
         LIMIT $3`,
        [job.industry, JOB_ALERT_ALL_INDUSTRIES, MAX_ALERT_EMAILS_PER_PUBLISH],
        { operation: "job_alerts_find_for_job", throwOnError: false },
      );
      if (res.ok) {
        subscribers = res.rows.map((r) => ({
          id: r.id,
          email: r.email,
          locale: r.locale === "bn" || r.locale === "hi" ? r.locale : "en",
          preferredCity: r.preferred_city ?? "",
        }));
      }
    } else {
      subscribers = getMemoryJobAlerts()
        .filter(
          (item) =>
            item.status === "active" &&
            (item.industry === job.industry || item.industry === JOB_ALERT_ALL_INDUSTRIES),
        )
        .slice(0, MAX_ALERT_EMAILS_PER_PUBLISH)
        .map((item) => ({
          id: item.id,
          email: item.email,
          locale: item.locale,
          preferredCity: item.preferredCity,
        }));
    }
  } catch (err) {
    if (!isDatabasePersistenceError(err)) {
      return { notifiedCount: 0 };
    }
    return { notifiedCount: 0 };
  }

  const cityLower = job.city.trim().toLowerCase();
  const matched = subscribers.filter((sub) => {
    const pref = sub.preferredCity.trim().toLowerCase();
    return !pref || cityLower.includes(pref) || pref.includes(cityLower);
  });

  const seenEmails = new Set<string>();
  let notifiedCount = 0;

  for (const sub of matched) {
    if (seenEmails.has(sub.email)) continue;
    seenEmails.add(sub.email);

    try {
      await dispatchTransactionalEmail({
        recipientEmail: sub.email,
        eventType: "JOB_ALERT_NEW_VACANCY",
        category: "RECRUITMENT",
        targetRef: job.id,
        recipientScope: sub.email,
        outboxSummary: `Sent job alert for "${job.title}" (${job.industry}) to ${sub.email}.`,
        locale: sub.locale,
        template: {
          kind: "job_alert_new_vacancy",
          jobTitle: job.title,
          employerDisplay: job.employerDisplay,
          industry: job.industry,
          city: job.city,
          compensationLabel,
          jobUrl,
          unsubscribeUrl: `${baseUrl.replace(/\/+$/, "")}/jobs#job-alerts`,
        },
      });
      notifiedCount += 1;
    } catch {
      // Best-effort per recipient after job commit
    }
  }

  return { notifiedCount };
}
