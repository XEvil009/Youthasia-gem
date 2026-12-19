import "server-only";

import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";
import type { DocumentBucket, DocumentCategory } from "@/modules/platform/types";
import { isProductionStrictMode } from "@/lib/config/production-guard";

export const MAX_DOCUMENT_BYTES = 10 * 1024 * 1024; // 10 MB

export const ALLOWED_MIME_EXTENSIONS: Record<string, readonly string[]> = {
  "application/pdf": [".pdf"],
  "application/msword": [".doc"],
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": [".docx"],
  "image/png": [".png"],
  "image/jpeg": [".jpg", ".jpeg"],
};

const BUCKET_BY_CATEGORY: Record<DocumentCategory, DocumentBucket> = {
  candidate_cv: "ycs-candidate-cvs",
  compliance_contract: "ycs-compliance-contracts",
  statement_archive: "ycs-generated-statements",
};

const globalForDocVault = globalThis as typeof globalThis & {
  __ycsDocSigningSecret?: Buffer;
};

function getDownloadSigningSecret(): Buffer {
  const envSecret = process.env.YCS_SESSION_SECRET?.trim();
  if (envSecret && envSecret.length >= 16) {
    return Buffer.from(`doc:${envSecret}`, "utf8");
  }
  if (isProductionStrictMode()) {
    throw new Error(
      "YCS_SESSION_SECRET is required in production to sign private document downloads.",
    );
  }
  if (!globalForDocVault.__ycsDocSigningSecret) {
    globalForDocVault.__ycsDocSigningSecret = randomBytes(32);
  }
  return globalForDocVault.__ycsDocSigningSecret;
}

export function sanitizeDocumentFileName(rawName: string): string {
  const base = path.basename(rawName.trim() || "document.pdf");
  const normalized = base.replace(/[^a-zA-Z0-9._-]+/g, "-").replace(/^-+|-+$/g, "");
  return normalized.slice(0, 120) || "document.pdf";
}

export function resolveBucketForCategory(category: DocumentCategory): DocumentBucket {
  return BUCKET_BY_CATEGORY[category];
}

export function isSafeDocumentObjectKey(objectKey: string): boolean {
  const key = objectKey.trim();
  if (!key || key.startsWith("/") || key.includes("\\") || key.includes("\0")) {
    return false;
  }
  if (/[\x00-\x1f]/.test(key)) {
    return false;
  }
  const segments = key.split("/");
  return segments.every((seg) => seg.length > 0 && seg !== "." && seg !== "..");
}

function hasValidDocumentMagicBytes(mime: string, buffer: Buffer): boolean {
  if (mime === "application/pdf") {
    return buffer.byteLength >= 5 && buffer.subarray(0, 5).equals(Buffer.from("%PDF-", "ascii"));
  }
  if (mime === "image/png") {
    return (
      buffer.byteLength >= 8 &&
      buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
    );
  }
  if (mime === "image/jpeg") {
    return (
      buffer.byteLength >= 3 &&
      buffer[0] === 0xff &&
      buffer[1] === 0xd8 &&
      buffer[2] === 0xff
    );
  }
  if (mime === "application/vnd.openxmlformats-officedocument.wordprocessingml.document") {
    return (
      buffer.byteLength >= 4 &&
      buffer[0] === 0x50 &&
      buffer[1] === 0x4b &&
      (buffer[2] === 0x03 || buffer[2] === 0x05 || buffer[2] === 0x07) &&
      (buffer[3] === 0x04 || buffer[3] === 0x06 || buffer[3] === 0x08)
    );
  }
  if (mime === "application/msword") {
    return (
      buffer.byteLength >= 8 &&
      buffer.subarray(0, 8).equals(Buffer.from([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]))
    );
  }
  return false;
}

export function validateUploadedDocument(input: {
  fileName: string;
  mimeType: string;
  buffer: Buffer;
}):
  | {
      ok: true;
      safeFileName: string;
      mimeType: string;
      sizeBytes: number;
      sha256Checksum: string;
    }
  | { ok: false; error: string } {
  const safeFileName = sanitizeDocumentFileName(input.fileName);
  const ext = path.extname(safeFileName).toLowerCase();
  const mime = input.mimeType.trim().toLowerCase();

  const allowedExts = ALLOWED_MIME_EXTENSIONS[mime];
  if (!allowedExts) {
    return {
      ok: false,
      error: "Only PDF, DOC, DOCX, PNG, or JPEG documents are allowed in private storage.",
    };
  }
  if (!allowedExts.includes(ext)) {
    return {
      ok: false,
      error: "File extension does not match the declared document content type.",
    };
  }
  if (input.buffer.byteLength <= 0) {
    return { ok: false, error: "Uploaded document cannot be empty." };
  }
  if (input.buffer.byteLength > MAX_DOCUMENT_BYTES) {
    return { ok: false, error: "Document size exceeds the 10 MB private storage limit." };
  }
  if (!hasValidDocumentMagicBytes(mime, input.buffer)) {
    return {
      ok: false,
      error: "Uploaded file bytes do not match a valid PDF, Word, PNG, or JPEG document header.",
    };
  }

  const sha256Checksum = createHash("sha256").update(input.buffer).digest("hex");
  return {
    ok: true,
    safeFileName,
    mimeType: mime,
    sizeBytes: input.buffer.byteLength,
    sha256Checksum,
  };
}

function getSupabaseAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!url || !serviceKey) return null;
  return createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export async function storePrivateDocumentBytes(input: {
  bucket: DocumentBucket;
  ownerEmail: string;
  safeFileName: string;
  mimeType: string;
  buffer: Buffer;
}): Promise<{
  objectKey: string;
  storageMode: "supabase_signed" | "server_verified_vault";
  contentBase64?: string;
}> {
  const ownerSlug = input.ownerEmail
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
  const objectKey = `${ownerSlug || "member"}/${Date.now()}-${input.safeFileName}`;

  const supabase = getSupabaseAdminClient();
  if (supabase) {
    const { error } = await supabase.storage
      .from(input.bucket)
      .upload(objectKey, input.buffer, {
        contentType: input.mimeType,
        upsert: false,
      });
    if (!error) {
      return {
        objectKey,
        storageMode: "supabase_signed",
      };
    }
    if (isProductionStrictMode()) {
      throw new Error(
        `Private document upload to Supabase Storage failed in production: ${error.message}`,
      );
    }
  } else if (isProductionStrictMode()) {
    throw new Error(
      "SUPABASE_SERVICE_ROLE_KEY and NEXT_PUBLIC_SUPABASE_URL are required for document storage in production.",
    );
  }

  return {
    objectKey: `${input.bucket}/${objectKey}`,
    storageMode: "server_verified_vault",
    contentBase64: input.buffer.toString("base64"),
  };
}

function toBase64Url(input: Buffer | string): string {
  return Buffer.from(input)
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
}

function fromBase64Url(input: string): string {
  const padLen = (4 - (input.length % 4)) % 4;
  const base64 = input.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat(padLen);
  return Buffer.from(base64, "base64").toString("utf8");
}

export function createSignedDownloadToken(input: {
  documentId: string;
  requesterEmail: string;
  expiresInSeconds?: number;
}): string {
  const ttl = input.expiresInSeconds ?? 300;
  const payload = {
    docId: input.documentId,
    req: input.requesterEmail.trim().toLowerCase(),
    exp: Math.floor(Date.now() / 1000) + ttl,
  };
  const body = toBase64Url(JSON.stringify(payload));
  const sig = toBase64Url(
    createHmac("sha256", getDownloadSigningSecret()).update(body).digest(),
  );
  return `${body}.${sig}`;
}

export function verifySignedDownloadToken(token: string): {
  documentId: string;
  requesterEmail: string;
} | null {
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [body, sig] = parts;
  if (!body || !sig) return null;

  const expectedSig = toBase64Url(
    createHmac("sha256", getDownloadSigningSecret()).update(body).digest(),
  );
  const sigBuf = Buffer.from(sig, "utf8");
  const expectedBuf = Buffer.from(expectedSig, "utf8");
  if (sigBuf.length !== expectedBuf.length || !timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(fromBase64Url(body)) as {
      docId?: unknown;
      req?: unknown;
      exp?: unknown;
    };
    if (
      typeof parsed.docId !== "string" ||
      typeof parsed.req !== "string" ||
      typeof parsed.exp !== "number"
    ) {
      return null;
    }
    if (parsed.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    return { documentId: parsed.docId, requesterEmail: parsed.req };
  } catch {
    return null;
  }
}

export async function deletePrivateDocumentBytes(input: {
  bucket: DocumentBucket;
  objectKey: string;
}): Promise<void> {
  if (!isSafeDocumentObjectKey(input.objectKey)) return;
  const supabase = getSupabaseAdminClient();
  if (!supabase) return;
  await supabase.storage
    .from(input.bucket)
    .remove([input.objectKey])
    .catch(() => undefined);
}

export async function createPrivateSignedDownloadUrl(input: {
  documentId: string;
  bucket: DocumentBucket;
  objectKey: string;
  storageMode: "supabase_signed" | "server_verified_vault";
  requesterEmail: string;
}): Promise<string> {
  if (!isSafeDocumentObjectKey(input.objectKey)) {
    throw new Error("Invalid document object key.");
  }
  if (input.storageMode === "supabase_signed") {
    const supabase = getSupabaseAdminClient();
    if (supabase) {
      const { data, error } = await supabase.storage
        .from(input.bucket)
        .createSignedUrl(input.objectKey, 300);
      if (!error && data?.signedUrl) {
        return data.signedUrl;
      }
      if (isProductionStrictMode()) {
        throw new Error(
          `Unable to mint Supabase Storage signed download URL in production: ${error?.message ?? "unknown error"}`,
        );
      }
    } else if (isProductionStrictMode()) {
      throw new Error(
        "Supabase Storage admin client is required to sign private downloads in production.",
      );
    }
  } else if (isProductionStrictMode()) {
    throw new Error(
      "Server-local vault downloads are disabled in strict production mode.",
    );
  }

  const token = createSignedDownloadToken({
    documentId: input.documentId,
    requesterEmail: input.requesterEmail,
    expiresInSeconds: 300,
  });
  return `/api/documents/download?token=${encodeURIComponent(token)}`;
}
