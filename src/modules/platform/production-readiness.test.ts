import { describe, expect, it } from "vitest";
import { createHmac } from "node:crypto";
import {
  createSignedDownloadToken,
  sanitizeDocumentFileName,
  validateUploadedDocument,
  verifySignedDownloadToken,
} from "@/lib/storage/private-documents";
import {
  checkRecipientEmailRateLimit,
  escapeEmailHtml,
  renderTransactionalEmail,
} from "@/lib/notifications/resend-mailer";
import { verifyRazorpayWebhookSignature } from "@/lib/payments/razorpay";
import {
  createDocumentRecord,
  createInvoice,
  createPaymentOrderForInvoice,
  deleteDocumentRecord,
  getScopedDocumentById,
  listScopedNotifications,
  reconcileRazorpayWebhook,
} from "./store";

describe("Production Readiness: Storage, Resend Templates & Razorpay Reconciliation", () => {
  it("validates MIME/extension allowlists, path sanitization, and 10 MB limit", () => {
    expect(sanitizeDocumentFileName("../../etc/evil-cv.pdf")).toBe("evil-cv.pdf");

    const scriptRejected = validateUploadedDocument({
      fileName: "payload.html",
      mimeType: "text/html",
      buffer: Buffer.from("<script>alert(1)</script>"),
    });
    expect(scriptRejected.ok).toBe(false);

    const mismatchRejected = validateUploadedDocument({
      fileName: "resume.pdf",
      mimeType: "image/png",
      buffer: Buffer.from("fake-bytes"),
    });
    expect(mismatchRejected.ok).toBe(false);

    const oversizedRejected = validateUploadedDocument({
      fileName: "huge.pdf",
      mimeType: "application/pdf",
      buffer: Buffer.alloc(10 * 1024 * 1024 + 1, 0x25),
    });
    expect(oversizedRejected.ok).toBe(false);

    const validPdf = validateUploadedDocument({
      fileName: "candidate-cv.pdf",
      mimeType: "application/pdf",
      buffer: Buffer.from("%PDF-1.4\n%Test\n%%EOF"),
    });
    expect(validPdf.ok).toBe(true);
    if (validPdf.ok) {
      expect(validPdf.sha256Checksum).toHaveLength(64);
    }
  });

  it("enforces HMAC signed download tokens and cross-user private document isolation", () => {
    const token = createSignedDownloadToken({
      documentId: "doc-seed-1",
      requesterEmail: "arjun.m@example.org",
      expiresInSeconds: 300,
    });
    const verified = verifySignedDownloadToken(token);
    expect(verified).toEqual({
      documentId: "doc-seed-1",
      requesterEmail: "arjun.m@example.org",
    });
    expect(verifySignedDownloadToken(`${token}tamper`)).toBeNull();

    // Candidate cannot read employer compliance agreement doc-seed-2
    const crossCandidateRead = getScopedDocumentById(
      {
        email: "arjun.m@example.org",
        role: "candidate",
        accountStatus: "active",
        organizationName: "",
      },
      "doc-seed-2",
    );
    expect(crossCandidateRead).toBeNull();

    // Active shortlisted employer CAN read applicant Arjun's CV (doc-seed-1)
    const employerShortlistRead = getScopedDocumentById(
      {
        email: "talent@easterndigital.example.org",
        role: "employer",
        accountStatus: "active",
        organizationName: "Eastern Digital Systems Pvt. Ltd.",
      },
      "doc-seed-1",
    );
    expect(employerShortlistRead?.id).toBe("doc-seed-1");

    // Pending employer cannot read organization MSA doc-seed-2
    const pendingEmployerRead = getScopedDocumentById(
      {
        email: "pending@bengalprecision.example.org",
        role: "employer",
        accountStatus: "pending_review",
        organizationName: "Bengal Precision Components",
      },
      "doc-seed-2",
    );
    expect(pendingEmployerRead).toBeNull();

    // Unverified / pending_verification candidate cannot access applicant docs
    const unverifiedCandidateRead = getScopedDocumentById(
      {
        email: "arjun.m@example.org",
        role: "candidate",
        accountStatus: "pending_verification",
        emailVerified: false,
        organizationName: "",
      },
      "doc-seed-1",
    );
    expect(unverifiedCandidateRead).toBeNull();

    // Cross-user deletion is blocked
    const created = createDocumentRecord({
      bucket: "ycs-candidate-cvs",
      objectKey: "test/owner-cv.pdf",
      fileName: "owner-cv.pdf",
      mimeType: "application/pdf",
      sizeBytes: 120,
      category: "candidate_cv",
      ownerEmail: "owner@example.org",
      sha256Checksum: "abc123",
      storageMode: "server_verified_vault",
      actorRoleLabel: "Candidate Portal",
    });

    const deniedDelete = deleteDocumentRecord(
      {
        email: "attacker@example.org",
        role: "candidate",
        accountStatus: "active",
        organizationName: "",
      },
      created.id,
    );
    expect(deniedDelete.deleted).toBe(false);
  });

  it("neutralizes HTML injection in Resend email templates and enforces rate limits", () => {
    expect(escapeEmailHtml('<img src=x onerror="alert(1)">')).toBe(
      "&lt;img src=x onerror=&quot;alert(1)&quot;&gt;",
    );

    const rendered = renderTransactionalEmail(
      {
        kind: "account_verification",
        recipientName: '<script>evil()</script>',
        verificationCode: "123456",
      },
      "bn",
    );
    expect(rendered.html).not.toContain("<script>");
    expect(rendered.html).toContain("&lt;script&gt;evil()&lt;/script&gt;");
    expect(rendered.text).toContain("123456");

    const testEmail = `ratelimit-${Date.now()}@example.org`;
    for (let i = 0; i < 5; i += 1) {
      expect(checkRecipientEmailRateLimit(testEmail, 1_000_000).allowed).toBe(true);
    }
    expect(checkRecipientEmailRateLimit(testEmail, 1_000_000).allowed).toBe(false);
  });

  it("verifies Razorpay webhook HMAC-SHA256 fail-closed and reconciles invoices idempotently", () => {
    const rawBody = JSON.stringify({
      event: "payment.captured",
      payload: {
        payment: {
          entity: {
            id: "pay_test_991",
            order_id: "order_test_991",
            amount: 5900000,
          },
        },
      },
    });
    const secret = "whsec_test_ycs_secret_2026";
    const validSig = createHmac("sha256", secret).update(rawBody, "utf8").digest("hex");

    expect(verifyRazorpayWebhookSignature(rawBody, validSig, "").verified).toBe(false);
    expect(verifyRazorpayWebhookSignature(rawBody, null, secret).verified).toBe(false);
    expect(verifyRazorpayWebhookSignature(rawBody, "deadbeef", secret).verified).toBe(
      false,
    );
    expect(verifyRazorpayWebhookSignature(rawBody, validSig, secret).verified).toBe(true);

    const invRes = createInvoice({
      clientOrganization: "Bengal Precision Components",
      serviceDescription: "Razorpay Webhook Integration Cycle",
      subtotalInr: 50000,
    });
    expect(invRes.ok).toBe(true);
    if (!invRes.ok) return;

    const order = createPaymentOrderForInvoice({
      invoice: invRes.record,
      razorpayOrderId: "order_test_991",
      amountPaise: invRes.record.totalInr * 100,
      receipt: invRes.record.invoiceNumber,
      mode: "sandbox_preview",
    });
    expect(order.status).toBe("created");

    const mismatch = reconcileRazorpayWebhook({
      eventType: "payment.captured",
      webhookEventId: "evt_mismatch",
      razorpayOrderId: "order_test_991",
      razorpayPaymentId: "pay_mismatch",
      amountPaise: 100,
    });
    expect(mismatch.ok).toBe(false);

    const firstSettlement = reconcileRazorpayWebhook({
      eventType: "payment.captured",
      webhookEventId: "evt_settlement_991",
      razorpayOrderId: "order_test_991",
      razorpayPaymentId: "pay_test_991",
      amountPaise: invRes.record.totalInr * 100,
    });
    expect(firstSettlement.ok).toBe(true);
    if (!firstSettlement.ok) return;
    expect(firstSettlement.idempotentDuplicate).toBe(false);
    expect(firstSettlement.invoice?.status).toBe("Paid");
    expect(firstSettlement.paymentOrder?.signatureVerified).toBe(true);

    const duplicateSettlement = reconcileRazorpayWebhook({
      eventType: "payment.captured",
      webhookEventId: "evt_settlement_991",
      razorpayOrderId: "order_test_991",
      razorpayPaymentId: "pay_test_991",
      amountPaise: invRes.record.totalInr * 100,
    });
    expect(duplicateSettlement.ok).toBe(true);
    if (duplicateSettlement.ok) {
      expect(duplicateSettlement.idempotentDuplicate).toBe(true);
    }

    const employerAlerts = listScopedNotifications({
      email: "hr@bengalprecision.example.org",
      role: "employer",
      accountStatus: "active",
      organizationName: "Bengal Precision Components",
    });
    expect(
      employerAlerts.some((n) => n.relatedRef === invRes.record.invoiceNumber),
    ).toBe(true);
  });
});
