import { createHmac } from "node:crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const {
  mockIsDatabaseConfigured,
  mockSyncMutationBundleToPostgres,
  mockDbGetInvoiceById,
  mockDbListScopedPaymentOrders,
  mockDbResolveActiveEmployerOrgIds,
  mockReconcileRazorpayWebhookInPostgres,
} = vi.hoisted(() => ({
  mockIsDatabaseConfigured: vi.fn(),
  mockSyncMutationBundleToPostgres: vi.fn(),
  mockDbGetInvoiceById: vi.fn(),
  mockDbListScopedPaymentOrders: vi.fn(),
  mockDbResolveActiveEmployerOrgIds: vi.fn(),
  mockReconcileRazorpayWebhookInPostgres: vi.fn(),
}));

vi.mock("@/lib/database/ycs-repository", async () => {
  const actual = await vi.importActual<typeof import("@/lib/database/ycs-repository")>(
    "@/lib/database/ycs-repository",
  );
  return {
    ...actual,
    isDatabaseConfigured: mockIsDatabaseConfigured,
    syncMutationBundleToPostgres: mockSyncMutationBundleToPostgres,
    reconcileRazorpayWebhookInPostgres: mockReconcileRazorpayWebhookInPostgres,
  };
});

vi.mock("@/lib/database/scoped-queries", async () => {
  const actual = await vi.importActual<typeof import("@/lib/database/scoped-queries")>(
    "@/lib/database/scoped-queries",
  );
  return {
    ...actual,
    dbGetInvoiceById: mockDbGetInvoiceById,
    dbListScopedPaymentOrders: mockDbListScopedPaymentOrders,
    dbResolveActiveEmployerOrgIds: mockDbResolveActiveEmployerOrgIds,
  };
});

import {
  bootstrapFirstAdmin,
  loginWithCredentials,
  registerPublicAccount,
  updateRegisteredAccountStatus,
  verifyUserEmailCode,
} from "@/lib/auth/session-auth";
import { GET as getOrders, POST as postOrder } from "./razorpay/order/route";
import { POST as postWebhook } from "./razorpay/webhook/route";
import { createInvoice, getInvoiceById } from "@/modules/platform/store";
import { DatabasePersistenceError } from "@/lib/database/ycs-repository";

function resetAuthEnvAndState() {
  const g = globalThis as typeof globalThis & {
    __ycsAuthUsers?: unknown[];
    __ycsStaffInvites?: unknown[];
    __ycsAuthRateLimits?: Map<string, unknown>;
  };
  g.__ycsAuthUsers = [];
  g.__ycsStaffInvites = [];
  g.__ycsAuthRateLimits = new Map();
  delete process.env.NEXT_PUBLIC_SUPABASE_URL;
  delete process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  delete process.env.SUPABASE_SERVICE_ROLE_KEY;
  delete process.env.YCS_STRICT_PRODUCTION;
  delete process.env.RAZORPAY_KEY_ID;
  delete process.env.RAZORPAY_KEY_SECRET;
  process.env.RAZORPAY_WEBHOOK_SECRET = "rzp_test_webhook_hmac_secret_123";
  process.env.YCS_ADMIN_BOOTSTRAP_TOKEN = "PayTestBootstrap#2026";
}

function signWebhookPayload(body: string, secret = process.env.RAZORPAY_WEBHOOK_SECRET!): string {
  return createHmac("sha256", secret).update(body, "utf8").digest("hex");
}

async function createVerifiedEmployer(email: string, orgName: string) {
  const reg = await registerPublicAccount({
    email,
    fullName: "Employer Admin",
    password: "EmpPassword#2026",
    accountType: "employer",
    organizationName: orgName,
  });
  if (!reg.ok || !reg.otpForMailerOnly) {
    throw new Error("Failed to register test employer");
  }
  await verifyUserEmailCode(reg.user.id, reg.otpForMailerOnly);
  await updateRegisteredAccountStatus(reg.user.id, "active");
  const login = await loginWithCredentials({
    email,
    password: "EmpPassword#2026",
    clientIpKey: email,
  });
  if (!login.ok || !login.token) {
    throw new Error("Failed to log in active employer");
  }
  return login;
}

describe("Razorpay INR payment orders & webhook verification APIs", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    resetAuthEnvAndState();
    mockIsDatabaseConfigured.mockResolvedValue(false);
    mockSyncMutationBundleToPostgres.mockResolvedValue(undefined);
    mockDbGetInvoiceById.mockResolvedValue({ configured: false, invoice: null });
    mockDbListScopedPaymentOrders.mockResolvedValue({
      configured: false,
      paymentOrders: [],
    });
    mockDbResolveActiveEmployerOrgIds.mockResolvedValue([]);
  });

  it("blocks unauthenticated and candidate access, prevents cross-org order creation, and settles only after valid webhook HMAC", async () => {
    // 1. Unauthenticated caller rejected 401
    expect(
      (await getOrders(new NextRequest("http://localhost:3000/api/payments/razorpay/order"))).status,
    ).toBe(401);

    // 2. Candidate rejected 403
    const candReg = await registerPublicAccount({
      email: "cand-pay@example.org",
      fullName: "Candidate",
      password: "CandPassword#2026",
      accountType: "candidate",
    });
    expect(candReg.ok).toBe(true);
    if (!candReg.ok || !candReg.otpForMailerOnly) return;
    const candVerified = await verifyUserEmailCode(
      candReg.user.id,
      candReg.otpForMailerOnly,
    );
    expect(candVerified.ok).toBe(true);
    if (!candVerified.ok) return;

    const candOrderRes = await postOrder(
      new NextRequest("http://localhost:3000/api/payments/razorpay/order", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${candVerified.token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ invoiceId: "inv-001" }),
      }),
    );
    expect(candOrderRes.status).toBe(403);

    // 3. Create two employers and issue an invoice for Employer A
    const empA = await createVerifiedEmployer(
      "billing-a@example.org",
      "Bengal Foundries A",
    );
    const empB = await createVerifiedEmployer(
      "billing-b@example.org",
      "Bengal Foundries A",
    );

    const invRes = createInvoice({
      organizationId: empA.user.organizationId,
      clientOrganization: "Bengal Foundries A",
      serviceDescription: "Q4 Staffing Compliance Fee",
      subtotalInr: 20000,
      placeOfSupplyState: "West Bengal",
      sacCode: "998519",
    });
    expect(invRes.ok).toBe(true);
    if (!invRes.ok) return;

    // Cross-org Employer B gets 403 even with identical organization display name
    const crossOrderRes = await postOrder(
      new NextRequest("http://localhost:3000/api/payments/razorpay/order", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${empB.token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ invoiceId: invRes.record.id }),
      }),
    );
    expect(crossOrderRes.status).toBe(403);

    // Employer A gets 201 and server enforces authoritative GST total (20000 + 18% = 23600 -> 2360000 paise)
    // Client-supplied amountPaise tamper is completely ignored
    const okOrderRes = await postOrder(
      new NextRequest("http://localhost:3000/api/payments/razorpay/order", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${empA.token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ invoiceId: invRes.record.id, amountPaise: 100 }),
      }),
    );
    expect(okOrderRes.status).toBe(201);
    const orderData = (await okOrderRes.json()) as {
      paymentOrder: {
        razorpayOrderId: string;
        amountPaise: number;
        currency: string;
      };
    };
    expect(orderData.paymentOrder.currency).toBe("INR");
    expect(orderData.paymentOrder.amountPaise).toBe(2360000);

    // Paid invoice status must still be "Issued" before webhook delivery
    expect(getInvoiceById(invRes.record.id)?.status).toBe("Issued");

    // 4. Webhook with forged HMAC signature is rejected 401
    const webhookBody = JSON.stringify({
      event: "payment.captured",
      payload: {
        payment: {
          entity: {
            id: "pay_test_9001",
            order_id: orderData.paymentOrder.razorpayOrderId,
            amount: 2360000,
          },
        },
      },
    });

    const badSigRes = await postWebhook(
      new NextRequest("http://localhost:3000/api/payments/razorpay/webhook", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-razorpay-signature": "deadbeef",
        },
        body: webhookBody,
      }),
    );
    expect(badSigRes.status).toBe(401);
    expect(getInvoiceById(invRes.record.id)?.status).toBe("Issued");

    // 5. Valid HMAC signature settles invoice and handles idempotent duplicate replay
    const sig = signWebhookPayload(webhookBody);
    const settledRes = await postWebhook(
      new NextRequest("http://localhost:3000/api/payments/razorpay/webhook", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-razorpay-signature": sig,
          "x-razorpay-event-id": "evt_pay_9001",
        },
        body: webhookBody,
      }),
    );
    expect(settledRes.status).toBe(200);
    const settledJson = (await settledRes.json()) as {
      received: boolean;
      idempotentDuplicate: boolean;
      invoiceStatus: string;
    };
    expect(settledJson.received).toBe(true);
    expect(settledJson.idempotentDuplicate).toBe(false);
    expect(settledJson.invoiceStatus).toBe("Paid");
    expect(getInvoiceById(invRes.record.id)?.status).toBe("Paid");

    // Replay same webhook -> idempotentDuplicate: true
    const replayRes = await postWebhook(
      new NextRequest("http://localhost:3000/api/payments/razorpay/webhook", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-razorpay-signature": sig,
          "x-razorpay-event-id": "evt_pay_9001",
        },
        body: webhookBody,
      }),
    );
    expect(replayRes.status).toBe(200);
    const replayJson = (await replayRes.json()) as {
      idempotentDuplicate: boolean;
    };
    expect(replayJson.idempotentDuplicate).toBe(true);
  });

  it("returns 503 retryable when Postgres persistence fails during webhook reconciliation so Razorpay retries", async () => {
    mockIsDatabaseConfigured.mockResolvedValue(true);
    mockReconcileRazorpayWebhookInPostgres.mockRejectedValue(
      new DatabasePersistenceError("reconcileRazorpayWebhookInPostgres", "Connection reset"),
    );

    const webhookBody = JSON.stringify({
      event: "order.paid",
      payload: {
        payment: {
          entity: {
            id: "pay_db_fail_1",
            order_id: "order_db_fail_1",
            amount: 118000,
          },
        },
      },
    });

    const res = await postWebhook(
      new NextRequest("http://localhost:3000/api/payments/razorpay/webhook", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-razorpay-signature": signWebhookPayload(webhookBody),
          "x-razorpay-event-id": "evt_db_fail_1",
        },
        body: webhookBody,
      }),
    );
    expect(res.status).toBe(503);
    const json = (await res.json()) as { retryable: boolean; code: string };
    expect(json.retryable).toBe(true);
    expect(json.code).toBe("DATABASE_PERSISTENCE_FAILED");
  });

  it("surfaces admin bootstrap check for payment listing isolation", async () => {
    const admin = await bootstrapFirstAdmin({
      email: "finance-admin@ycs.example.org",
      fullName: "YCS Admin",
      password: "AdminPass#2026",
      bootstrapToken: "PayTestBootstrap#2026",
    });
    expect(admin.ok).toBe(true);
    if (!admin.ok || !admin.token) return;

    const listRes = await getOrders(
      new NextRequest("http://localhost:3000/api/payments/razorpay/order", {
        headers: { Authorization: `Bearer ${admin.token}` },
      }),
    );
    expect(listRes.status).toBe(200);
  });
});
