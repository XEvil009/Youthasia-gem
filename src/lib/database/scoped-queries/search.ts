import "server-only";

import { executeParameterizedSql, isDatabaseConfigured } from "@/lib/database/ycs-repository";
import { dbResolveActiveEmployerOrgIds } from "./organizations";
import type { PortalSearchDomain, PortalSearchResult, SearchSessionScope } from "@/modules/platform/types";
/* ==================== SCOPED PORTAL SEARCH (PER-REQUEST SQL) ==================== */

const VALID_SEARCH_DOMAINS: readonly PortalSearchDomain[] = [
  "all",
  "jobs",
  "applications",
  "interviews",
  "requirements",
  "assignments",
  "payroll",
  "invoices",
  "attendance",
  "leave",
  "support",
  "training",
  "partners",
  "blog",
  "enquiries",
];

export async function dbSearchPortalRecords(
  scope: SearchSessionScope,
  rawQuery: string,
  domainParam = "all",
  limit = 20,
): Promise<{
  configured: boolean;
  domain: PortalSearchDomain;
  normalizedQuery: string;
  results: PortalSearchResult[];
}> {
  const domain = VALID_SEARCH_DOMAINS.includes(domainParam as PortalSearchDomain)
    ? (domainParam as PortalSearchDomain)
    : "all";
  const normalizedQuery = rawQuery.trim();

  if (!(await isDatabaseConfigured())) {
    return { configured: false, domain, normalizedQuery, results: [] };
  }

  if (normalizedQuery.length < 2) {
    return { configured: true, domain, normalizedQuery, results: [] };
  }

  const maxResults = Math.min(50, Math.max(1, Math.round(limit)));
  const likePattern = `%${normalizedQuery}%`;
  const isStaff = scope.role === "staff" || scope.role === "admin";
  const isEmployer = scope.role === "employer";
  const employerOrgIds = isEmployer ? await dbResolveActiveEmployerOrgIds(scope) : [];

  const includes = (target: Exclude<PortalSearchDomain, "all">) =>
    domain === "all" || domain === target;

  const queries: Promise<PortalSearchResult[]>[] = [];

  if (includes("jobs")) {
    queries.push(
      executeParameterizedSql(
        isStaff
          ? `SELECT id, slug, title, employer_display, city, status
             FROM private.ycs_jobs
             WHERE title ILIKE $1 OR employer_display ILIKE $1 OR city ILIKE $1 OR industry ILIKE $1
             ORDER BY published_at DESC LIMIT $2`
          : `SELECT id, slug, title, employer_display, city, status
             FROM private.ycs_jobs
             WHERE status = 'Published'
               AND (title ILIKE $1 OR employer_display ILIKE $1 OR city ILIKE $1 OR industry ILIKE $1)
             ORDER BY published_at DESC LIMIT $2`,
        [likePattern, maxResults],
        { operation: "search_jobs" },
      ).then((res) =>
        res.ok
          ? res.rows.map((r) => ({
              id: String(r.id),
              domain: "jobs" as const,
              referenceCode: String(r.id),
              title: String(r.title),
              subtitle: `${String(r.employer_display)} · ${String(r.city)}`,
              statusLabel: String(r.status),
              href: `/jobs/${String(r.slug)}`,
            }))
          : [],
      ),
    );
  }

  if (includes("blog")) {
    queries.push(
      executeParameterizedSql(
        isStaff
          ? `SELECT id, slug, title, category, status
             FROM private.ycs_blog_articles
             WHERE title ILIKE $1 OR summary ILIKE $1 OR category ILIKE $1
             ORDER BY published_at DESC LIMIT $2`
          : `SELECT id, slug, title, category, status
             FROM private.ycs_blog_articles
             WHERE status = 'published'
               AND (title ILIKE $1 OR summary ILIKE $1 OR category ILIKE $1)
             ORDER BY published_at DESC LIMIT $2`,
        [likePattern, maxResults],
        { operation: "search_blog" },
      ).then((res) =>
        res.ok
          ? res.rows.map((r) => ({
              id: String(r.id),
              domain: "blog" as const,
              referenceCode: String(r.slug),
              title: String(r.title),
              subtitle: `Insights · ${String(r.category)}`,
              statusLabel: String(r.status),
              href: `/blog/${String(r.slug)}`,
            }))
          : [],
      ),
    );
  }

  if (includes("applications")) {
    if (isStaff) {
      queries.push(
        executeParameterizedSql(
          `SELECT id, reference_code, candidate_name, job_title, employer_display, stage
           FROM private.ycs_applications
           WHERE reference_code ILIKE $1 OR job_title ILIKE $1 OR candidate_name ILIKE $1
           ORDER BY submitted_at DESC LIMIT $2`,
          [likePattern, maxResults],
          { operation: "search_staff_applications" },
        ).then((res) =>
          res.ok
            ? res.rows.map((r) => ({
                id: String(r.id),
                domain: "applications" as const,
                referenceCode: String(r.reference_code),
                title: `${String(r.candidate_name)} — ${String(r.job_title)}`,
                subtitle: String(r.employer_display),
                statusLabel: String(r.stage),
                href: `/portal`,
              }))
            : [],
        ),
      );
    } else if (scope.role === "candidate") {
      queries.push(
        executeParameterizedSql(
          `SELECT id, reference_code, candidate_name, job_title, employer_display, stage
           FROM private.ycs_applications
           WHERE (candidate_user_id = $1 OR (candidate_user_id IS NULL AND LOWER(candidate_email) = LOWER($2)))
             AND (reference_code ILIKE $3 OR job_title ILIKE $3 OR employer_display ILIKE $3)
           ORDER BY submitted_at DESC LIMIT $4`,
          [scope.userId ?? "", scope.email, likePattern, maxResults],
          { operation: "search_candidate_applications" },
        ).then((res) =>
          res.ok
            ? res.rows.map((r) => ({
                id: String(r.id),
                domain: "applications" as const,
                referenceCode: String(r.reference_code),
                title: String(r.job_title),
                subtitle: String(r.employer_display),
                statusLabel: String(r.stage),
                href: `/portal`,
              }))
            : [],
        ),
      );
    } else if (isEmployer && employerOrgIds.length > 0) {
      queries.push(
        executeParameterizedSql(
          `SELECT id, reference_code, candidate_name, job_title, employer_display, stage
           FROM private.ycs_applications
           WHERE organization_id = ANY($1::text[])
             AND stage IN ('Shortlisted', 'Interview Scheduled')
             AND (reference_code ILIKE $2 OR job_title ILIKE $2 OR candidate_name ILIKE $2)
           ORDER BY submitted_at DESC LIMIT $3`,
          [employerOrgIds, likePattern, maxResults],
          { operation: "search_employer_applications" },
        ).then((res) =>
          res.ok
            ? res.rows.map((r) => ({
                id: String(r.id),
                domain: "applications" as const,
                referenceCode: String(r.reference_code),
                title: `${String(r.candidate_name)} — ${String(r.job_title)}`,
                subtitle: String(r.employer_display),
                statusLabel: String(r.stage),
                href: `/portal`,
              }))
            : [],
        ),
      );
    }
  }

  if (includes("requirements") && (isStaff || (isEmployer && employerOrgIds.length > 0))) {
    queries.push(
      executeParameterizedSql(
        isStaff
          ? `SELECT id, reference_code, role_title, organization_name, location_city, status
             FROM private.ycs_employer_requirements
             WHERE reference_code ILIKE $1 OR role_title ILIKE $1 OR organization_name ILIKE $1
             ORDER BY submitted_at DESC LIMIT $2`
          : `SELECT id, reference_code, role_title, organization_name, location_city, status
             FROM private.ycs_employer_requirements
             WHERE organization_id = ANY($1::text[])
               AND (reference_code ILIKE $2 OR role_title ILIKE $2 OR location_city ILIKE $2)
             ORDER BY submitted_at DESC LIMIT $3`,
        isStaff ? [likePattern, maxResults] : [employerOrgIds, likePattern, maxResults],
        { operation: "search_requirements" },
      ).then((res) =>
        res.ok
          ? res.rows.map((r) => ({
              id: String(r.id),
              domain: "requirements" as const,
              referenceCode: String(r.reference_code),
              title: String(r.role_title),
              subtitle: `${String(r.organization_name)} · ${String(r.location_city)}`,
              statusLabel: String(r.status),
              href: `/portal`,
            }))
          : [],
      ),
    );
  }

  if (includes("invoices") && (isStaff || (isEmployer && employerOrgIds.length > 0))) {
    queries.push(
      executeParameterizedSql(
        isStaff
          ? `SELECT id, invoice_number, client_organization, total_inr, status
             FROM private.ycs_invoices
             WHERE invoice_number ILIKE $1 OR client_organization ILIKE $1 OR service_description ILIKE $1
             ORDER BY issued_at DESC LIMIT $2`
          : `SELECT id, invoice_number, client_organization, total_inr, status
             FROM private.ycs_invoices
             WHERE organization_id = ANY($1::text[])
               AND (invoice_number ILIKE $2 OR service_description ILIKE $2)
             ORDER BY issued_at DESC LIMIT $3`,
        isStaff ? [likePattern, maxResults] : [employerOrgIds, likePattern, maxResults],
        { operation: "search_invoices" },
      ).then((res) =>
        res.ok
          ? res.rows.map((r) => ({
              id: String(r.id),
              domain: "invoices" as const,
              referenceCode: String(r.invoice_number),
              title: `${String(r.invoice_number)} — ${String(r.client_organization)}`,
              subtitle: `INR ${Number(r.total_inr).toLocaleString("en-IN")}`,
              statusLabel: String(r.status),
              href: `/portal`,
            }))
          : [],
      ),
    );
  }

  if (includes("payroll") && (isStaff || (isEmployer && employerOrgIds.length > 0))) {
    queries.push(
      executeParameterizedSql(
        isStaff
          ? `SELECT id, reference_code, worker_name, period_label, net_payable_inr, status
             FROM private.ycs_payroll_runs
             WHERE reference_code ILIKE $1 OR worker_name ILIKE $1 OR period_label ILIKE $1
             ORDER BY reference_code DESC LIMIT $2`
          : `SELECT id, reference_code, worker_name, period_label, net_payable_inr, status
             FROM private.ycs_payroll_runs
             WHERE organization_id = ANY($1::text[])
               AND (reference_code ILIKE $2 OR worker_name ILIKE $2 OR period_label ILIKE $2)
             ORDER BY reference_code DESC LIMIT $3`,
        isStaff ? [likePattern, maxResults] : [employerOrgIds, likePattern, maxResults],
        { operation: "search_payroll" },
      ).then((res) =>
        res.ok
          ? res.rows.map((r) => ({
              id: String(r.id),
              domain: "payroll" as const,
              referenceCode: String(r.reference_code),
              title: `${String(r.worker_name)} (${String(r.period_label)})`,
              subtitle: `Net INR ${Number(r.net_payable_inr).toLocaleString("en-IN")}`,
              statusLabel: String(r.status),
              href: `/portal`,
            }))
          : [],
      ),
    );
  }

  if (includes("support")) {
    queries.push(
      executeParameterizedSql(
        isStaff
          ? `SELECT id, ticket_code, subject, category, status
             FROM private.ycs_support_tickets
             WHERE ticket_code ILIKE $1 OR subject ILIKE $1 OR requester_name ILIKE $1
             ORDER BY created_at DESC LIMIT $2`
          : `SELECT id, ticket_code, subject, category, status
             FROM private.ycs_support_tickets
             WHERE LOWER(requester_email) = LOWER($1)
               AND (ticket_code ILIKE $2 OR subject ILIKE $2)
             ORDER BY created_at DESC LIMIT $3`,
        isStaff ? [likePattern, maxResults] : [scope.email, likePattern, maxResults],
        { operation: "search_support" },
      ).then((res) =>
        res.ok
          ? res.rows.map((r) => ({
              id: String(r.id),
              domain: "support" as const,
              referenceCode: String(r.ticket_code),
              title: String(r.subject),
              subtitle: String(r.category),
              statusLabel: String(r.status),
              href: `/portal`,
            }))
          : [],
      ),
    );
  }

  if (includes("enquiries") && isStaff) {
    queries.push(
      executeParameterizedSql(
        `SELECT id, reference_code, name, category, status
         FROM private.ycs_enquiries
         WHERE reference_code ILIKE $1 OR name ILIKE $1 OR category ILIKE $1
         ORDER BY created_at DESC LIMIT $2`,
        [likePattern, maxResults],
        { operation: "search_enquiries" },
      ).then((res) =>
        res.ok
          ? res.rows.map((r) => ({
              id: String(r.id),
              domain: "enquiries" as const,
              referenceCode: String(r.reference_code),
              title: `${String(r.name)} · ${String(r.category)}`,
              subtitle: "Public Enquiry",
              statusLabel: String(r.status),
              href: `/portal`,
            }))
          : [],
      ),
    );
  }

  const settled = await Promise.all(queries);
  const results = settled.flat().slice(0, maxResults);

  return {
    configured: true,
    domain,
    normalizedQuery,
    results,
  };
}

