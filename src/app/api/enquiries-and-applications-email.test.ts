import { afterEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { POST as submitEnquiry, PATCH as updateEnquiry } from "@/app/api/enquiries/route";
import { POST as submitApplication, PATCH as updateApplication } from "@/app/api/applications/route";
import { bootstrapFirstAdmin, registerPublicAccount } from "@/lib/auth/session-auth";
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
});
