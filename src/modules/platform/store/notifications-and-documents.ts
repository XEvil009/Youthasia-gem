import type {
  DocumentBucket,
  DocumentCategory,
  DocumentRecord,
  EmailDeliveryStatus,
  InAppNotificationRecord,
  NotificationCategory,
  NotificationPreferenceRecord,
  OutboxDeliveryStatus,
  OutboxEventRecord,
  PayrollRecord,
  SearchSessionScope,
} from "../types";
import {
  getApplicationStore,
  getAssignmentStore,
  getPayrollStore,
  getNotificationStore,
  getNotificationPrefStore,
  getOutboxStore,
  getDocumentStore,
  getDocumentBlobStore,
  nextEntityId,
  nextReferenceCode,
  appendAuditLog,
  getNotificationPreferences,
} from "./state";
import {
  getActiveEmployerOrganizationIds,
  hasEmployerOrganizationAccess,
} from "./organizations";

export function updateNotificationPreferences(
  email: string,
  updates: {
    recruitmentUpdates?: unknown;
    hrPayrollUpdates?: unknown;
    billingNotices?: unknown;
    trainingNotices?: unknown;
  },
): NotificationPreferenceRecord {
  const cleanEmail = email.trim().toLowerCase();
  const current = getNotificationPreferences(cleanEmail);
  const next: NotificationPreferenceRecord = {
    email: cleanEmail,
    // Security & verification notices stay strictly non-disableable
    securityAlerts: true,
    recruitmentUpdates:
      typeof updates.recruitmentUpdates === "boolean"
        ? updates.recruitmentUpdates
        : current.recruitmentUpdates,
    hrPayrollUpdates:
      typeof updates.hrPayrollUpdates === "boolean"
        ? updates.hrPayrollUpdates
        : current.hrPayrollUpdates,
    billingNotices:
      typeof updates.billingNotices === "boolean"
        ? updates.billingNotices
        : current.billingNotices,
    trainingNotices:
      typeof updates.trainingNotices === "boolean"
        ? updates.trainingNotices
        : current.trainingNotices,
    updatedAt: new Date().toISOString(),
  };
  getNotificationPrefStore()[cleanEmail] = next;
  return { ...next, securityAlerts: true };
}

function isNotificationVisibleToScope(
  item: InAppNotificationRecord,
  scope: SearchSessionScope,
): boolean {
  if (
    scope.accountStatus === "suspended" ||
    scope.accountStatus === "pending_verification" ||
    scope.emailVerified === false
  ) {
    return false;
  }
  const emailLower = scope.email.trim().toLowerCase();

  if (item.recipientEmail && item.recipientEmail.toLowerCase() === emailLower) {
    return true;
  }

  if (scope.role === "admin") {
    return item.recipientRole === "admin" || item.recipientRole === "staff";
  }

  if (scope.role === "staff") {
    return item.recipientRole === "staff";
  }

  if (scope.role === "employer") {
    return (
      scope.accountStatus === "active" &&
      item.recipientRole === "employer" &&
      hasEmployerOrganizationAccess(scope, item.recipientOrgId)
    );
  }

  return false;
}

export function listScopedNotifications(
  scope: SearchSessionScope,
): InAppNotificationRecord[] {
  return getNotificationStore()
    .filter((item) => isNotificationVisibleToScope(item, scope))
    .map((item) => ({ ...item }));
}

export function markNotificationRead(
  scope: SearchSessionScope,
  notificationId: string,
): InAppNotificationRecord | null {
  const target = getNotificationStore().find((item) => item.id === notificationId);
  if (!target || !isNotificationVisibleToScope(target, scope)) {
    return null;
  }
  if (!target.isRead) {
    target.isRead = true;
    target.readAt = new Date().toISOString();
  }
  return { ...target };
}

export function markAllNotificationsRead(scope: SearchSessionScope): number {
  const nowIso = new Date().toISOString();
  let updatedCount = 0;
  for (const item of getNotificationStore()) {
    if (isNotificationVisibleToScope(item, scope) && !item.isRead) {
      item.isRead = true;
      item.readAt = nowIso;
      updatedCount += 1;
    }
  }
  return updatedCount;
}

export function listOutboxEvents(): OutboxEventRecord[] {
  return getOutboxStore().map((item) => ({ ...item }));
}

export function listWorkerPayslipsForEmail(workerEmail: string): PayrollRecord[] {
  const cleanEmail = workerEmail.trim().toLowerCase();
  if (!cleanEmail) return [];

  const ownAssignmentIds = new Set(
    getAssignmentStore()
      .filter((asg) => asg.workerEmail?.toLowerCase() === cleanEmail)
      .map((asg) => asg.id),
  );
  if (ownAssignmentIds.size === 0) return [];

  return getPayrollStore()
    .filter(
      (pay) =>
        ownAssignmentIds.has(pay.assignmentId) &&
        (pay.status === "Verified" || pay.status === "Approved"),
    )
    .map((pay) => ({ ...pay }));
}

export function updateOutboxEmailStatus(input: {
  outboxId?: string;
  targetRef?: string;
  emailDeliveryStatus: EmailDeliveryStatus;
  deliveryStatus?: OutboxDeliveryStatus;
  providerMessageId?: string;
}): OutboxEventRecord | null {
  const store = getOutboxStore();
  const target = input.outboxId
    ? store.find((item) => item.id === input.outboxId)
    : input.targetRef
      ? store.find((item) => item.targetRef === input.targetRef)
      : store[0];

  if (!target) return null;
  target.emailDeliveryStatus = input.emailDeliveryStatus;
  if (input.deliveryStatus) {
    target.deliveryStatus = input.deliveryStatus;
  }
  if (input.providerMessageId) {
    target.providerMessageId = input.providerMessageId;
  }
  return { ...target };
}

export function appendEmailOutboxEvent(input: {
  eventType: string;
  category: NotificationCategory;
  targetRef: string;
  recipientScope: string;
  emailDeliveryStatus: EmailDeliveryStatus;
  deliveryStatus: OutboxDeliveryStatus;
  providerMessageId?: string;
  summary: string;
}): OutboxEventRecord {
  const entry: OutboxEventRecord = {
    id: nextEntityId("out"),
    eventType: input.eventType,
    category: input.category,
    targetRef: input.targetRef,
    recipientScope: input.recipientScope,
    channel: "email_adapter",
    deliveryStatus: input.deliveryStatus,
    emailDeliveryStatus: input.emailDeliveryStatus,
    ...(input.providerMessageId ? { providerMessageId: input.providerMessageId } : {}),
    summary: input.summary,
    createdAt: new Date().toISOString(),
  };
  getOutboxStore().unshift(entry);
  return { ...entry };
}

/* ==================== PRIVATE DOCUMENT & CV VAULT ==================== */

function isDocumentVisibleToScope(
  doc: DocumentRecord,
  scope: SearchSessionScope,
): boolean {
  if (
    scope.accountStatus === "suspended" ||
    scope.accountStatus === "pending_verification" ||
    scope.emailVerified === false
  ) {
    return false;
  }
  if (scope.role === "staff" || scope.role === "admin") return true;

  const emailLower = scope.email.trim().toLowerCase();
  if (doc.ownerEmail.toLowerCase() === emailLower) {
    return true;
  }

  if (scope.role === "employer" && scope.accountStatus === "active") {
    const activeOrgIds = getActiveEmployerOrganizationIds(scope);
    if (activeOrgIds.size === 0) return false;
    if (
      doc.category === "compliance_contract" &&
      doc.organizationId &&
      activeOrgIds.has(doc.organizationId)
    ) {
      return true;
    }
    if (doc.category === "candidate_cv") {
      const hasApplicant = getApplicationStore().some(
        (app) =>
          app.candidateEmail.toLowerCase() === doc.ownerEmail.toLowerCase() &&
          Boolean(app.organizationId && activeOrgIds.has(app.organizationId)) &&
          (app.stage === "Shortlisted" || app.stage === "Interview Scheduled"),
      );
      if (hasApplicant) return true;
    }
  }

  return false;
}

export function listScopedDocuments(scope: SearchSessionScope): DocumentRecord[] {
  return getDocumentStore()
    .filter((doc) => isDocumentVisibleToScope(doc, scope))
    .map((doc) => ({ ...doc }));
}

export function getScopedDocumentById(
  scope: SearchSessionScope,
  documentId: string,
): DocumentRecord | null {
  const doc = getDocumentStore().find((item) => item.id === documentId);
  if (!doc || !isDocumentVisibleToScope(doc, scope)) {
    return null;
  }
  return { ...doc };
}

export function createDocumentRecord(input: {
  bucket: DocumentBucket;
  objectKey: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  category: DocumentCategory;
  ownerEmail: string;
  organizationId?: string;
  organizationName?: string;
  relatedRef?: string;
  sha256Checksum: string;
  storageMode: "supabase_signed" | "server_verified_vault";
  contentBase64?: string;
  actorRoleLabel: string;
  skipStoreInsert?: boolean;
}): DocumentRecord {
  const organizationId = input.organizationId?.trim() || undefined;
  const doc: DocumentRecord = {
    id: nextEntityId("doc"),
    referenceCode: nextReferenceCode("YCS-DOC"),
    bucket: input.bucket,
    objectKey: input.objectKey,
    fileName: input.fileName,
    mimeType: input.mimeType,
    sizeBytes: input.sizeBytes,
    category: input.category,
    ownerEmail: input.ownerEmail.trim().toLowerCase(),
    ...(organizationId ? { organizationId } : {}),
    organizationName: (input.organizationName ?? "").trim(),
    relatedRef: (input.relatedRef ?? "").trim() || "PORTAL-VAULT",
    sha256Checksum: input.sha256Checksum,
    storageMode: input.storageMode,
    uploadedAt: new Date().toISOString(),
  };

  if (!input.skipStoreInsert) {
    getDocumentStore().unshift(doc);
  }
  if (input.contentBase64) {
    getDocumentBlobStore()[doc.id] = {
      base64: input.contentBase64,
      mimeType: doc.mimeType,
      fileName: doc.fileName,
    };
  }

  appendAuditLog(
    input.actorRoleLabel,
    "PRIVATE_DOCUMENT_UPLOADED",
    doc.referenceCode,
    `Stored private ${doc.category} (${doc.fileName}, ${doc.sizeBytes} bytes) under ${doc.bucket}.`,
  );

  return { ...doc };
}

export function getStoredDocumentPayload(
  documentId: string,
  docOverride?: DocumentRecord | null,
): {
  buffer: Buffer;
  mimeType: string;
  fileName: string;
  hasRealBlob: boolean;
  expectedSha256: string;
} | null {
  const doc =
    docOverride !== undefined
      ? docOverride ?? undefined
      : getDocumentStore().find((item) => item.id === documentId);
  if (!doc) return null;

  const blob = getDocumentBlobStore()[documentId];
  if (blob) {
    return {
      buffer: Buffer.from(blob.base64, "base64"),
      mimeType: blob.mimeType,
      fileName: blob.fileName,
      hasRealBlob: true,
      expectedSha256: doc.sha256Checksum,
    };
  }

  // Seeded reference PDF summary bytes when preview vault runs without live Supabase Storage
  const summaryText = [
    "%PDF-1.4",
    "% Youthasia Consultancy Services Private Vault Verification Record",
    `% Reference: ${doc.referenceCode}`,
    `% File: ${doc.fileName}`,
    `% Category: ${doc.category}`,
    `% Owner: ${doc.ownerEmail}`,
    `% Related Ref: ${doc.relatedRef}`,
    `% SHA-256: ${doc.sha256Checksum}`,
    "%%EOF",
  ].join("\n");

  return {
    buffer: Buffer.from(summaryText, "utf8"),
    mimeType: "application/pdf",
    fileName: doc.fileName,
    hasRealBlob: false,
    expectedSha256: doc.sha256Checksum,
  };
}

export function deleteDocumentRecord(
  scope: SearchSessionScope,
  documentId: string,
  targetOverride?: DocumentRecord | null,
): { deleted: boolean; error?: string; target?: DocumentRecord } {
  const store = getDocumentStore();
  const idx =
    targetOverride !== undefined ? -1 : store.findIndex((item) => item.id === documentId);
  const target =
    targetOverride !== undefined ? targetOverride : idx !== -1 ? store[idx] : null;
  if (!target) {
    return { deleted: false, error: "Document not found." };
  }

  const isOwner = target.ownerEmail.toLowerCase() === scope.email.trim().toLowerCase();
  const isPrivileged = scope.role === "staff" || scope.role === "admin";
  if (!isOwner && !isPrivileged) {
    return { deleted: false, error: "Only the document owner or operations staff can delete this document." };
  }

  if (idx !== -1) {
    store.splice(idx, 1);
  }
  delete getDocumentBlobStore()[documentId];

  appendAuditLog(
    isPrivileged ? "Staff Coordinator" : "Portal Member",
    "PRIVATE_DOCUMENT_REMOVED",
    target.referenceCode,
    `Removed private document ${target.fileName} from ${target.bucket}.`,
  );

  return { deleted: true, target: { ...target } };
}

/* ==================== RAZORPAY INR PAYMENT ORDERS & WEBHOOK RECONCILIATION ==================== */
