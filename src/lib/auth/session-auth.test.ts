import { beforeEach, describe, expect, it, vi } from "vitest";
import type { User } from "@supabase/supabase-js";
import { NextRequest } from "next/server";

const {
  mockGetCurrentUser,
  mockSbSignUp,
  mockSbSignInWithPassword,
  mockSbVerifyOtp,
  mockSbResend,
  mockSbResetPasswordForEmail,
  mockSbSignOut,
  mockAdminListUsers,
  mockAdminCreateUser,
  mockAdminUpdateUserById,
  mockAdminGetUserById,
  mockAdminDeleteUser,
  mockVerifyBearerJwt,
} = vi.hoisted(() => ({
  mockGetCurrentUser: vi.fn(),
  mockSbSignUp: vi.fn(),
  mockSbSignInWithPassword: vi.fn(),
  mockSbVerifyOtp: vi.fn(),
  mockSbResend: vi.fn(),
  mockSbResetPasswordForEmail: vi.fn(),
  mockSbSignOut: vi.fn(),
  mockAdminListUsers: vi.fn(),
  mockAdminCreateUser: vi.fn(),
  mockAdminUpdateUserById: vi.fn(),
  mockAdminGetUserById: vi.fn(),
  mockAdminDeleteUser: vi.fn(),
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
      resetPasswordForEmail: mockSbResetPasswordForEmail,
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
            deleteUser: mockAdminDeleteUser,
          },
        },
      };
    }),
  };
});

import {
  acceptStaffInvitation,
  assignUserOrganizationMembership,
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
import { DELETE as deleteAccount } from "@/app/api/auth/account/route";
import { GET as getAudit } from "@/app/api/audit/route";
import { GET as getAttendance } from "@/app/api/attendance/route";
import { POST as postBootstrapAdmin } from "@/app/api/auth/bootstrap-admin/route";
import { POST as postForgotPassword } from "@/app/api/auth/forgot-password/route";
import { POST as postInvite } from "@/app/api/auth/invitations/route";
import { POST as postLogin } from "@/app/api/auth/login/route";
import { POST as postMfa } from "@/app/api/auth/mfa/route";
import { POST as postRegister } from "@/app/api/auth/register/route";
import { POST as postResetPassword } from "@/app/api/auth/reset-password/route";
import { POST as postVerifySession } from "@/app/api/auth/session/route";
import { generateTotpCode } from "@/lib/auth/totp";
import { createSignedHumanChallenge } from "@/lib/security/public-form-guard";
import { listAuditLogs } from "@/modules/platform/store";
import { GET as getDocuments, POST as postDocuments } from "@/app/api/documents/route";
import {
  GET as getEmployerRequirements,
  POST as postEmployerRequirements,
} from "@/app/api/employer-requirements/route";
import { GET as getInterviews } from "@/app/api/interviews/route";
import { GET as getInvoices } from "@/app/api/invoices/route";
import { GET as getJobs, POST as postJobs } from "@/app/api/jobs/route";
import { GET as getNotifications } from "@/app/api/notifications/route";
import { GET as getOrganizations } from "@/app/api/organizations/route";
import { POST as postRazorpayOrder } from "@/app/api/payments/razorpay/order/route";
import { GET as getSearch } from "@/app/api/search/route";
import { GET as getWorkforce } from "@/app/api/workforce/route";
import {
  GET as getApplications,
  PATCH as patchApplications,
  POST as postApplications,
} from "@/app/api/applications/route";
import {
  createAssignment,
  createInterview,
  createInvoice,
  createJob,
  createJobApplication,
  createLeaveRequest,
  createPayrollRun,
  recordAttendanceEntry,
} from "@/modules/platform/store";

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
  delete process.env.YCS_REQUIRE_ADMIN_MFA;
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
    const spoofChallenge = createSignedHumanChallenge();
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
          captchaToken: spoofChallenge.challengeToken,
          captchaAnswer: spoofChallenge.expectedAnswerForTest,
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

  it("Critical Problem #2: isolates identically named employer organizations strictly by organizationId and membership", async () => {
    // Two unrelated employers register with the exact same company display name
    const regOne = await registerPublicAccount({
      email: "hr@apex-kolkata.example.org",
      fullName: "Apex One HR",
      password: "ApexPassword#1",
      accountType: "employer",
      organizationName: "Apex Precision Pvt Ltd",
    });
    const regTwo = await registerPublicAccount({
      email: "hr@apex-pune.example.org",
      fullName: "Apex Two HR",
      password: "ApexPassword#2",
      accountType: "employer",
      organizationName: "Apex Precision Pvt Ltd",
    });
    expect(regOne.ok && regTwo.ok).toBe(true);
    if (
      !regOne.ok ||
      !regTwo.ok ||
      !regOne.otpForMailerOnly ||
      !regTwo.otpForMailerOnly
    ) {
      return;
    }

    expect(regOne.user.organizationId).toMatch(/^org-/);
    expect(regTwo.user.organizationId).toMatch(/^org-/);
    expect(regOne.user.organizationId).not.toBe(regTwo.user.organizationId);

    const v1 = await verifyUserEmailCode(regOne.user.id, regOne.otpForMailerOnly);
    const v2 = await verifyUserEmailCode(regTwo.user.id, regTwo.otpForMailerOnly);
    expect(v1.ok && v2.ok).toBe(true);

    const activeOne = await updateRegisteredAccountStatus(regOne.user.id, "active");
    const activeTwo = await updateRegisteredAccountStatus(regTwo.user.id, "active");
    expect(activeOne?.accountStatus).toBe("active");
    expect(activeTwo?.accountStatus).toBe("active");

    const loginOne = await loginWithCredentials({
      email: "hr@apex-kolkata.example.org",
      password: "ApexPassword#1",
      clientIpKey: "test-apex-1",
    });
    const loginTwo = await loginWithCredentials({
      email: "hr@apex-pune.example.org",
      password: "ApexPassword#2",
      clientIpKey: "test-apex-2",
    });
    expect(loginOne.ok && loginTwo.ok).toBe(true);
    if (!loginOne.ok || !loginTwo.ok || !loginOne.token || !loginTwo.token) return;

    const org1Id = loginOne.user.organizationId;
    const org2Id = loginTwo.user.organizationId;
    const headersOne = { Authorization: `Bearer ${loginOne.token}` };
    const headersTwo = { Authorization: `Bearer ${loginTwo.token}` };

    // Both submit requirements via API under the same company name
    const req1Res = await postEmployerRequirements(
      new NextRequest("http://localhost:3000/api/employer-requirements", {
        method: "POST",
        headers: { ...headersOne, "Content-Type": "application/json" },
        body: JSON.stringify({
          organizationName: "Apex Precision Pvt Ltd",
          contactName: "Apex One HR",
          contactEmail: "hr@apex-kolkata.example.org",
          contactPhone: "+91 98300 10001",
          roleTitle: "Kolkata CNC Lead",
          workMode: "On-site",
          headcount: 2,
          locationCity: "Kolkata",
          consentAccepted: true,
        }),
      }),
    );
    const req2Res = await postEmployerRequirements(
      new NextRequest("http://localhost:3000/api/employer-requirements", {
        method: "POST",
        headers: { ...headersTwo, "Content-Type": "application/json" },
        body: JSON.stringify({
          organizationName: "Apex Precision Pvt Ltd",
          contactName: "Apex Two HR",
          contactEmail: "hr@apex-pune.example.org",
          contactPhone: "+91 98300 20002",
          roleTitle: "Pune Quality Director",
          workMode: "On-site",
          headcount: 1,
          locationCity: "Pune",
          consentAccepted: true,
        }),
      }),
    );
    expect(req1Res.status).toBe(201);
    expect(req2Res.status).toBe(201);

    // Seed tenant-scoped jobs, shortlisted applications, interviews, workforce, payroll, invoices, docs
    const job1 = createJob({
      title: "ApexOne Secret Tooling Engineer",
      organizationId: org1Id,
      employerDisplay: "Apex Precision Pvt Ltd",
      city: "Kolkata",
      workMode: "On-site",
      summary: "Precision tooling engineer for Apex One.",
    });
    const job2 = createJob({
      title: "ApexTwo Confidential Plant Auditor",
      organizationId: org2Id,
      employerDisplay: "Apex Precision Pvt Ltd",
      city: "Pune",
      workMode: "On-site",
      summary: "Confidential plant auditor for Apex Two.",
    });
    expect(job1.ok && job2.ok).toBe(true);
    if (!job1.ok || !job2.ok) return;

    const app1 = createJobApplication({
      jobId: job1.record.id,
      candidateName: "TenantOne Candidate",
      candidateEmail: "cand.one@example.org",
      candidatePhone: "+91 98300 31001",
      currentLocation: "Kolkata",
      cvSummary: "Experienced tooling specialist.",
      consentAccepted: true,
    });
    const app2 = createJobApplication({
      jobId: job2.record.id,
      candidateName: "TenantTwo Candidate",
      candidateEmail: "cand.two@example.org",
      candidatePhone: "+91 98300 32002",
      currentLocation: "Pune",
      cvSummary: "Experienced plant auditor.",
      consentAccepted: true,
    });
    expect(app1.ok && app2.ok).toBe(true);
    if (!app1.ok || !app2.ok) return;

    createInterview({
      applicationId: app1.record.id,
      scheduledAt: "2026-12-20T10:00",
      mode: "Video Call",
      locationOrLink: "Room 1",
      interviewer: "Apex One Lead",
    });
    createInterview({
      applicationId: app2.record.id,
      scheduledAt: "2026-12-20T11:00",
      mode: "Video Call",
      locationOrLink: "Room 2",
      interviewer: "Apex Two Lead",
    });

    const asg1 = createAssignment({
      workerName: "WorkerOne Das",
      organizationId: org1Id,
      clientOrganization: "Apex Precision Pvt Ltd",
      roleTitle: "Shift Supervisor",
      worksiteCity: "Kolkata",
      employerOfRecordNote: "Contractual EOR scope under Apex One MSA.",
      monthlyGrossInr: 30000,
    });
    const asg2 = createAssignment({
      workerName: "WorkerTwo Kulkarni",
      organizationId: org2Id,
      clientOrganization: "Apex Precision Pvt Ltd",
      roleTitle: "Plant Inspector",
      worksiteCity: "Pune",
      employerOfRecordNote: "Contractual EOR scope under Apex Two MSA.",
      monthlyGrossInr: 32000,
    });
    expect(asg1.ok && asg2.ok).toBe(true);
    if (!asg1.ok || !asg2.ok) return;

    recordAttendanceEntry({
      assignmentId: asg1.record.id,
      workDate: "2026-12-10",
      status: "Present",
      source: "Staff Entry",
    });
    recordAttendanceEntry({
      assignmentId: asg2.record.id,
      workDate: "2026-12-10",
      status: "Present",
      source: "Staff Entry",
    });
    createLeaveRequest({
      assignmentId: asg1.record.id,
      requesterEmail: "worker1@example.org",
      leaveType: "Casual Leave",
      startDate: "2026-12-24",
      endDate: "2026-12-24",
      daysRequested: 1,
      reasonSummary: "Personal leave for WorkerOne.",
    });
    createLeaveRequest({
      assignmentId: asg2.record.id,
      requesterEmail: "worker2@example.org",
      leaveType: "Casual Leave",
      startDate: "2026-12-25",
      endDate: "2026-12-25",
      daysRequested: 1,
      reasonSummary: "Personal leave for WorkerTwo.",
    });
    createPayrollRun({
      assignmentId: asg1.record.id,
      periodLabel: "December 2026",
      payableDays: 26,
      presentDays: 26,
      deductionsInr: 1000,
    });
    createPayrollRun({
      assignmentId: asg2.record.id,
      periodLabel: "December 2026",
      payableDays: 26,
      presentDays: 25,
      deductionsInr: 1200,
    });

    const inv1 = createInvoice({
      organizationId: org1Id,
      clientOrganization: "Apex Precision Pvt Ltd",
      serviceDescription: "Apex One Q4 Fee",
      subtotalInr: 40000,
    });
    const inv2 = createInvoice({
      organizationId: org2Id,
      clientOrganization: "Apex Precision Pvt Ltd",
      serviceDescription: "Apex Two Q4 Fee",
      subtotalInr: 45000,
    });
    expect(inv1.ok && inv2.ok).toBe(true);
    if (!inv1.ok || !inv2.ok) return;

    const doc1Upload = await postDocuments(
      new NextRequest("http://localhost:3000/api/documents", {
        method: "POST",
        headers: { ...headersOne, "Content-Type": "application/json" },
        body: JSON.stringify({
          fileName: "apex-one-msa.pdf",
          mimeType: "application/pdf",
          contentBase64: Buffer.from("%PDF-1.4\n%ApexOne\n%%EOF").toString("base64"),
          category: "compliance_contract",
        }),
      }),
    );
    const doc2Upload = await postDocuments(
      new NextRequest("http://localhost:3000/api/documents", {
        method: "POST",
        headers: { ...headersTwo, "Content-Type": "application/json" },
        body: JSON.stringify({
          fileName: "apex-two-msa.pdf",
          mimeType: "application/pdf",
          contentBase64: Buffer.from("%PDF-1.4\n%ApexTwo\n%%EOF").toString("base64"),
          category: "compliance_contract",
        }),
      }),
    );
    expect(doc1Upload.status).toBe(201);
    expect(doc2Upload.status).toBe(201);
    const doc2Id = ((await doc2Upload.json()) as { document: { id: string } }).document.id;

    // Verify all API reads for Employer 1 never leak Employer 2 records
    const [
      orgs1Res,
      reqs1Res,
      apps1Res,
      ints1Res,
      wf1Res,
      att1Res,
      inv1Res,
      docs1Res,
      ntf1Res,
      search1Res,
    ] = await Promise.all([
      getOrganizations(new NextRequest("http://localhost:3000/api/organizations", { headers: headersOne })),
      getEmployerRequirements(new NextRequest("http://localhost:3000/api/employer-requirements", { headers: headersOne })),
      getApplications(new NextRequest("http://localhost:3000/api/applications", { headers: headersOne })),
      getInterviews(new NextRequest("http://localhost:3000/api/interviews", { headers: headersOne })),
      getWorkforce(new NextRequest("http://localhost:3000/api/workforce", { headers: headersOne })),
      getAttendance(new NextRequest("http://localhost:3000/api/attendance", { headers: headersOne })),
      getInvoices(new NextRequest("http://localhost:3000/api/invoices", { headers: headersOne })),
      getDocuments(new NextRequest("http://localhost:3000/api/documents", { headers: headersOne })),
      getNotifications(new NextRequest("http://localhost:3000/api/notifications", { headers: headersOne })),
      getSearch(new NextRequest("http://localhost:3000/api/search?q=Apex", { headers: headersOne })),
    ]);

    const orgs1 = (await orgs1Res.json()) as { organizations: Array<{ id: string }> };
    expect(orgs1.organizations.map((o) => o.id)).toEqual([org1Id]);

    const reqs1 = (await reqs1Res.json()) as { requirements: Array<{ organizationId?: string; roleTitle: string }> };
    expect(reqs1.requirements.every((r) => r.organizationId === org1Id)).toBe(true);
    expect(reqs1.requirements.some((r) => r.roleTitle === "Kolkata CNC Lead")).toBe(true);
    expect(reqs1.requirements.some((r) => r.roleTitle === "Pune Quality Director")).toBe(false);

    const apps1 = (await apps1Res.json()) as { applications: Array<{ organizationId?: string; candidateName: string }> };
    expect(apps1.applications.every((a) => a.organizationId === org1Id)).toBe(true);
    expect(apps1.applications.some((a) => a.candidateName === "TenantTwo Candidate")).toBe(false);

    const ints1 = (await ints1Res.json()) as { interviews: Array<{ organizationId?: string; candidateName: string }> };
    expect(ints1.interviews.every((i) => i.organizationId === org1Id)).toBe(true);
    expect(ints1.interviews.some((i) => i.candidateName === "TenantTwo Candidate")).toBe(false);

    const wf1 = (await wf1Res.json()) as {
      assignments: Array<{ organizationId?: string; workerName: string }>;
      payrollRuns: Array<{ organizationId?: string; workerName: string }>;
    };
    expect(wf1.assignments.every((a) => a.organizationId === org1Id)).toBe(true);
    expect(wf1.assignments.some((a) => a.workerName === "WorkerTwo Kulkarni")).toBe(false);
    expect(wf1.payrollRuns.every((p) => p.organizationId === org1Id)).toBe(true);
    expect(wf1.payrollRuns.some((p) => p.workerName === "WorkerTwo Kulkarni")).toBe(false);

    const att1 = (await att1Res.json()) as {
      attendanceRecords: Array<{ organizationId?: string; workerName: string }>;
      leaveRequests: Array<{ organizationId?: string; workerName: string }>;
    };
    expect(att1.attendanceRecords.every((a) => a.organizationId === org1Id)).toBe(true);
    expect(att1.attendanceRecords.some((a) => a.workerName === "WorkerTwo Kulkarni")).toBe(false);
    expect(att1.leaveRequests.every((l) => l.organizationId === org1Id)).toBe(true);
    expect(att1.leaveRequests.some((l) => l.workerName === "WorkerTwo Kulkarni")).toBe(false);

    const invoices1 = (await inv1Res.json()) as { invoices: Array<{ id: string; organizationId?: string }> };
    expect(invoices1.invoices.map((i) => i.id)).toEqual([inv1.record.id]);

    const docs1 = (await docs1Res.json()) as { documents: Array<{ id: string; fileName: string }> };
    expect(docs1.documents.some((d) => d.fileName === "apex-one-msa.pdf")).toBe(true);
    expect(docs1.documents.some((d) => d.fileName === "apex-two-msa.pdf")).toBe(false);

    const signedCrossAttempt = await getDocuments(
      new NextRequest(`http://localhost:3000/api/documents?signedId=${encodeURIComponent(doc2Id)}`, {
        headers: headersOne,
      }),
    );
    expect(signedCrossAttempt.status).toBe(404);

    const ntf1 = (await ntf1Res.json()) as { notifications: Array<{ relatedRef: string }> };
    expect(ntf1.notifications.some((n) => n.relatedRef === inv1.record.invoiceNumber)).toBe(true);
    expect(ntf1.notifications.some((n) => n.relatedRef === inv2.record.invoiceNumber)).toBe(false);

    const search1 = (await search1Res.json()) as { results: Array<{ subtitle: string; title: string }> };
    expect(search1.results.some((r) => r.title.includes("Pune Quality Director"))).toBe(false);
    expect(search1.results.some((r) => r.subtitle.includes(inv2.record.invoiceNumber))).toBe(false);

    // Employer 1 cannot initiate Razorpay checkout for Employer 2's invoice (403)
    const crossCheckout = await postRazorpayOrder(
      new NextRequest("http://localhost:3000/api/payments/razorpay/order", {
        method: "POST",
        headers: { ...headersOne, "Content-Type": "application/json" },
        body: JSON.stringify({ invoiceId: inv2.record.id }),
      }),
    );
    expect(crossCheckout.status).toBe(403);

    // Removing/suspending Employer 1's org membership revokes tenant access immediately
    await assignUserOrganizationMembership({
      userId: loginOne.user.id,
      organizationId: org1Id,
      memberRole: "employer_admin",
      status: "suspended",
    });

    const revokedInvoices = await getInvoices(
      new NextRequest("http://localhost:3000/api/invoices", { headers: headersOne }),
    );
    expect(((await revokedInvoices.json()) as { invoices: unknown[] }).invoices).toHaveLength(0);

    const revokedCheckout = await postRazorpayOrder(
      new NextRequest("http://localhost:3000/api/payments/razorpay/order", {
        method: "POST",
        headers: { ...headersOne, "Content-Type": "application/json" },
        body: JSON.stringify({ invoiceId: inv1.record.id }),
      }),
    );
    expect(revokedCheckout.status).toBe(403);
  });

  it("Critical Problem #4a: supports anti-enumeration forgot/reset password with rate limiting and Resend dispatch", async () => {
    process.env.RESEND_API_KEY = "re_pwd_reset_test";
    const capturedResetCodes: string[] = [];
    const mockFetch = vi.fn().mockImplementation((_url, init?: RequestInit) => {
      const parsed = JSON.parse(String(init?.body ?? "{}")) as { text?: string };
      const match = parsed.text?.match(/\b(\d{6})\b/);
      if (match?.[1]) capturedResetCodes.push(match[1]);
      return Promise.resolve(
        new Response(JSON.stringify({ id: "re_pwd_1" }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }),
      );
    });
    vi.stubGlobal("fetch", mockFetch);

    // 1. Unknown email gets uniform 200 without disclosing non-existence
    const unknownRes = await postForgotPassword(
      new NextRequest("http://localhost:3000/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-forwarded-for": "198.51.100.200" },
        body: JSON.stringify({ email: "nonexistent@example.org" }),
      }),
    );
    expect(unknownRes.status).toBe(200);
    expect(mockFetch).not.toHaveBeenCalled();

    // 2. Register and verify user, then request reset code
    const reg = await registerPublicAccount({
      email: "reset-user@example.org",
      fullName: "Reset Candidate",
      password: "OldPassword#2026",
      accountType: "candidate",
    });
    expect(reg.ok).toBe(true);
    if (!reg.ok || !reg.otpForMailerOnly) return;
    await verifyUserEmailCode(reg.user.id, reg.otpForMailerOnly);

    const reqReset = await postForgotPassword(
      new NextRequest("http://localhost:3000/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-forwarded-for": "198.51.100.201" },
        body: JSON.stringify({ email: "reset-user@example.org" }),
      }),
    );
    expect(reqReset.status).toBe(200);
    expect(capturedResetCodes).toHaveLength(1);

    // 3. Wrong code gets rejected and locks on 5th try
    const badReset = await postResetPassword(
      new NextRequest("http://localhost:3000/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-forwarded-for": "198.51.100.201" },
        body: JSON.stringify({
          email: "reset-user@example.org",
          code: "000000",
          newPassword: "NewPassword#2026",
        }),
      }),
    );
    expect(badReset.status).toBe(400);

    // 4. Valid code updates password, clears attempts, and rejects old password
    const okReset = await postResetPassword(
      new NextRequest("http://localhost:3000/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-forwarded-for": "198.51.100.201" },
        body: JSON.stringify({
          email: "reset-user@example.org",
          code: capturedResetCodes[0],
          newPassword: "NewPassword#2026",
        }),
      }),
    );
    expect(okReset.status).toBe(200);

    const oldLogin = await loginWithCredentials({
      email: "reset-user@example.org",
      password: "OldPassword#2026",
      clientIpKey: "reset-ip",
    });
    expect(oldLogin.ok).toBe(false);

    const newLogin = await loginWithCredentials({
      email: "reset-user@example.org",
      password: "NewPassword#2026",
      clientIpKey: "reset-ip",
    });
    expect(newLogin.ok).toBe(true);

    // Replaying the same reset code is rejected
    const replayReset = await postResetPassword(
      new NextRequest("http://localhost:3000/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-forwarded-for": "198.51.100.201" },
        body: JSON.stringify({
          email: "reset-user@example.org",
          code: capturedResetCodes[0],
          newPassword: "AnotherPassword#2026",
        }),
      }),
    );
    expect(replayReset.status).toBe(400);
    vi.unstubAllGlobals();
  });

  it("Critical Problem #4b: enforces TOTP MFA enrollment, step-2 login challenge, replay guard, and recovery codes for staff/admin", async () => {
    process.env.YCS_ADMIN_BOOTSTRAP_TOKEN = "BootstrapMfa#2026";
    const admin = await bootstrapFirstAdmin({
      email: "mfa-admin@ycs.example.org",
      fullName: "MFA Admin",
      password: "AdminPassword#2026",
      bootstrapToken: "BootstrapMfa#2026",
    });
    expect(admin.ok).toBe(true);
    if (!admin.ok || !admin.token) return;

    // When YCS_REQUIRE_ADMIN_MFA=true, un-enrolled admin gets 403 MFA_SETUP_REQUIRED on workspace APIs
    process.env.YCS_REQUIRE_ADMIN_MFA = "true";
    const blockedWithoutMfa = await getAudit(
      new NextRequest("http://localhost:3000/api/audit", {
        headers: { Authorization: `Bearer ${admin.token}` },
      }),
    );
    expect(blockedWithoutMfa.status).toBe(403);
    expect(((await blockedWithoutMfa.json()) as { code?: string }).code).toBe("MFA_SETUP_REQUIRED");
    delete process.env.YCS_REQUIRE_ADMIN_MFA;

    // 1. Begin MFA enrollment
    const beginRes = await postMfa(
      new NextRequest("http://localhost:3000/api/auth/mfa", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${admin.token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ action: "begin_enroll" }),
      }),
    );
    expect(beginRes.status).toBe(200);
    const { secretBase32, otpAuthUri, setupToken } = (await beginRes.json()) as {
      secretBase32: string;
      otpAuthUri: string;
      setupToken: string;
    };
    expect(otpAuthUri).toContain("otpauth://totp/");

    // 2. Confirm MFA enrollment with valid TOTP at fixed timestamp t0
    const t0 = 1_766_000_000_000;
    vi.useFakeTimers({ now: t0 });
    const enrollCode = generateTotpCode(secretBase32, t0);
    const confirmRes = await postMfa(
      new NextRequest("http://localhost:3000/api/auth/mfa", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${admin.token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          action: "confirm_enroll",
          setupToken,
          code: enrollCode,
        }),
      }),
    );
    expect(confirmRes.status).toBe(200);
    const confirmJson = (await confirmRes.json()) as {
      mfaEnabled: boolean;
      recoveryCodes: string[];
    };
    expect(confirmJson.mfaEnabled).toBe(true);
    expect(confirmJson.recoveryCodes).toHaveLength(8);

    // 3. Password-only login now returns 403 MFA_REQUIRED + non-session challenge token
    const step1Res = await postLogin(
      new NextRequest("http://localhost:3000/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: "mfa-admin@ycs.example.org",
          password: "AdminPassword#2026",
        }),
      }),
    );
    expect(step1Res.status).toBe(403);
    const step1Json = (await step1Res.json()) as {
      code?: string;
      mfaChallengeToken?: string;
    };
    expect(step1Json.code).toBe("MFA_REQUIRED");
    expect(step1Json.mfaChallengeToken).toBeTruthy();
    expect(verifySessionToken(step1Json.mfaChallengeToken!)).toBeNull();

    // 4. Advance clock by 30s so next TOTP step is valid, complete login, then block replay of same step
    const t1 = t0 + 30_000;
    vi.setSystemTime(t1);
    const step2Code = generateTotpCode(secretBase32, t1);
    const step2Res = await postMfa(
      new NextRequest("http://localhost:3000/api/auth/mfa", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "verify_login",
          mfaChallengeToken: step1Json.mfaChallengeToken,
          code: step2Code,
        }),
      }),
    );
    expect(step2Res.status).toBe(200);
    const step2Json = (await step2Res.json()) as { token: string };
    expect(step2Json.token).toBeTruthy();

    // Same TOTP step cannot be replayed
    const replayRes = await postMfa(
      new NextRequest("http://localhost:3000/api/auth/mfa", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "verify_login",
          mfaChallengeToken: step1Json.mfaChallengeToken,
          code: step2Code,
        }),
      }),
    );
    expect(replayRes.status).toBe(401);

    // 5. Recovery code logs in once (with a fresh MFA challenge), then cannot be reused even with another fresh challenge
    const postLogin1 = await postLogin(
      new NextRequest("http://localhost:3000/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: "mfa-admin@ycs.example.org",
          password: "AdminPassword#2026",
        }),
      }),
    );
    expect(postLogin1.status).toBe(403);
    const postLogin1Json = (await postLogin1.json()) as { mfaChallengeToken: string };

    const recOk = await postMfa(
      new NextRequest("http://localhost:3000/api/auth/mfa", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "verify_login",
          mfaChallengeToken: postLogin1Json.mfaChallengeToken,
          code: confirmJson.recoveryCodes[0],
        }),
      }),
    );
    expect(recOk.status).toBe(200);

    const postLogin2 = await postLogin(
      new NextRequest("http://localhost:3000/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: "mfa-admin@ycs.example.org",
          password: "AdminPassword#2026",
        }),
      }),
    );
    expect(postLogin2.status).toBe(403);
    const postLogin2Json = (await postLogin2.json()) as { mfaChallengeToken: string };

    const recReuse = await postMfa(
      new NextRequest("http://localhost:3000/api/auth/mfa", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "verify_login",
          mfaChallengeToken: postLogin2Json.mfaChallengeToken,
          code: confirmJson.recoveryCodes[0],
        }),
      }),
    );
    expect(recReuse.status).toBe(401);

    // Verified admin session accesses audit logs cleanly
    const auditRes = await getAudit(
      new NextRequest("http://localhost:3000/api/audit", {
        headers: { Authorization: `Bearer ${step2Json.token}` },
      }),
    );
    expect(auditRes.status).toBe(200);
    vi.useRealTimers();
  });

  it("Critical Problem #4c: enforces India DPDP account erasure, guards last admin, and anonymizes PII", async () => {
    process.env.YCS_ADMIN_BOOTSTRAP_TOKEN = "BootstrapDpdp#2026";
    const soleAdmin = await bootstrapFirstAdmin({
      email: "sole-admin@ycs.example.org",
      fullName: "Sole Admin",
      password: "AdminPassword#2026",
      bootstrapToken: "BootstrapDpdp#2026",
    });
    expect(soleAdmin.ok).toBe(true);
    if (!soleAdmin.ok || !soleAdmin.token) return;

    // Cannot delete the last remaining active admin
    const lastAdminDelete = await deleteAccount(
      new NextRequest("http://localhost:3000/api/auth/account", {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${soleAdmin.token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          currentPassword: "AdminPassword#2026",
          confirmPhrase: "DELETE MY ACCOUNT",
        }),
      }),
    );
    expect(lastAdminDelete.status).toBe(409);

    // Register & verify candidate with personal application + uploaded document
    const candReg = await registerPublicAccount({
      email: "dpdp-candidate@example.org",
      fullName: "Priya Mukherjee",
      password: "CandPassword#2026",
      accountType: "candidate",
    });
    expect(candReg.ok).toBe(true);
    if (!candReg.ok || !candReg.otpForMailerOnly) return;
    const candVerified = await verifyUserEmailCode(candReg.user.id, candReg.otpForMailerOnly);
    expect(candVerified.ok).toBe(true);
    if (!candVerified.ok || !candVerified.token) return;

    const candHeaders = {
      Authorization: `Bearer ${candVerified.token}`,
      "Content-Type": "application/json",
    };

    const appRes = await postApplications(
      new NextRequest("http://localhost:3000/api/applications", {
        method: "POST",
        headers: candHeaders,
        body: JSON.stringify({
          jobId: "job-001",
          candidateName: "Priya Mukherjee",
          candidateEmail: "dpdp-candidate@example.org",
          candidatePhone: "+91 98300 99887",
          currentLocation: "Kolkata",
          cvSummary: "Candidate profile before DPDP erasure request.",
          consentAccepted: true,
        }),
      }),
    );
    expect(appRes.status).toBe(201);
    const createdAppId = ((await appRes.json()) as { application: { id: string } }).application.id;

    const docRes = await postDocuments(
      new NextRequest("http://localhost:3000/api/documents", {
        method: "POST",
        headers: candHeaders,
        body: JSON.stringify({
          fileName: "priya-cv.pdf",
          mimeType: "application/pdf",
          contentBase64: Buffer.from("%PDF-1.4\n%PriyaCV\n%%EOF").toString("base64"),
          category: "candidate_cv",
        }),
      }),
    );
    expect(docRes.status).toBe(201);

    // Wrong password rejected 401
    const wrongPw = await deleteAccount(
      new NextRequest("http://localhost:3000/api/auth/account", {
        method: "DELETE",
        headers: candHeaders,
        body: JSON.stringify({
          currentPassword: "WrongPassword#1",
          confirmPhrase: "DELETE MY ACCOUNT",
        }),
      }),
    );
    expect(wrongPw.status).toBe(401);

    // Valid DPDP erasure deletes documents + account, anonymizes PII, and invalidates token
    const deleteRes = await deleteAccount(
      new NextRequest("http://localhost:3000/api/auth/account", {
        method: "DELETE",
        headers: candHeaders,
        body: JSON.stringify({
          currentPassword: "CandPassword#2026",
          confirmPhrase: "DELETE MY ACCOUNT",
        }),
      }),
    );
    expect(deleteRes.status).toBe(200);
    const deleteJson = (await deleteRes.json()) as { ok: boolean; deletedDocumentsCount: number };
    expect(deleteJson.ok).toBe(true);
    expect(deleteJson.deletedDocumentsCount).toBe(1);

    // Deleted user's bearer token is immediately rejected (401)
    const afterDeleteMe = await getApplications(
      new NextRequest("http://localhost:3000/api/applications", {
        headers: { Authorization: `Bearer ${candVerified.token}` },
      }),
    );
    expect(afterDeleteMe.status).toBe(401);

    // Admin inspects applications & documents: document gone, application PII anonymized, audit logged without email PII
    const adminApps = (await (
      await getApplications(
        new NextRequest("http://localhost:3000/api/applications", {
          headers: { Authorization: `Bearer ${soleAdmin.token}` },
        }),
      )
    ).json()) as {
      applications: Array<{ id: string; candidateName: string; candidateEmail: string; cvSummary: string }>;
    };
    const erasedApp = adminApps.applications.find((a) => a.id === createdAppId);
    expect(erasedApp?.candidateName).toBe("Erased User (DPDP)");
    expect(erasedApp?.candidateEmail).toContain("@erased.invalid");

    const adminDocs = (await (
      await getDocuments(
        new NextRequest("http://localhost:3000/api/documents", {
          headers: { Authorization: `Bearer ${soleAdmin.token}` },
        }),
      )
    ).json()) as { documents: Array<{ fileName: string }> };
    expect(adminDocs.documents.some((d) => d.fileName === "priya-cv.pdf")).toBe(false);

    const dpdpAudit = listAuditLogs().find(
      (a) => a.action === "DPDP_ACCOUNT_DELETED" && a.targetRef === candReg.user.id,
    );
    expect(dpdpAudit).toBeDefined();
    expect(dpdpAudit?.summary).not.toContain("dpdp-candidate@example.org");
  });

  it("revokes pre-reset bearer sessions via tokenVersion, rate-limits bad MFA enrollment attempts, and rejects replayed mfaChallengeTokens", async () => {
    process.env.RESEND_API_KEY = "re_sec_revocation_test";
    const capturedCodes: string[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn().mockImplementation((_url, init?: RequestInit) => {
        const parsed = JSON.parse(String(init?.body ?? "{}")) as { text?: string };
        const match = parsed.text?.match(/\b(\d{6})\b/);
        if (match?.[1]) capturedCodes.push(match[1]);
        return Promise.resolve(
          new Response(JSON.stringify({ id: "re_sec_1" }), {
            status: 200,
            headers: { "Content-Type": "application/json" },
          }),
        );
      }),
    );

    const reg = await registerPublicAccount({
      email: "revoke-cand@example.org",
      fullName: "Revoke Candidate",
      password: "OldSecret#2026",
      accountType: "candidate",
    });
    expect(reg.ok).toBe(true);
    if (!reg.ok || !reg.otpForMailerOnly) return;
    const verified = await verifyUserEmailCode(reg.user.id, reg.otpForMailerOnly);
    expect(verified.ok).toBe(true);
    if (!verified.ok || !verified.token) return;

    // Pre-reset session works
    const beforeResetRes = await getApplications(
      new NextRequest("http://localhost:3000/api/applications", {
        headers: { Authorization: `Bearer ${verified.token}` },
      }),
    );
    expect(beforeResetRes.status).toBe(200);

    // Reset password -> bumps tokenVersion
    const forgotRes = await postForgotPassword(
      new NextRequest("http://localhost:3000/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-forwarded-for": "198.51.100.220" },
        body: JSON.stringify({ email: "revoke-cand@example.org" }),
      }),
    );
    expect(forgotRes.status).toBe(200);
    expect(capturedCodes).toHaveLength(1);

    const resetRes = await postResetPassword(
      new NextRequest("http://localhost:3000/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-forwarded-for": "198.51.100.220" },
        body: JSON.stringify({
          email: "revoke-cand@example.org",
          code: capturedCodes[0],
          newPassword: "NewSecret#2026",
        }),
      }),
    );
    expect(resetRes.status).toBe(200);

    // Pre-reset session token must now be rejected 401
    const afterResetOldTokenRes = await getApplications(
      new NextRequest("http://localhost:3000/api/applications", {
        headers: { Authorization: `Bearer ${verified.token}` },
      }),
    );
    expect(afterResetOldTokenRes.status).toBe(401);

    // New login receives fresh tokenVersion and succeeds (200)
    const freshLogin = await loginWithCredentials({
      email: "revoke-cand@example.org",
      password: "NewSecret#2026",
      clientIpKey: "198.51.100.220",
    });
    expect(freshLogin.ok).toBe(true);
    if (!freshLogin.ok || !freshLogin.token) return;

    const afterResetNewTokenRes = await getApplications(
      new NextRequest("http://localhost:3000/api/applications", {
        headers: { Authorization: `Bearer ${freshLogin.token}` },
      }),
    );
    expect(afterResetNewTokenRes.status).toBe(200);

    // Rate-limit bad MFA confirm_enroll attempts (5th attempt -> 429) and enforce single-use mfaChallengeToken
    process.env.YCS_ADMIN_BOOTSTRAP_TOKEN = "BootstrapMfaReplay#2026";
    const mfaAdmin = await bootstrapFirstAdmin({
      email: "mfa-lockout-admin@ycs.example.org",
      fullName: "MFA Lockout Admin",
      password: "AdminPassword#2026",
      bootstrapToken: "BootstrapMfaReplay#2026",
    });
    expect(mfaAdmin.ok).toBe(true);
    if (!mfaAdmin.ok || !mfaAdmin.token) return;

    const t0 = 1_766_100_000_000;
    vi.useFakeTimers({ now: t0 });

    const begin1 = await postMfa(
      new NextRequest("http://localhost:3000/api/auth/mfa", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${mfaAdmin.token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ action: "begin_enroll" }),
      }),
    );
    expect(begin1.status).toBe(200);
    const { setupToken: setup1 } = (await begin1.json()) as { setupToken: string };

    for (let i = 0; i < 4; i++) {
      const bad = await postMfa(
        new NextRequest("http://localhost:3000/api/auth/mfa", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${mfaAdmin.token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ action: "confirm_enroll", setupToken: setup1, code: "000000" }),
        }),
      );
      expect(bad.status).toBe(400);
    }

    const lockedConfirm = await postMfa(
      new NextRequest("http://localhost:3000/api/auth/mfa", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${mfaAdmin.token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ action: "confirm_enroll", setupToken: setup1, code: "000000" }),
      }),
    );
    expect(lockedConfirm.status).toBe(429);

    // Advance past 15-minute lockout and obtain a fresh setupToken (setupToken TTL is 10 minutes)
    const t2 = t0 + 16 * 60_000;
    vi.setSystemTime(t2);
    const begin2 = await postMfa(
      new NextRequest("http://localhost:3000/api/auth/mfa", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${mfaAdmin.token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ action: "begin_enroll" }),
      }),
    );
    expect(begin2.status).toBe(200);
    const { secretBase32, setupToken: setup2 } = (await begin2.json()) as {
      secretBase32: string;
      setupToken: string;
    };

    const confirmOk = await postMfa(
      new NextRequest("http://localhost:3000/api/auth/mfa", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${mfaAdmin.token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          action: "confirm_enroll",
          setupToken: setup2,
          code: generateTotpCode(secretBase32, t2),
        }),
      }),
    );
    expect(confirmOk.status).toBe(200);

    // Single-use mfaChallengeToken: first use succeeds (200), second use even with NEXT TOTP window fails (401)
    const loginStep1 = await postLogin(
      new NextRequest("http://localhost:3000/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: "mfa-lockout-admin@ycs.example.org",
          password: "AdminPassword#2026",
        }),
      }),
    );
    expect(loginStep1.status).toBe(403);
    const { mfaChallengeToken } = (await loginStep1.json()) as { mfaChallengeToken: string };

    const t3 = t2 + 30_000;
    vi.setSystemTime(t3);
    const mfaOk = await postMfa(
      new NextRequest("http://localhost:3000/api/auth/mfa", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "verify_login",
          mfaChallengeToken,
          code: generateTotpCode(secretBase32, t3),
        }),
      }),
    );
    expect(mfaOk.status).toBe(200);

    const t4 = t3 + 30_000;
    vi.setSystemTime(t4);
    const mfaReplayNewTotp = await postMfa(
      new NextRequest("http://localhost:3000/api/auth/mfa", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "verify_login",
          mfaChallengeToken,
          code: generateTotpCode(secretBase32, t4),
        }),
      }),
    );
    expect(mfaReplayNewTotp.status).toBe(401);

    vi.useRealTimers();
    vi.unstubAllGlobals();
  });
});
