import "server-only";

import { executeParameterizedSql, isDatabaseConfigured, toIsoTimestamp } from "@/lib/database/ycs-repository";
import { mapSupportTicketRow, mapTrainingRow, mapPartnerRow, mapNotificationRow } from "./mappers";
import { dbResolveActiveEmployerOrgIds } from "./organizations";
import type { AuditLogEntry, InAppNotificationRecord, NotificationPreferenceRecord, OutboxEventRecord, PartnerReferralRecord, SearchSessionScope, SupportTicketRecord, TrainingRegistrationRecord } from "@/modules/platform/types";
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

