import { NextRequest, NextResponse } from "next/server";
import {
  hasAllowedRole,
  requireVerifiedSession,
  type SessionPayload,
} from "@/lib/auth/session-auth";
import {
  databaseErrorResponse,
  hydrateDomainsFromPostgres,
  syncMutationBundleToPostgres,
} from "@/lib/database/ycs-repository";
import {
  createPrivateSignedDownloadUrl,
  resolveBucketForCategory,
  storePrivateDocumentBytes,
  validateUploadedDocument,
} from "@/lib/storage/private-documents";
import {
  captureWorkspaceSnapshot,
  createDocumentRecord,
  deleteDocumentRecord,
  getActiveEmployerOrganizationIds,
  getLatestAuditLogs,
  getOrganizationById,
  getScopedDocumentById,
  listScopedDocuments,
  restoreWorkspaceSnapshot,
} from "@/modules/platform/store";
import type { DocumentCategory, SearchSessionScope } from "@/modules/platform/types";

const ALLOWED_CATEGORIES: readonly DocumentCategory[] = [
  "candidate_cv",
  "compliance_contract",
  "statement_archive",
];

function toSessionScope(session: SessionPayload): SearchSessionScope {
  return {
    userId: session.sub,
    email: session.email,
    role: session.role,
    accountStatus: session.accountStatus,
    emailVerified: session.emailVerified,
    organizationId: session.organizationId,
    organizationName: session.organizationName,
    ...(session.memberships ? { organizationMemberships: session.memberships } : {}),
  };
}

export async function GET(request: NextRequest) {
  const auth = await requireVerifiedSession(request);
  if (!auth.ok) return auth.response;
  const { session } = auth;

  try {
    await hydrateDomainsFromPostgres(
      session.role === "employer"
        ? ["documents", "applications", "organizations"]
        : ["documents"],
    );
  } catch (error) {
    return databaseErrorResponse(error);
  }

  const scope = toSessionScope(session);
  const signedId = request.nextUrl.searchParams.get("signedId")?.trim() ?? "";

  if (signedId) {
    const doc = getScopedDocumentById(scope, signedId);
    if (!doc) {
      return NextResponse.json(
        { error: "Document not found or access denied." },
        { status: 404 },
      );
    }

    const signedUrl = await createPrivateSignedDownloadUrl({
      documentId: doc.id,
      bucket: doc.bucket,
      objectKey: doc.objectKey,
      storageMode: doc.storageMode,
      requesterEmail: session.email,
    });

    return NextResponse.json({
      signedUrl,
      expiresInSeconds: 300,
      document: doc,
    });
  }

  return NextResponse.json({
    documents: listScopedDocuments(scope),
  });
}

export async function POST(request: NextRequest) {
  const auth = await requireVerifiedSession(request);
  if (!auth.ok) return auth.response;
  const { session } = auth;

  if (session.role === "employer" && session.accountStatus !== "active") {
    return NextResponse.json(
      { error: "Employer verification is required before uploading compliance contracts." },
      { status: 403 },
    );
  }

  const scope = toSessionScope(session);
  if (session.role === "employer") {
    try {
      await hydrateDomainsFromPostgres(["organizations"]);
    } catch (error) {
      return databaseErrorResponse(error);
    }
    if (getActiveEmployerOrganizationIds(scope).size === 0) {
      return NextResponse.json(
        { error: "Employer verification is required before uploading compliance contracts." },
        { status: 403 },
      );
    }
  }

  const contentType = request.headers.get("content-type") ?? "";
  let fileName = "";
  let mimeType = "";
  let buffer: Buffer | null = null;
  let rawCategory = "";
  let relatedRef = "";
  let requestedOrganizationId = "";

  if (contentType.includes("multipart/form-data")) {
    let formData: FormData;
    try {
      formData = await request.formData();
    } catch {
      return NextResponse.json({ error: "Invalid multipart upload." }, { status: 400 });
    }
    const file = formData.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "A document file is required." }, { status: 400 });
    }
    fileName = file.name;
    mimeType = file.type;
    buffer = Buffer.from(await file.arrayBuffer());
    rawCategory = String(formData.get("category") ?? "");
    relatedRef = String(formData.get("relatedRef") ?? "");
    requestedOrganizationId = String(formData.get("organizationId") ?? "");
  } else {
    let body: {
      fileName?: unknown;
      mimeType?: unknown;
      contentBase64?: unknown;
      category?: unknown;
      relatedRef?: unknown;
      organizationId?: unknown;
    };
    try {
      body = (await request.json()) as typeof body;
    } catch {
      return NextResponse.json({ error: "Invalid document upload payload." }, { status: 400 });
    }
    fileName = typeof body.fileName === "string" ? body.fileName : "";
    mimeType = typeof body.mimeType === "string" ? body.mimeType : "";
    const b64 = typeof body.contentBase64 === "string" ? body.contentBase64 : "";
    buffer = b64 ? Buffer.from(b64, "base64") : Buffer.alloc(0);
    rawCategory = typeof body.category === "string" ? body.category : "";
    relatedRef = typeof body.relatedRef === "string" ? body.relatedRef : "";
    requestedOrganizationId =
      typeof body.organizationId === "string" ? body.organizationId.trim() : "";
  }

  const category = ALLOWED_CATEGORIES.includes(rawCategory as DocumentCategory)
    ? (rawCategory as DocumentCategory)
    : session.role === "candidate"
      ? "candidate_cv"
      : session.role === "employer"
        ? "compliance_contract"
        : "statement_archive";

  if (session.role === "candidate" && category !== "candidate_cv") {
    return NextResponse.json(
      { error: "Candidates may only upload private CVs and supporting resumes." },
      { status: 403 },
    );
  }
  if (session.role === "employer" && category === "candidate_cv") {
    return NextResponse.json(
      { error: "Employer accounts cannot upload candidate CV records directly." },
      { status: 403 },
    );
  }

  const validation = validateUploadedDocument({
    fileName,
    mimeType,
    buffer,
  });
  if (!validation.ok) {
    return NextResponse.json({ error: validation.error }, { status: 400 });
  }

  const bucket = resolveBucketForCategory(category);
  const stored = await storePrivateDocumentBytes({
    bucket,
    ownerEmail: session.email,
    safeFileName: validation.safeFileName,
    mimeType: validation.mimeType,
    buffer,
  });

  const actorRoleLabel = hasAllowedRole(session, ["staff", "admin"])
    ? "Staff Coordinator"
    : session.role === "employer"
      ? "Employer Portal"
      : "Candidate Portal";

  let boundOrganizationId = session.organizationId;
  let boundOrganizationName = session.organizationName;
  if (hasAllowedRole(session, ["staff", "admin"]) && requestedOrganizationId) {
    boundOrganizationId = requestedOrganizationId;
    try {
      await hydrateDomainsFromPostgres(["organizations"]);
      const matchedOrg = getOrganizationById(requestedOrganizationId);
      if (matchedOrg) {
        boundOrganizationName = matchedOrg.displayName;
      }
    } catch {
      // Preserve session organizationName if org lookup fails
    }
  }

  const snapshot = captureWorkspaceSnapshot(["documents", "auditLogs"]);
  const doc = createDocumentRecord({
    bucket,
    objectKey: stored.objectKey,
    fileName: validation.safeFileName,
    mimeType: validation.mimeType,
    sizeBytes: validation.sizeBytes,
    category,
    ownerEmail: session.email,
    organizationId: boundOrganizationId,
    organizationName: boundOrganizationName,
    relatedRef,
    sha256Checksum: validation.sha256Checksum,
    storageMode: stored.storageMode,
    contentBase64: stored.contentBase64,
    actorRoleLabel,
  });

  try {
    await syncMutationBundleToPostgres({
      document: doc,
      auditLogs: getLatestAuditLogs(1),
    });
  } catch (error) {
    restoreWorkspaceSnapshot(snapshot);
    return databaseErrorResponse(error);
  }

  return NextResponse.json({ document: doc }, { status: 201 });
}

export async function DELETE(request: NextRequest) {
  const auth = await requireVerifiedSession(request);
  if (!auth.ok) return auth.response;
  const { session } = auth;

  const idFromQuery = request.nextUrl.searchParams.get("id")?.trim() ?? "";
  let docId = idFromQuery;
  if (!docId) {
    try {
      const body = (await request.json()) as { id?: unknown };
      if (typeof body.id === "string") docId = body.id.trim();
    } catch {
      // Ignore parse error if no JSON body supplied
    }
  }

  if (!docId) {
    return NextResponse.json({ error: "Valid document id is required." }, { status: 400 });
  }

  try {
    await hydrateDomainsFromPostgres(["documents"]);
  } catch (error) {
    return databaseErrorResponse(error);
  }

  const snapshot = captureWorkspaceSnapshot(["documents", "auditLogs"]);
  const result = deleteDocumentRecord(toSessionScope(session), docId);
  if (!result.deleted) {
    return NextResponse.json(
      { error: result.error ?? "Document removal failed." },
      { status: result.error?.includes("Only") ? 403 : 404 },
    );
  }

  try {
    await syncMutationBundleToPostgres({
      deleteDocumentId: docId,
      auditLogs: getLatestAuditLogs(1),
    });
  } catch (error) {
    restoreWorkspaceSnapshot(snapshot);
    return databaseErrorResponse(error);
  }

  return NextResponse.json({ deleted: true, id: docId });
}
