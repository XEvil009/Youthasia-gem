import { afterEach, describe, expect, it, vi } from "vitest";
import { createHmac } from "node:crypto";
import {
  createSignedDownloadToken,
  sanitizeDocumentFileName,
  validateUploadedDocument,
  verifySignedDownloadToken,
} from "@/lib/storage/private-documents";
import {
  checkRecipientEmailRateLimit,
  dispatchTransactionalEmail,
  escapeEmailHtml,
  renderTransactionalEmail,
  resolveEmailLocale,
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
  updateNotificationPreferences,
} from "./store";

afterEach(() => {
  vi.unstubAllGlobals();
  delete process.env.RESEND_API_KEY;
  delete process.env.YCS_EMAIL_FROM;
  delete process.env.YCS_REPLY_TO;
});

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
        organizationId: "org-eds-kolkata",
        organizationName: "Eastern Digital Systems Pvt. Ltd.",
      },
      "doc-seed-1",
    );
    expect(employerShortlistRead?.id).toBe("doc-seed-1");

    // Different organization sharing identical display name MUST NOT read doc-seed-1 or doc-seed-2
    const sameNameImpostorRead = getScopedDocumentById(
      {
        email: "impostor@easterndigital-clone.example.org",
        role: "employer",
        accountStatus: "active",
        organizationId: "org-eds-impostor",
        organizationName: "Eastern Digital Systems Pvt. Ltd.",
      },
      "doc-seed-1",
    );
    expect(sameNameImpostorRead).toBeNull();

    // Pending employer cannot read organization MSA doc-seed-2
    const pendingEmployerRead = getScopedDocumentById(
      {
        email: "pending@bengalprecision.example.org",
        role: "employer",
        accountStatus: "pending_review",
        organizationId: "org-bpc-howrah",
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

  it("renders localized applicant and enquiry Resend templates and dispatches via Resend API", async () => {
    expect(resolveEmailLocale(undefined, "bn-IN,bn;q=0.9")).toBe("bn");
    expect(resolveEmailLocale("hi")).toBe("hi");
    expect(resolveEmailLocale("fr")).toBe("en");

    const appSubmitted = renderTransactionalEmail(
      {
        kind: "application_submitted",
        recipientName: 'Ananya <b>Bose</b>',
        referenceCode: "YCS-APP-2026-8801",
        jobTitle: "Accounts Executive",
        employerDisplay: "Eastern Digital Systems",
      },
      "en",
    );
    expect(appSubmitted.subject).toContain("YCS-APP-2026-8801");
    expect(appSubmitted.html).not.toContain("<b>Bose</b>");
    expect(appSubmitted.html).toContain("&lt;b&gt;Bose&lt;/b&gt;");

    const enqConfirmation = renderTransactionalEmail(
      {
        kind: "enquiry_confirmation",
        recipientName: "Rohan Das",
        referenceCode: "YCS-ENQ-2026-4410",
        category: "Employer Hiring Requirement",
      },
      "hi",
    );
    expect(enqConfirmation.subject).toContain("YCS-ENQ-2026-4410");
    expect(enqConfirmation.text).toContain("Employer Hiring Requirement");

    const enqStatus = renderTransactionalEmail(
      {
        kind: "enquiry_status_updated",
        recipientName: "Rohan Das",
        referenceCode: "YCS-ENQ-2026-4410",
        category: "Employer Hiring Requirement",
        status: "Responded",
      },
      "bn",
    );
    expect(enqStatus.subject).toContain("Responded");
    expect(enqStatus.html).toContain("YCS-ENQ-2026-4410");

    process.env.RESEND_API_KEY = "re_test_ycs_key_123";
    process.env.YCS_EMAIL_FROM = "YCS Desk <desk@ycs.org.in>";
    process.env.YCS_REPLY_TO = "support@ycs.org.in";

    const mockFetch = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ id: "re_msg_9911" }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    );
    vi.stubGlobal("fetch", mockFetch);

    const dispatched = await dispatchTransactionalEmail({
      recipientEmail: `applicant-${Date.now()}@example.org`,
      eventType: "APPLICATION_SUBMITTED",
      category: "RECRUITMENT",
      targetRef: "YCS-APP-2026-8801",
      recipientScope: "applicant@example.org",
      outboxSummary: "Sent applicant receipt.",
      template: {
        kind: "application_submitted",
        recipientName: "Ananya Bose",
        referenceCode: "YCS-APP-2026-8801",
        jobTitle: "Accounts Executive",
        employerDisplay: "Eastern Digital Systems",
      },
    });

    expect(dispatched.emailDeliveryStatus).toBe("SENT_RESEND");
    expect(dispatched.providerMessageId).toBe("re_msg_9911");
    expect(mockFetch).toHaveBeenCalledTimes(1);
    const [fetchUrl, fetchInit] = mockFetch.mock.calls[0] as [string, RequestInit];
    expect(fetchUrl).toBe("https://api.resend.com/emails");
    expect(fetchInit.headers).toMatchObject({
      Authorization: "Bearer re_test_ycs_key_123",
    });
    const sentBody = JSON.parse(String(fetchInit.body)) as {
      from: string;
      reply_to?: string;
      tags?: Array<{ name: string; value: string }>;
    };
    expect(sentBody.from).toBe("YCS Desk <desk@ycs.org.in>");
    expect(sentBody.reply_to).toBe("support@ycs.org.in");
    expect(sentBody.tags?.some((t) => t.name === "event_type" && t.value === "APPLICATION_SUBMITTED")).toBe(
      true,
    );

    // Non-2xx from Resend falls back cleanly to FAILED_RETRY
    mockFetch.mockResolvedValueOnce(new Response("Upstream error", { status: 502 }));
    const failedDispatch = await dispatchTransactionalEmail({
      recipientEmail: `enquirer-${Date.now()}@example.org`,
      eventType: "ENQUIRY_CONFIRMATION",
      category: "SUPPORT",
      targetRef: "YCS-ENQ-2026-4410",
      recipientScope: "enquirer@example.org",
      outboxSummary: "Sent enquiry confirmation.",
      template: {
        kind: "enquiry_confirmation",
        recipientName: "Rohan Das",
        referenceCode: "YCS-ENQ-2026-4410",
        category: "Employer Hiring Requirement",
      },
    });
    expect(failedDispatch.emailDeliveryStatus).toBe("FAILED_RETRY");

    // Opted-out recruitment updates skip Resend when respectPreference is true
    const optOutEmail = `optedout-${Date.now()}@example.org`;
    updateNotificationPreferences(optOutEmail, { recruitmentUpdates: false });
    const optedOutDispatch = await dispatchTransactionalEmail({
      recipientEmail: optOutEmail,
      eventType: "APPLICATION_STAGE_UPDATED",
      category: "RECRUITMENT",
      targetRef: "YCS-APP-2026-8802",
      recipientScope: optOutEmail,
      outboxSummary: "Skipped stage update due to preference.",
      respectPreference: true,
      template: {
        kind: "application_stage",
        recipientName: "Opted Out User",
        referenceCode: "YCS-APP-2026-8802",
        jobTitle: "Operations Coordinator",
        stage: "Shortlisted",
      },
    });
    expect(optedOutDispatch.emailDeliveryStatus).toBe("NOT_APPLICABLE");
    expect(mockFetch).toHaveBeenCalledTimes(2);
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
      organizationId: "org-bpc-howrah",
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
      currency: "INR",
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
      currency: "INR",
    });
    expect(duplicateSettlement.ok).toBe(true);
    if (duplicateSettlement.ok) {
      expect(duplicateSettlement.idempotentDuplicate).toBe(true);
    }

    const employerAlerts = listScopedNotifications({
      email: "hr@bengalprecision.example.org",
      role: "employer",
      accountStatus: "active",
      organizationId: "org-bpc-howrah",
      organizationName: "Bengal Precision Components",
    });
    expect(
      employerAlerts.some((n) => n.relatedRef === invRes.record.invoiceNumber),
    ).toBe(true);

    const sameNameOtherOrgAlerts = listScopedNotifications({
      email: "hr@bengalprecision-other.example.org",
      role: "employer",
      accountStatus: "active",
      organizationId: "org-bpc-other",
      organizationName: "Bengal Precision Components",
    });
    expect(
      sameNameOtherOrgAlerts.some((n) => n.relatedRef === invRes.record.invoiceNumber),
    ).toBe(false);
  });
});
