import { createHash } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { dbGetDocumentById } from "@/lib/database/scoped-queries";
import { databaseErrorResponse } from "@/lib/database/ycs-repository";
import {
  isSafeDocumentObjectKey,
  sanitizeDocumentFileName,
  verifySignedDownloadToken,
} from "@/lib/storage/private-documents";
import { getStoredDocumentPayload } from "@/modules/platform/store";

export async function GET(request: NextRequest) {
  const token = request.nextUrl.searchParams.get("token")?.trim() ?? "";
  const verified = token ? verifySignedDownloadToken(token) : null;
  if (!verified) {
    return NextResponse.json(
      { error: "Invalid or expired document download token." },
      { status: 401 },
    );
  }

  let docOverride: Awaited<ReturnType<typeof dbGetDocumentById>>["document"] | undefined;
  try {
    const dbRes = await dbGetDocumentById(verified.documentId);
    if (dbRes.configured) {
      docOverride = dbRes.document;
    }
  } catch (error) {
    return databaseErrorResponse(error);
  }

  if (docOverride && !isSafeDocumentObjectKey(docOverride.objectKey)) {
    return NextResponse.json({ error: "Invalid document path." }, { status: 400 });
  }

  const payload = getStoredDocumentPayload(verified.documentId, docOverride);
  if (!payload) {
    return NextResponse.json({ error: "Document payload not found." }, { status: 404 });
  }

  if (payload.hasRealBlob && payload.expectedSha256) {
    const actualSha256 = createHash("sha256").update(payload.buffer).digest("hex");
    if (actualSha256 !== payload.expectedSha256) {
      return NextResponse.json(
        { error: "Document integrity verification failed (SHA-256 checksum mismatch)." },
        { status: 422 },
      );
    }
  }

  const safeDownloadName = sanitizeDocumentFileName(payload.fileName);

  return new NextResponse(new Uint8Array(payload.buffer), {
    status: 200,
    headers: {
      "Content-Type": payload.mimeType,
      "Content-Disposition": `attachment; filename="${safeDownloadName}"`,
      "Cache-Control": "private, no-store, max-age=0",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
