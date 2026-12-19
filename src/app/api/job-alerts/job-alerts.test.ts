import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { GET as getAlerts, POST as postAlert, DELETE as deleteAlert } from "./route";
import { notifyJobAlertSubscribersForJob } from "@/lib/database/job-alerts";
import { createSignedHumanChallenge } from "@/lib/security/public-form-guard";
import { YCS_INDUSTRIES, YCS_JOBS } from "@/modules/platform/data";

describe("job alerts subscription API & vacancy email dispatch", () => {
  const originalResendKey = process.env.RESEND_API_KEY;
  const originalDbUrl = process.env.YCS_DATABASE_URL;

  beforeEach(() => {
    const g = globalThis as typeof globalThis & {
      __ycsJobAlertSubscriptions?: unknown[];
      __ycsPublicRateLimits?: Map<string, unknown>;
      __ycsConsumedCaptchaNonces?: Map<string, number>;
      __ycsMailRateWindows?: Map<string, number[]>;
    };
    g.__ycsJobAlertSubscriptions = [];
    g.__ycsPublicRateLimits = new Map();
    g.__ycsConsumedCaptchaNonces = new Map();
    g.__ycsMailRateWindows = new Map();
    delete process.env.YCS_DATABASE_URL;
    process.env.RESEND_API_KEY = "re_job_alerts_test_key";
  });

  afterEach(() => {
    if (originalResendKey === undefined) delete process.env.RESEND_API_KEY;
    else process.env.RESEND_API_KEY = originalResendKey;
    if (originalDbUrl === undefined) delete process.env.YCS_DATABASE_URL;
    else process.env.YCS_DATABASE_URL = originalDbUrl;
    vi.unstubAllGlobals();
  });

  it("blocks public GET listing (401), validates consent/industry (400), subscribes idempotently, dispatches confirmation + matching vacancy alerts, and unsubscribes via hashed token", async () => {
    const sentPayloads: Array<{ to: string[]; subject: string }> = [];
    vi.stubGlobal(
      "fetch",
      vi.fn().mockImplementation((_url: string, init?: RequestInit) => {
        const parsed = JSON.parse(String(init?.body ?? "{}")) as {
          to?: string[];
          subject?: string;
        };
        if (parsed.to && parsed.subject) {
          sentPayloads.push({ to: parsed.to, subject: parsed.subject });
        }
        return Promise.resolve(
          new Response(JSON.stringify({ id: `re_alert_${sentPayloads.length}` }), {
            status: 200,
            headers: { "Content-Type": "application/json" },
          }),
        );
      }),
    );

    // 1. Public GET rejected 401
    expect(
      (await getAlerts(new NextRequest("http://localhost:3000/api/job-alerts"))).status,
    ).toBe(401);

    // 2. Invalid industry rejected 400
    const chBad = createSignedHumanChallenge();
    const badIndustryRes = await postAlert(
      new NextRequest("http://localhost:3000/api/job-alerts", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-forwarded-for": "198.51.100.10",
        },
        body: JSON.stringify({
          email: "alert-user@example.org",
          industry: "NonExistentSector",
          consentAccepted: true,
          captchaToken: chBad.challengeToken,
          captchaAnswer: chBad.expectedAnswerForTest,
        }),
      }),
    );
    expect(badIndustryRes.status).toBe(400);

    // 3. Subscribe candidate to Manufacturing industry (201) + confirmation email sent
    const targetIndustry = YCS_INDUSTRIES[1].name; // Manufacturing
    const otherIndustry = YCS_INDUSTRIES[0].name; // IT
    const ch1 = createSignedHumanChallenge();
    const subRes = await postAlert(
      new NextRequest("http://localhost:3000/api/job-alerts", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-forwarded-for": "198.51.100.11",
        },
        body: JSON.stringify({
          email: "mfg-seeker@example.org",
          industry: targetIndustry,
          preferredCity: "Howrah",
          consentAccepted: true,
          captchaToken: ch1.challengeToken,
          captchaAnswer: ch1.expectedAnswerForTest,
        }),
      }),
    );
    expect(subRes.status).toBe(201);
    const subJson = (await subRes.json()) as {
      alreadySubscribed: boolean;
      unsubscribeToken: string;
      subscription: { email: string; industry: string; status: string };
    };
    expect(subJson.alreadySubscribed).toBe(false);
    expect(subJson.subscription.status).toBe("active");
    expect(subJson.unsubscribeToken).toBeTruthy();
    expect(sentPayloads).toHaveLength(1);
    expect(sentPayloads[0]?.to).toEqual(["mfg-seeker@example.org"]);

    // 4. Duplicate subscribe updates preferences (200, alreadySubscribed: true)
    const ch2 = createSignedHumanChallenge();
    const dupRes = await postAlert(
      new NextRequest("http://localhost:3000/api/job-alerts", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-forwarded-for": "198.51.100.12",
        },
        body: JSON.stringify({
          email: "mfg-seeker@example.org",
          industry: targetIndustry,
          preferredCity: "Kolkata",
          consentAccepted: true,
          captchaToken: ch2.challengeToken,
          captchaAnswer: ch2.expectedAnswerForTest,
        }),
      }),
    );
    expect(dupRes.status).toBe(200);
    const dupJson = (await dupRes.json()) as {
      alreadySubscribed: boolean;
      unsubscribeToken: string;
    };
    expect(dupJson.alreadySubscribed).toBe(true);

    // 5. Publishing a job in another industry does NOT notify Manufacturing subscriber
    const sentBeforeOther = sentPayloads.length;
    await notifyJobAlertSubscribersForJob({
      ...YCS_JOBS[0],
      industry: otherIndustry,
      city: "Kolkata",
      status: "Published",
    });
    expect(sentPayloads).toHaveLength(sentBeforeOther);

    // 6. Publishing a job in Manufacturing + matching city DOES notify subscriber
    const notifyRes = await notifyJobAlertSubscribersForJob({
      ...YCS_JOBS[0],
      id: "job-mfg-alert-test",
      title: "Production Quality Supervisor",
      industry: targetIndustry,
      city: "Kolkata",
      status: "Published",
    });
    expect(notifyRes.notifiedCount).toBe(1);
    expect(sentPayloads[sentPayloads.length - 1]?.subject).toContain(
      "Production Quality Supervisor",
    );

    // 7. Invalid unsubscribe token returns 404
    const badUnsub = await deleteAlert(
      new NextRequest("http://localhost:3000/api/job-alerts?token=invalid_token_value_123456"),
    );
    expect(badUnsub.status).toBe(404);

    // 8. Valid unsubscribe token cancels subscription (200) and stops future alerts
    const okUnsub = await deleteAlert(
      new NextRequest(
        `http://localhost:3000/api/job-alerts?token=${encodeURIComponent(dupJson.unsubscribeToken)}`,
      ),
    );
    expect(okUnsub.status).toBe(200);

    const afterUnsubNotify = await notifyJobAlertSubscribersForJob({
      ...YCS_JOBS[0],
      id: "job-mfg-alert-test-2",
      title: "Plant Maintenance Lead",
      industry: targetIndustry,
      city: "Kolkata",
      status: "Published",
    });
    expect(afterUnsubNotify.notifiedCount).toBe(0);
  });
});
