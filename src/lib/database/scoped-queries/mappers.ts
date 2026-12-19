import "server-only";

import type { QueryResultRow } from "pg";
import { toIsoDate, toIsoTimestamp } from "@/lib/database/ycs-repository";
import type { AttendanceLedgerRecord, BlogArticleRecord, BlogContentBlock, DocumentRecord, EmployerRequirementRecord, EnquiryRecord, InAppNotificationRecord, InterviewRecord, JobApplicationRecord, LeaveRequestRecord, OrganizationRecord, PartnerReferralRecord, StaffingAssignmentRecord, SupportTicketRecord, TrainingRegistrationRecord, YcsJob } from "@/modules/platform/types";
export function hasServiceStorageConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() &&
      process.env.SUPABASE_SERVICE_ROLE_KEY?.trim(),
  );
}

export function mapOrganizationRow(r: QueryResultRow): OrganizationRecord {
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

export function mapJobRow(r: QueryResultRow): YcsJob {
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

export function mapEnquiryRow(r: QueryResultRow): EnquiryRecord {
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

export function mapApplicationRow(r: QueryResultRow): JobApplicationRecord {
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

export function mapRequirementRow(r: QueryResultRow): EmployerRequirementRecord {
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

export function mapInterviewRow(r: QueryResultRow): InterviewRecord {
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

export function mapAssignmentRow(r: QueryResultRow): StaffingAssignmentRecord {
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

export function mapAttendanceRow(r: QueryResultRow): AttendanceLedgerRecord {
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

export function mapLeaveRow(r: QueryResultRow): LeaveRequestRecord {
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

export function mapSupportTicketRow(r: QueryResultRow): SupportTicketRecord {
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

export function mapTrainingRow(r: QueryResultRow): TrainingRegistrationRecord {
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

export function mapPartnerRow(r: QueryResultRow): PartnerReferralRecord {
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

export function mapBlogRow(r: QueryResultRow): BlogArticleRecord {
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

export function mapNotificationRow(r: QueryResultRow): InAppNotificationRecord {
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

export function mapDocumentRow(r: QueryResultRow): DocumentRecord {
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
