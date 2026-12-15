import { beforeEach, describe, expect, it, vi } from "vitest";
import type { User } from "@supabase/supabase-js";
import { NextRequest } from "next/server";

const {
  mockGetCurrentUser,
  mockSbSignUp,
  mockSbSignInWithPassword,
  mockSbVerifyOtp,
  mockSbResend,
  mockSbSignOut,
  mockAdminListUsers,
  mockAdminCreateUser,
  mockAdminUpdateUserById,
  mockAdminGetUserById,
  mockVerifyBearerJwt,
} = vi.hoisted(() => ({
  mockGetCurrentUser: vi.fn(),
  mockSbSignUp: vi.fn(),
  mockSbSignInWithPassword: vi.fn(),
  mockSbVerifyOtp: vi.fn(),
  mockSbResend: vi.fn(),
  mockSbSignOut: vi.fn(),
  mockAdminListUsers: vi.fn(),
  mockAdminCreateUser: vi.fn(),
  mockAdminUpdateUserById: vi.fn(),
  mockAdminGetUserById: vi.fn(),
  mockVerifyBearerJwt: vi.fn(),
}));

vi.mock("@/lib/auth/get-current-user", () => ({
  getCurrentUser: mockGetCurrentUser,
}));

vi.mock("@/lib/supabase/server", () => ({
  createClient: vi.fn().mockResolvedValue({
    auth: {
      signUp: mockSbSignUp,
      signInWithPassword: mockSbSignInWithPassword,
      verifyOtp: mockSbVerifyOtp,
      resend: mockSbResend,
      signOut: mockSbSignOut,
    },
  }),
}));

vi.mock("@/lib/supabase/admin", async () => {
  const actual = await vi.importActual<typeof import("@/lib/supabase/admin")>(
    "@/lib/supabase/admin",
  );
  return {
    ...actual,
    verifySupabaseBearerJwt: mockVerifyBearerJwt,
    createSupabaseAdminClient: vi.fn(() => {
      if (
        !process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() ||
        !process.env.SUPABASE_SERVICE_ROLE_KEY?.trim()
      ) {
        return null;
      }
      return {
        auth: {
          admin: {
            listUsers: mockAdminListUsers,
            createUser: mockAdminCreateUser,
            updateUserById: mockAdminUpdateUserById,
            getUserById: mockAdminGetUserById,
          },
        },
      };
    }),
  };
});

import {
  acceptStaffInvitation,
  bootstrapFirstAdmin,
  createStaffInvitation,
  getAuthSystemStatus,
  hashPassword,
  loginWithCredentials,
  registerPublicAccount,
  resendVerificationCode,
  resolveRequestSession,
  signSessionToken,
  updateRegisteredAccountStatus,
  verifyPassword,
  verifySessionToken,
  verifyUserEmailCode,
} from "./session-auth";
import { GET as getAudit } from "@/app/api/audit/route";
import { GET as getAttendance } from "@/app/api/attendance/route";
import { POST as postBootstrapAdmin } from "@/app/api/auth/bootstrap-admin/route";
import { POST as postInvite } from "@/app/api/auth/invitations/route";
import { POST as postLogin } from "@/app/api/auth/login/route";
import { POST as postRegister } from "@/app/api/auth/register/route";
import { POST as postVerifySession } from "@/app/api/auth/session/route";
import { GET as getDocuments } from "@/app/api/documents/route";
import { GET as getInterviews } from "@/app/api/interviews/route";
import { GET as getInvoices } from "@/app/api/invoices/route";
import { GET as getJobs, POST as postJobs } from "@/app/api/jobs/route";
import { GET as getNotifications } from "@/app/api/notifications/route";
import { GET as getSearch } from "@/app/api/search/route";
import {
  GET as getApplications,
  PATCH as patchApplications,
  POST as postApplications,
} from "@/app/api/applications/route";

function resetAuthGlobals() {
  const g = globalThis as typeof globalThis & {
    __ycsAuthUsers?: unknown[];
    __ycsStaffInvites?: unknown[];
    __ycsAuthRateLimits?: Map<string, unknown>;
  };
  g.__ycsAuthUsers = [];
  g.__ycsStaffInvites = [];
  g.__ycsAuthRateLimits = new Map();
  delete process.env.YCS_ADMIN_PASSCODE;
  delete process.env.YCS_ADMIN_BOOTSTRAP_TOKEN;
  delete process.env.YCS_ADMIN_EMAIL;
  delete process.env.NEXT_PUBLIC_SUPABASE_URL;
  delete process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  delete process.env.SUPABASE_SERVICE_ROLE_KEY;
}

describe("session-auth & API security enforcement", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetCurrentUser.mockResolvedValue(null);
    resetAuthGlobals();
  });

  it("hashes and verifies passwords with scrypt timing-safe checks", () => {
    const hashed = hashPassword("StrongPass#2026");
    expect(hashed).toContain(":");
    expect(verifyPassword("StrongPass#2026", hashed)).toBe(true);
    expect(verifyPassword("WrongPass#2026", hashed)).toBe(false);
    expect(verifyPassword("StrongPass#2026", "malformed")).toBe(false);
  });

  it("signs session tokens and rejects tampered payloads or signatures", async () => {
    const reg = await registerPublicAccount({
      email: "ananya@example.org",
      fullName: "Ananya Sen",
      password: "Password#2026",
      accountType: "candidate",
    });
    expect(reg.ok).toBe(true);
    if (!reg.ok || !reg.token) return;

    const verified = verifySessionToken(reg.token);
    expect(verified?.email).toBe("ananya@example.org");
    expect(verified?.role).toBe("candidate");
    expect(verified?.emailVerified).toBe(false);

    const parts = reg.token.split(".");
    const tampered = `${parts[0]}x.${parts[1]}`;
    expect(verifySessionToken(tampered)).toBeNull();
  });

  it("blocks public registration for staff or admin and creates unverified pending accounts", async () => {
    const staffAttempt = await registerPublicAccount({
      email: "attacker@example.org",
      fullName: "Bad Actor",
      password: "Password#2026",
      accountType: "staff",
    });
    expect(staffAttempt.ok).toBe(false);
    if (!staffAttempt.ok) expect(staffAttempt.status).toBe(403);

    const adminAttempt = await registerPublicAccount({
      email: "attacker2@example.org",
      fullName: "Bad Actor",
      password: "Password#2026",
      accountType: "admin",
    });
    expect(adminAttempt.ok).toBe(false);
    if (!adminAttempt.ok) expect(adminAttempt.status).toBe(403);

    const candReg = await registerPublicAccount({
      email: "cand-pending@example.org",
      fullName: "Pending Candidate",
      password: "Password#2026",
      accountType: "candidate",
    });
    expect(candReg.ok).toBe(true);
    if (candReg.ok) {
      expect(candReg.user.accountStatus).toBe("pending_verification");
      expect(candReg.user.emailVerified).toBe(false);
    }

    const empReg = await registerPublicAccount({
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
      expect(empReg.user.emailVerified).toBe(false);
    }
  });

  it("Issue #1: blocks unauthenticated admin bootstrap unless server token matches and locks after first claim", async () => {
    // 1. No YCS_ADMIN_BOOTSTRAP_TOKEN configured -> fail closed 403
    const statusNoEnv = await getAuthSystemStatus();
    expect(statusNoEnv.requiresAdminBootstrap).toBe(false);

    const strangerAttempt = await postBootstrapAdmin(
      new NextRequest("http://localhost:3000/api/auth/bootstrap-admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: "stranger@evil.example.org",
          fullName: "Stranger",
          password: "StrangerPassword#2026",
        }),
      }),
    );
    expect(strangerAttempt.status).toBe(403);

    // 2. Configure bootstrap token -> wrong token still fails closed 403
    process.env.YCS_ADMIN_BOOTSTRAP_TOKEN = "BootstrapSecret#2026";
    const statusConfigured = await getAuthSystemStatus();
    expect(statusConfigured.requiresAdminBootstrap).toBe(true);

    const wrongToken = await bootstrapFirstAdmin({
      email: "stranger@evil.example.org",
      fullName: "Stranger",
      password: "StrangerPassword#2026",
      bootstrapToken: "wrong-token",
    });
    expect(wrongToken.ok).toBe(false);
    if (!wrongToken.ok) expect(wrongToken.status).toBe(403);

    // 3. Valid token claims first admin once, then locks out forever
    const first = await bootstrapFirstAdmin({
      email: "founder@ycs.example.org",
      fullName: "YCS Founder",
      password: "FounderPass#2026",
      bootstrapToken: "BootstrapSecret#2026",
    });
    expect(first.ok).toBe(true);

    const second = await bootstrapFirstAdmin({
      email: "second@ycs.example.org",
      fullName: "Attacker",
      password: "AttackerPass#2026",
      bootstrapToken: "BootstrapSecret#2026",
    });
    expect(second.ok).toBe(false);
    if (!second.ok) expect(second.status).toBe(403);
  });

  it("Issue #2 & #3: never leaks OTP preview, gates unverified candidates, and blocks IDOR/guest email takeover", async () => {
    // Register candidate via HTTP endpoint
    const regHttp = await postRegister(
      new NextRequest("http://localhost:3000/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: "victim@example.org",
          fullName: "Victim Applicant",
          password: "Password#2026",
          accountType: "candidate",
        }),
      }),
    );
    expect(regHttp.status).toBe(201);
    const regJson = (await regHttp.json()) as Record<string, unknown> & {
      user: { id: string; accountStatus: string; emailVerified: boolean };
      token: string;
    };
    expect("verificationCodePreview" in regJson).toBe(false);
    expect(regJson.verificationRequired).toBe(true);
    expect(regJson.user.accountStatus).toBe("pending_verification");
    expect(regJson.user.emailVerified).toBe(false);

    // Unverified candidate token gets 403 on all private endpoints
    const authHeaders = { Authorization: `Bearer ${regJson.token}` };
    expect(
      (await getApplications(new NextRequest("http://localhost:3000/api/applications", { headers: authHeaders }))).status,
    ).toBe(403);
    expect(
      (await getInterviews(new NextRequest("http://localhost:3000/api/interviews", { headers: authHeaders }))).status,
    ).toBe(403);
    expect(
      (await getDocuments(new NextRequest("http://localhost:3000/api/documents", { headers: authHeaders }))).status,
    ).toBe(403);
    expect(
      (await getNotifications(new NextRequest("http://localhost:3000/api/notifications", { headers: authHeaders }))).status,
    ).toBe(403);
    expect(
      (await getSearch(new NextRequest("http://localhost:3000/api/search?q=Kolkata", { headers: authHeaders }))).status,
    ).toBe(403);
    expect(
      (await getAttendance(new NextRequest("http://localhost:3000/api/attendance", { headers: authHeaders }))).status,
    ).toBe(403);

    // Anonymous guest POST /api/applications targeting a registered email is rejected 409
    const spoofRes = await postApplications(
      new NextRequest("http://localhost:3000/api/applications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jobId: "job-001",
          candidateName: "Spoofed",
          candidateEmail: "victim@example.org",
          candidatePhone: "+91 98300 11223",
          currentLocation: "Kolkata",
          cvSummary: "Attempted guest application binding to another user email.",
          consentAccepted: true,
        }),
      }),
    );
    expect(spoofRes.status).toBe(409);

    // Wrong OTP attempts rate limit after 5 tries
    for (let i = 0; i < 4; i += 1) {
      const badOtp = await postVerifySession(
        new NextRequest("http://localhost:3000/api/auth/session", {
          method: "POST",
          headers: { ...authHeaders, "Content-Type": "application/json" },
          body: JSON.stringify({ code: "000000" }),
        }),
      );
      expect(badOtp.status).toBe(400);
    }
    const lockedOtp = await postVerifySession(
      new NextRequest("http://localhost:3000/api/auth/session", {
        method: "POST",
        headers: { ...authHeaders, "Content-Type": "application/json" },
        body: JSON.stringify({ code: "000000" }),
      }),
    );
    expect(lockedOtp.status).toBe(429);
    expect(lockedOtp.headers.get("retry-after")).toBeTruthy();

    // Fresh user verifies with legitimate OTP delivered by server resend helper
    const cleanReg = await registerPublicAccount({
      email: "verified-cand@example.org",
      fullName: "Verified Candidate",
      password: "Password#2026",
      accountType: "candidate",
    });
    expect(cleanReg.ok).toBe(true);
    if (!cleanReg.ok) return;

    const resend = await resendVerificationCode(cleanReg.user.id, "test-ip");
    expect(resend.ok).toBe(true);
    if (!resend.ok || !resend.otpForMailerOnly) return;

    const verified = await verifyUserEmailCode(
      cleanReg.user.id,
      resend.otpForMailerOnly,
      "test-ip",
    );
    expect(verified.ok).toBe(true);
    if (!verified.ok) return;
    expect(verified.user.emailVerified).toBe(true);
    expect(verified.user.accountStatus).toBe("active");

    const okApps = await getApplications(
      new NextRequest("http://localhost:3000/api/applications", {
        headers: { Authorization: `Bearer ${verified.token}` },
      }),
    );
    expect(okApps.status).toBe(200);
  });

  it("Issue #4: rate limits failed logins and binds YCS_ADMIN_PASSCODE strictly to YCS_ADMIN_EMAIL", async () => {
    process.env.YCS_ADMIN_EMAIL = "ops-admin@ycs.example.org";
    process.env.YCS_ADMIN_PASSCODE = "EnvAdminSecret#99";

    // Stranger email + valid YCS_ADMIN_PASSCODE MUST be rejected (no wildcard email!)
    const strangerAdminAttempt = await loginWithCredentials({
      email: "stranger@gmail.com",
      password: "EnvAdminSecret#99",
      clientIpKey: "attacker-ip",
    });
    expect(strangerAdminAttempt.ok).toBe(false);
    if (!strangerAdminAttempt.ok) expect(strangerAdminAttempt.status).toBe(401);

    // Configured admin email + YCS_ADMIN_PASSCODE succeeds
    const validAdmin = await loginWithCredentials({
      email: "ops-admin@ycs.example.org",
      password: "EnvAdminSecret#99",
      clientIpKey: "admin-ip",
    });
    expect(validAdmin.ok).toBe(true);
    if (validAdmin.ok) expect(validAdmin.user.role).toBe("admin");

    // 15 wrong passwords in a row trigger HTTP 429 rate limit + Retry-After
    const statuses: number[] = [];
    let sawRetryAfter = false;
    for (let i = 0; i < 15; i += 1) {
      const res = await postLogin(
        new NextRequest("http://localhost:3000/api/auth/login", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-forwarded-for": "203.0.113.55",
          },
          body: JSON.stringify({
            email: "ops-admin@ycs.example.org",
            password: `WrongPass#${i}`,
          }),
        }),
      );
      statuses.push(res.status);
      if (res.status === 429 && res.headers.get("retry-after")) {
        sawRetryAfter = true;
      }
    }
    expect(statuses.slice(0, 4).every((s) => s === 401)).toBe(true);
    expect(statuses.slice(4).every((s) => s === 429)).toBe(true);
    expect(sawRetryAfter).toBe(true);
  });

  it("enforces single-use staff invitations and prevents reuse", async () => {
    const inviteRes = await createStaffInvitation({
      email: "recruiter@ycs.example.org",
      invitedByEmail: "admin@ycs.example.org",
    });
    expect(inviteRes.ok).toBe(true);
    if (!inviteRes.ok) return;

    const accepted = await acceptStaffInvitation({
      token: inviteRes.inviteToken,
      fullName: "Meera Nair",
      password: "StaffPass#2026",
    });
    expect(accepted.ok).toBe(true);
    if (accepted.ok) {
      expect(accepted.user.role).toBe("staff");
      expect(accepted.user.emailVerified).toBe(true);
    }

    const replay = await acceptStaffInvitation({
      token: inviteRes.inviteToken,
      fullName: "Replay User",
      password: "StaffPass#2026",
    });
    expect(replay.ok).toBe(false);
    if (!replay.ok) expect(replay.status).toBe(409);
  });

  it("rejects suspended accounts cleanly on existing tokens", async () => {
    const reg = await registerPublicAccount({
      email: "suspended@example.org",
      fullName: "Suspended User",
      password: "Password#2026",
      accountType: "candidate",
    });
    expect(reg.ok).toBe(true);
    if (!reg.ok || !reg.otpForMailerOnly || !reg.token) return;

    await verifyUserEmailCode(reg.user.id, reg.otpForMailerOnly);
    await updateRegisteredAccountStatus(reg.user.id, "suspended");

    const req = new NextRequest("http://localhost:3000/api/applications", {
      headers: { Authorization: `Bearer ${reg.token}` },
    });
    const res = await getApplications(req);
    expect(res.status).toBe(401);
  });

  it("fails closed on unauthenticated protected endpoints and enforces verified ownership/role rules", async () => {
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

    const candAReg = await registerPublicAccount({
      email: "cand-a@example.org",
      fullName: "Candidate A",
      password: "PasswordA#2026",
      accountType: "candidate",
    });
    const candBReg = await registerPublicAccount({
      email: "cand-b@example.org",
      fullName: "Candidate B",
      password: "PasswordB#2026",
      accountType: "candidate",
    });
    expect(candAReg.ok && candBReg.ok).toBe(true);
    if (
      !candAReg.ok ||
      !candBReg.ok ||
      !candAReg.otpForMailerOnly ||
      !candBReg.otpForMailerOnly
    ) {
      return;
    }

    const candA = await verifyUserEmailCode(candAReg.user.id, candAReg.otpForMailerOnly);
    const candB = await verifyUserEmailCode(candBReg.user.id, candBReg.otpForMailerOnly);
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

    // Verified Candidate A submits an application bound to candidateUserId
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
      application: { id: string; candidateUserId?: string };
    };
    expect(application.candidateUserId).toBe(candA.user.id);

    // Candidate B cannot see or withdraw Candidate A's application
    const bListRes = await getApplications(
      new NextRequest("http://localhost:3000/api/applications", {
        headers: { Authorization: `Bearer ${candB.token}` },
      }),
    );
    const bData = (await bListRes.json()) as { applications: { id: string }[] };
    expect(bData.applications.some((a) => a.id === application.id)).toBe(false);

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

    // Admin with bootstrap token creates Pending Review job hidden from public GET /api/jobs
    process.env.YCS_ADMIN_BOOTSTRAP_TOKEN = "BootstrapJobSecret#2026";
    const admin = await bootstrapFirstAdmin({
      email: "admin@ycs.example.org",
      fullName: "Admin",
      password: "AdminPassword#2026",
      bootstrapToken: "BootstrapJobSecret#2026",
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

  it("uses Supabase Auth exclusively when configured and rejects legacy HMAC tokens", async () => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://example.supabase.co";
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = "sb_publishable_test_key";
    process.env.SUPABASE_SERVICE_ROLE_KEY = "sb_service_role_test_key";
    process.env.YCS_ADMIN_BOOTSTRAP_TOKEN = "BootstrapSecret#2026";
    process.env.YCS_ADMIN_PASSCODE = "LegacyPasscodeIgnored#99";

    mockAdminListUsers.mockResolvedValue({ data: { users: [] }, error: null });

    const status = await getAuthSystemStatus();
    expect(status.authProvider).toBe("supabase");
    expect(status.supabaseConfigured).toBe(true);
    expect(status.envPasscodeConfigured).toBe(false);
    expect(status.requiresAdminBootstrap).toBe(true);

    const sbCandUser = {
      id: "11111111-1111-4111-8111-111111111111",
      email: "sb-cand@example.org",
      email_confirmed_at: null,
      created_at: "2026-12-15T10:00:00.000Z",
      user_metadata: {
        full_name: "Supabase Candidate",
        requested_account_type: "candidate",
      },
      app_metadata: {
        ycs_role: "candidate",
        account_status: "pending_verification",
      },
    } as unknown as User;

    mockSbSignUp.mockResolvedValue({
      data: { user: sbCandUser, session: null },
      error: null,
    });
    mockAdminUpdateUserById.mockResolvedValue({
      data: { user: sbCandUser },
      error: null,
    });

    const reg = await registerPublicAccount({
      email: "sb-cand@example.org",
      fullName: "Supabase Candidate",
      password: "Password#2026",
      accountType: "candidate",
    });
    expect(mockSbSignUp).toHaveBeenCalledOnce();
    expect(mockAdminUpdateUserById).toHaveBeenCalledOnce();
    expect(reg.ok).toBe(true);
    if (!reg.ok) return;
    expect(reg.otpForMailerOnly).toBeNull();
    expect(reg.user.emailVerified).toBe(false);
    expect(reg.user.accountStatus).toBe("pending_verification");

    const sbVerifiedUser = {
      ...sbCandUser,
      email_confirmed_at: "2026-12-15T10:02:00.000Z",
      app_metadata: {
        ycs_role: "candidate",
        account_status: "active",
      },
    } as unknown as User;
    mockSbVerifyOtp.mockResolvedValue({
      data: { user: sbVerifiedUser, session: { access_token: "sb_jwt_cand" } },
      error: null,
    });
    mockAdminUpdateUserById.mockResolvedValue({
      data: { user: sbVerifiedUser },
      error: null,
    });

    const verified = await verifyUserEmailCode("sb-cand@example.org", "123456");
    expect(mockSbVerifyOtp).toHaveBeenCalledWith({
      email: "sb-cand@example.org",
      token: "123456",
      type: "signup",
    });
    expect(verified.ok).toBe(true);
    if (!verified.ok) return;
    expect(verified.token).toBe("sb_jwt_cand");
    expect(verified.user.accountStatus).toBe("active");

    const legacyToken = signSessionToken(verified.user);
    mockVerifyBearerJwt.mockResolvedValue(null);
    const rejectedLegacy = await resolveRequestSession(
      new NextRequest("http://localhost:3000/api/applications", {
        headers: { Authorization: `Bearer ${legacyToken}` },
      }),
    );
    expect(rejectedLegacy).toBeNull();

    mockVerifyBearerJwt.mockResolvedValue({
      ...sbVerifiedUser,
      user_metadata: { full_name: "Attacker", requested_account_type: "admin" },
    } as unknown as User);
    const sbSession = await resolveRequestSession(
      new NextRequest("http://localhost:3000/api/applications", {
        headers: { Authorization: "Bearer sb_jwt_cand" },
      }),
    );
    expect(sbSession?.role).toBe("candidate");

    const sbAdminUser = {
      id: "99999999-9999-4999-8999-999999999999",
      email: "admin@ycs.example.org",
      email_confirmed_at: "2026-12-15T10:05:00.000Z",
      created_at: "2026-12-15T10:05:00.000Z",
      user_metadata: { full_name: "YCS Admin" },
      app_metadata: { ycs_role: "admin", account_status: "active" },
    } as unknown as User;
    mockAdminCreateUser.mockResolvedValue({ data: { user: sbAdminUser }, error: null });
    mockSbSignInWithPassword.mockResolvedValue({
      data: { user: sbAdminUser, session: { access_token: "sb_jwt_admin" } },
      error: null,
    });

    const boot = await bootstrapFirstAdmin({
      email: "admin@ycs.example.org",
      fullName: "YCS Admin",
      password: "AdminPassword#2026",
      bootstrapToken: "BootstrapSecret#2026",
    });
    expect(mockAdminCreateUser).toHaveBeenCalledOnce();
    expect(boot.ok).toBe(true);
    if (!boot.ok) return;
    expect(boot.user.role).toBe("admin");
    expect(boot.token).toBe("sb_jwt_admin");
  });
});
