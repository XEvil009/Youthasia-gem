import "server-only";

import type { QueryResultRow } from "pg";
import {
  executeParameterizedSql,
  isDatabaseConfigured,
  mapInvoiceRow,
  mapPaymentOrderRow,
  mapPayrollRow,
  toIsoDate,
  toIsoTimestamp,
} from "@/lib/database/ycs-repository";
import { summarizeAttendanceEntries } from "@/modules/platform/store";
import type {
  AssignmentAttendanceSummary,
  AttendanceLedgerRecord,
  AuditLogEntry,
  BlogArticleRecord,
  BlogContentBlock,
  DocumentRecord,
  EmployerRequirementRecord,
  EnquiryRecord,
  InAppNotificationRecord,
  InterviewRecord,
  InvoiceRecord,
  JobApplicationRecord,
  LeaveRequestRecord,
  NotificationPreferenceRecord,
  OrganizationRecord,
  OutboxEventRecord,
  PartnerReferralRecord,
  PaymentOrderRecord,
  PayrollRecord,
  PortalSearchDomain,
  PortalSearchResult,
  SearchSessionScope,
  StaffingAssignmentRecord,
  SupportTicketRecord,
  TrainingRegistrationRecord,
  YcsJob,
} from "@/modules/platform/types";

function hasServiceStorageConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() &&
      process.env.SUPABASE_SERVICE_ROLE_KEY?.trim(),
  );
}

function mapOrganizationRow(r: QueryResultRow): OrganizationRecord {
  return {
    id: String(r.id),
    displayName: String(r.display_name),
    legalName: String(r.legal_name),
    status: r.status as OrganizationRecord["status"],
    verificationStatus: r.verification_status as OrganizationRecord["verificationStatus"],
    ...(r.created_by_user_id ? { createdByUserId: String(r.created_by_user_id) } : {}),
    createdAt: toIsoTimestamp(r.created_at),
  };
}

function mapJobRow(r: QueryResultRow): YcsJob {
  return {
    id: String(r.id),
    slug: String(r.slug),
    title: String(r.title),
    ...(r.organization_id ? { organizationId: String(r.organization_id) } : {}),
    employerDisplay: String(r.employer_display),
    industry: String(r.industry),
    city: String(r.city),
    state: String(r.state),
    workMode: r.work_mode as YcsJob["workMode"],
    employmentType: r.employment_type as YcsJob["employmentType"],
    experienceLevel: r.experience_level as YcsJob["experienceLevel"],
    experienceRange: String(r.experience_range),
    salaryMinInr: r.salary_min_inr === null ? null : Number(r.salary_min_inr),
    salaryMaxInr: r.salary_max_inr === null ? null : Number(r.salary_max_inr),
    compensationPeriod: r.compensation_period as YcsJob["compensationPeriod"],
    salaryDisclosed: Boolean(r.salary_disclosed),
    publishedAt: toIsoDate(r.published_at),
    closingDate: toIsoDate(r.closing_date),
    status: r.status as YcsJob["status"],
    summary: String(r.summary),
    responsibilities: Array.isArray(r.responsibilities)
      ? (r.responsibilities as string[])
      : [],
    qualifications: Array.isArray(r.qualifications)
      ? (r.qualifications as string[])
      : [],
    requiredDocuments: Array.isArray(r.required_documents)
      ? (r.required_documents as string[])
      : [],
    featured: Boolean(r.featured),
  };
}

function mapEnquiryRow(r: QueryResultRow): EnquiryRecord {
  return {
    id: String(r.id),
    referenceCode: String(r.reference_code),
    name: String(r.name),
    email: String(r.email),
    phone: String(r.phone),
    category: r.category as EnquiryRecord["category"],
    message: String(r.message),
    consentAccepted: Boolean(r.consent_accepted),
    status: r.status as EnquiryRecord["status"],
    createdAt: toIsoTimestamp(r.created_at),
  };
}

function mapApplicationRow(r: QueryResultRow): JobApplicationRecord {
  return {
    id: String(r.id),
    referenceCode: String(r.reference_code),
    jobId: String(r.job_id),
    jobSlug: String(r.job_slug),
    jobTitle: String(r.job_title),
    ...(r.organization_id ? { organizationId: String(r.organization_id) } : {}),
    employerDisplay: String(r.employer_display),
    candidateName: String(r.candidate_name),
    candidateEmail: String(r.candidate_email),
    ...(r.candidate_user_id ? { candidateUserId: String(r.candidate_user_id) } : {}),
    candidatePhone: String(r.candidate_phone),
    currentLocation: String(r.current_location),
    experienceYears: String(r.experience_years),
    noticePeriod: String(r.notice_period),
    cvSummary: String(r.cv_summary),
    consentAccepted: Boolean(r.consent_accepted),
    stage: r.stage as JobApplicationRecord["stage"],
    submittedAt: toIsoTimestamp(r.submitted_at),
  };
}

function mapRequirementRow(r: QueryResultRow): EmployerRequirementRecord {
  return {
    id: String(r.id),
    referenceCode: String(r.reference_code),
    ...(r.organization_id ? { organizationId: String(r.organization_id) } : {}),
    organizationName: String(r.organization_name),
    contactName: String(r.contact_name),
    contactEmail: String(r.contact_email),
    contactPhone: String(r.contact_phone),
    roleTitle: String(r.role_title),
    serviceModel: String(r.service_model),
    workMode: r.work_mode as EmployerRequirementRecord["workMode"],
    headcount: Number(r.headcount),
    locationCity: String(r.location_city),
    budgetSummary: String(r.budget_summary),
    notes: String(r.notes),
    consentAccepted: Boolean(r.consent_accepted),
    status: r.status as EmployerRequirementRecord["status"],
    submittedAt: toIsoTimestamp(r.submitted_at),
  };
}

function mapInterviewRow(r: QueryResultRow): InterviewRecord {
  return {
    id: String(r.id),
    referenceCode: String(r.reference_code),
    applicationId: String(r.application_id),
    candidateName: String(r.candidate_name),
    jobTitle: String(r.job_title),
    ...(r.organization_id ? { organizationId: String(r.organization_id) } : {}),
    employerDisplay: String(r.employer_display),
    scheduledAt: String(r.scheduled_at),
    mode: r.mode as InterviewRecord["mode"],
    locationOrLink: String(r.location_or_link),
    interviewer: String(r.interviewer),
    status: r.status as InterviewRecord["status"],
    outcomeNotes: String(r.outcome_notes ?? ""),
  };
}

function mapAssignmentRow(r: QueryResultRow): StaffingAssignmentRecord {
  return {
    id: String(r.id),
    referenceCode: String(r.reference_code),
    workerName: String(r.worker_name),
    ...(r.worker_email ? { workerEmail: String(r.worker_email) } : {}),
    ...(r.organization_id ? { organizationId: String(r.organization_id) } : {}),
    clientOrganization: String(r.client_organization),
    roleTitle: String(r.role_title),
    worksiteCity: String(r.worksite_city),
    employerOfRecordNote: String(r.employer_of_record_note),
    startDate: toIsoDate(r.start_date),
    monthlyGrossInr: Number(r.monthly_gross_inr),
    status: r.status as StaffingAssignmentRecord["status"],
  };
}

function mapAttendanceRow(r: QueryResultRow): AttendanceLedgerRecord {
  return {
    id: String(r.id),
    referenceCode: String(r.reference_code),
    assignmentId: String(r.assignment_id),
    workerName: String(r.worker_name),
    ...(r.worker_email ? { workerEmail: String(r.worker_email) } : {}),
    ...(r.organization_id ? { organizationId: String(r.organization_id) } : {}),
    clientOrganization: String(r.client_organization),
    periodLabel: String(r.period_label),
    workDate: toIsoDate(r.work_date),
    status: r.status as AttendanceLedgerRecord["status"],
    source: r.source as AttendanceLedgerRecord["source"],
    note: String(r.note),
    reviewedBy: String(r.reviewed_by),
    updatedAt: toIsoTimestamp(r.updated_at),
  };
}

function mapLeaveRow(r: QueryResultRow): LeaveRequestRecord {
  return {
    id: String(r.id),
    referenceCode: String(r.reference_code),
    assignmentId: String(r.assignment_id),
    requesterEmail: String(r.requester_email),
    workerName: String(r.worker_name),
    ...(r.organization_id ? { organizationId: String(r.organization_id) } : {}),
    clientOrganization: String(r.client_organization),
    leaveType: r.leave_type as LeaveRequestRecord["leaveType"],
    startDate: toIsoDate(r.start_date),
    endDate: toIsoDate(r.end_date),
    daysRequested: Number(r.days_requested),
    reasonSummary: String(r.reason_summary),
    status: r.status as LeaveRequestRecord["status"],
    reviewedBy: String(r.reviewed_by ?? ""),
    reviewedAt: r.reviewed_at ? toIsoTimestamp(r.reviewed_at) : "",
    createdAt: toIsoTimestamp(r.created_at),
  };
}

function mapSupportTicketRow(r: QueryResultRow): SupportTicketRecord {
  return {
    id: String(r.id),
    ticketCode: String(r.ticket_code),
    requesterName: String(r.requester_name),
    requesterEmail: String(r.requester_email),
    requesterRole: r.requester_role as SupportTicketRecord["requesterRole"],
    category: r.category as SupportTicketRecord["category"],
    subject: String(r.subject),
    message: String(r.message),
    staffReply: String(r.staff_reply ?? ""),
    status: r.status as SupportTicketRecord["status"],
    createdAt: toIsoTimestamp(r.created_at),
  };
}

function mapTrainingRow(r: QueryResultRow): TrainingRegistrationRecord {
  return {
    id: String(r.id),
    referenceCode: String(r.reference_code),
    programmeId: String(r.programme_id),
    programmeTitle: String(r.programme_title),
    learnerName: String(r.learner_name),
    learnerEmail: String(r.learner_email),
    learnerPhone: String(r.learner_phone),
    city: String(r.city),
    status: r.status as TrainingRegistrationRecord["status"],
    submittedAt: toIsoTimestamp(r.submitted_at),
  };
}

function mapPartnerRow(r: QueryResultRow): PartnerReferralRecord {
  return {
    id: String(r.id),
    referenceCode: String(r.reference_code),
    partnerName: String(r.partner_name),
    contactEmail: String(r.contact_email),
    region: String(r.region),
    referredEntity: String(r.referred_entity),
    commissionModel: String(r.commission_model),
    status: r.status as PartnerReferralRecord["status"],
    createdAt: toIsoTimestamp(r.created_at),
  };
}

function mapBlogRow(r: QueryResultRow): BlogArticleRecord {
  return {
    id: String(r.id),
    slug: String(r.slug),
    title: String(r.title),
    category: r.category as BlogArticleRecord["category"],
    summary: String(r.summary),
    authorName: String(r.author_name),
    authorRole: String(r.author_role),
    publishedAt: toIsoDate(r.published_at),
    readTimeLabel: String(r.read_time_label),
    status: r.status as BlogArticleRecord["status"],
    featured: Boolean(r.featured),
    blocks: Array.isArray(r.blocks) ? (r.blocks as BlogContentBlock[]) : [],
    createdAt: toIsoTimestamp(r.created_at),
    updatedAt: toIsoTimestamp(r.updated_at),
  };
}

function mapNotificationRow(r: QueryResultRow): InAppNotificationRecord {
  return {
    id: String(r.id),
    referenceCode: String(r.reference_code),
    ...(r.recipient_email ? { recipientEmail: String(r.recipient_email) } : {}),
    ...(r.recipient_role
      ? { recipientRole: r.recipient_role as InAppNotificationRecord["recipientRole"] }
      : {}),
    ...(r.recipient_org_id ? { recipientOrgId: String(r.recipient_org_id) } : {}),
    ...(r.recipient_org ? { recipientOrg: String(r.recipient_org) } : {}),
    category: r.category as InAppNotificationRecord["category"],
    priority: r.priority as InAppNotificationRecord["priority"],
    title: String(r.title),
    message: String(r.message),
    targetHref: String(r.target_href),
    relatedRef: String(r.related_ref),
    isRead: Boolean(r.is_read),
    createdAt: toIsoTimestamp(r.created_at),
    ...(r.read_at ? { readAt: toIsoTimestamp(r.read_at) } : {}),
  };
}

function mapDocumentRow(r: QueryResultRow): DocumentRecord {
  return {
    id: String(r.id),
    referenceCode: String(r.reference_code),
    bucket: r.bucket as DocumentRecord["bucket"],
    objectKey: String(r.object_key),
    fileName: String(r.file_name),
    mimeType: String(r.mime_type),
    sizeBytes: Number(r.size_bytes),
    category: r.category as DocumentRecord["category"],
    ownerEmail: String(r.owner_email),
    ...(r.organization_id ? { organizationId: String(r.organization_id) } : {}),
    organizationName: String(r.organization_name ?? ""),
    relatedRef: String(r.related_ref ?? ""),
    sha256Checksum: String(r.sha256_checksum ?? ""),
    storageMode: hasServiceStorageConfigured()
      ? "supabase_signed"
      : "server_verified_vault",
    uploadedAt: toIsoTimestamp(r.uploaded_at),
  };
}

/* ==================== TENANT MEMBERSHIP RESOLUTION (ORG-ID ONLY) ==================== */

export async function dbResolveActiveEmployerOrgIds(
  scope: SearchSessionScope,
): Promise<string[]> {
  if (scope.role !== "employer") return [];

  const orgIds = new Set<string>();
  if (scope.userId) {
    const res = await executeParameterizedSql<{ id: string }>(
      `SELECT o.id
       FROM private.ycs_organizations o
       JOIN private.ycs_organization_memberships m
         ON m.organization_id = o.id
       WHERE m.user_id = $1
         AND m.status = 'active'
         AND o.status = 'active'`,
      [scope.userId],
      { operation: "resolve_employer_org_memberships" },
    );
    if (res.ok) {
      for (const row of res.rows) {
        if (row.id) orgIds.add(String(row.id));
      }
      if (orgIds.size > 0) {
        return [...orgIds];
      }
    }
  }

  // Fallback for primary active session org bound cleanly by organizationId
  const candidateIds = new Set<string>();
  for (const mem of scope.organizationMemberships ?? []) {
    if (mem.status === "active" && mem.organizationId) {
      candidateIds.add(mem.organizationId);
    }
  }
  if (scope.organizationId && scope.accountStatus === "active") {
    candidateIds.add(scope.organizationId);
  }
  if (candidateIds.size === 0) return [];

  const verifyRes = await executeParameterizedSql<{ id: string }>(
    `SELECT id
     FROM private.ycs_organizations
     WHERE id = ANY($1::text[])
       AND status = 'active'`,
    [[...candidateIds]],
    { operation: "verify_employer_org_status" },
  );
  if (!verifyRes.ok) return [];
  return verifyRes.rows.map((r) => String(r.id));
}

export async function dbListScopedOrganizations(
  scope: SearchSessionScope,
): Promise<{ configured: boolean; organizations: OrganizationRecord[] }> {
  if (!(await isDatabaseConfigured())) {
    return { configured: false, organizations: [] };
  }

  if (scope.role === "staff" || scope.role === "admin") {
    const res = await executeParameterizedSql(
      `SELECT id, display_name, legal_name, status, verification_status,
              created_by_user_id, created_at
       FROM private.ycs_organizations
       ORDER BY created_at DESC`,
      [],
      { operation: "list_all_organizations" },
    );
    return {
      configured: true,
      organizations: res.ok ? res.rows.map(mapOrganizationRow) : [],
    };
  }

  if (scope.role === "employer") {
    const orgIds = await dbResolveActiveEmployerOrgIds(scope);
    if (orgIds.length === 0) {
      return { configured: true, organizations: [] };
    }
    const res = await executeParameterizedSql(
      `SELECT id, display_name, legal_name, status, verification_status,
              created_by_user_id, created_at
       FROM private.ycs_organizations
       WHERE id = ANY($1::text[])
       ORDER BY created_at DESC`,
      [orgIds],
      { operation: "list_scoped_organizations" },
    );
    return {
      configured: true,
      organizations: res.ok ? res.rows.map(mapOrganizationRow) : [],
    };
  }

  return { configured: true, organizations: [] };
}

export async function dbFindOrganizationById(
  orgId: string,
): Promise<{ configured: boolean; organization: OrganizationRecord | null }> {
  if (!(await isDatabaseConfigured())) {
    return { configured: false, organization: null };
  }
  const res = await executeParameterizedSql(
    `SELECT id, display_name, legal_name, status, verification_status,
            created_by_user_id, created_at
     FROM private.ycs_organizations
     WHERE id = $1
     LIMIT 1`,
    [orgId],
    { operation: "find_organization_by_id" },
  );
  return {
    configured: true,
    organization: res.ok && res.rows[0] ? mapOrganizationRow(res.rows[0]) : null,
  };
}

/* ==================== PUBLIC CATALOG & BLOG QUERIES ==================== */

export async function dbListJobs(options: {
  includeUnpublished: boolean;
}): Promise<{ configured: boolean; jobs: YcsJob[] }> {
  if (!(await isDatabaseConfigured())) {
    return { configured: false, jobs: [] };
  }
  const sql = options.includeUnpublished
    ? `SELECT id, slug, title, organization_id, employer_display, industry, city, state,
              work_mode, employment_type, experience_level, experience_range,
              salary_min_inr, salary_max_inr, compensation_period, salary_disclosed,
              published_at, closing_date, status, summary, responsibilities,
              qualifications, required_documents, featured
       FROM private.ycs_jobs
       ORDER BY published_at DESC, id ASC`
    : `SELECT id, slug, title, organization_id, employer_display, industry, city, state,
              work_mode, employment_type, experience_level, experience_range,
              salary_min_inr, salary_max_inr, compensation_period, salary_disclosed,
              published_at, closing_date, status, summary, responsibilities,
              qualifications, required_documents, featured
       FROM private.ycs_jobs
       WHERE status = 'Published'
       ORDER BY published_at DESC, id ASC`;
  const res = await executeParameterizedSql(sql, [], { operation: "list_jobs" });
  return {
    configured: true,
    jobs: res.ok ? res.rows.map(mapJobRow) : [],
  };
}

export async function dbGetPublishedJobBySlug(
  slug: string,
): Promise<{ configured: boolean; job: YcsJob | null }> {
  if (!(await isDatabaseConfigured())) {
    return { configured: false, job: null };
  }
  const res = await executeParameterizedSql(
    `SELECT id, slug, title, organization_id, employer_display, industry, city, state,
            work_mode, employment_type, experience_level, experience_range,
            salary_min_inr, salary_max_inr, compensation_period, salary_disclosed,
            published_at, closing_date, status, summary, responsibilities,
            qualifications, required_documents, featured
     FROM private.ycs_jobs
     WHERE slug = $1 AND status = 'Published'
     LIMIT 1`,
    [slug],
    { operation: "get_published_job_by_slug" },
  );
  return {
    configured: true,
    job: res.ok && res.rows[0] ? mapJobRow(res.rows[0]) : null,
  };
}

export async function dbGetJobById(
  id: string,
): Promise<{ configured: boolean; job: YcsJob | null }> {
  if (!(await isDatabaseConfigured())) {
    return { configured: false, job: null };
  }
  const res = await executeParameterizedSql(
    `SELECT id, slug, title, organization_id, employer_display, industry, city, state,
            work_mode, employment_type, experience_level, experience_range,
            salary_min_inr, salary_max_inr, compensation_period, salary_disclosed,
            published_at, closing_date, status, summary, responsibilities,
            qualifications, required_documents, featured
     FROM private.ycs_jobs
     WHERE id = $1
     LIMIT 1`,
    [id],
    { operation: "get_job_by_id" },
  );
  return {
    configured: true,
    job: res.ok && res.rows[0] ? mapJobRow(res.rows[0]) : null,
  };
}

export async function dbListBlogArticles(options: {
  includeUnpublished: boolean;
}): Promise<{ configured: boolean; articles: BlogArticleRecord[] }> {
  if (!(await isDatabaseConfigured())) {
    return { configured: false, articles: [] };
  }
  const sql = options.includeUnpublished
    ? `SELECT id, slug, title, category, summary, author_name, author_role,
              published_at, read_time_label, status, featured, blocks,
              created_at, updated_at
       FROM private.ycs_blog_articles
       ORDER BY published_at DESC`
    : `SELECT id, slug, title, category, summary, author_name, author_role,
              published_at, read_time_label, status, featured, blocks,
              created_at, updated_at
       FROM private.ycs_blog_articles
       WHERE status = 'published'
       ORDER BY published_at DESC`;
  const res = await executeParameterizedSql(sql, [], { operation: "list_blog_articles" });
  return {
    configured: true,
    articles: res.ok ? res.rows.map(mapBlogRow) : [],
  };
}

export async function dbGetBlogArticleBySlug(
  slug: string,
  options: { includeUnpublished: boolean },
): Promise<{ configured: boolean; article: BlogArticleRecord | null }> {
  if (!(await isDatabaseConfigured())) {
    return { configured: false, article: null };
  }
  const sql = options.includeUnpublished
    ? `SELECT id, slug, title, category, summary, author_name, author_role,
              published_at, read_time_label, status, featured, blocks,
              created_at, updated_at
       FROM private.ycs_blog_articles
       WHERE slug = $1
       LIMIT 1`
    : `SELECT id, slug, title, category, summary, author_name, author_role,
              published_at, read_time_label, status, featured, blocks,
              created_at, updated_at
       FROM private.ycs_blog_articles
       WHERE slug = $1 AND status = 'published'
       LIMIT 1`;
  const res = await executeParameterizedSql(sql, [slug], {
    operation: "get_blog_article_by_slug",
  });
  return {
    configured: true,
    article: res.ok && res.rows[0] ? mapBlogRow(res.rows[0]) : null,
  };
}

export async function dbGetBlogArticleById(
  id: string,
): Promise<{ configured: boolean; article: BlogArticleRecord | null }> {
  if (!(await isDatabaseConfigured())) {
    return { configured: false, article: null };
  }
  const res = await executeParameterizedSql(
    `SELECT id, slug, title, category, summary, author_name, author_role,
            published_at, read_time_label, status, featured, blocks,
            created_at, updated_at
     FROM private.ycs_blog_articles
     WHERE id = $1
     LIMIT 1`,
    [id],
    { operation: "get_blog_article_by_id" },
  );
  return {
    configured: true,
    article: res.ok && res.rows[0] ? mapBlogRow(res.rows[0]) : null,
  };
}

/* ==================== SCOPED RECRUITMENT & ENQUIRIES ==================== */

export async function dbListEnquiries(): Promise<{
  configured: boolean;
  enquiries: EnquiryRecord[];
}> {
  if (!(await isDatabaseConfigured())) {
    return { configured: false, enquiries: [] };
  }
  const res = await executeParameterizedSql(
    `SELECT id, reference_code, name, email, phone, category, message,
            consent_accepted, status, created_at
     FROM private.ycs_enquiries
     ORDER BY created_at DESC`,
    [],
    { operation: "list_enquiries" },
  );
  return {
    configured: true,
    enquiries: res.ok ? res.rows.map(mapEnquiryRow) : [],
  };
}

export async function dbGetEnquiryById(
  id: string,
): Promise<{ configured: boolean; enquiry: EnquiryRecord | null }> {
  if (!(await isDatabaseConfigured())) {
    return { configured: false, enquiry: null };
  }
  const res = await executeParameterizedSql(
    `SELECT id, reference_code, name, email, phone, category, message,
            consent_accepted, status, created_at
     FROM private.ycs_enquiries
     WHERE id = $1
     LIMIT 1`,
    [id],
    { operation: "get_enquiry_by_id" },
  );
  return {
    configured: true,
    enquiry: res.ok && res.rows[0] ? mapEnquiryRow(res.rows[0]) : null,
  };
}

export async function dbListScopedApplications(
  scope: SearchSessionScope,
): Promise<{ configured: boolean; applications: JobApplicationRecord[] }> {
  if (!(await isDatabaseConfigured())) {
    return { configured: false, applications: [] };
  }

  if (scope.role === "staff" || scope.role === "admin") {
    const res = await executeParameterizedSql(
      `SELECT id, reference_code, job_id, job_slug, job_title, organization_id, employer_display,
              candidate_name, candidate_email, candidate_user_id, candidate_phone,
              current_location, experience_years, notice_period, cv_summary,
              consent_accepted, stage, submitted_at
       FROM private.ycs_applications
       ORDER BY submitted_at DESC`,
      [],
      { operation: "list_all_applications" },
    );
    return {
      configured: true,
      applications: res.ok ? res.rows.map(mapApplicationRow) : [],
    };
  }

  if (scope.role === "candidate") {
    const res = await executeParameterizedSql(
      `SELECT id, reference_code, job_id, job_slug, job_title, organization_id, employer_display,
              candidate_name, candidate_email, candidate_user_id, candidate_phone,
              current_location, experience_years, notice_period, cv_summary,
              consent_accepted, stage, submitted_at
       FROM private.ycs_applications
       WHERE candidate_user_id = $1
          OR (candidate_user_id IS NULL AND LOWER(candidate_email) = LOWER($2))
       ORDER BY submitted_at DESC`,
      [scope.userId ?? "", scope.email],
      { operation: "list_candidate_applications" },
    );
    return {
      configured: true,
      applications: res.ok ? res.rows.map(mapApplicationRow) : [],
    };
  }

  if (scope.role === "employer") {
    const orgIds = await dbResolveActiveEmployerOrgIds(scope);
    if (orgIds.length === 0) {
      return { configured: true, applications: [] };
    }
    const res = await executeParameterizedSql(
      `SELECT id, reference_code, job_id, job_slug, job_title, organization_id, employer_display,
              candidate_name, candidate_email, candidate_user_id, candidate_phone,
              current_location, experience_years, notice_period, cv_summary,
              consent_accepted, stage, submitted_at
       FROM private.ycs_applications
       WHERE stage IN ('Shortlisted', 'Interview Scheduled')
         AND organization_id = ANY($1::text[])
       ORDER BY submitted_at DESC`,
      [orgIds],
      { operation: "list_employer_applications" },
    );
    return {
      configured: true,
      applications: res.ok ? res.rows.map(mapApplicationRow) : [],
    };
  }

  return { configured: true, applications: [] };
}

export async function dbGetApplicationById(
  id: string,
): Promise<{ configured: boolean; application: JobApplicationRecord | null }> {
  if (!(await isDatabaseConfigured())) {
    return { configured: false, application: null };
  }
  const res = await executeParameterizedSql(
    `SELECT id, reference_code, job_id, job_slug, job_title, organization_id, employer_display,
            candidate_name, candidate_email, candidate_user_id, candidate_phone,
            current_location, experience_years, notice_period, cv_summary,
            consent_accepted, stage, submitted_at
     FROM private.ycs_applications
     WHERE id = $1
     LIMIT 1`,
    [id],
    { operation: "get_application_by_id" },
  );
  return {
    configured: true,
    application: res.ok && res.rows[0] ? mapApplicationRow(res.rows[0]) : null,
  };
}

export async function dbFindDuplicateApplication(
  jobId: string,
  candidateEmail: string,
): Promise<{ configured: boolean; duplicate: JobApplicationRecord | null }> {
  if (!(await isDatabaseConfigured())) {
    return { configured: false, duplicate: null };
  }
  const res = await executeParameterizedSql(
    `SELECT id, reference_code, job_id, job_slug, job_title, organization_id, employer_display,
            candidate_name, candidate_email, candidate_user_id, candidate_phone,
            current_location, experience_years, notice_period, cv_summary,
            consent_accepted, stage, submitted_at
     FROM private.ycs_applications
     WHERE job_id = $1
       AND LOWER(candidate_email) = LOWER($2)
       AND stage <> 'Withdrawn'
     LIMIT 1`,
    [jobId, candidateEmail.trim()],
    { operation: "find_duplicate_application" },
  );
  return {
    configured: true,
    duplicate: res.ok && res.rows[0] ? mapApplicationRow(res.rows[0]) : null,
  };
}

export async function dbListScopedRequirements(
  scope: SearchSessionScope,
): Promise<{ configured: boolean; requirements: EmployerRequirementRecord[] }> {
  if (!(await isDatabaseConfigured())) {
    return { configured: false, requirements: [] };
  }

  if (scope.role === "staff" || scope.role === "admin") {
    const res = await executeParameterizedSql(
      `SELECT id, reference_code, organization_id, organization_name, contact_name, contact_email,
              contact_phone, role_title, service_model, work_mode, headcount,
              location_city, budget_summary, notes, consent_accepted, status, submitted_at
       FROM private.ycs_employer_requirements
       ORDER BY submitted_at DESC`,
      [],
      { operation: "list_all_requirements" },
    );
    return {
      configured: true,
      requirements: res.ok ? res.rows.map(mapRequirementRow) : [],
    };
  }

  if (scope.role === "employer") {
    if (scope.accountStatus === "active") {
      const orgIds = await dbResolveActiveEmployerOrgIds(scope);
      if (orgIds.length === 0) {
        return { configured: true, requirements: [] };
      }
      const res = await executeParameterizedSql(
        `SELECT id, reference_code, organization_id, organization_name, contact_name, contact_email,
                contact_phone, role_title, service_model, work_mode, headcount,
                location_city, budget_summary, notes, consent_accepted, status, submitted_at
         FROM private.ycs_employer_requirements
         WHERE organization_id = ANY($1::text[])
         ORDER BY submitted_at DESC`,
        [orgIds],
        { operation: "list_employer_requirements" },
      );
      return {
        configured: true,
        requirements: res.ok ? res.rows.map(mapRequirementRow) : [],
      };
    }

    if (!scope.organizationId) {
      return { configured: true, requirements: [] };
    }
    const res = await executeParameterizedSql(
      `SELECT id, reference_code, organization_id, organization_name, contact_name, contact_email,
              contact_phone, role_title, service_model, work_mode, headcount,
              location_city, budget_summary, notes, consent_accepted, status, submitted_at
       FROM private.ycs_employer_requirements
       WHERE organization_id = $1 AND LOWER(contact_email) = LOWER($2)
       ORDER BY submitted_at DESC`,
      [scope.organizationId, scope.email],
      { operation: "list_pending_employer_requirements" },
    );
    return {
      configured: true,
      requirements: res.ok ? res.rows.map(mapRequirementRow) : [],
    };
  }

  return { configured: true, requirements: [] };
}

export async function dbGetRequirementById(
  id: string,
): Promise<{ configured: boolean; requirement: EmployerRequirementRecord | null }> {
  if (!(await isDatabaseConfigured())) {
    return { configured: false, requirement: null };
  }
  const res = await executeParameterizedSql(
    `SELECT id, reference_code, organization_id, organization_name, contact_name, contact_email,
            contact_phone, role_title, service_model, work_mode, headcount,
            location_city, budget_summary, notes, consent_accepted, status, submitted_at
     FROM private.ycs_employer_requirements
     WHERE id = $1
     LIMIT 1`,
    [id],
    { operation: "get_requirement_by_id" },
  );
  return {
    configured: true,
    requirement: res.ok && res.rows[0] ? mapRequirementRow(res.rows[0]) : null,
  };
}

export async function dbListScopedInterviews(
  scope: SearchSessionScope,
): Promise<{ configured: boolean; interviews: InterviewRecord[] }> {
  if (!(await isDatabaseConfigured())) {
    return { configured: false, interviews: [] };
  }

  if (scope.role === "staff" || scope.role === "admin") {
    const res = await executeParameterizedSql(
      `SELECT id, reference_code, application_id, candidate_name, job_title,
              organization_id, employer_display, scheduled_at, mode, location_or_link,
              interviewer, status, outcome_notes
       FROM private.ycs_interviews
       ORDER BY created_at DESC`,
      [],
      { operation: "list_all_interviews" },
    );
    return {
      configured: true,
      interviews: res.ok ? res.rows.map(mapInterviewRow) : [],
    };
  }

  if (scope.role === "candidate") {
    const res = await executeParameterizedSql(
      `SELECT i.id, i.reference_code, i.application_id, i.candidate_name, i.job_title,
              i.organization_id, i.employer_display, i.scheduled_at, i.mode, i.location_or_link,
              i.interviewer, i.status, i.outcome_notes
       FROM private.ycs_interviews i
       JOIN private.ycs_applications a ON a.id = i.application_id
       WHERE a.candidate_user_id = $1
          OR (a.candidate_user_id IS NULL AND LOWER(a.candidate_email) = LOWER($2))
       ORDER BY i.created_at DESC`,
      [scope.userId ?? "", scope.email],
      { operation: "list_candidate_interviews" },
    );
    return {
      configured: true,
      interviews: res.ok ? res.rows.map(mapInterviewRow) : [],
    };
  }

  if (scope.role === "employer") {
    const orgIds = await dbResolveActiveEmployerOrgIds(scope);
    if (orgIds.length === 0) {
      return { configured: true, interviews: [] };
    }
    const res = await executeParameterizedSql(
      `SELECT id, reference_code, application_id, candidate_name, job_title,
              organization_id, employer_display, scheduled_at, mode, location_or_link,
              interviewer, status, outcome_notes
       FROM private.ycs_interviews
       WHERE organization_id = ANY($1::text[])
       ORDER BY created_at DESC`,
      [orgIds],
      { operation: "list_employer_interviews" },
    );
    return {
      configured: true,
      interviews: res.ok ? res.rows.map(mapInterviewRow) : [],
    };
  }

  return { configured: true, interviews: [] };
}

export async function dbGetInterviewById(
  id: string,
): Promise<{ configured: boolean; interview: InterviewRecord | null }> {
  if (!(await isDatabaseConfigured())) {
    return { configured: false, interview: null };
  }
  const res = await executeParameterizedSql(
    `SELECT id, reference_code, application_id, candidate_name, job_title,
            organization_id, employer_display, scheduled_at, mode, location_or_link,
            interviewer, status, outcome_notes
     FROM private.ycs_interviews
     WHERE id = $1
     LIMIT 1`,
    [id],
    { operation: "get_interview_by_id" },
  );
  return {
    configured: true,
    interview: res.ok && res.rows[0] ? mapInterviewRow(res.rows[0]) : null,
  };
}

/* ==================== WORKFORCE, ATTENDANCE, LEAVE & PAYROLL ==================== */

export async function dbListScopedAssignments(
  scope: SearchSessionScope,
): Promise<{ configured: boolean; assignments: StaffingAssignmentRecord[] }> {
  if (!(await isDatabaseConfigured())) {
    return { configured: false, assignments: [] };
  }

  if (scope.role === "staff" || scope.role === "admin") {
    const res = await executeParameterizedSql(
      `SELECT id, reference_code, worker_name, worker_email, organization_id, client_organization,
              role_title, worksite_city, employer_of_record_note, start_date,
              monthly_gross_inr, status
       FROM private.ycs_staffing_assignments
       ORDER BY start_date DESC`,
      [],
      { operation: "list_all_assignments" },
    );
    return {
      configured: true,
      assignments: res.ok ? res.rows.map(mapAssignmentRow) : [],
    };
  }

  if (scope.role === "employer") {
    const orgIds = await dbResolveActiveEmployerOrgIds(scope);
    if (orgIds.length === 0) {
      return { configured: true, assignments: [] };
    }
    const res = await executeParameterizedSql(
      `SELECT id, reference_code, worker_name, worker_email, organization_id, client_organization,
              role_title, worksite_city, employer_of_record_note, start_date,
              monthly_gross_inr, status
       FROM private.ycs_staffing_assignments
       WHERE organization_id = ANY($1::text[])
       ORDER BY start_date DESC`,
      [orgIds],
      { operation: "list_employer_assignments" },
    );
    return {
      configured: true,
      assignments: res.ok ? res.rows.map(mapAssignmentRow) : [],
    };
  }

  const res = await executeParameterizedSql(
    `SELECT id, reference_code, worker_name, worker_email, organization_id, client_organization,
            role_title, worksite_city, employer_of_record_note, start_date,
            monthly_gross_inr, status
     FROM private.ycs_staffing_assignments
     WHERE LOWER(worker_email) = LOWER($1)
     ORDER BY start_date DESC`,
    [scope.email],
    { operation: "list_worker_assignments" },
  );
  return {
    configured: true,
    assignments: res.ok ? res.rows.map(mapAssignmentRow) : [],
  };
}

export async function dbGetAssignmentById(
  id: string,
): Promise<{ configured: boolean; assignment: StaffingAssignmentRecord | null }> {
  if (!(await isDatabaseConfigured())) {
    return { configured: false, assignment: null };
  }
  const res = await executeParameterizedSql(
    `SELECT id, reference_code, worker_name, worker_email, organization_id, client_organization,
            role_title, worksite_city, employer_of_record_note, start_date,
            monthly_gross_inr, status
     FROM private.ycs_staffing_assignments
     WHERE id = $1
     LIMIT 1`,
    [id],
    { operation: "get_assignment_by_id" },
  );
  return {
    configured: true,
    assignment: res.ok && res.rows[0] ? mapAssignmentRow(res.rows[0]) : null,
  };
}

export async function dbListScopedAttendanceRecords(
  scope: SearchSessionScope,
): Promise<{ configured: boolean; attendanceRecords: AttendanceLedgerRecord[] }> {
  if (!(await isDatabaseConfigured())) {
    return { configured: false, attendanceRecords: [] };
  }

  if (scope.role === "staff" || scope.role === "admin") {
    const res = await executeParameterizedSql(
      `SELECT id, reference_code, assignment_id, worker_name, worker_email,
              organization_id, client_organization, period_label, work_date, status, source,
              note, reviewed_by, updated_at
       FROM private.ycs_attendance_records
       ORDER BY updated_at DESC`,
      [],
      { operation: "list_all_attendance" },
    );
    return {
      configured: true,
      attendanceRecords: res.ok ? res.rows.map(mapAttendanceRow) : [],
    };
  }

  if (scope.role === "employer") {
    const orgIds = await dbResolveActiveEmployerOrgIds(scope);
    if (orgIds.length === 0) {
      return { configured: true, attendanceRecords: [] };
    }
    const res = await executeParameterizedSql(
      `SELECT id, reference_code, assignment_id, worker_name, worker_email,
              organization_id, client_organization, period_label, work_date, status, source,
              note, reviewed_by, updated_at
       FROM private.ycs_attendance_records
       WHERE organization_id = ANY($1::text[])
       ORDER BY updated_at DESC`,
      [orgIds],
      { operation: "list_employer_attendance" },
    );
    return {
      configured: true,
      attendanceRecords: res.ok ? res.rows.map(mapAttendanceRow) : [],
    };
  }

  const res = await executeParameterizedSql(
    `SELECT id, reference_code, assignment_id, worker_name, worker_email,
            organization_id, client_organization, period_label, work_date, status, source,
            note, reviewed_by, updated_at
     FROM private.ycs_attendance_records
     WHERE LOWER(worker_email) = LOWER($1)
     ORDER BY updated_at DESC`,
    [scope.email],
    { operation: "list_worker_attendance" },
  );
  return {
    configured: true,
    attendanceRecords: res.ok ? res.rows.map(mapAttendanceRow) : [],
  };
}

export async function dbGetAttendanceRecordById(
  id: string,
): Promise<{ configured: boolean; attendanceRecord: AttendanceLedgerRecord | null }> {
  if (!(await isDatabaseConfigured())) {
    return { configured: false, attendanceRecord: null };
  }
  const res = await executeParameterizedSql(
    `SELECT id, reference_code, assignment_id, worker_name, worker_email,
            organization_id, client_organization, period_label, work_date, status, source,
            note, reviewed_by, updated_at
     FROM private.ycs_attendance_records
     WHERE id = $1
     LIMIT 1`,
    [id],
    { operation: "get_attendance_by_id" },
  );
  return {
    configured: true,
    attendanceRecord: res.ok && res.rows[0] ? mapAttendanceRow(res.rows[0]) : null,
  };
}

export async function dbListScopedLeaveRequests(
  scope: SearchSessionScope,
): Promise<{ configured: boolean; leaveRequests: LeaveRequestRecord[] }> {
  if (!(await isDatabaseConfigured())) {
    return { configured: false, leaveRequests: [] };
  }

  if (scope.role === "staff" || scope.role === "admin") {
    const res = await executeParameterizedSql(
      `SELECT id, reference_code, assignment_id, requester_email, worker_name,
              organization_id, client_organization, leave_type, start_date, end_date,
              days_requested, reason_summary, status, reviewed_by, reviewed_at, created_at
       FROM private.ycs_leave_requests
       ORDER BY created_at DESC`,
      [],
      { operation: "list_all_leave_requests" },
    );
    return {
      configured: true,
      leaveRequests: res.ok ? res.rows.map(mapLeaveRow) : [],
    };
  }

  if (scope.role === "employer") {
    const orgIds = await dbResolveActiveEmployerOrgIds(scope);
    if (orgIds.length === 0) {
      return { configured: true, leaveRequests: [] };
    }
    const res = await executeParameterizedSql(
      `SELECT id, reference_code, assignment_id, requester_email, worker_name,
              organization_id, client_organization, leave_type, start_date, end_date,
              days_requested, reason_summary, status, reviewed_by, reviewed_at, created_at
       FROM private.ycs_leave_requests
       WHERE organization_id = ANY($1::text[])
       ORDER BY created_at DESC`,
      [orgIds],
      { operation: "list_employer_leave_requests" },
    );
    return {
      configured: true,
      leaveRequests: res.ok ? res.rows.map(mapLeaveRow) : [],
    };
  }

  const res = await executeParameterizedSql(
    `SELECT id, reference_code, assignment_id, requester_email, worker_name,
            organization_id, client_organization, leave_type, start_date, end_date,
            days_requested, reason_summary, status, reviewed_by, reviewed_at, created_at
     FROM private.ycs_leave_requests
     WHERE LOWER(requester_email) = LOWER($1)
     ORDER BY created_at DESC`,
    [scope.email],
    { operation: "list_worker_leave_requests" },
  );
  return {
    configured: true,
    leaveRequests: res.ok ? res.rows.map(mapLeaveRow) : [],
  };
}

export async function dbGetLeaveRequestById(
  id: string,
): Promise<{ configured: boolean; leaveRequest: LeaveRequestRecord | null }> {
  if (!(await isDatabaseConfigured())) {
    return { configured: false, leaveRequest: null };
  }
  const res = await executeParameterizedSql(
    `SELECT id, reference_code, assignment_id, requester_email, worker_name,
            organization_id, client_organization, leave_type, start_date, end_date,
            days_requested, reason_summary, status, reviewed_by, reviewed_at, created_at
     FROM private.ycs_leave_requests
     WHERE id = $1
     LIMIT 1`,
    [id],
    { operation: "get_leave_by_id" },
  );
  return {
    configured: true,
    leaveRequest: res.ok && res.rows[0] ? mapLeaveRow(res.rows[0]) : null,
  };
}

export async function dbListScopedPayrollRuns(
  scope: SearchSessionScope,
): Promise<{ configured: boolean; payrollRuns: PayrollRecord[] }> {
  if (!(await isDatabaseConfigured())) {
    return { configured: false, payrollRuns: [] };
  }

  if (scope.role === "staff" || scope.role === "admin") {
    const res = await executeParameterizedSql(
      `SELECT id, reference_code, assignment_id, worker_name, organization_id, client_organization,
              period_label, payable_days, present_days, gross_inr,
              deductions_inr, net_payable_inr, status, attendance_source_note, statutory_breakdown
       FROM private.ycs_payroll_runs
       ORDER BY reference_code DESC`,
      [],
      { operation: "list_all_payroll_runs" },
    );
    return {
      configured: true,
      payrollRuns: res.ok ? res.rows.map(mapPayrollRow) : [],
    };
  }

  if (scope.role === "employer") {
    const orgIds = await dbResolveActiveEmployerOrgIds(scope);
    if (orgIds.length === 0) {
      return { configured: true, payrollRuns: [] };
    }
    const res = await executeParameterizedSql(
      `SELECT id, reference_code, assignment_id, worker_name, organization_id, client_organization,
              period_label, payable_days, present_days, gross_inr,
              deductions_inr, net_payable_inr, status, attendance_source_note, statutory_breakdown
       FROM private.ycs_payroll_runs
       WHERE organization_id = ANY($1::text[])
       ORDER BY reference_code DESC`,
      [orgIds],
      { operation: "list_employer_payroll_runs" },
    );
    return {
      configured: true,
      payrollRuns: res.ok ? res.rows.map(mapPayrollRow) : [],
    };
  }

  const res = await executeParameterizedSql(
    `SELECT p.id, p.reference_code, p.assignment_id, p.worker_name, p.organization_id, p.client_organization,
            p.period_label, p.payable_days, p.present_days, p.gross_inr,
            p.deductions_inr, p.net_payable_inr, p.status, p.attendance_source_note, p.statutory_breakdown
     FROM private.ycs_payroll_runs p
     JOIN private.ycs_staffing_assignments a ON a.id = p.assignment_id
     WHERE LOWER(a.worker_email) = LOWER($1)
       AND p.status IN ('Verified', 'Approved')
     ORDER BY p.reference_code DESC`,
    [scope.email],
    { operation: "list_worker_payroll_runs" },
  );
  return {
    configured: true,
    payrollRuns: res.ok ? res.rows.map(mapPayrollRow) : [],
  };
}

export async function dbGetPayrollRunById(
  id: string,
): Promise<{ configured: boolean; payrollRun: PayrollRecord | null }> {
  if (!(await isDatabaseConfigured())) {
    return { configured: false, payrollRun: null };
  }
  const res = await executeParameterizedSql(
    `SELECT id, reference_code, assignment_id, worker_name, organization_id, client_organization,
            period_label, payable_days, present_days, gross_inr,
            deductions_inr, net_payable_inr, status, attendance_source_note, statutory_breakdown
     FROM private.ycs_payroll_runs
     WHERE id = $1
     LIMIT 1`,
    [id],
    { operation: "get_payroll_by_id" },
  );
  return {
    configured: true,
    payrollRun: res.ok && res.rows[0] ? mapPayrollRow(res.rows[0]) : null,
  };
}

export async function dbComputeAssignmentAttendanceSummary(
  assignmentId: string,
  periodLabel = "December 2026",
  payableDays = 26,
): Promise<{ configured: boolean; summary: AssignmentAttendanceSummary | null }> {
  if (!(await isDatabaseConfigured())) {
    return { configured: false, summary: null };
  }
  const [attRes, leaveRes] = await Promise.all([
    executeParameterizedSql(
      `SELECT id, reference_code, assignment_id, worker_name, worker_email,
              organization_id, client_organization, period_label, work_date, status, source,
              note, reviewed_by, updated_at
       FROM private.ycs_attendance_records
       WHERE assignment_id = $1 AND LOWER(period_label) = LOWER($2)`,
      [assignmentId, periodLabel.trim()],
      { operation: "sum_attendance_entries" },
    ),
    executeParameterizedSql(
      `SELECT id, reference_code, assignment_id, requester_email, worker_name,
              organization_id, client_organization, leave_type, start_date, end_date,
              days_requested, reason_summary, status, reviewed_by, reviewed_at, created_at
       FROM private.ycs_leave_requests
       WHERE assignment_id = $1 AND status = 'Approved'`,
      [assignmentId],
      { operation: "sum_leave_entries" },
    ),
  ]);

  const summary = summarizeAttendanceEntries({
    assignmentId,
    periodLabel,
    payableDays,
    attendanceEntries: attRes.ok ? attRes.rows.map(mapAttendanceRow) : [],
    leaveEntries: leaveRes.ok ? leaveRes.rows.map(mapLeaveRow) : [],
  });
  return { configured: true, summary };
}

/* ==================== INVOICES & PAYMENT ORDERS ==================== */

export async function dbListScopedInvoices(
  scope: SearchSessionScope,
): Promise<{ configured: boolean; invoices: InvoiceRecord[] }> {
  if (!(await isDatabaseConfigured())) {
    return { configured: false, invoices: [] };
  }

  if (scope.role === "staff" || scope.role === "admin") {
    const res = await executeParameterizedSql(
      `SELECT id, invoice_number, organization_id, client_organization, service_description,
              sac_code, seller_state, place_of_supply_state, buyer_gstin,
              gst_rate_pct, cgst_inr, sgst_inr, igst_inr, tax_regime,
              subtotal_inr, gst_inr, total_inr, due_date,
              payment_reference, status, issued_at
       FROM private.ycs_invoices
       ORDER BY issued_at DESC`,
      [],
      { operation: "list_all_invoices" },
    );
    return {
      configured: true,
      invoices: res.ok ? res.rows.map(mapInvoiceRow) : [],
    };
  }

  if (scope.role === "employer") {
    const orgIds = await dbResolveActiveEmployerOrgIds(scope);
    if (orgIds.length === 0) {
      return { configured: true, invoices: [] };
    }
    const res = await executeParameterizedSql(
      `SELECT id, invoice_number, organization_id, client_organization, service_description,
              sac_code, seller_state, place_of_supply_state, buyer_gstin,
              gst_rate_pct, cgst_inr, sgst_inr, igst_inr, tax_regime,
              subtotal_inr, gst_inr, total_inr, due_date,
              payment_reference, status, issued_at
       FROM private.ycs_invoices
       WHERE organization_id = ANY($1::text[])
       ORDER BY issued_at DESC`,
      [orgIds],
      { operation: "list_employer_invoices" },
    );
    return {
      configured: true,
      invoices: res.ok ? res.rows.map(mapInvoiceRow) : [],
    };
  }

  return { configured: true, invoices: [] };
}

export async function dbGetInvoiceById(
  id: string,
): Promise<{ configured: boolean; invoice: InvoiceRecord | null }> {
  if (!(await isDatabaseConfigured())) {
    return { configured: false, invoice: null };
  }
  const res = await executeParameterizedSql(
    `SELECT id, invoice_number, organization_id, client_organization, service_description,
            sac_code, seller_state, place_of_supply_state, buyer_gstin,
            gst_rate_pct, cgst_inr, sgst_inr, igst_inr, tax_regime,
            subtotal_inr, gst_inr, total_inr, due_date,
            payment_reference, status, issued_at
     FROM private.ycs_invoices
     WHERE id = $1
     LIMIT 1`,
    [id],
    { operation: "get_invoice_by_id" },
  );
  return {
    configured: true,
    invoice: res.ok && res.rows[0] ? mapInvoiceRow(res.rows[0]) : null,
  };
}

export async function dbGetNextInvoiceSequenceHint(): Promise<number> {
  const res = await executeParameterizedSql<{ cnt: number }>(
    `SELECT count(*)::int AS cnt FROM private.ycs_invoices`,
    [],
    { operation: "count_invoices", throwOnError: false },
  );
  if (!res.ok) return 20;
  return (res.rows[0]?.cnt ?? 0) + 20;
}

export async function dbListScopedPaymentOrders(
  scope: SearchSessionScope,
): Promise<{ configured: boolean; paymentOrders: PaymentOrderRecord[] }> {
  if (!(await isDatabaseConfigured())) {
    return { configured: false, paymentOrders: [] };
  }

  if (scope.role === "staff" || scope.role === "admin") {
    const res = await executeParameterizedSql(
      `SELECT id, invoice_id, invoice_number, organization_id, client_organization,
              razorpay_order_id, razorpay_payment_id, webhook_event_id,
              amount_paise, signature_verified, status, created_at, settled_at
       FROM private.ycs_payment_events
       ORDER BY created_at DESC`,
      [],
      { operation: "list_all_payment_orders" },
    );
    return {
      configured: true,
      paymentOrders: res.ok ? res.rows.map(mapPaymentOrderRow) : [],
    };
  }

  if (scope.role === "employer") {
    const orgIds = await dbResolveActiveEmployerOrgIds(scope);
    if (orgIds.length === 0) {
      return { configured: true, paymentOrders: [] };
    }
    const res = await executeParameterizedSql(
      `SELECT id, invoice_id, invoice_number, organization_id, client_organization,
              razorpay_order_id, razorpay_payment_id, webhook_event_id,
              amount_paise, signature_verified, status, created_at, settled_at
       FROM private.ycs_payment_events
       WHERE organization_id = ANY($1::text[])
       ORDER BY created_at DESC`,
      [orgIds],
      { operation: "list_employer_payment_orders" },
    );
    return {
      configured: true,
      paymentOrders: res.ok ? res.rows.map(mapPaymentOrderRow) : [],
    };
  }

  return { configured: true, paymentOrders: [] };
}

/* ==================== SCOPED DOCUMENTS VAULT ==================== */

export async function dbListScopedDocuments(
  scope: SearchSessionScope,
): Promise<{ configured: boolean; documents: DocumentRecord[] }> {
  if (!(await isDatabaseConfigured())) {
    return { configured: false, documents: [] };
  }

  if (scope.role === "staff" || scope.role === "admin") {
    const res = await executeParameterizedSql(
      `SELECT id, reference_code, bucket, object_key, file_name, mime_type,
              size_bytes, category, owner_email, organization_id, organization_name,
              related_ref, sha256_checksum, uploaded_at
       FROM private.ycs_documents
       ORDER BY uploaded_at DESC`,
      [],
      { operation: "list_all_documents" },
    );
    return {
      configured: true,
      documents: res.ok ? res.rows.map(mapDocumentRow) : [],
    };
  }

  if (scope.role === "candidate") {
    const res = await executeParameterizedSql(
      `SELECT id, reference_code, bucket, object_key, file_name, mime_type,
              size_bytes, category, owner_email, organization_id, organization_name,
              related_ref, sha256_checksum, uploaded_at
       FROM private.ycs_documents
       WHERE LOWER(owner_email) = LOWER($1)
         AND category = 'candidate_cv'
       ORDER BY uploaded_at DESC`,
      [scope.email],
      { operation: "list_candidate_documents" },
    );
    return {
      configured: true,
      documents: res.ok ? res.rows.map(mapDocumentRow) : [],
    };
  }

  if (scope.role === "employer") {
    const orgIds = await dbResolveActiveEmployerOrgIds(scope);
    if (orgIds.length === 0) {
      return { configured: true, documents: [] };
    }
    const res = await executeParameterizedSql(
      `SELECT d.id, d.reference_code, d.bucket, d.object_key, d.file_name, d.mime_type,
              d.size_bytes, d.category, d.owner_email, d.organization_id, d.organization_name,
              d.related_ref, d.sha256_checksum, d.uploaded_at
       FROM private.ycs_documents d
       WHERE (d.category = 'compliance_contract' AND d.organization_id = ANY($1::text[]))
          OR (
            d.category = 'candidate_cv'
            AND EXISTS (
              SELECT 1
              FROM private.ycs_applications a
              WHERE LOWER(a.candidate_email) = LOWER(d.owner_email)
                AND a.stage IN ('Shortlisted', 'Interview Scheduled')
                AND a.organization_id = ANY($1::text[])
            )
          )
       ORDER BY d.uploaded_at DESC`,
      [orgIds],
      { operation: "list_employer_documents" },
    );
    return {
      configured: true,
      documents: res.ok ? res.rows.map(mapDocumentRow) : [],
    };
  }

  return { configured: true, documents: [] };
}

export async function dbGetScopedDocumentById(
  scope: SearchSessionScope,
  documentId: string,
): Promise<{ configured: boolean; document: DocumentRecord | null }> {
  if (!(await isDatabaseConfigured())) {
    return { configured: false, document: null };
  }

  if (scope.role === "staff" || scope.role === "admin") {
    const res = await executeParameterizedSql(
      `SELECT id, reference_code, bucket, object_key, file_name, mime_type,
              size_bytes, category, owner_email, organization_id, organization_name,
              related_ref, sha256_checksum, uploaded_at
       FROM private.ycs_documents
       WHERE id = $1
       LIMIT 1`,
      [documentId],
      { operation: "get_document_admin" },
    );
    return {
      configured: true,
      document: res.ok && res.rows[0] ? mapDocumentRow(res.rows[0]) : null,
    };
  }

  if (scope.role === "candidate") {
    const res = await executeParameterizedSql(
      `SELECT id, reference_code, bucket, object_key, file_name, mime_type,
              size_bytes, category, owner_email, organization_id, organization_name,
              related_ref, sha256_checksum, uploaded_at
       FROM private.ycs_documents
       WHERE id = $1
         AND LOWER(owner_email) = LOWER($2)
         AND category = 'candidate_cv'
       LIMIT 1`,
      [documentId, scope.email],
      { operation: "get_document_candidate" },
    );
    return {
      configured: true,
      document: res.ok && res.rows[0] ? mapDocumentRow(res.rows[0]) : null,
    };
  }

  if (scope.role === "employer") {
    const orgIds = await dbResolveActiveEmployerOrgIds(scope);
    if (orgIds.length === 0) {
      return { configured: true, document: null };
    }
    const res = await executeParameterizedSql(
      `SELECT d.id, d.reference_code, d.bucket, d.object_key, d.file_name, d.mime_type,
              d.size_bytes, d.category, d.owner_email, d.organization_id, d.organization_name,
              d.related_ref, d.sha256_checksum, d.uploaded_at
       FROM private.ycs_documents d
       WHERE d.id = $1
         AND (
           (d.category = 'compliance_contract' AND d.organization_id = ANY($2::text[]))
           OR (
             d.category = 'candidate_cv'
             AND EXISTS (
               SELECT 1
               FROM private.ycs_applications a
               WHERE LOWER(a.candidate_email) = LOWER(d.owner_email)
                 AND a.stage IN ('Shortlisted', 'Interview Scheduled')
                 AND a.organization_id = ANY($2::text[])
             )
           )
         )
       LIMIT 1`,
      [documentId, orgIds],
      { operation: "get_document_employer" },
    );
    return {
      configured: true,
      document: res.ok && res.rows[0] ? mapDocumentRow(res.rows[0]) : null,
    };
  }

  return { configured: true, document: null };
}

export async function dbGetDocumentById(
  documentId: string,
): Promise<{ configured: boolean; document: DocumentRecord | null }> {
  if (!(await isDatabaseConfigured())) {
    return { configured: false, document: null };
  }
  const res = await executeParameterizedSql(
    `SELECT id, reference_code, bucket, object_key, file_name, mime_type,
            size_bytes, category, owner_email, organization_id, organization_name,
            related_ref, sha256_checksum, uploaded_at
     FROM private.ycs_documents
     WHERE id = $1
     LIMIT 1`,
    [documentId],
    { operation: "get_document_by_id" },
  );
  return {
    configured: true,
    document: res.ok && res.rows[0] ? mapDocumentRow(res.rows[0]) : null,
  };
}

/* ==================== SUPPORT, TRAINING, PARTNERS, NOTIFICATIONS & AUDIT ==================== */

export async function dbListScopedSupportTickets(
  scope: SearchSessionScope,
): Promise<{ configured: boolean; tickets: SupportTicketRecord[] }> {
  if (!(await isDatabaseConfigured())) {
    return { configured: false, tickets: [] };
  }
  const isStaff = scope.role === "staff" || scope.role === "admin";
  const res = isStaff
    ? await executeParameterizedSql(
        `SELECT id, ticket_code, requester_name, requester_email, requester_role,
                category, subject, message, staff_reply, status, created_at
         FROM private.ycs_support_tickets
         ORDER BY created_at DESC`,
        [],
        { operation: "list_all_support_tickets" },
      )
    : await executeParameterizedSql(
        `SELECT id, ticket_code, requester_name, requester_email, requester_role,
                category, subject, message, staff_reply, status, created_at
         FROM private.ycs_support_tickets
         WHERE LOWER(requester_email) = LOWER($1)
         ORDER BY created_at DESC`,
        [scope.email],
        { operation: "list_scoped_support_tickets" },
      );

  return {
    configured: true,
    tickets: res.ok ? res.rows.map(mapSupportTicketRow) : [],
  };
}

export async function dbGetSupportTicketById(
  id: string,
): Promise<{ configured: boolean; ticket: SupportTicketRecord | null }> {
  if (!(await isDatabaseConfigured())) {
    return { configured: false, ticket: null };
  }
  const res = await executeParameterizedSql(
    `SELECT id, ticket_code, requester_name, requester_email, requester_role,
            category, subject, message, staff_reply, status, created_at
     FROM private.ycs_support_tickets
     WHERE id = $1
     LIMIT 1`,
    [id],
    { operation: "get_support_ticket_by_id" },
  );
  return {
    configured: true,
    ticket: res.ok && res.rows[0] ? mapSupportTicketRow(res.rows[0]) : null,
  };
}

export async function dbListScopedTrainingRegistrations(
  scope: SearchSessionScope,
): Promise<{ configured: boolean; registrations: TrainingRegistrationRecord[] }> {
  if (!(await isDatabaseConfigured())) {
    return { configured: false, registrations: [] };
  }
  const isStaff = scope.role === "staff" || scope.role === "admin";
  const res = isStaff
    ? await executeParameterizedSql(
        `SELECT id, reference_code, programme_id, programme_title,
                learner_name, learner_email, learner_phone, city, status, submitted_at
         FROM private.ycs_training_registrations
         ORDER BY submitted_at DESC`,
        [],
        { operation: "list_all_training_registrations" },
      )
    : await executeParameterizedSql(
        `SELECT id, reference_code, programme_id, programme_title,
                learner_name, learner_email, learner_phone, city, status, submitted_at
         FROM private.ycs_training_registrations
         WHERE LOWER(learner_email) = LOWER($1)
         ORDER BY submitted_at DESC`,
        [scope.email],
        { operation: "list_scoped_training_registrations" },
      );

  return {
    configured: true,
    registrations: res.ok ? res.rows.map(mapTrainingRow) : [],
  };
}

export async function dbGetTrainingRegistrationById(
  id: string,
): Promise<{ configured: boolean; registration: TrainingRegistrationRecord | null }> {
  if (!(await isDatabaseConfigured())) {
    return { configured: false, registration: null };
  }
  const res = await executeParameterizedSql(
    `SELECT id, reference_code, programme_id, programme_title,
            learner_name, learner_email, learner_phone, city, status, submitted_at
     FROM private.ycs_training_registrations
     WHERE id = $1
     LIMIT 1`,
    [id],
    { operation: "get_training_reg_by_id" },
  );
  return {
    configured: true,
    registration: res.ok && res.rows[0] ? mapTrainingRow(res.rows[0]) : null,
  };
}

export async function dbListPartners(): Promise<{
  configured: boolean;
  partners: PartnerReferralRecord[];
}> {
  if (!(await isDatabaseConfigured())) {
    return { configured: false, partners: [] };
  }
  const res = await executeParameterizedSql(
    `SELECT id, reference_code, partner_name, contact_email, region,
            referred_entity, commission_model, status, created_at
     FROM private.ycs_partner_referrals
     ORDER BY created_at DESC`,
    [],
    { operation: "list_partners" },
  );
  return {
    configured: true,
    partners: res.ok ? res.rows.map(mapPartnerRow) : [],
  };
}

export async function dbGetPartnerById(
  id: string,
): Promise<{ configured: boolean; partner: PartnerReferralRecord | null }> {
  if (!(await isDatabaseConfigured())) {
    return { configured: false, partner: null };
  }
  const res = await executeParameterizedSql(
    `SELECT id, reference_code, partner_name, contact_email, region,
            referred_entity, commission_model, status, created_at
     FROM private.ycs_partner_referrals
     WHERE id = $1
     LIMIT 1`,
    [id],
    { operation: "get_partner_by_id" },
  );
  return {
    configured: true,
    partner: res.ok && res.rows[0] ? mapPartnerRow(res.rows[0]) : null,
  };
}

export async function dbListAuditLogs(limit = 200): Promise<{
  configured: boolean;
  auditLogs: AuditLogEntry[];
}> {
  if (!(await isDatabaseConfigured())) {
    return { configured: false, auditLogs: [] };
  }
  const res = await executeParameterizedSql(
    `SELECT id, timestamp, actor_role, action, target_ref, summary
     FROM private.ycs_audit_logs
     ORDER BY timestamp DESC
     LIMIT $1`,
    [Math.max(1, Math.min(limit, 500))],
    { operation: "list_audit_logs" },
  );
  return {
    configured: true,
    auditLogs: res.ok
      ? res.rows.map((r) => ({
          id: String(r.id),
          timestamp: toIsoTimestamp(r.timestamp),
          actorRole: String(r.actor_role),
          action: String(r.action),
          targetRef: String(r.target_ref),
          summary: String(r.summary),
        }))
      : [],
  };
}

export async function dbListScopedNotifications(
  scope: SearchSessionScope,
): Promise<{ configured: boolean; notifications: InAppNotificationRecord[] }> {
  if (!(await isDatabaseConfigured())) {
    return { configured: false, notifications: [] };
  }

  if (scope.role === "staff" || scope.role === "admin") {
    const res = await executeParameterizedSql(
      `SELECT id, reference_code, recipient_email, recipient_role, recipient_org_id, recipient_org,
              category, priority, title, message, target_href, related_ref,
              is_read, created_at, read_at
       FROM private.ycs_notifications
       WHERE recipient_role IN ('staff', 'admin')
          OR LOWER(recipient_email) = LOWER($1)
       ORDER BY created_at DESC
       LIMIT 250`,
      [scope.email],
      { operation: "list_staff_notifications" },
    );
    return {
      configured: true,
      notifications: res.ok ? res.rows.map(mapNotificationRow) : [],
    };
  }

  if (scope.role === "employer") {
    const orgIds = await dbResolveActiveEmployerOrgIds(scope);
    const res = await executeParameterizedSql(
      `SELECT id, reference_code, recipient_email, recipient_role, recipient_org_id, recipient_org,
              category, priority, title, message, target_href, related_ref,
              is_read, created_at, read_at
       FROM private.ycs_notifications
       WHERE LOWER(recipient_email) = LOWER($1)
          OR (recipient_role = 'employer' AND recipient_org_id = ANY($2::text[]))
       ORDER BY created_at DESC
       LIMIT 250`,
      [scope.email, orgIds],
      { operation: "list_employer_notifications" },
    );
    return {
      configured: true,
      notifications: res.ok ? res.rows.map(mapNotificationRow) : [],
    };
  }

  const res = await executeParameterizedSql(
    `SELECT id, reference_code, recipient_email, recipient_role, recipient_org_id, recipient_org,
            category, priority, title, message, target_href, related_ref,
            is_read, created_at, read_at
     FROM private.ycs_notifications
     WHERE LOWER(recipient_email) = LOWER($1)
     ORDER BY created_at DESC
     LIMIT 250`,
    [scope.email],
    { operation: "list_candidate_notifications" },
  );
  return {
    configured: true,
    notifications: res.ok ? res.rows.map(mapNotificationRow) : [],
  };
}

export async function dbMarkScopedNotificationRead(
  scope: SearchSessionScope,
  notificationId: string,
): Promise<{ configured: boolean; notification: InAppNotificationRecord | null }> {
  if (!(await isDatabaseConfigured())) {
    return { configured: false, notification: null };
  }

  const nowIso = new Date().toISOString();
  if (scope.role === "staff" || scope.role === "admin") {
    const res = await executeParameterizedSql(
      `UPDATE private.ycs_notifications
       SET is_read = true, read_at = COALESCE(read_at, $2::timestamptz)
       WHERE id = $1
         AND (recipient_role IN ('staff', 'admin') OR LOWER(recipient_email) = LOWER($3))
       RETURNING id, reference_code, recipient_email, recipient_role, recipient_org_id, recipient_org,
                 category, priority, title, message, target_href, related_ref,
                 is_read, created_at, read_at`,
      [notificationId, nowIso, scope.email],
      { operation: "mark_staff_notification_read" },
    );
    return {
      configured: true,
      notification: res.ok && res.rows[0] ? mapNotificationRow(res.rows[0]) : null,
    };
  }

  if (scope.role === "employer") {
    const orgIds = await dbResolveActiveEmployerOrgIds(scope);
    const res = await executeParameterizedSql(
      `UPDATE private.ycs_notifications
       SET is_read = true, read_at = COALESCE(read_at, $2::timestamptz)
       WHERE id = $1
         AND (
           LOWER(recipient_email) = LOWER($3)
           OR (recipient_role = 'employer' AND recipient_org_id = ANY($4::text[]))
         )
       RETURNING id, reference_code, recipient_email, recipient_role, recipient_org_id, recipient_org,
                 category, priority, title, message, target_href, related_ref,
                 is_read, created_at, read_at`,
      [notificationId, nowIso, scope.email, orgIds],
      { operation: "mark_employer_notification_read" },
    );
    return {
      configured: true,
      notification: res.ok && res.rows[0] ? mapNotificationRow(res.rows[0]) : null,
    };
  }

  const res = await executeParameterizedSql(
    `UPDATE private.ycs_notifications
     SET is_read = true, read_at = COALESCE(read_at, $2::timestamptz)
     WHERE id = $1 AND LOWER(recipient_email) = LOWER($3)
     RETURNING id, reference_code, recipient_email, recipient_role, recipient_org_id, recipient_org,
               category, priority, title, message, target_href, related_ref,
               is_read, created_at, read_at`,
    [notificationId, nowIso, scope.email],
    { operation: "mark_candidate_notification_read" },
  );
  return {
    configured: true,
    notification: res.ok && res.rows[0] ? mapNotificationRow(res.rows[0]) : null,
  };
}

export async function dbMarkAllScopedNotificationsRead(
  scope: SearchSessionScope,
): Promise<{ configured: boolean; updatedCount: number }> {
  if (!(await isDatabaseConfigured())) {
    return { configured: false, updatedCount: 0 };
  }
  const nowIso = new Date().toISOString();

  if (scope.role === "staff" || scope.role === "admin") {
    const res = await executeParameterizedSql<{ id: string }>(
      `UPDATE private.ycs_notifications
       SET is_read = true, read_at = COALESCE(read_at, $1::timestamptz)
       WHERE is_read = false
         AND (recipient_role IN ('staff', 'admin') OR LOWER(recipient_email) = LOWER($2))
       RETURNING id`,
      [nowIso, scope.email],
      { operation: "mark_all_staff_notifications_read" },
    );
    return { configured: true, updatedCount: res.ok ? res.rows.length : 0 };
  }

  if (scope.role === "employer") {
    const orgIds = await dbResolveActiveEmployerOrgIds(scope);
    const res = await executeParameterizedSql<{ id: string }>(
      `UPDATE private.ycs_notifications
       SET is_read = true, read_at = COALESCE(read_at, $1::timestamptz)
       WHERE is_read = false
         AND (
           LOWER(recipient_email) = LOWER($2)
           OR (recipient_role = 'employer' AND recipient_org_id = ANY($3::text[]))
         )
       RETURNING id`,
      [nowIso, scope.email, orgIds],
      { operation: "mark_all_employer_notifications_read" },
    );
    return { configured: true, updatedCount: res.ok ? res.rows.length : 0 };
  }

  const res = await executeParameterizedSql<{ id: string }>(
    `UPDATE private.ycs_notifications
     SET is_read = true, read_at = COALESCE(read_at, $1::timestamptz)
     WHERE is_read = false AND LOWER(recipient_email) = LOWER($2)
     RETURNING id`,
    [nowIso, scope.email],
    { operation: "mark_all_candidate_notifications_read" },
  );
  return { configured: true, updatedCount: res.ok ? res.rows.length : 0 };
}

export async function dbGetNotificationPreferencesForEmail(
  email: string,
): Promise<{ configured: boolean; preferences: NotificationPreferenceRecord }> {
  const cleanEmail = email.trim().toLowerCase();
  const fallback: NotificationPreferenceRecord = {
    email: cleanEmail,
    securityAlerts: true,
    recruitmentUpdates: true,
    hrPayrollUpdates: true,
    billingNotices: true,
    trainingNotices: true,
    updatedAt: new Date().toISOString(),
  };

  if (!(await isDatabaseConfigured())) {
    return { configured: false, preferences: fallback };
  }

  const res = await executeParameterizedSql(
    `SELECT email, recruitment_updates, hr_payroll_updates,
            billing_notices, training_notices, updated_at
     FROM private.ycs_notification_preferences
     WHERE LOWER(email) = LOWER($1)
     LIMIT 1`,
    [cleanEmail],
    { operation: "get_notification_prefs" },
  );

  if (!res.ok || !res.rows[0]) {
    return { configured: true, preferences: fallback };
  }

  const r = res.rows[0];
  return {
    configured: true,
    preferences: {
      email: String(r.email ?? cleanEmail).toLowerCase(),
      securityAlerts: true,
      recruitmentUpdates: Boolean(r.recruitment_updates),
      hrPayrollUpdates: Boolean(r.hr_payroll_updates),
      billingNotices: Boolean(r.billing_notices),
      trainingNotices: Boolean(r.training_notices),
      updatedAt: toIsoTimestamp(r.updated_at),
    },
  };
}

export async function dbListOutboxEvents(limit = 200): Promise<{
  configured: boolean;
  outboxEvents: OutboxEventRecord[];
}> {
  if (!(await isDatabaseConfigured())) {
    return { configured: false, outboxEvents: [] };
  }
  const res = await executeParameterizedSql(
    `SELECT id, event_type, category, target_ref, recipient_scope,
            channel, delivery_status, email_delivery_status, provider_message_id,
            summary, created_at
     FROM private.ycs_outbox_events
     ORDER BY created_at DESC
     LIMIT $1`,
    [Math.max(1, Math.min(limit, 500))],
    { operation: "list_outbox_events" },
  );
  return {
    configured: true,
    outboxEvents: res.ok
      ? res.rows.map((r) => ({
          id: String(r.id),
          eventType: String(r.event_type),
          category: r.category as OutboxEventRecord["category"],
          targetRef: String(r.target_ref),
          recipientScope: String(r.recipient_scope),
          channel: r.channel as OutboxEventRecord["channel"],
          deliveryStatus: r.delivery_status as OutboxEventRecord["deliveryStatus"],
          ...(r.email_delivery_status
            ? {
                emailDeliveryStatus:
                  r.email_delivery_status as OutboxEventRecord["emailDeliveryStatus"],
              }
            : {}),
          ...(r.provider_message_id
            ? { providerMessageId: String(r.provider_message_id) }
            : {}),
          summary: String(r.summary),
          createdAt: toIsoTimestamp(r.created_at),
        }))
      : [],
  };
}

export async function dbUpdateOutboxStatusByTargetRef(input: {
  targetRef: string;
  deliveryStatus: OutboxEventRecord["deliveryStatus"];
  emailDeliveryStatus: OutboxEventRecord["emailDeliveryStatus"];
  providerMessageId?: string;
}): Promise<OutboxEventRecord | null> {
  if (!(await isDatabaseConfigured())) {
    return null;
  }
  const res = await executeParameterizedSql(
    `UPDATE private.ycs_outbox_events
     SET delivery_status = $1,
         email_delivery_status = $2,
         provider_message_id = COALESCE($3, provider_message_id)
     WHERE id = (
       SELECT id
       FROM private.ycs_outbox_events
       WHERE target_ref = $4
       ORDER BY created_at DESC
       LIMIT 1
     )
     RETURNING id, event_type, category, target_ref, recipient_scope,
               channel, delivery_status, email_delivery_status, provider_message_id,
               summary, created_at`,
    [
      input.deliveryStatus,
      input.emailDeliveryStatus ?? null,
      input.providerMessageId ?? null,
      input.targetRef,
    ],
    { operation: "update_outbox_by_target_ref", throwOnError: false },
  );

  if (!res.ok || !res.rows[0]) return null;
  const r = res.rows[0];
  return {
    id: String(r.id),
    eventType: String(r.event_type),
    category: r.category as OutboxEventRecord["category"],
    targetRef: String(r.target_ref),
    recipientScope: String(r.recipient_scope),
    channel: r.channel as OutboxEventRecord["channel"],
    deliveryStatus: r.delivery_status as OutboxEventRecord["deliveryStatus"],
    ...(r.email_delivery_status
      ? {
          emailDeliveryStatus:
            r.email_delivery_status as OutboxEventRecord["emailDeliveryStatus"],
        }
      : {}),
    ...(r.provider_message_id
      ? { providerMessageId: String(r.provider_message_id) }
      : {}),
    summary: String(r.summary),
    createdAt: toIsoTimestamp(r.created_at),
  };
}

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
