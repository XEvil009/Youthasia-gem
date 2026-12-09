import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

vi.mock("@/lib/auth/get-current-user", () => ({
  getCurrentUser: vi.fn().mockResolvedValue(null),
}));

import {
  acceptStaffInvitation,
  bootstrapFirstAdmin,
  createStaffInvitation,
  hashPassword,
  loginWithCredentials,
  registerPublicAccount,
  signSessionToken,
  updateRegisteredAccountStatus,
  verifyPassword,
  verifySessionToken,
} from "./session-auth";
import { GET as getAudit } from "@/app/api/audit/route";
import { GET as getInvoices } from "@/app/api/invoices/route";
import {
  GET as getApplications,
  PATCH as patchApplications,
  POST as postApplications,
} from "@/app/api/applications/route";
import { GET as getJobs, POST as postJobs } from "@/app/api/jobs/route";
import { POST as postInvite } from "@/app/api/auth/invitations/route";

function resetAuthGlobals() {
  const g = globalThis as typeof globalThis & {
    __ycsAuthUsers?: unknown[];
    __ycsStaffInvites?: unknown[];
  };
  g.__ycsAuthUsers = [];
  g.__ycsStaffInvites = [];
  delete process.env.YCS_ADMIN_PASSCODE;
}

describe("session-auth & API security enforcement", () => {
  beforeEach(() => {
    resetAuthGlobals();
  });

  it("hashes and verifies passwords with scrypt timing-safe checks", () => {
    const hashed = hashPassword("StrongPass#2026");
    expect(hashed).toContain(":");
    expect(verifyPassword("StrongPass#2026", hashed)).toBe(true);
    expect(verifyPassword("WrongPass#2026", hashed)).toBe(false);
    expect(verifyPassword("StrongPass#2026", "malformed")).toBe(false);
  });

  it("signs session tokens and rejects tampered payloads or signatures", () => {
    const reg = registerPublicAccount({
      email: "ananya@example.org",
      fullName: "Ananya Sen",
      password: "Password#2026",
      accountType: "candidate",
    });
    expect(reg.ok).toBe(true);
    if (!reg.ok) return;

    const verified = verifySessionToken(reg.token);
    expect(verified?.email).toBe("ananya@example.org");
    expect(verified?.role).toBe("candidate");

    const parts = reg.token.split(".");
    const tampered = `${parts[0]}x.${parts[1]}`;
    expect(verifySessionToken(tampered)).toBeNull();
  });

  it("blocks public registration for staff or admin and creates pending_review employers", () => {
    const staffAttempt = registerPublicAccount({
      email: "attacker@example.org",
      fullName: "Bad Actor",
      password: "Password#2026",
      accountType: "staff",
    });
    expect(staffAttempt.ok).toBe(false);
    if (!staffAttempt.ok) expect(staffAttempt.status).toBe(403);

    const adminAttempt = registerPublicAccount({
      email: "attacker2@example.org",
      fullName: "Bad Actor",
      password: "Password#2026",
      accountType: "admin",
    });
    expect(adminAttempt.ok).toBe(false);
    if (!adminAttempt.ok) expect(adminAttempt.status).toBe(403);

    const empReg = registerPublicAccount({
      email: "hr@calcuttaops.in",
      fullName: "Rohan Dutta",
      password: "Password#2026",
      accountType: "employer",
      organizationName: "Calcutta Ops Pvt Ltd",
    });
    expect(empReg.ok).toBe(true);
    if (empReg.ok) {
      expect(empReg.user.role).toBe("employer");
      expect(empReg.user.accountStatus).toBe("pending_review");
    }
  });

  it("locks first-run admin setup after one claim and honors YCS_ADMIN_PASSCODE override", () => {
    const first = bootstrapFirstAdmin({
      email: "founder@ycs.example.org",
      fullName: "YCS Founder",
      password: "FounderPass#2026",
    });
    expect(first.ok).toBe(true);

    const second = bootstrapFirstAdmin({
      email: "second@ycs.example.org",
      fullName: "Attacker",
      password: "AttackerPass#2026",
    });
    expect(second.ok).toBe(false);
    if (!second.ok) expect(second.status).toBe(403);

    process.env.YCS_ADMIN_PASSCODE = "EnvAdminSecret#99";
    const envLogin = loginWithCredentials({
      email: "ops-admin@ycs.example.org",
      password: "EnvAdminSecret#99",
    });
    expect(envLogin.ok).toBe(true);
    if (envLogin.ok) {
      expect(envLogin.user.role).toBe("admin");
    }
  });

  it("enforces single-use staff invitations and prevents reuse", () => {
    const inviteRes = createStaffInvitation({
      email: "recruiter@ycs.example.org",
      invitedByEmail: "admin@ycs.example.org",
    });
    expect(inviteRes.ok).toBe(true);
    if (!inviteRes.ok) return;

    const accepted = acceptStaffInvitation({
      token: inviteRes.inviteToken,
      fullName: "Meera Nair",
      password: "StaffPass#2026",
    });
    expect(accepted.ok).toBe(true);
    if (accepted.ok) {
      expect(accepted.user.role).toBe("staff");
    }

    const replay = acceptStaffInvitation({
      token: inviteRes.inviteToken,
      fullName: "Replay User",
      password: "StaffPass#2026",
    });
    expect(replay.ok).toBe(false);
    if (!replay.ok) expect(replay.status).toBe(409);
  });

  it("rejects suspended accounts cleanly on existing tokens", async () => {
    const reg = registerPublicAccount({
      email: "suspended@example.org",
      fullName: "Suspended User",
      password: "Password#2026",
      accountType: "candidate",
    });
    expect(reg.ok).toBe(true);
    if (!reg.ok) return;

    updateRegisteredAccountStatus(reg.user.id, "suspended");

    const req = new NextRequest("http://localhost:3000/api/applications", {
      headers: { Authorization: `Bearer ${reg.token}` },
    });
    const res = await getApplications(req);
    expect(res.status).toBe(401);
  });

  it("fails closed on unauthenticated protected endpoints and enforces ownership/role rules", async () => {
    // 1. Unauthenticated access must fail closed with 401
    expect(
      (await getAudit(new NextRequest("http://localhost:3000/api/audit"))).status,
    ).toBe(401);
    expect(
      (await getInvoices(new NextRequest("http://localhost:3000/api/invoices"))).status,
    ).toBe(401);
    expect(
      (await getApplications(new NextRequest("http://localhost:3000/api/applications")))
        .status,
    ).toBe(401);

    // 2. Register two independent candidates
    const candA = registerPublicAccount({
      email: "cand-a@example.org",
      fullName: "Candidate A",
      password: "PasswordA#2026",
      accountType: "candidate",
    });
    const candB = registerPublicAccount({
      email: "cand-b@example.org",
      fullName: "Candidate B",
      password: "PasswordB#2026",
      accountType: "candidate",
    });
    expect(candA.ok && candB.ok).toBe(true);
    if (!candA.ok || !candB.ok) return;

    // Candidate cannot access audit logs, invoices, or admin invite creation
    expect(
      (
        await getAudit(
          new NextRequest("http://localhost:3000/api/audit", {
            headers: { Authorization: `Bearer ${candA.token}` },
          }),
        )
      ).status,
    ).toBe(403);
    expect(
      (
        await getInvoices(
          new NextRequest("http://localhost:3000/api/invoices", {
            headers: { Authorization: `Bearer ${candA.token}` },
          }),
        )
      ).status,
    ).toBe(403);
    expect(
      (
        await postInvite(
          new NextRequest("http://localhost:3000/api/auth/invitations", {
            method: "POST",
            headers: {
              Authorization: `Bearer ${candA.token}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({ email: "x@ycs.example.org" }),
          }),
        )
      ).status,
    ).toBe(403);

    // Candidate A submits an application to job-001
    const applyRes = await postApplications(
      new NextRequest("http://localhost:3000/api/applications", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${candA.token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          jobId: "job-001",
          candidateName: "Candidate A",
          candidateEmail: "cand-a@example.org",
          candidatePhone: "+91 98300 11223",
          currentLocation: "Kolkata",
          cvSummary: "Experienced full-stack TypeScript engineer ready for review.",
          consentAccepted: true,
        }),
      }),
    );
    expect(applyRes.status).toBe(201);
    const { application } = (await applyRes.json()) as {
      application: { id: string; stage: string };
    };

    // Candidate B cannot see Candidate A's application
    const bListRes = await getApplications(
      new NextRequest("http://localhost:3000/api/applications", {
        headers: { Authorization: `Bearer ${candB.token}` },
      }),
    );
    const bData = (await bListRes.json()) as { applications: { id: string }[] };
    expect(bData.applications.some((a) => a.id === application.id)).toBe(false);

    // Candidate B cannot withdraw Candidate A's application
    const bPatchRes = await patchApplications(
      new NextRequest("http://localhost:3000/api/applications", {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${candB.token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ id: application.id, stage: "Withdrawn" }),
      }),
    );
    expect(bPatchRes.status).toBe(403);

    // Candidate A cannot self-promote stage to Shortlisted (403)
    const aPromoteRes = await patchApplications(
      new NextRequest("http://localhost:3000/api/applications", {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${candA.token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ id: application.id, stage: "Shortlisted" }),
      }),
    );
    expect(aPromoteRes.status).toBe(403);

    // Candidate A CAN withdraw their own application (200)
    const aWithdrawRes = await patchApplications(
      new NextRequest("http://localhost:3000/api/applications", {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${candA.token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ id: application.id, stage: "Withdrawn" }),
      }),
    );
    expect(aWithdrawRes.status).toBe(200);

    // Admin can create a Pending Review job, while public GET /api/jobs hides non-Published jobs
    const admin = bootstrapFirstAdmin({
      email: "admin@ycs.example.org",
      fullName: "Admin",
      password: "AdminPassword#2026",
    });
    expect(admin.ok).toBe(true);
    if (!admin.ok) return;

    const createDraftJobRes = await postJobs(
      new NextRequest("http://localhost:3000/api/jobs", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${admin.token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          title: "Confidential Security Director",
          employerDisplay: "Eastern Grid",
          city: "Durgapur",
          summary: "Internal review vacancy before publication approval.",
          status: "Pending Review",
        }),
      }),
    );
    expect(createDraftJobRes.status).toBe(201);

    const anonJobsRes = await getJobs(
      new NextRequest("http://localhost:3000/api/jobs"),
    );
    const anonJobsData = (await anonJobsRes.json()) as {
      jobs: { title: string; status: string }[];
    };
    expect(anonJobsData.jobs.every((j) => j.status === "Published")).toBe(true);
    expect(
      anonJobsData.jobs.some((j) => j.title === "Confidential Security Director"),
    ).toBe(false);

    const adminJobsRes = await getJobs(
      new NextRequest("http://localhost:3000/api/jobs", {
        headers: { Authorization: `Bearer ${signSessionToken(admin.user)}` },
      }),
    );
    const adminJobsData = (await adminJobsRes.json()) as {
      jobs: { title: string }[];
    };
    expect(
      adminJobsData.jobs.some((j) => j.title === "Confidential Security Director"),
    ).toBe(true);
  });
});
