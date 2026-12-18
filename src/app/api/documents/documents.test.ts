import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const { mockIsDatabaseConfigured, mockSyncMutationBundleToPostgres } = vi.hoisted(
  () => ({
    mockIsDatabaseConfigured: vi.fn(),
    mockSyncMutationBundleToPostgres: vi.fn(),
  }),
);

vi.mock("@/lib/database/ycs-repository", async () => {
  const actual = await vi.importActual<typeof import("@/lib/database/ycs-repository")>(
    "@/lib/database/ycs-repository",
  );
  return {
    ...actual,
    isDatabaseConfigured: mockIsDatabaseConfigured,
    syncMutationBundleToPostgres: mockSyncMutationBundleToPostgres,
  };
});

import {
  bootstrapFirstAdmin,
  loginWithCredentials,
  registerPublicAccount,
  updateRegisteredAccountStatus,
  verifyUserEmailCode,
} from "@/lib/auth/session-auth";
import {
  DELETE as deleteDocument,
  GET as getDocuments,
  POST as postDocument,
} from "./route";
import { GET as downloadDocument } from "./download/route";
import {
  createSignedDownloadToken,
  validateUploadedDocument,
} from "@/lib/storage/private-documents";

function resetTestGlobals() {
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
  process.env.YCS_SESSION_SECRET = "docs-test-session-secret-0123456789";
  process.env.YCS_ADMIN_BOOTSTRAP_TOKEN = "DocsBootstrap#2026";
}

async function createVerifiedCandidate(email: string, fullName: string) {
  const reg = await registerPublicAccount({
    email,
    fullName,
    password: "CandPassword#2026",
    accountType: "candidate",
  });
  if (!reg.ok || !reg.otpForMailerOnly) throw new Error("Candidate reg failed");
  const verified = await verifyUserEmailCode(reg.user.id, reg.otpForMailerOnly);
  if (!verified.ok || !verified.token) throw new Error("Candidate verify failed");
  return verified;
}

async function createActiveEmployer(email: string, orgName: string) {
  const reg = await registerPublicAccount({
    email,
    fullName: "Employer HR",
    password: "EmpPassword#2026",
    accountType: "employer",
    organizationName: orgName,
  });
  if (!reg.ok || !reg.otpForMailerOnly) throw new Error("Employer reg failed");
  await verifyUserEmailCode(reg.user.id, reg.otpForMailerOnly);
  await updateRegisteredAccountStatus(reg.user.id, "active");
  const login = await loginWithCredentials({
    email,
    password: "EmpPassword#2026",
    clientIpKey: email,
  });
  if (!login.ok || !login.token) throw new Error("Employer login failed");
  return login;
}

describe("private documents upload validation, org isolation, signed downloads & deletion", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    resetTestGlobals();
    mockIsDatabaseConfigured.mockResolvedValue(false);
    mockSyncMutationBundleToPostgres.mockResolvedValue(undefined);
  });

  it("validates MIME types, extensions, empty files, and 10 MB size ceiling", () => {
    expect(
      validateUploadedDocument({
        fileName: "malware.exe",
        mimeType: "application/x-msdownload",
        buffer: Buffer.from("MZ"),
      }).ok,
    ).toBe(false);

    expect(
      validateUploadedDocument({
        fileName: "spoofed.exe",
        mimeType: "application/pdf",
        buffer: Buffer.from("%PDF-1.4"),
      }).ok,
    ).toBe(false);

    expect(
      validateUploadedDocument({
        fileName: "empty.pdf",
        mimeType: "application/pdf",
        buffer: Buffer.alloc(0),
      }).ok,
    ).toBe(false);

    expect(
      validateUploadedDocument({
        fileName: "too-big.pdf",
        mimeType: "application/pdf",
        buffer: Buffer.alloc(10 * 1024 * 1024 + 1, 1),
      }).ok,
    ).toBe(false);

    const ok = validateUploadedDocument({
      fileName: "../../My Resume (Final).pdf",
      mimeType: "application/pdf",
      buffer: Buffer.from("%PDF-1.4\n%Valid\n%%EOF"),
    });
    expect(ok.ok).toBe(true);
    if (ok.ok) {
      expect(ok.safeFileName).not.toContain("..");
      expect(ok.safeFileName.endsWith(".pdf")).toBe(true);
    }
  });

  it("enforces role/ownership upload rules, org-ID isolation, signed URL downloads, and delete boundaries", async () => {
    const candA = await createVerifiedCandidate("cv-a@example.org", "Candidate A");
    const candB = await createVerifiedCandidate("cv-b@example.org", "Candidate B");
    const empA = await createActiveEmployer("hr-doc-a@example.org", "Same Name Corp");
    const empB = await createActiveEmployer("hr-doc-b@example.org", "Same Name Corp");
    const admin = await bootstrapFirstAdmin({
      email: "doc-admin@ycs.example.org",
      fullName: "Doc Admin",
      password: "AdminPassword#2026",
      bootstrapToken: "DocsBootstrap#2026",
    });
    expect(admin.ok).toBe(true);

    // 1. Candidate cannot upload compliance_contract (403)
    const candContractAttempt = await postDocument(
      new NextRequest("http://localhost:3000/api/documents", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${candA.token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          fileName: "contract.pdf",
          mimeType: "application/pdf",
          contentBase64: Buffer.from("%PDF-1.4\n%%EOF").toString("base64"),
          category: "compliance_contract",
        }),
      }),
    );
    expect(candContractAttempt.status).toBe(403);

    // 2. Employer cannot upload candidate_cv directly (403)
    const empCvAttempt = await postDocument(
      new NextRequest("http://localhost:3000/api/documents", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${empA.token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          fileName: "resume.pdf",
          mimeType: "application/pdf",
          contentBase64: Buffer.from("%PDF-1.4\n%%EOF").toString("base64"),
          category: "candidate_cv",
        }),
      }),
    );
    expect(empCvAttempt.status).toBe(403);

    // 3. Candidate A uploads own CV (201), gets signed download URL & fetches verified bytes (200)
    const pdfPayload = "%PDF-1.4\n%Candidate A Resume\n%%EOF";
    const cvUpload = await postDocument(
      new NextRequest("http://localhost:3000/api/documents", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${candA.token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          fileName: "cand-a-cv.pdf",
          mimeType: "application/pdf",
          contentBase64: Buffer.from(pdfPayload).toString("base64"),
          category: "candidate_cv",
        }),
      }),
    );
    expect(cvUpload.status).toBe(201);
    const { document: candADoc } = (await cvUpload.json()) as {
      document: { id: string };
    };

    const signedRes = await getDocuments(
      new NextRequest(
        `http://localhost:3000/api/documents?signedId=${encodeURIComponent(candADoc.id)}`,
        { headers: { Authorization: `Bearer ${candA.token}` } },
      ),
    );
    expect(signedRes.status).toBe(200);
    const { signedUrl } = (await signedRes.json()) as { signedUrl: string };
    expect(signedUrl).toContain("/api/documents/download?token=");

    // Download with valid signed token returns PDF bytes with nosniff + no-store
    const downloadRes = await downloadDocument(
      new NextRequest(`http://localhost:3000${signedUrl}`),
    );
    expect(downloadRes.status).toBe(200);
    expect(downloadRes.headers.get("x-content-type-options")).toBe("nosniff");
    expect(downloadRes.headers.get("cache-control")).toContain("no-store");
    expect(await downloadRes.text()).toBe(pdfPayload);

    // Tampered or expired signed tokens are rejected 401
    const tamperedUrl = signedUrl.slice(0, -4) + "xxxx";
    expect(
      (await downloadDocument(new NextRequest(`http://localhost:3000${tamperedUrl}`))).status,
    ).toBe(401);

    const expiredToken = createSignedDownloadToken({
      documentId: candADoc.id,
      requesterEmail: candA.user.email,
      expiresInSeconds: -10,
    });
    expect(
      (
        await downloadDocument(
          new NextRequest(
            `http://localhost:3000/api/documents/download?token=${encodeURIComponent(expiredToken)}`,
          ),
        )
      ).status,
    ).toBe(401);

    // 4. Candidate B cannot view, sign, or delete Candidate A's CV
    const candBList = (await (
      await getDocuments(
        new NextRequest("http://localhost:3000/api/documents", {
          headers: { Authorization: `Bearer ${candB.token}` },
        }),
      )
    ).json()) as { documents: Array<{ id: string }> };
    expect(candBList.documents.some((d) => d.id === candADoc.id)).toBe(false);

    const candBDelete = await deleteDocument(
      new NextRequest(`http://localhost:3000/api/documents?id=${encodeURIComponent(candADoc.id)}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${candB.token}` },
      }),
    );
    expect(candBDelete.status).toBe(403);

    // 5. Employer A uploads compliance contract; Employer B with same display name cannot see it
    const empAUpload = await postDocument(
      new NextRequest("http://localhost:3000/api/documents", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${empA.token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          fileName: "msa-secret-a.pdf",
          mimeType: "application/pdf",
          contentBase64: Buffer.from("%PDF-1.4\n%MSA-A\n%%EOF").toString("base64"),
          category: "compliance_contract",
        }),
      }),
    );
    expect(empAUpload.status).toBe(201);
    const { document: empADoc } = (await empAUpload.json()) as {
      document: { id: string; organizationId?: string };
    };
    expect(empADoc.organizationId).toBe(empA.user.organizationId);

    const empBSigned = await getDocuments(
      new NextRequest(
        `http://localhost:3000/api/documents?signedId=${encodeURIComponent(empADoc.id)}`,
        { headers: { Authorization: `Bearer ${empB.token}` } },
      ),
    );
    expect(empBSigned.status).toBe(404);

    // 6. Candidate A can delete their own CV cleanly
    const candADelete = await deleteDocument(
      new NextRequest(`http://localhost:3000/api/documents?id=${encodeURIComponent(candADoc.id)}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${candA.token}` },
      }),
    );
    expect(candADelete.status).toBe(200);
  });
});
