import { NextRequest, NextResponse } from "next/server";
import {
  databaseErrorResponse,
  hydrateDomainsFromPostgres,
} from "@/lib/database/ycs-repository";
import { verifySignedDownloadToken } from "@/lib/storage/private-documents";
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

  try {
    await hydrateDomainsFromPostgres(["documents"]);
  } catch (error) {
    return databaseErrorResponse(error);
  }

  const payload = getStoredDocumentPayload(verified.documentId);
  if (!payload) {
    return NextResponse.json({ error: "Document payload not found." }, { status: 404 });
  }

  return new NextResponse(new Uint8Array(payload.buffer), {
    status: 200,
    headers: {
      "Content-Type": payload.mimeType,
      "Content-Disposition": `attachment; filename="${payload.fileName}"`,
      "Cache-Control": "private, no-store, max-age=0",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
