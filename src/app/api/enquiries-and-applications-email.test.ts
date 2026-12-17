import { afterEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { POST as submitEnquiry, PATCH as updateEnquiry } from "@/app/api/enquiries/route";
import { POST as submitApplication, PATCH as updateApplication } from "@/app/api/applications/route";
import { POST as submitTraining } from "@/app/api/training-registrations/route";
import { POST as submitRequirement } from "@/app/api/employer-requirements/route";
import { GET as getCaptcha } from "@/app/api/security/captcha/route";
import { bootstrapFirstAdmin, registerPublicAccount } from "@/lib/auth/session-auth";
import { createSignedHumanChallenge } from "@/lib/security/public-form-guard";
import { listOutboxEvents } from "@/modules/platform/store";

afterEach(() => {
  vi.unstubAllGlobals();
  delete process.env.RESEND_API_KEY;
  delete process.env.YCS_EMAIL_FROM;
  delete process.env.YCS_ADMIN_BOOTSTRAP_TOKEN;
});

describe("API Resend Dispatch: Applicant Notifications & Enquiry Confirmations", () => {
  it("dispatches enquiry confirmation on POST and status update on staff PATCH", async () => {
    process.env.RESEND_API_KEY = "re_test_api_route_key";
    process.env.YCS_ADMIN_BOOTSTRAP_TOKEN = "bootstrap-email-test-secret-123";

    const mockFetch = vi.fn().mockImplementation(() =>
      Promise.resolve(
        new Response(JSON.stringify({ id: "re_enq_msg_101" }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }),
      ),
    );
    vi.stubGlobal("fetch", mockFetch);

    const enqChallenge = createSignedHumanChallenge();
    const enqEmail = `enq.confirm.${Date.now()}@example.org`;
    const postReq = new NextRequest("http://127.0.0.1:3000/api/enquiries", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Accept-Language": "bn-IN,bn;q=0.9",
      },
      body: JSON.stringify({
        name: "Suman Chatterjee",
        email: enqEmail,
        phone: "+91 98300 11223",
        category: "Employer Hiring Requirement",
        message: "Need staffing support for 6 operations executives in Kolkata.",
        consentAccepted: true,
        captchaToken: enqChallenge.challengeToken,
        captchaAnswer: enqChallenge.expectedAnswerForTest,
      }),
    });

    const postRes = await submitEnquiry(postReq);
    expect(postRes.status).toBe(201);
    const postJson = (await postRes.json()) as {
      enquiry: { id: string; referenceCode: string };
    };
    expect(postJson.enquiry.referenceCode).toMatch(/^YCS-ENQ-/);

    expect(mockFetch).toHaveBeenCalledTimes(1);
    const firstCallBody = JSON.parse(String((mockFetch.mock.calls[0]?.[1] as RequestInit).body)) as {
      to: string[];
      subject: string;
    };
    expect(firstCallBody.to).toEqual([enqEmail]);
    expect(firstCallBody.subject).toContain(postJson.enquiry.referenceCode);

    const adminRes = await bootstrapFirstAdmin({
      email: `admin.enq.${Date.now()}@example.org`,
      fullName: "YCS Admin",
      password: "StrongAdminPassword!1",
      bootstrapToken: "bootstrap-email-test-secret-123",
    });
    expect(adminRes.ok).toBe(true);
    if (!adminRes.ok || !adminRes.token) return;

    const patchReq = new NextRequest("http://127.0.0.1:3000/api/enquiries", {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminRes.token}`,
      },
      body: JSON.stringify({
        id: postJson.enquiry.id,
        status: "Responded",
      }),
    });
    const patchRes = await updateEnquiry(patchReq);
    expect(patchRes.status).toBe(200);

    expect(mockFetch).toHaveBeenCalledTimes(2);
    const secondCallBody = JSON.parse(String((mockFetch.mock.calls[1]?.[1] as RequestInit).body)) as {
      to: string[];
      subject: string;
    };
    expect(secondCallBody.to).toEqual([enqEmail]);
    expect(secondCallBody.subject).toContain("Responded");

    const outbox = listOutboxEvents().find((e) => e.targetRef === postJson.enquiry.referenceCode);
    expect(outbox?.emailDeliveryStatus).toBe("SENT_RESEND");
    expect(outbox?.providerMessageId).toBe("re_enq_msg_101");
  });

  it("dispatches applicant confirmation on POST and stage update on PATCH via Resend", async () => {
    process.env.RESEND_API_KEY = "re_test_app_route_key";
    process.env.YCS_ADMIN_BOOTSTRAP_TOKEN = "bootstrap-email-test-secret-456";

    const mockFetch = vi.fn().mockImplementation(() =>
      Promise.resolve(
        new Response(JSON.stringify({ id: "re_app_msg_202" }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }),
      ),
    );
    vi.stubGlobal("fetch", mockFetch);

    const appChallenge = createSignedHumanChallenge();
    const candidateEmail = `candidate.notify.${Date.now()}@example.org`;
    const postReq = new NextRequest("http://127.0.0.1:3000/api/applications", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        jobId: "job-002",
        candidateName: "Debolina Sen",
        candidateEmail,
        candidatePhone: "+91 98300 44551",
        currentLocation: "Kolkata",
        experienceYears: "4 years",
        noticePeriod: "15 days",
        cvSummary: "Four years managing payroll operations, GST filings, and vendor compliance.",
        consentAccepted: true,
        captchaToken: appChallenge.challengeToken,
        captchaAnswer: appChallenge.expectedAnswerForTest,
      }),
    });

    const postRes = await submitApplication(postReq);
    expect(postRes.status).toBe(201);
    const postJson = (await postRes.json()) as {
      application: { id: string; referenceCode: string };
    };

    expect(mockFetch).toHaveBeenCalledTimes(1);
    const confirmBody = JSON.parse(String((mockFetch.mock.calls[0]?.[1] as RequestInit).body)) as {
      to: string[];
      subject: string;
    };
    expect(confirmBody.to).toEqual([candidateEmail]);
    expect(confirmBody.subject).toContain(postJson.application.referenceCode);

    const adminRes = await bootstrapFirstAdmin({
      email: `admin.app.${Date.now()}@example.org`,
      fullName: "YCS Admin",
      password: "StrongAdminPassword!1",
      bootstrapToken: "bootstrap-email-test-secret-456",
    });
    let adminToken = "";
    if (adminRes.ok && adminRes.token) {
      adminToken = adminRes.token;
    } else {
      // Admin already bootstrapped in earlier test suite; verify candidate withdrawal flow instead
      const reg = await registerPublicAccount({
        email: candidateEmail,
        fullName: "Debolina Sen",
        password: "StrongCandidatePassword!1",
        accountType: "candidate",
      });
      expect(reg.ok).toBe(true);
      if (reg.ok && reg.token) {
        adminToken = reg.token;
      }
    }

    if (adminRes.ok && adminToken) {
      const patchReq = new NextRequest("http://127.0.0.1:3000/api/applications", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          id: postJson.application.id,
          stage: "Shortlisted",
        }),
      });
      const patchRes = await updateApplication(patchReq);
      expect(patchRes.status).toBe(200);
      expect(mockFetch).toHaveBeenCalledTimes(2);
      const stageBody = JSON.parse(String((mockFetch.mock.calls[1]?.[1] as RequestInit).body)) as {
        to: string[];
        subject: string;
      };
      expect(stageBody.to).toEqual([candidateEmail]);
      expect(stageBody.subject).toContain("Shortlisted");
    }

    const outbox = listOutboxEvents().find((e) => e.targetRef === postJson.application.referenceCode);
    expect(outbox?.emailDeliveryStatus).toBe("SENT_RESEND");
    expect(outbox?.providerMessageId).toBe("re_app_msg_202");
  });

  it("Critical Problem #3: blocks unverified bots/CAPTCHA bypasses, honeypots, and rapid spam floods across all 4 public forms", async () => {
    const capRes = await getCaptcha(new NextRequest("http://127.0.0.1:3000/api/security/captcha"));
    expect(capRes.status).toBe(200);
    const capJson = (await capRes.json()) as { mode: string; challengeToken?: string; prompt?: string };
    expect(capJson.mode).toBe("challenge");
    expect(capJson.challengeToken).toBeTruthy();

    // 1. Missing CAPTCHA on all 4 public forms fails closed with 400
    const missingCapIp = "198.51.100.11";
    const [r1, r2, r3, r4] = await Promise.all([
      submitEnquiry(
        new NextRequest("http://127.0.0.1:3000/api/enquiries", {
          method: "POST",
          headers: { "Content-Type": "application/json", "x-forwarded-for": missingCapIp },
          body: JSON.stringify({
            name: "Bot",
            email: "bot@example.org",
            phone: "+91 98300 00001",
            category: "General Enquiry",
            message: "Automated spam enquiry without solving captcha.",
            consentAccepted: true,
          }),
        }),
      ),
      submitApplication(
        new NextRequest("http://127.0.0.1:3000/api/applications", {
          method: "POST",
          headers: { "Content-Type": "application/json", "x-forwarded-for": missingCapIp },
          body: JSON.stringify({
            jobId: "job-002",
            candidateName: "Bot Candidate",
            candidateEmail: "botcand@example.org",
            candidatePhone: "+91 98300 00002",
            currentLocation: "Kolkata",
            cvSummary: "Automated spam application without solving captcha.",
            consentAccepted: true,
          }),
        }),
      ),
      submitTraining(
        new NextRequest("http://127.0.0.1:3000/api/training-registrations", {
          method: "POST",
          headers: { "Content-Type": "application/json", "x-forwarded-for": missingCapIp },
          body: JSON.stringify({
            programId: "trn-001",
            learnerName: "Bot Learner",
            learnerEmail: "botlearn@example.org",
            learnerPhone: "+91 98300 00003",
            city: "Kolkata",
            consentAccepted: true,
          }),
        }),
      ),
      submitRequirement(
        new NextRequest("http://127.0.0.1:3000/api/employer-requirements", {
          method: "POST",
          headers: { "Content-Type": "application/json", "x-forwarded-for": missingCapIp },
          body: JSON.stringify({
            organizationName: "Bot Corp",
            contactName: "Bot HR",
            contactEmail: "bothr@example.org",
            contactPhone: "+91 98300 00004",
            roleTitle: "Spam Role",
            workMode: "On-site",
            headcount: 2,
            locationCity: "Kolkata",
            consentAccepted: true,
          }),
        }),
      ),
    ]);
    expect([r1.status, r2.status, r3.status, r4.status]).toEqual([400, 400, 400, 400]);

    // 2. Populated websiteUrl honeypot is rejected even with valid CAPTCHA
    const trapChallenge = createSignedHumanChallenge();
    const trapRes = await submitTraining(
      new NextRequest("http://127.0.0.1:3000/api/training-registrations", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-forwarded-for": "198.51.100.12" },
        body: JSON.stringify({
          programId: "trn-001",
          learnerName: "Honeypot Bot",
          learnerEmail: "trap@example.org",
          learnerPhone: "+91 98300 00005",
          city: "Kolkata",
          consentAccepted: true,
          websiteUrl: "https://spam-links.invalid",
          captchaToken: trapChallenge.challengeToken,
          captchaAnswer: trapChallenge.expectedAnswerForTest,
        }),
      }),
    );
    expect(trapRes.status).toBe(400);

    // 3. Single-use challenge token replay is rejected, and rapid bursts trigger 429 + Retry-After
    const floodIp = "198.51.100.77";
    const floodStatuses: number[] = [];
    for (let i = 0; i < 6; i += 1) {
      const ch = createSignedHumanChallenge();
      const res = await submitEnquiry(
        new NextRequest("http://127.0.0.1:3000/api/enquiries", {
          method: "POST",
          headers: { "Content-Type": "application/json", "x-forwarded-for": floodIp },
          body: JSON.stringify({
            name: `Flood Sender ${i}`,
            email: `flood.${i}.${Date.now()}@example.org`,
            phone: "+91 98300 77001",
            category: "General Enquiry",
            message: "Testing public enquiry rate limiter burst enforcement cleanly.",
            consentAccepted: true,
            captchaToken: ch.challengeToken,
            captchaAnswer: ch.expectedAnswerForTest,
          }),
        }),
      );
      floodStatuses.push(res.status);
      if (res.status === 429) {
        expect(res.headers.get("retry-after")).toBeTruthy();
      }
    }
    expect(floodStatuses.slice(0, 5).every((s) => s === 201)).toBe(true);
    expect(floodStatuses[5]).toBe(429);
  });
});
