import type {
  PortalSearchDomain,
  PortalSearchResult,
  SearchSessionScope,
} from "../types";
import {
  getJobStore,
  getEnquiryStore,
  getApplicationStore,
  getRequirementStore,
  getInterviewStore,
  getAssignmentStore,
  getAttendanceStore,
  getLeaveStore,
  getPayrollStore,
  getInvoiceStore,
  getSupportStore,
  getTrainingRegStore,
  getPartnerStore,
  getBlogStore,
} from "./state";
import {
  getActiveEmployerOrganizationIds,
} from "./organizations";
import {
  doesCandidateOwnApplication,
} from "./recruitment";

const SEARCH_DOMAIN_ALLOWLIST: readonly PortalSearchDomain[] = [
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

function includesNormalized(fields: readonly (string | undefined)[], queryLower: string): boolean {
  return fields.some((value) => value && value.toLowerCase().includes(queryLower));
}

export function searchPortalRecords(
  scope: SearchSessionScope,
  rawQuery: string,
  rawDomain: string = "all",
  limit = 20,
): { results: PortalSearchResult[]; domain: PortalSearchDomain; normalizedQuery: string } {
  const normalizedQuery = rawQuery.trim().slice(0, 80);
  const domain: PortalSearchDomain = SEARCH_DOMAIN_ALLOWLIST.includes(
    rawDomain as PortalSearchDomain,
  )
    ? (rawDomain as PortalSearchDomain)
    : "all";

  if (
    normalizedQuery.length < 2 ||
    scope.accountStatus === "suspended" ||
    scope.accountStatus === "pending_verification" ||
    scope.emailVerified === false
  ) {
    return { results: [], domain, normalizedQuery };
  }

  const q = normalizedQuery.toLowerCase();
  const maxItems = Math.min(Math.max(1, Math.round(limit)), 25);
  const emailLower = scope.email.trim().toLowerCase();
  const isStaffOrAdmin = scope.role === "staff" || scope.role === "admin";
  const activeEmployerOrgIds = getActiveEmployerOrganizationIds(scope);
  const isActiveEmployer = activeEmployerOrgIds.size > 0;
  const isCandidate = scope.role === "candidate";

  const results: PortalSearchResult[] = [];
  const wants = (target: Exclude<PortalSearchDomain, "all">) =>
    domain === "all" || domain === target;

  if (wants("jobs")) {
    for (const job of getJobStore()) {
      const visible =
        isStaffOrAdmin ||
        job.status === "Published" ||
        (isActiveEmployer && Boolean(job.organizationId && activeEmployerOrgIds.has(job.organizationId)));
      if (!visible) continue;
      if (includesNormalized([job.title, job.employerDisplay, job.city, job.industry, job.slug], q)) {
        results.push({
          id: job.id,
          domain: "jobs",
          referenceCode: job.slug,
          title: job.title,
          subtitle: `${job.employerDisplay} · ${job.city} · ${job.workMode}`,
          statusLabel: job.status,
          href: `/jobs/${job.slug}`,
        });
      }
    }
  }

  if (wants("blog")) {
    for (const article of getBlogStore()) {
      const visible = isStaffOrAdmin || article.status === "published";
      if (!visible) continue;
      if (includesNormalized([article.title, article.category, article.summary, article.slug], q)) {
        results.push({
          id: article.id,
          domain: "blog",
          referenceCode: article.slug,
          title: article.title,
          subtitle: `${article.category} · ${article.publishedAt}`,
          statusLabel: article.status,
          href: article.status === "published" ? `/blog/${article.slug}` : "/portal",
        });
      }
    }
  }

  const ownApplicationIds = new Set<string>();
  const allApps = getApplicationStore();
  if (isCandidate) {
    for (const app of allApps) {
      if (doesCandidateOwnApplication(app, { userId: scope.userId, email: emailLower })) {
        ownApplicationIds.add(app.id);
      }
    }
  }

  if (wants("applications")) {
    for (const app of allApps) {
      const visible =
        isStaffOrAdmin ||
        (isActiveEmployer &&
          Boolean(app.organizationId && activeEmployerOrgIds.has(app.organizationId)) &&
          (app.stage === "Shortlisted" || app.stage === "Interview Scheduled")) ||
        (isCandidate &&
          doesCandidateOwnApplication(app, { userId: scope.userId, email: emailLower }));
      if (!visible) continue;
      if (
        includesNormalized(
          [app.referenceCode, app.candidateName, app.jobTitle, app.employerDisplay, app.currentLocation],
          q,
        )
      ) {
        results.push({
          id: app.id,
          domain: "applications",
          referenceCode: app.referenceCode,
          title: `${app.candidateName} — ${app.jobTitle}`,
          subtitle: `${app.employerDisplay} · ${app.currentLocation}`,
          statusLabel: app.stage,
          href: "/portal",
        });
      }
    }
  }

  if (wants("interviews")) {
    for (const item of getInterviewStore()) {
      const visible =
        isStaffOrAdmin ||
        (isActiveEmployer && Boolean(item.organizationId && activeEmployerOrgIds.has(item.organizationId))) ||
        (isCandidate && ownApplicationIds.has(item.applicationId));
      if (!visible) continue;
      if (
        includesNormalized(
          [item.referenceCode, item.candidateName, item.jobTitle, item.employerDisplay, item.interviewer],
          q,
        )
      ) {
        results.push({
          id: item.id,
          domain: "interviews",
          referenceCode: item.referenceCode,
          title: `${item.candidateName} — ${item.jobTitle}`,
          subtitle: `${item.scheduledAt.replace("T", " ")} · ${item.mode}`,
          statusLabel: item.status,
          href: "/portal",
        });
      }
    }
  }

  if (wants("requirements")) {
    for (const req of getRequirementStore()) {
      const visible =
        isStaffOrAdmin ||
        (isActiveEmployer && Boolean(req.organizationId && activeEmployerOrgIds.has(req.organizationId))) ||
        (scope.role === "employer" &&
          scope.accountStatus === "pending_review" &&
          Boolean(scope.organizationId) &&
          req.organizationId === scope.organizationId &&
          req.contactEmail.toLowerCase() === emailLower);
      if (!visible) continue;
      if (
        includesNormalized(
          [req.referenceCode, req.organizationName, req.roleTitle, req.locationCity, req.serviceModel],
          q,
        )
      ) {
        results.push({
          id: req.id,
          domain: "requirements",
          referenceCode: req.referenceCode,
          title: `${req.roleTitle} (${req.headcount})`,
          subtitle: `${req.organizationName} · ${req.locationCity}`,
          statusLabel: req.status,
          href: "/portal",
        });
      }
    }
  }

  if (wants("assignments")) {
    for (const asg of getAssignmentStore()) {
      const visible =
        isStaffOrAdmin ||
        (isActiveEmployer && Boolean(asg.organizationId && activeEmployerOrgIds.has(asg.organizationId))) ||
        (isCandidate && asg.workerEmail?.toLowerCase() === emailLower);
      if (!visible) continue;
      if (
        includesNormalized(
          [asg.referenceCode, asg.workerName, asg.clientOrganization, asg.roleTitle, asg.worksiteCity],
          q,
        )
      ) {
        results.push({
          id: asg.id,
          domain: "assignments",
          referenceCode: asg.referenceCode,
          title: `${asg.workerName} · ${asg.roleTitle}`,
          subtitle: `${asg.clientOrganization} · ${asg.worksiteCity}`,
          statusLabel: asg.status,
          href: "/portal",
        });
      }
    }
  }

  if (wants("payroll")) {
    for (const pay of getPayrollStore()) {
      const visible =
        isStaffOrAdmin ||
        (isActiveEmployer && Boolean(pay.organizationId && activeEmployerOrgIds.has(pay.organizationId)));
      if (!visible) continue;
      if (
        includesNormalized(
          [pay.referenceCode, pay.workerName, pay.clientOrganization, pay.periodLabel],
          q,
        )
      ) {
        results.push({
          id: pay.id,
          domain: "payroll",
          referenceCode: pay.referenceCode,
          title: `${pay.workerName} · ${pay.periodLabel}`,
          subtitle: `${pay.clientOrganization} · ${pay.presentDays}/${pay.payableDays}d`,
          statusLabel: pay.status,
          href: "/portal",
        });
      }
    }
  }

  if (wants("invoices")) {
    for (const inv of getInvoiceStore()) {
      const visible =
        isStaffOrAdmin ||
        (isActiveEmployer && Boolean(inv.organizationId && activeEmployerOrgIds.has(inv.organizationId)));
      if (!visible) continue;
      if (
        includesNormalized(
          [inv.invoiceNumber, inv.clientOrganization, inv.serviceDescription],
          q,
        )
      ) {
        results.push({
          id: inv.id,
          domain: "invoices",
          referenceCode: inv.invoiceNumber,
          title: `${inv.invoiceNumber} — ${inv.clientOrganization}`,
          subtitle: inv.serviceDescription,
          statusLabel: inv.status,
          href: "/portal",
        });
      }
    }
  }

  if (wants("attendance")) {
    for (const att of getAttendanceStore()) {
      const visible =
        isStaffOrAdmin ||
        (isActiveEmployer && Boolean(att.organizationId && activeEmployerOrgIds.has(att.organizationId))) ||
        (isCandidate && att.workerEmail?.toLowerCase() === emailLower);
      if (!visible) continue;
      if (
        includesNormalized(
          [att.referenceCode, att.workerName, att.clientOrganization, att.workDate, att.periodLabel],
          q,
        )
      ) {
        results.push({
          id: att.id,
          domain: "attendance",
          referenceCode: att.referenceCode,
          title: `${att.workerName} · ${att.workDate}`,
          subtitle: `${att.clientOrganization} · ${att.periodLabel}`,
          statusLabel: att.status,
          href: "/portal",
        });
      }
    }
  }

  if (wants("leave")) {
    for (const lev of getLeaveStore()) {
      const visible =
        isStaffOrAdmin ||
        (isActiveEmployer && Boolean(lev.organizationId && activeEmployerOrgIds.has(lev.organizationId))) ||
        (isCandidate && lev.requesterEmail.toLowerCase() === emailLower);
      if (!visible) continue;
      if (
        includesNormalized(
          [lev.referenceCode, lev.workerName, lev.clientOrganization, lev.leaveType, lev.startDate],
          q,
        )
      ) {
        results.push({
          id: lev.id,
          domain: "leave",
          referenceCode: lev.referenceCode,
          title: `${lev.workerName} · ${lev.leaveType} (${lev.daysRequested}d)`,
          subtitle: `${lev.clientOrganization} · ${lev.startDate}`,
          statusLabel: lev.status,
          href: "/portal",
        });
      }
    }
  }

  if (wants("support")) {
    for (const ticket of getSupportStore()) {
      const visible =
        isStaffOrAdmin || ticket.requesterEmail.toLowerCase() === emailLower;
      if (!visible) continue;
      if (includesNormalized([ticket.ticketCode, ticket.subject, ticket.category], q)) {
        results.push({
          id: ticket.id,
          domain: "support",
          referenceCode: ticket.ticketCode,
          title: ticket.subject,
          subtitle: `${ticket.category} · ${ticket.requesterRole}`,
          statusLabel: ticket.status,
          href: "/portal",
        });
      }
    }
  }

  if (wants("training")) {
    for (const reg of getTrainingRegStore()) {
      const visible =
        isStaffOrAdmin ||
        (isCandidate && reg.learnerEmail.toLowerCase() === emailLower);
      if (!visible) continue;
      if (
        includesNormalized(
          [reg.referenceCode, reg.programmeTitle, reg.learnerName, reg.city],
          q,
        )
      ) {
        results.push({
          id: reg.id,
          domain: "training",
          referenceCode: reg.referenceCode,
          title: reg.programmeTitle,
          subtitle: `${reg.learnerName} · ${reg.city}`,
          statusLabel: reg.status,
          href: "/portal",
        });
      }
    }
  }

  if (wants("partners") && isStaffOrAdmin) {
    for (const prt of getPartnerStore()) {
      if (
        includesNormalized(
          [prt.referenceCode, prt.partnerName, prt.region, prt.referredEntity],
          q,
        )
      ) {
        results.push({
          id: prt.id,
          domain: "partners",
          referenceCode: prt.referenceCode,
          title: prt.partnerName,
          subtitle: `${prt.region} · ${prt.referredEntity}`,
          statusLabel: prt.status,
          href: "/portal",
        });
      }
    }
  }

  if (wants("enquiries") && isStaffOrAdmin) {
    for (const enq of getEnquiryStore()) {
      if (includesNormalized([enq.referenceCode, enq.name, enq.category], q)) {
        results.push({
          id: enq.id,
          domain: "enquiries",
          referenceCode: enq.referenceCode,
          title: `${enq.name} · ${enq.category}`,
          subtitle: `Logged ${enq.createdAt.slice(0, 10)}`,
          statusLabel: enq.status,
          href: "/portal",
        });
      }
    }
  }

  return {
    results: results.slice(0, maxItems),
    domain,
    normalizedQuery,
  };
}

/* ==================== IN-APP NOTIFICATIONS, PREFERENCES & OUTBOX ==================== */
