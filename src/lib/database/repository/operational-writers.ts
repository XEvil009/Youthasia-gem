import "server-only";

import { Client } from "pg";
import { MutationSyncBundle, withPostgresClient, withPostgresTransaction } from "./client";
import { upsertOrganizationWithClient, upsertMembershipWithClient } from "./organizations-invites";
import type { AttendanceLedgerRecord, AuditLogEntry, BlogArticleRecord, DocumentRecord, EmployerRequirementRecord, EnquiryRecord, InAppNotificationRecord, InterviewRecord, InvoiceRecord, JobApplicationRecord, LeaveRequestRecord, NotificationPreferenceRecord, OutboxEventRecord, PartnerReferralRecord, PaymentOrderRecord, PayrollRecord, StaffingAssignmentRecord, SupportTicketRecord, TrainingRegistrationRecord, YcsJob } from "@/modules/platform/types";
/* ==================== OPERATIONAL TABLES WRITE-THROUGH & ATOMIC TRANSACTIONS ==================== */

export async function upsertJobWithClient(client: Client, job: YcsJob): Promise<void> {
  await client.query(
    `INSERT INTO private.ycs_jobs (
       id, slug, title, organization_id, employer_display, industry, city, state,
       work_mode, employment_type, experience_level, experience_range,
       salary_min_inr, salary_max_inr, compensation_period, salary_disclosed,
       published_at, closing_date, status, summary, responsibilities,
       qualifications, required_documents, featured
     ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21::jsonb,$22::jsonb,$23::jsonb,$24)
     ON CONFLICT (id) DO UPDATE SET
       organization_id = COALESCE(EXCLUDED.organization_id, private.ycs_jobs.organization_id),
       status = EXCLUDED.status,
       updated_at = now()`,
    [
      job.id,
      job.slug,
      job.title,
      job.organizationId ?? null,
      job.employerDisplay,
      job.industry,
      job.city,
      job.state,
      job.workMode,
      job.employmentType,
      job.experienceLevel,
      job.experienceRange,
      job.salaryMinInr,
      job.salaryMaxInr,
      job.compensationPeriod,
      job.salaryDisclosed,
      job.publishedAt,
      job.closingDate,
      job.status,
      job.summary,
      JSON.stringify(job.responsibilities),
      JSON.stringify(job.qualifications),
      JSON.stringify(job.requiredDocuments),
      job.featured,
    ],
  );
}

export async function upsertApplicationWithClient(
  client: Client,
  app: JobApplicationRecord,
): Promise<void> {
  await client.query(
    `INSERT INTO private.ycs_applications (
       id, reference_code, job_id, job_slug, job_title, organization_id, employer_display,
       candidate_name, candidate_email, candidate_user_id, candidate_phone,
       current_location, experience_years, notice_period, cv_summary,
       consent_accepted, stage, submitted_at
     ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18)
     ON CONFLICT (id) DO UPDATE SET
       stage = EXCLUDED.stage,
       organization_id = COALESCE(EXCLUDED.organization_id, private.ycs_applications.organization_id),
       candidate_user_id = COALESCE(EXCLUDED.candidate_user_id, private.ycs_applications.candidate_user_id)`,
    [
      app.id,
      app.referenceCode,
      app.jobId,
      app.jobSlug,
      app.jobTitle,
      app.organizationId ?? null,
      app.employerDisplay,
      app.candidateName,
      app.candidateEmail,
      app.candidateUserId ?? null,
      app.candidatePhone,
      app.currentLocation,
      app.experienceYears,
      app.noticePeriod,
      app.cvSummary,
      app.consentAccepted,
      app.stage,
      app.submittedAt,
    ],
  );
}

export async function upsertInterviewWithClient(
  client: Client,
  item: InterviewRecord,
): Promise<void> {
  await client.query(
    `INSERT INTO private.ycs_interviews (
       id, reference_code, application_id, candidate_name, job_title,
       organization_id, employer_display, scheduled_at, mode, location_or_link,
       interviewer, status, outcome_notes
     ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)
     ON CONFLICT (id) DO UPDATE SET
       status = EXCLUDED.status,
       outcome_notes = EXCLUDED.outcome_notes,
       organization_id = COALESCE(EXCLUDED.organization_id, private.ycs_interviews.organization_id)`,
    [
      item.id,
      item.referenceCode,
      item.applicationId,
      item.candidateName,
      item.jobTitle,
      item.organizationId ?? null,
      item.employerDisplay,
      item.scheduledAt,
      item.mode,
      item.locationOrLink,
      item.interviewer,
      item.status,
      item.outcomeNotes,
    ],
  );
}

export async function upsertRequirementWithClient(
  client: Client,
  req: EmployerRequirementRecord,
): Promise<void> {
  await client.query(
    `INSERT INTO private.ycs_employer_requirements (
       id, reference_code, organization_id, organization_name, contact_name, contact_email,
       contact_phone, role_title, service_model, work_mode, headcount,
       location_city, budget_summary, notes, consent_accepted, status, submitted_at
     ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17)
     ON CONFLICT (id) DO UPDATE SET
       status = EXCLUDED.status,
       organization_id = COALESCE(EXCLUDED.organization_id, private.ycs_employer_requirements.organization_id)`,
    [
      req.id,
      req.referenceCode,
      req.organizationId ?? null,
      req.organizationName,
      req.contactName,
      req.contactEmail,
      req.contactPhone,
      req.roleTitle,
      req.serviceModel,
      req.workMode,
      req.headcount,
      req.locationCity,
      req.budgetSummary,
      req.notes,
      req.consentAccepted,
      req.status,
      req.submittedAt,
    ],
  );
}

export async function upsertEnquiryWithClient(
  client: Client,
  enq: EnquiryRecord,
): Promise<void> {
  await client.query(
    `INSERT INTO private.ycs_enquiries (
       id, reference_code, name, email, phone, category, message,
       consent_accepted, status, created_at
     ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
     ON CONFLICT (id) DO UPDATE SET
       status = EXCLUDED.status`,
    [
      enq.id,
      enq.referenceCode,
      enq.name,
      enq.email,
      enq.phone,
      enq.category,
      enq.message,
      enq.consentAccepted,
      enq.status,
      enq.createdAt,
    ],
  );
}

export async function upsertAssignmentWithClient(
  client: Client,
  asg: StaffingAssignmentRecord,
): Promise<void> {
  await client.query(
    `INSERT INTO private.ycs_staffing_assignments (
       id, reference_code, worker_name, worker_email, organization_id, client_organization,
       role_title, worksite_city, employer_of_record_note, start_date,
       monthly_gross_inr, status
     ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
     ON CONFLICT (id) DO UPDATE SET
       status = EXCLUDED.status,
       organization_id = COALESCE(EXCLUDED.organization_id, private.ycs_staffing_assignments.organization_id)`,
    [
      asg.id,
      asg.referenceCode,
      asg.workerName,
      asg.workerEmail ?? null,
      asg.organizationId ?? null,
      asg.clientOrganization,
      asg.roleTitle,
      asg.worksiteCity,
      asg.employerOfRecordNote,
      asg.startDate,
      asg.monthlyGrossInr,
      asg.status,
    ],
  );
}

export async function upsertAttendanceWithClient(
  client: Client,
  att: AttendanceLedgerRecord,
): Promise<void> {
  await client.query(
    `INSERT INTO private.ycs_attendance_records (
       id, reference_code, assignment_id, worker_name, worker_email,
       organization_id, client_organization, period_label, work_date, status, source,
       note, reviewed_by, updated_at
     ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)
     ON CONFLICT (id) DO UPDATE SET
       status = EXCLUDED.status,
       reviewed_by = EXCLUDED.reviewed_by,
       updated_at = EXCLUDED.updated_at,
       organization_id = COALESCE(EXCLUDED.organization_id, private.ycs_attendance_records.organization_id)`,
    [
      att.id,
      att.referenceCode,
      att.assignmentId,
      att.workerName,
      att.workerEmail ?? null,
      att.organizationId ?? null,
      att.clientOrganization,
      att.periodLabel,
      att.workDate,
      att.status,
      att.source,
      att.note,
      att.reviewedBy,
      att.updatedAt,
    ],
  );
}

export async function upsertLeaveWithClient(
  client: Client,
  lev: LeaveRequestRecord,
): Promise<void> {
  await client.query(
    `INSERT INTO private.ycs_leave_requests (
       id, reference_code, assignment_id, requester_email, worker_name,
       organization_id, client_organization, leave_type, start_date, end_date,
       days_requested, reason_summary, status, reviewed_by, reviewed_at, created_at
     ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16)
     ON CONFLICT (id) DO UPDATE SET
       status = EXCLUDED.status,
       reviewed_by = EXCLUDED.reviewed_by,
       reviewed_at = EXCLUDED.reviewed_at,
       organization_id = COALESCE(EXCLUDED.organization_id, private.ycs_leave_requests.organization_id)`,
    [
      lev.id,
      lev.referenceCode,
      lev.assignmentId,
      lev.requesterEmail,
      lev.workerName,
      lev.organizationId ?? null,
      lev.clientOrganization,
      lev.leaveType,
      lev.startDate,
      lev.endDate,
      lev.daysRequested,
      lev.reasonSummary,
      lev.status,
      lev.reviewedBy,
      lev.reviewedAt ? lev.reviewedAt : null,
      lev.createdAt,
    ],
  );
}

export async function upsertPayrollWithClient(
  client: Client,
  pay: PayrollRecord,
): Promise<void> {
  await client.query(
    `INSERT INTO private.ycs_payroll_runs (
       id, reference_code, assignment_id, worker_name, organization_id, client_organization,
       period_label, payable_days, present_days, gross_inr,
       deductions_inr, net_payable_inr, status, attendance_source_note, statutory_breakdown
     ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15::jsonb)
     ON CONFLICT (id) DO UPDATE SET
       status = EXCLUDED.status,
       organization_id = COALESCE(EXCLUDED.organization_id, private.ycs_payroll_runs.organization_id),
       statutory_breakdown = COALESCE(EXCLUDED.statutory_breakdown, private.ycs_payroll_runs.statutory_breakdown)`,
    [
      pay.id,
      pay.referenceCode,
      pay.assignmentId,
      pay.workerName,
      pay.organizationId ?? null,
      pay.clientOrganization,
      pay.periodLabel,
      pay.payableDays,
      pay.presentDays,
      pay.grossInr,
      pay.deductionsInr,
      pay.netPayableInr,
      pay.status,
      pay.attendanceSourceNote ?? null,
      pay.statutoryBreakdown ? JSON.stringify(pay.statutoryBreakdown) : null,
    ],
  );
}

export async function upsertInvoiceWithClient(
  client: Client,
  inv: InvoiceRecord,
): Promise<void> {
  await client.query(
    `INSERT INTO private.ycs_invoices (
       id, invoice_number, organization_id, client_organization, service_description,
       sac_code, seller_state, place_of_supply_state, buyer_gstin,
       gst_rate_pct, cgst_inr, sgst_inr, igst_inr, tax_regime,
       subtotal_inr, gst_inr, total_inr, currency, due_date,
       payment_reference, status, issued_at
     ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,'INR',$18,$19,$20,$21)
     ON CONFLICT (id) DO UPDATE SET
       status = EXCLUDED.status,
       payment_reference = EXCLUDED.payment_reference,
       organization_id = COALESCE(EXCLUDED.organization_id, private.ycs_invoices.organization_id)`,
    [
      inv.id,
      inv.invoiceNumber,
      inv.organizationId ?? null,
      inv.clientOrganization,
      inv.serviceDescription,
      inv.sacCode ?? "998519",
      inv.sellerState ?? "West Bengal",
      inv.placeOfSupplyState ?? "West Bengal",
      inv.buyerGstin ?? null,
      inv.gstRatePct ?? 18,
      inv.cgstInr ?? Math.round((inv.gstInr / 2) * 100) / 100,
      inv.sgstInr ?? Math.round((inv.gstInr - Math.round((inv.gstInr / 2) * 100) / 100) * 100) / 100,
      inv.igstInr ?? 0,
      inv.taxRegime ?? "INTRA_STATE",
      inv.subtotalInr,
      inv.gstInr,
      inv.totalInr,
      inv.dueDate,
      inv.paymentReference,
      inv.status,
      inv.issuedAt,
    ],
  );
}

export async function upsertPaymentOrderWithClient(
  client: Client,
  payment: PaymentOrderRecord,
): Promise<void> {
  await client.query(
    `INSERT INTO private.ycs_payment_events (
       id, invoice_id, invoice_number, organization_id, client_organization,
       razorpay_order_id, razorpay_payment_id, webhook_event_id,
       amount_paise, currency, signature_verified, status,
       created_at, settled_at
     ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,'INR',$10,$11,$12,$13)
     ON CONFLICT (id) DO UPDATE SET
       razorpay_payment_id = EXCLUDED.razorpay_payment_id,
       webhook_event_id = EXCLUDED.webhook_event_id,
       signature_verified = EXCLUDED.signature_verified,
       status = EXCLUDED.status,
       settled_at = EXCLUDED.settled_at,
       organization_id = COALESCE(EXCLUDED.organization_id, private.ycs_payment_events.organization_id)`,
    [
      payment.id,
      payment.invoiceId,
      payment.invoiceNumber,
      payment.organizationId ?? null,
      payment.clientOrganization,
      payment.razorpayOrderId,
      payment.razorpayPaymentId ?? null,
      payment.webhookEventId ?? null,
      payment.amountPaise,
      payment.signatureVerified,
      payment.status,
      payment.createdAt,
      payment.settledAt ?? null,
    ],
  );
}

export async function upsertSupportTicketWithClient(
  client: Client,
  ticket: SupportTicketRecord,
): Promise<void> {
  await client.query(
    `INSERT INTO private.ycs_support_tickets (
       id, ticket_code, requester_name, requester_email, requester_role,
       category, subject, message, staff_reply, status, created_at
     ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
     ON CONFLICT (id) DO UPDATE SET
       staff_reply = EXCLUDED.staff_reply,
       status = EXCLUDED.status`,
    [
      ticket.id,
      ticket.ticketCode,
      ticket.requesterName,
      ticket.requesterEmail,
      ticket.requesterRole,
      ticket.category,
      ticket.subject,
      ticket.message,
      ticket.staffReply,
      ticket.status,
      ticket.createdAt,
    ],
  );
}

export async function upsertTrainingRegWithClient(
  client: Client,
  reg: TrainingRegistrationRecord,
): Promise<void> {
  await client.query(
    `INSERT INTO private.ycs_training_registrations (
       id, reference_code, programme_id, programme_title,
       learner_name, learner_email, learner_phone, city, status, submitted_at
     ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
     ON CONFLICT (id) DO UPDATE SET
       status = EXCLUDED.status`,
    [
      reg.id,
      reg.referenceCode,
      reg.programmeId,
      reg.programmeTitle,
      reg.learnerName,
      reg.learnerEmail,
      reg.learnerPhone,
      reg.city,
      reg.status,
      reg.submittedAt,
    ],
  );
}

export async function upsertPartnerWithClient(
  client: Client,
  prt: PartnerReferralRecord,
): Promise<void> {
  await client.query(
    `INSERT INTO private.ycs_partner_referrals (
       id, reference_code, partner_name, contact_email, region,
       referred_entity, commission_model, status, created_at
     ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
     ON CONFLICT (id) DO UPDATE SET
       status = EXCLUDED.status`,
    [
      prt.id,
      prt.referenceCode,
      prt.partnerName,
      prt.contactEmail,
      prt.region,
      prt.referredEntity,
      prt.commissionModel,
      prt.status,
      prt.createdAt,
    ],
  );
}

export async function upsertBlogWithClient(
  client: Client,
  article: BlogArticleRecord,
): Promise<void> {
  await client.query(
    `INSERT INTO private.ycs_blog_articles (
       id, slug, title, category, summary, author_name, author_role,
       published_at, read_time_label, status, featured, blocks,
       created_at, updated_at
     ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12::jsonb,$13,$14)
     ON CONFLICT (id) DO UPDATE SET
       status = EXCLUDED.status,
       published_at = EXCLUDED.published_at,
       updated_at = EXCLUDED.updated_at`,
    [
      article.id,
      article.slug,
      article.title,
      article.category,
      article.summary,
      article.authorName,
      article.authorRole,
      article.publishedAt,
      article.readTimeLabel,
      article.status,
      article.featured,
      JSON.stringify(article.blocks),
      article.createdAt,
      article.updatedAt,
    ],
  );
}

export async function upsertDocumentWithClient(
  client: Client,
  doc: DocumentRecord,
): Promise<void> {
  await client.query(
    `INSERT INTO private.ycs_documents (
       id, reference_code, bucket, object_key, file_name, mime_type,
       size_bytes, category, owner_email, organization_id, organization_name, related_ref,
       sha256_checksum, uploaded_at
     ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)
     ON CONFLICT (id) DO NOTHING`,
    [
      doc.id,
      doc.referenceCode,
      doc.bucket,
      doc.objectKey,
      doc.fileName,
      doc.mimeType,
      doc.sizeBytes,
      doc.category,
      doc.ownerEmail,
      doc.organizationId ?? null,
      doc.organizationName,
      doc.relatedRef,
      doc.sha256Checksum,
      doc.uploadedAt,
    ],
  );
}

export async function upsertNotificationWithClient(
  client: Client,
  ntf: InAppNotificationRecord,
): Promise<void> {
  await client.query(
    `INSERT INTO private.ycs_notifications (
       id, reference_code, recipient_email, recipient_role, recipient_org_id, recipient_org,
       category, priority, title, message, target_href, related_ref,
       is_read, created_at, read_at
     ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)
     ON CONFLICT (id) DO UPDATE SET
       is_read = EXCLUDED.is_read,
       read_at = EXCLUDED.read_at,
       recipient_org_id = COALESCE(EXCLUDED.recipient_org_id, private.ycs_notifications.recipient_org_id)`,
    [
      ntf.id,
      ntf.referenceCode,
      ntf.recipientEmail ?? null,
      ntf.recipientRole ?? null,
      ntf.recipientOrgId ?? null,
      ntf.recipientOrg ?? null,
      ntf.category,
      ntf.priority,
      ntf.title,
      ntf.message,
      ntf.targetHref,
      ntf.relatedRef,
      ntf.isRead,
      ntf.createdAt,
      ntf.readAt ? ntf.readAt : null,
    ],
  );
}

export async function upsertNotificationPrefsWithClient(
  client: Client,
  prefs: NotificationPreferenceRecord,
): Promise<void> {
  await client.query(
    `INSERT INTO private.ycs_notification_preferences (
       email, security_alerts, recruitment_updates,
       hr_payroll_updates, billing_notices, training_notices, updated_at
     ) VALUES ($1, true, $2, $3, $4, $5, $6)
     ON CONFLICT (email) DO UPDATE SET
       recruitment_updates = EXCLUDED.recruitment_updates,
       hr_payroll_updates = EXCLUDED.hr_payroll_updates,
       billing_notices = EXCLUDED.billing_notices,
       training_notices = EXCLUDED.training_notices,
       updated_at = EXCLUDED.updated_at`,
    [
      prefs.email.trim().toLowerCase(),
      prefs.recruitmentUpdates,
      prefs.hrPayrollUpdates,
      prefs.billingNotices,
      prefs.trainingNotices,
      prefs.updatedAt,
    ],
  );
}

export async function upsertOutboxWithClient(
  client: Client,
  evt: OutboxEventRecord,
): Promise<void> {
  await client.query(
    `INSERT INTO private.ycs_outbox_events (
       id, event_type, category, target_ref, recipient_scope,
       channel, delivery_status, email_delivery_status, provider_message_id,
       summary, created_at
     ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
     ON CONFLICT (id) DO UPDATE SET
       delivery_status = EXCLUDED.delivery_status,
       email_delivery_status = EXCLUDED.email_delivery_status,
       provider_message_id = EXCLUDED.provider_message_id`,
    [
      evt.id,
      evt.eventType,
      evt.category,
      evt.targetRef,
      evt.recipientScope,
      evt.channel,
      evt.deliveryStatus,
      evt.emailDeliveryStatus ?? null,
      evt.providerMessageId ?? null,
      evt.summary,
      evt.createdAt,
    ],
  );
}

export async function upsertAuditLogWithClient(
  client: Client,
  entry: AuditLogEntry,
): Promise<void> {
  await client.query(
    `INSERT INTO private.ycs_audit_logs (
       id, timestamp, actor_role, action, target_ref, summary
     ) VALUES ($1,$2,$3,$4,$5,$6)
     ON CONFLICT (id) DO NOTHING`,
    [
      entry.id,
      entry.timestamp,
      entry.actorRole,
      entry.action,
      entry.targetRef,
      entry.summary,
    ],
  );
}

/* ---------- Atomic Bundle & Strict Single-Record Sync Exports ---------- */

export async function syncMutationBundleToPostgres(
  bundle: MutationSyncBundle,
): Promise<void> {
  await withPostgresTransaction("sync_mutation_bundle", async (client) => {
    if (bundle.organization) {
      await upsertOrganizationWithClient(client, bundle.organization);
    }
    if (bundle.membership) {
      await upsertMembershipWithClient(client, bundle.membership);
    }
    if (bundle.job) await upsertJobWithClient(client, bundle.job);
    if (bundle.enquiry) await upsertEnquiryWithClient(client, bundle.enquiry);
    if (bundle.requirement) {
      await upsertRequirementWithClient(client, bundle.requirement);
    }
    if (bundle.application) {
      await upsertApplicationWithClient(client, bundle.application);
    }
    if (bundle.interview) await upsertInterviewWithClient(client, bundle.interview);
    if (bundle.assignment) await upsertAssignmentWithClient(client, bundle.assignment);
    if (bundle.attendance) await upsertAttendanceWithClient(client, bundle.attendance);
    if (bundle.leaveRequest) await upsertLeaveWithClient(client, bundle.leaveRequest);
    if (bundle.payroll) await upsertPayrollWithClient(client, bundle.payroll);
    if (bundle.invoice) await upsertInvoiceWithClient(client, bundle.invoice);
    if (bundle.paymentOrder) {
      await upsertPaymentOrderWithClient(client, bundle.paymentOrder);
    }
    if (bundle.supportTicket) {
      await upsertSupportTicketWithClient(client, bundle.supportTicket);
    }
    if (bundle.trainingRegistration) {
      await upsertTrainingRegWithClient(client, bundle.trainingRegistration);
    }
    if (bundle.partner) await upsertPartnerWithClient(client, bundle.partner);
    if (bundle.blogArticle) await upsertBlogWithClient(client, bundle.blogArticle);
    if (bundle.document) await upsertDocumentWithClient(client, bundle.document);
    if (bundle.deleteDocumentId) {
      await client.query(`DELETE FROM private.ycs_documents WHERE id = $1`, [
        bundle.deleteDocumentId,
      ]);
    }
    if (bundle.notificationPrefs) {
      await upsertNotificationPrefsWithClient(client, bundle.notificationPrefs);
    }
    for (const item of bundle.notifications ?? []) {
      await upsertNotificationWithClient(client, item);
    }
    for (const evt of bundle.outboxEvents ?? []) {
      await upsertOutboxWithClient(client, evt);
    }
    for (const entry of bundle.auditLogs ?? []) {
      await upsertAuditLogWithClient(client, entry);
    }
  });
}

export async function syncJobToPostgres(job: YcsJob): Promise<void> {
  await withPostgresClient((c) => upsertJobWithClient(c, job), { operation: "sync_job" });
}

export async function syncApplicationToPostgres(app: JobApplicationRecord): Promise<void> {
  await withPostgresClient((c) => upsertApplicationWithClient(c, app), {
    operation: "sync_application",
  });
}

export async function syncInterviewToPostgres(item: InterviewRecord): Promise<void> {
  await withPostgresClient((c) => upsertInterviewWithClient(c, item), {
    operation: "sync_interview",
  });
}

export async function syncEmployerRequirementToPostgres(
  req: EmployerRequirementRecord,
): Promise<void> {
  await withPostgresClient((c) => upsertRequirementWithClient(c, req), {
    operation: "sync_requirement",
  });
}

export async function syncEnquiryToPostgres(enq: EnquiryRecord): Promise<void> {
  await withPostgresClient((c) => upsertEnquiryWithClient(c, enq), {
    operation: "sync_enquiry",
  });
}

export async function syncAssignmentToPostgres(
  asg: StaffingAssignmentRecord,
): Promise<void> {
  await withPostgresClient((c) => upsertAssignmentWithClient(c, asg), {
    operation: "sync_assignment",
  });
}

export async function syncAttendanceToPostgres(
  att: AttendanceLedgerRecord,
): Promise<void> {
  await withPostgresClient((c) => upsertAttendanceWithClient(c, att), {
    operation: "sync_attendance",
  });
}

export async function syncLeaveRequestToPostgres(
  lev: LeaveRequestRecord,
): Promise<void> {
  await withPostgresClient((c) => upsertLeaveWithClient(c, lev), {
    operation: "sync_leave_request",
  });
}

export async function syncPayrollToPostgres(pay: PayrollRecord): Promise<void> {
  await withPostgresClient((c) => upsertPayrollWithClient(c, pay), {
    operation: "sync_payroll",
  });
}

export async function syncInvoiceToPostgres(inv: InvoiceRecord): Promise<void> {
  await withPostgresClient((c) => upsertInvoiceWithClient(c, inv), {
    operation: "sync_invoice",
  });
}

export async function syncSupportTicketToPostgres(
  ticket: SupportTicketRecord,
): Promise<void> {
  await withPostgresClient((c) => upsertSupportTicketWithClient(c, ticket), {
    operation: "sync_support_ticket",
  });
}

export async function syncTrainingRegistrationToPostgres(
  reg: TrainingRegistrationRecord,
): Promise<void> {
  await withPostgresClient((c) => upsertTrainingRegWithClient(c, reg), {
    operation: "sync_training_registration",
  });
}

export async function syncPartnerToPostgres(
  prt: PartnerReferralRecord,
): Promise<void> {
  await withPostgresClient((c) => upsertPartnerWithClient(c, prt), {
    operation: "sync_partner",
  });
}

export async function syncBlogArticleToPostgres(
  article: BlogArticleRecord,
): Promise<void> {
  await withPostgresClient((c) => upsertBlogWithClient(c, article), {
    operation: "sync_blog_article",
  });
}

export async function syncDocumentMetadataToPostgres(doc: DocumentRecord): Promise<void> {
  await withPostgresClient((c) => upsertDocumentWithClient(c, doc), {
    operation: "sync_document",
  });
}

export async function deleteDocumentFromPostgres(docId: string): Promise<void> {
  await withPostgresClient(
    async (client) => {
      await client.query(`DELETE FROM private.ycs_documents WHERE id = $1`, [docId]);
    },
    { operation: "delete_document" },
  );
}

export async function syncNotificationsToPostgres(
  items: readonly InAppNotificationRecord[],
): Promise<void> {
  if (items.length === 0) return;
  await withPostgresTransaction("sync_notifications", async (c) => {
    for (const item of items) {
      await upsertNotificationWithClient(c, item);
    }
  });
}

export async function syncNotificationPrefsToPostgres(
  prefs: NotificationPreferenceRecord,
): Promise<void> {
  await withPostgresClient((c) => upsertNotificationPrefsWithClient(c, prefs), {
    operation: "sync_notification_prefs",
  });
}

export async function syncOutboxEventToPostgres(evt: OutboxEventRecord): Promise<void> {
  await withPostgresClient((c) => upsertOutboxWithClient(c, evt), {
    operation: "sync_outbox_event",
  });
}

export async function syncOutboxEventsToPostgres(
  evts: readonly OutboxEventRecord[],
): Promise<void> {
  if (evts.length === 0) return;
  await withPostgresTransaction("sync_outbox_events", async (c) => {
    for (const evt of evts) {
      await upsertOutboxWithClient(c, evt);
    }
  });
}

export async function syncAuditLogsToPostgres(
  entries: readonly AuditLogEntry[],
): Promise<void> {
  if (entries.length === 0) return;
  await withPostgresTransaction("sync_audit_logs", async (c) => {
    for (const entry of entries) {
      await upsertAuditLogWithClient(c, entry);
    }
  });
}

export async function syncPaymentEventToPostgres(
  payment: PaymentOrderRecord,
  invoice: InvoiceRecord,
): Promise<void> {
  await withPostgresTransaction("sync_payment_event", async (c) => {
    await upsertInvoiceWithClient(c, invoice);
    await upsertPaymentOrderWithClient(c, payment);
  });
}

/* ---------- Atomic Single-Transaction Razorpay Webhook Reconciliation ---------- */

