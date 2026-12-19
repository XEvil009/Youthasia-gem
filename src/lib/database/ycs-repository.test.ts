import { createHmac } from "node:crypto";
import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

type QueryHandler = (sql: string, params?: unknown[]) => { rows: Record<string, unknown>[] } | Promise<{ rows: Record<string, unknown>[] }>;

const pgMockState = vi.hoisted(() => ({
  recordedQueries: [] as Array<{ sql: string; params?: unknown[] }>,
  handler: null as QueryHandler | null,
  connectError: null as Error | null,
}));

vi.mock("pg", () => {
  class MockPgClient {
    async connect() {
      if (pgMockState.connectError) {
        throw pgMockState.connectError;
      }
    }
    async query(sql: string, params?: unknown[]) {
      pgMockState.recordedQueries.push({ sql, params });
      if (pgMockState.handler) {
        return pgMockState.handler(sql, params);
      }
      return { rows: [] };
    }
    async end() {
      return undefined;
    }
  }

  return { Client: MockPgClient };
});

import { POST as postEnquiryRoute } from "@/app/api/enquiries/route";
import { POST as postRazorpayWebhookRoute } from "@/app/api/payments/razorpay/webhook/route";
import {
  DatabasePersistenceError,
  hydrateDomainsFromPostgres,
  seedBaselineDemoDataToPostgres,
} from "@/lib/database/ycs-repository";
import { listEnquiries } from "@/modules/platform/store";

const TEST_DB_URL =
  "postgresql://postgres:secret@127.0.0.1:5432/postgres?sslmode=require";

describe("ycs-repository durability, scoped hydration, and fail-closed persistence", () => {
  const originalDbUrl = process.env.YCS_DATABASE_URL;
  const originalAllowSeed = process.env.YCS_ALLOW_DEMO_SEED;
  const originalWebhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;

  beforeEach(() => {
    process.env.YCS_DATABASE_URL = TEST_DB_URL;
    delete process.env.YCS_ALLOW_DEMO_SEED;
    pgMockState.recordedQueries = [];
    pgMockState.handler = null;
    pgMockState.connectError = null;
  });

  afterEach(() => {
    if (originalDbUrl === undefined) delete process.env.YCS_DATABASE_URL;
    else process.env.YCS_DATABASE_URL = originalDbUrl;

    if (originalAllowSeed === undefined) delete process.env.YCS_ALLOW_DEMO_SEED;
    else process.env.YCS_ALLOW_DEMO_SEED = originalAllowSeed;

    if (originalWebhookSecret === undefined) delete process.env.RAZORPAY_WEBHOOK_SECRET;
    else process.env.RAZORPAY_WEBHOOK_SECRET = originalWebhookSecret;
  });

  it("hydrates only the requested domain with explicit columns and never auto-seeds empty tables", async () => {
    pgMockState.handler = async () => ({ rows: [] });

    const hydrated = await hydrateDomainsFromPostgres(["enquiries"]);
    expect(hydrated).toBe(true);

    // Must execute exactly 1 SELECT query for enquiries, never 20 tables
    expect(pgMockState.recordedQueries).toHaveLength(1);
    const sql = pgMockState.recordedQueries[0]?.sql ?? "";
    expect(sql).toContain("FROM private.ycs_enquiries");
    expect(sql).not.toMatch(/SELECT\s+\*/i);

    // Must NOT execute any INSERT statements or seed baseline demo rows
    expect(pgMockState.recordedQueries.some((q) => /INSERT\s+INTO/i.test(q.sql))).toBe(false);
    expect(listEnquiries()).toEqual([]);
  });

  it("refuses manual baseline seeding unless YCS_ALLOW_DEMO_SEED=true", async () => {
    const blocked = await seedBaselineDemoDataToPostgres();
    expect(blocked.seeded).toBe(false);
    expect(blocked.reason).toContain("YCS_ALLOW_DEMO_SEED");
    expect(pgMockState.recordedQueries).toHaveLength(0);
  });

  it("throws DatabasePersistenceError when PostgreSQL read fails instead of silently returning stale memory", async () => {
    pgMockState.handler = async () => {
      throw new Error("connection terminated unexpectedly");
    };

    await expect(hydrateDomainsFromPostgres(["jobs"])).rejects.toBeInstanceOf(
      DatabasePersistenceError,
    );
  });

  it("returns HTTP 503 and rolls back Worker memory when POST /api/enquiries fails to write to PostgreSQL", async () => {
    // Hydrate empty DB first so isolate memory has 0 enquiries
    pgMockState.handler = async () => ({ rows: [] });
    await hydrateDomainsFromPostgres(["enquiries"]);
    expect(listEnquiries()).toHaveLength(0);

    // Fail the transaction insert
    pgMockState.recordedQueries = [];
    pgMockState.handler = async (sql) => {
      if (sql.includes("INSERT INTO private.ycs_enquiries")) {
        throw new Error("disk full");
      }
      return { rows: [] };
    };

    const { createSignedHumanChallenge } = await import("@/lib/security/public-form-guard");
    const challenge = createSignedHumanChallenge();
    const req = new NextRequest("http://localhost:3000/api/enquiries", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-forwarded-for": "198.51.100.250",
      },
      body: JSON.stringify({
        name: "Arjun Chatterjee",
        email: "arjun.chatterjee@example.com",
        phone: "+91 9830011223",
        category: "Employer Hiring Requirement",
        message: "We need 3 quality inspectors at our Dankuni plant this month.",
        consentAccepted: true,
        captchaToken: challenge.challengeToken,
        captchaAnswer: challenge.expectedAnswerForTest,
      }),
    });

    const res = await postEnquiryRoute(req);
    expect(res.status).toBe(503);
    const body = (await res.json()) as { error?: string; retryable?: boolean };
    expect(body.retryable).toBe(true);

    // Transaction must have attempted ROLLBACK and isolate memory must remain clean
    expect(pgMockState.recordedQueries.some((q) => q.sql === "BEGIN")).toBe(true);
    expect(pgMockState.recordedQueries.some((q) => q.sql === "ROLLBACK")).toBe(true);
    expect(listEnquiries()).toHaveLength(0);
  });

  it("returns HTTP 503 to Razorpay when webhook database commit fails so Razorpay retries", async () => {
    process.env.RAZORPAY_WEBHOOK_SECRET = "test_razorpay_webhook_secret";

    const payloadJson = JSON.stringify({
      event: "payment.captured",
      payload: {
        payment: {
          entity: {
            id: "pay_retry_001",
            order_id: "order_retry_001",
            amount: 14750000,
            currency: "INR",
          },
        },
      },
    });
    const signature = createHmac("sha256", process.env.RAZORPAY_WEBHOOK_SECRET)
      .update(payloadJson)
      .digest("hex");

    pgMockState.handler = async (sql) => {
      if (
        sql.includes("FROM private.ycs_payment_events") &&
        sql.includes("WHERE razorpay_order_id = $1") &&
        sql.includes("FOR UPDATE")
      ) {
        return {
          rows: [
            {
              id: "pay-evt-1",
              invoice_id: "inv-1",
              invoice_number: "YCS/2026-27/001",
              client_organization: "Haldiram Logistics Pvt. Ltd.",
              razorpay_order_id: "order_retry_001",
              razorpay_payment_id: null,
              webhook_event_id: null,
              amount_paise: 14750000,
              currency: "INR",
              status: "Created",
              signature_verified: false,
              created_at: "2026-04-01T10:00:00.000Z",
              settled_at: null,
            },
          ],
        };
      }
      if (sql.includes("FROM private.ycs_invoices") && sql.includes("FOR UPDATE")) {
        return {
          rows: [
            {
              id: "inv-1",
              invoice_number: "YCS/2026-27/001",
              client_organization: "Haldiram Logistics Pvt. Ltd.",
              service_description: "Staffing & Payroll Mandate",
              billing_period: "Apr 2026",
              subtotal_inr: 125000,
              gst_inr: 22500,
              total_inr: 147500,
              due_date: "2026-04-30",
              status: "Pending Payment",
              payment_reference: null,
            },
          ],
        };
      }
      if (sql.includes("INSERT INTO private.ycs_invoices")) {
        throw new Error("serialization failure");
      }
      return { rows: [] };
    };

    const req = new NextRequest("http://localhost:3000/api/payments/razorpay/webhook", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-razorpay-signature": signature,
        "x-razorpay-event-id": "evt_retry_001",
      },
      body: payloadJson,
    });

    const res = await postRazorpayWebhookRoute(req);
    expect(res.status).toBe(503);
    const body = (await res.json()) as { error?: string; retryable?: boolean };
    expect(body.retryable).toBe(true);
    expect(pgMockState.recordedQueries.some((q) => q.sql === "ROLLBACK")).toBe(true);
    expect(pgMockState.recordedQueries.some((q) => q.sql === "COMMIT")).toBe(false);
  });

  it("commits Razorpay payment + invoice atomically inside a single transaction with row locking", async () => {
    process.env.RAZORPAY_WEBHOOK_SECRET = "test_razorpay_webhook_secret";

    const payloadJson = JSON.stringify({
      event: "payment.captured",
      payload: {
        payment: {
          entity: {
            id: "pay_ok_001",
            order_id: "order_ok_001",
            amount: 14750000,
            currency: "INR",
          },
        },
      },
    });
    const signature = createHmac("sha256", process.env.RAZORPAY_WEBHOOK_SECRET)
      .update(payloadJson)
      .digest("hex");

    pgMockState.handler = async (sql) => {
      if (
        sql.includes("FROM private.ycs_payment_events") &&
        sql.includes("WHERE razorpay_order_id = $1") &&
        sql.includes("FOR UPDATE")
      ) {
        return {
          rows: [
            {
              id: "pay-evt-2",
              invoice_id: "inv-2",
              invoice_number: "YCS/2026-27/002",
              client_organization: "Eastern Freight Terminals",
              razorpay_order_id: "order_ok_001",
              razorpay_payment_id: null,
              webhook_event_id: null,
              amount_paise: 14750000,
              currency: "INR",
              status: "Created",
              signature_verified: false,
              created_at: "2026-04-01T10:00:00.000Z",
              settled_at: null,
            },
          ],
        };
      }
      if (sql.includes("FROM private.ycs_invoices") && sql.includes("FOR UPDATE")) {
        return {
          rows: [
            {
              id: "inv-2",
              invoice_number: "YCS/2026-27/002",
              client_organization: "Eastern Freight Terminals",
              service_description: "Staffing & Payroll Mandate",
              billing_period: "Apr 2026",
              subtotal_inr: 125000,
              gst_inr: 22500,
              total_inr: 147500,
              due_date: "2026-04-30",
              status: "Pending Payment",
              payment_reference: null,
            },
          ],
        };
      }
      if (sql.includes("FROM private.ycs_employer_requirements")) {
        return { rows: [] };
      }
      return { rows: [] };
    };

    const req = new NextRequest("http://localhost:3000/api/payments/razorpay/webhook", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-razorpay-signature": signature,
        "x-razorpay-event-id": "evt_ok_001",
      },
      body: payloadJson,
    });

    const res = await postRazorpayWebhookRoute(req);
    expect(res.status).toBe(200);
    const body = (await res.json()) as {
      received?: boolean;
      idempotentDuplicate?: boolean;
      invoiceStatus?: string;
    };
    expect(body.received).toBe(true);
    expect(body.idempotentDuplicate).toBe(false);
    expect(body.invoiceStatus).toBe("Paid");

    expect(pgMockState.recordedQueries.some((q) => q.sql === "BEGIN")).toBe(true);
    expect(pgMockState.recordedQueries.some((q) => q.sql === "COMMIT")).toBe(true);
    expect(pgMockState.recordedQueries.some((q) => q.sql.includes("INSERT INTO private.ycs_payment_events"))).toBe(true);
    expect(pgMockState.recordedQueries.some((q) => q.sql.includes("INSERT INTO private.ycs_invoices"))).toBe(true);
  });
});
