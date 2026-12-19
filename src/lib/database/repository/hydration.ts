import "server-only";

import { isDemoSeedAllowed } from "@/lib/config/production-guard";
import { INITIAL_APPLICATIONS, INITIAL_ASSIGNMENTS, INITIAL_ATTENDANCE_RECORDS, INITIAL_AUDIT_LOGS, INITIAL_BLOG_ARTICLES, INITIAL_DOCUMENTS, INITIAL_EMPLOYER_REQUIREMENTS, INITIAL_ENQUIRIES, INITIAL_INTERVIEWS, INITIAL_INVOICES, INITIAL_LEAVE_REQUESTS, INITIAL_NOTIFICATIONS, INITIAL_ORGANIZATION_MEMBERSHIPS, INITIAL_ORGANIZATIONS, INITIAL_OUTBOX_EVENTS, INITIAL_PARTNERS, INITIAL_PAYMENT_ORDERS, INITIAL_PAYROLL_RUNS, INITIAL_SUPPORT_TICKETS, INITIAL_TRAINING_REGISTRATIONS, YCS_JOBS } from "@/modules/platform/data";
import { hydrateWorkspaceSnapshot, type WorkspaceSnapshot } from "@/modules/platform/store";
import { RepoDomain, withPostgresClient, withPostgresTransaction, toIsoDate, toIsoTimestamp } from "./client";
import {
  mapMembershipRow,
  mapOrganizationRow,
  upsertMembershipWithClient,
  upsertOrganizationWithClient,
  type DbMembershipRow,
  type DbOrgRow,
} from "./organizations-invites";
import { upsertJobWithClient, upsertApplicationWithClient, upsertInterviewWithClient, upsertRequirementWithClient, upsertEnquiryWithClient, upsertAssignmentWithClient, upsertAttendanceWithClient, upsertLeaveWithClient, upsertPayrollWithClient, upsertInvoiceWithClient, upsertPaymentOrderWithClient, upsertSupportTicketWithClient, upsertTrainingRegWithClient, upsertPartnerWithClient, upsertBlogWithClient, upsertDocumentWithClient, upsertNotificationWithClient, upsertOutboxWithClient, upsertAuditLogWithClient } from "./operational-writers";
import { mapPaymentOrderRow, mapPayrollRow, mapInvoiceRow } from "./payments";
import type { AttendanceLedgerRecord, BlogArticleRecord, BlogContentBlock, DocumentRecord, EmployerRequirementRecord, EnquiryRecord, InAppNotificationRecord, InterviewRecord, JobApplicationRecord, LeaveRequestRecord, NotificationPreferenceRecord, OutboxEventRecord, PartnerReferralRecord, StaffingAssignmentRecord, SupportTicketRecord, TrainingRegistrationRecord, YcsJob } from "@/modules/platform/types";
/* ==================== DOMAIN-SCOPED HYDRATION (ZERO SELECT *, NO AUTO-SEED) ==================== */

export async function seedBaselineDemoDataToPostgres(): Promise<{
  seeded: boolean;
  reason?: string;
}> {
  if (!isDemoSeedAllowed()) {
    return {
      seeded: false,
      reason: "Demo data seeding is permanently disabled in production.",
    };
  }
  if (process.env.YCS_ALLOW_DEMO_SEED !== "true") {
    return {
      seeded: false,
      reason: "Set YCS_ALLOW_DEMO_SEED=true explicitly before running manual demo seeding.",
    };
  }

  const txResult = await withPostgresTransaction("manual_seed_demo_data", async (client) => {
    const countRes = await client.query<{ cnt: number }>(
      `SELECT count(*)::int AS cnt FROM private.ycs_jobs`,
    );
    if ((countRes.rows[0]?.cnt ?? 0) > 0) {
      return { seeded: false, reason: "Database already contains job records." };
    }

    for (const org of INITIAL_ORGANIZATIONS) {
      await upsertOrganizationWithClient(client, org);
    }
    for (const mem of INITIAL_ORGANIZATION_MEMBERSHIPS) {
      await upsertMembershipWithClient(client, mem);
    }
    for (const job of YCS_JOBS) await upsertJobWithClient(client, job);
    for (const req of INITIAL_EMPLOYER_REQUIREMENTS) {
      await upsertRequirementWithClient(client, req);
    }
    for (const app of INITIAL_APPLICATIONS) {
      await upsertApplicationWithClient(client, app);
    }
    for (const intv of INITIAL_INTERVIEWS) {
      await upsertInterviewWithClient(client, intv);
    }
    for (const enq of INITIAL_ENQUIRIES) {
      await upsertEnquiryWithClient(client, enq);
    }
    for (const asg of INITIAL_ASSIGNMENTS) {
      await upsertAssignmentWithClient(client, asg);
    }
    for (const att of INITIAL_ATTENDANCE_RECORDS) {
      await upsertAttendanceWithClient(client, att);
    }
    for (const lev of INITIAL_LEAVE_REQUESTS) {
      await upsertLeaveWithClient(client, lev);
    }
    for (const pay of INITIAL_PAYROLL_RUNS) {
      await upsertPayrollWithClient(client, pay);
    }
    for (const inv of INITIAL_INVOICES) {
      await upsertInvoiceWithClient(client, inv);
    }
    for (const pord of INITIAL_PAYMENT_ORDERS) {
      await upsertPaymentOrderWithClient(client, pord);
    }
    for (const sup of INITIAL_SUPPORT_TICKETS) {
      await upsertSupportTicketWithClient(client, sup);
    }
    for (const treg of INITIAL_TRAINING_REGISTRATIONS) {
      await upsertTrainingRegWithClient(client, treg);
    }
    for (const prt of INITIAL_PARTNERS) {
      await upsertPartnerWithClient(client, prt);
    }
    for (const blog of INITIAL_BLOG_ARTICLES) {
      await upsertBlogWithClient(client, blog);
    }
    for (const doc of INITIAL_DOCUMENTS) {
      await upsertDocumentWithClient(client, doc);
    }
    for (const ntf of INITIAL_NOTIFICATIONS) {
      await upsertNotificationWithClient(client, ntf);
    }
    for (const out of INITIAL_OUTBOX_EVENTS) {
      await upsertOutboxWithClient(client, out);
    }
    for (const aud of INITIAL_AUDIT_LOGS) {
      await upsertAuditLogWithClient(client, aud);
    }
    return { seeded: true };
  });

  if (!txResult.ok) {
    return { seeded: false, reason: "PostgreSQL database is not configured." };
  }
  return txResult.value;
}

export async function hydrateDomainsFromPostgres(
  domains: readonly RepoDomain[],
): Promise<boolean> {
  const uniqueDomains = Array.from(new Set(domains));
  if (uniqueDomains.length === 0) {
    return false;
  }

  const result = await withPostgresClient(
    async (client) => {
      const hasServiceStorage = Boolean(
        process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() &&
          process.env.SUPABASE_SERVICE_ROLE_KEY?.trim(),
      );

      const snapshot: WorkspaceSnapshot = {};

      await Promise.all(
        uniqueDomains.map(async (domain) => {
          switch (domain) {
            case "organizations": {
              const res = await client.query<DbOrgRow>(
                `SELECT id, display_name, legal_name, status, verification_status,
                        created_by_user_id, created_at
                 FROM private.ycs_organizations
                 ORDER BY created_at DESC`,
              );
              snapshot.organizations = res.rows.map(mapOrganizationRow);
              break;
            }
            case "memberships": {
              const res = await client.query<DbMembershipRow>(
                `SELECT id, organization_id, user_id, member_role, status,
                        created_at, updated_at
                 FROM private.ycs_organization_memberships
                 ORDER BY created_at DESC`,
              );
              snapshot.organizationMemberships = res.rows.map(mapMembershipRow);
              break;
            }
            case "jobs": {
              const res = await client.query(
                `SELECT id, slug, title, organization_id, employer_display, industry, city, state,
                        work_mode, employment_type, experience_level, experience_range,
                        salary_min_inr, salary_max_inr, compensation_period, salary_disclosed,
                        published_at, closing_date, status, summary, responsibilities,
                        qualifications, required_documents, featured
                 FROM private.ycs_jobs
                 ORDER BY published_at DESC, id ASC`,
              );
              snapshot.jobs = res.rows.map((r) => ({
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
              }));
              break;
            }
            case "enquiries": {
              const res = await client.query(
                `SELECT id, reference_code, name, email, phone, category, message,
                        consent_accepted, status, created_at
                 FROM private.ycs_enquiries
                 ORDER BY created_at DESC`,
              );
              snapshot.enquiries = res.rows.map((r) => ({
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
              }));
              break;
            }
            case "applications": {
              const res = await client.query(
                `SELECT id, reference_code, job_id, job_slug, job_title, organization_id, employer_display,
                        candidate_name, candidate_email, candidate_user_id, candidate_phone,
                        current_location, experience_years, notice_period, cv_summary,
                        consent_accepted, stage, submitted_at
                 FROM private.ycs_applications
                 ORDER BY submitted_at DESC`,
              );
              snapshot.applications = res.rows.map((r) => ({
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
              }));
              break;
            }
            case "requirements": {
              const res = await client.query(
                `SELECT id, reference_code, organization_id, organization_name, contact_name, contact_email,
                        contact_phone, role_title, service_model, work_mode, headcount,
                        location_city, budget_summary, notes, consent_accepted, status, submitted_at
                 FROM private.ycs_employer_requirements
                 ORDER BY submitted_at DESC`,
              );
              snapshot.requirements = res.rows.map((r) => ({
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
              }));
              break;
            }
            case "interviews": {
              const res = await client.query(
                `SELECT id, reference_code, application_id, candidate_name, job_title,
                        organization_id, employer_display, scheduled_at, mode, location_or_link,
                        interviewer, status, outcome_notes
                 FROM private.ycs_interviews
                 ORDER BY created_at DESC`,
              );
              snapshot.interviews = res.rows.map((r) => ({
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
              }));
              break;
            }
            case "assignments": {
              const res = await client.query(
                `SELECT id, reference_code, worker_name, worker_email, organization_id, client_organization,
                        role_title, worksite_city, employer_of_record_note, start_date,
                        monthly_gross_inr, status
                 FROM private.ycs_staffing_assignments
                 ORDER BY start_date DESC`,
              );
              snapshot.assignments = res.rows.map((r) => ({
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
              }));
              break;
            }
            case "attendance": {
              const res = await client.query(
                `SELECT id, reference_code, assignment_id, worker_name, worker_email,
                        organization_id, client_organization, period_label, work_date, status, source,
                        note, reviewed_by, updated_at
                 FROM private.ycs_attendance_records
                 ORDER BY updated_at DESC`,
              );
              snapshot.attendanceRecords = res.rows.map((r) => ({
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
              }));
              break;
            }
            case "leave": {
              const res = await client.query(
                `SELECT id, reference_code, assignment_id, requester_email, worker_name,
                        organization_id, client_organization, leave_type, start_date, end_date,
                        days_requested, reason_summary, status, reviewed_by, reviewed_at, created_at
                 FROM private.ycs_leave_requests
                 ORDER BY created_at DESC`,
              );
              snapshot.leaveRequests = res.rows.map((r) => ({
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
              }));
              break;
            }
            case "payroll": {
              const res = await client.query(
                `SELECT id, reference_code, assignment_id, worker_name, organization_id, client_organization,
                        period_label, payable_days, present_days, gross_inr,
                        deductions_inr, net_payable_inr, status, attendance_source_note, statutory_breakdown
                 FROM private.ycs_payroll_runs
                 ORDER BY reference_code DESC`,
              );
              snapshot.payrollRuns = res.rows.map(mapPayrollRow);
              break;
            }
            case "invoices": {
              const res = await client.query(
                `SELECT id, invoice_number, organization_id, client_organization, service_description,
                        sac_code, seller_state, place_of_supply_state, buyer_gstin,
                        gst_rate_pct, cgst_inr, sgst_inr, igst_inr, tax_regime,
                        subtotal_inr, gst_inr, total_inr, due_date,
                        payment_reference, status, issued_at
                 FROM private.ycs_invoices
                 ORDER BY issued_at DESC`,
              );
              snapshot.invoices = res.rows.map(mapInvoiceRow);
              break;
            }
            case "payment_orders": {
              const res = await client.query(
                `SELECT id, invoice_id, invoice_number, organization_id, client_organization,
                        razorpay_order_id, razorpay_payment_id, webhook_event_id,
                        amount_paise, signature_verified, status,
                        created_at, settled_at
                 FROM private.ycs_payment_events
                 ORDER BY created_at DESC`,
              );
              snapshot.paymentOrders = res.rows.map(mapPaymentOrderRow);
              break;
            }
            case "support": {
              const res = await client.query(
                `SELECT id, ticket_code, requester_name, requester_email, requester_role,
                        category, subject, message, staff_reply, status, created_at
                 FROM private.ycs_support_tickets
                 ORDER BY created_at DESC`,
              );
              snapshot.supportTickets = res.rows.map((r) => ({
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
              }));
              break;
            }
            case "training": {
              const res = await client.query(
                `SELECT id, reference_code, programme_id, programme_title,
                        learner_name, learner_email, learner_phone, city, status, submitted_at
                 FROM private.ycs_training_registrations
                 ORDER BY submitted_at DESC`,
              );
              snapshot.trainingRegistrations = res.rows.map((r) => ({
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
              }));
              break;
            }
            case "partners": {
              const res = await client.query(
                `SELECT id, reference_code, partner_name, contact_email, region,
                        referred_entity, commission_model, status, created_at
                 FROM private.ycs_partner_referrals
                 ORDER BY created_at DESC`,
              );
              snapshot.partners = res.rows.map((r) => ({
                id: String(r.id),
                referenceCode: String(r.reference_code),
                partnerName: String(r.partner_name),
                contactEmail: String(r.contact_email),
                region: String(r.region),
                referredEntity: String(r.referred_entity),
                commissionModel: String(r.commission_model),
                status: r.status as PartnerReferralRecord["status"],
                createdAt: toIsoTimestamp(r.created_at),
              }));
              break;
            }
            case "audit": {
              const res = await client.query(
                `SELECT id, timestamp, actor_role, action, target_ref, summary
                 FROM private.ycs_audit_logs
                 ORDER BY timestamp DESC
                 LIMIT 200`,
              );
              snapshot.auditLogs = res.rows.map((r) => ({
                id: String(r.id),
                timestamp: toIsoTimestamp(r.timestamp),
                actorRole: String(r.actor_role),
                action: String(r.action),
                targetRef: String(r.target_ref),
                summary: String(r.summary),
              }));
              break;
            }
            case "blog": {
              const res = await client.query(
                `SELECT id, slug, title, category, summary, author_name, author_role,
                        published_at, read_time_label, status, featured, blocks,
                        created_at, updated_at
                 FROM private.ycs_blog_articles
                 ORDER BY published_at DESC`,
              );
              snapshot.blogArticles = res.rows.map((r) => ({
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
              }));
              break;
            }
            case "notifications": {
              const res = await client.query(
                `SELECT id, reference_code, recipient_email, recipient_role, recipient_org_id, recipient_org,
                        category, priority, title, message, target_href, related_ref,
                        is_read, created_at, read_at
                 FROM private.ycs_notifications
                 ORDER BY created_at DESC
                 LIMIT 250`,
              );
              snapshot.notifications = res.rows.map((r) => ({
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
              }));
              break;
            }
            case "notification_prefs": {
              const res = await client.query(
                `SELECT email, recruitment_updates, hr_payroll_updates,
                        billing_notices, training_notices, updated_at
                 FROM private.ycs_notification_preferences`,
              );
              const notificationPrefs: Record<string, NotificationPreferenceRecord> = {};
              for (const r of res.rows) {
                const email = String(r.email ?? "").toLowerCase();
                if (!email) continue;
                notificationPrefs[email] = {
                  email,
                  securityAlerts: true,
                  recruitmentUpdates: Boolean(r.recruitment_updates),
                  hrPayrollUpdates: Boolean(r.hr_payroll_updates),
                  billingNotices: Boolean(r.billing_notices),
                  trainingNotices: Boolean(r.training_notices),
                  updatedAt: toIsoTimestamp(r.updated_at),
                };
              }
              snapshot.notificationPrefs = notificationPrefs;
              break;
            }
            case "outbox": {
              const res = await client.query(
                `SELECT id, event_type, category, target_ref, recipient_scope,
                        channel, delivery_status, email_delivery_status, provider_message_id,
                        summary, created_at
                 FROM private.ycs_outbox_events
                 ORDER BY created_at DESC
                 LIMIT 200`,
              );
              snapshot.outboxEvents = res.rows.map((r) => ({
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
              }));
              break;
            }
            case "documents": {
              const res = await client.query(
                `SELECT id, reference_code, bucket, object_key, file_name, mime_type,
                        size_bytes, category, owner_email, organization_id, organization_name, related_ref,
                        sha256_checksum, uploaded_at
                 FROM private.ycs_documents
                 ORDER BY uploaded_at DESC`,
              );
              snapshot.documents = res.rows.map((r) => ({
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
                storageMode: hasServiceStorage ? "supabase_signed" : "server_verified_vault",
                uploadedAt: toIsoTimestamp(r.uploaded_at),
              }));
              break;
            }
          }
        }),
      );

      hydrateWorkspaceSnapshot(snapshot);
      return true;
    },
    {
      operation: `hydrate_domains(${uniqueDomains.join(",")})`,
      throwOnError: true,
    },
  );

  return result.ok && result.value === true;
}

