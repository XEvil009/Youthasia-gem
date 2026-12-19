import "server-only";

import { executeParameterizedSql, isDatabaseConfigured } from "@/lib/database/ycs-repository";
import { mapDocumentRow } from "./mappers";
import { dbResolveActiveEmployerOrgIds } from "./organizations";
import type { DocumentRecord, SearchSessionScope } from "@/modules/platform/types";
/* ==================== SCOPED DOCUMENTS VAULT ==================== */

export async function dbListScopedDocuments(
  scope: SearchSessionScope,
): Promise<{ configured: boolean; documents: DocumentRecord[] }> {
  if (!(await isDatabaseConfigured())) {
    return { configured: false, documents: [] };
  }

  if (scope.role === "staff" || scope.role === "admin") {
    const res = await executeParameterizedSql(
      `SELECT id, reference_code, bucket, object_key, file_name, mime_type,
              size_bytes, category, owner_email, organization_id, organization_name,
              related_ref, sha256_checksum, uploaded_at
       FROM private.ycs_documents
       ORDER BY uploaded_at DESC`,
      [],
      { operation: "list_all_documents" },
    );
    return {
      configured: true,
      documents: res.ok ? res.rows.map(mapDocumentRow) : [],
    };
  }

  if (scope.role === "candidate") {
    const res = await executeParameterizedSql(
      `SELECT id, reference_code, bucket, object_key, file_name, mime_type,
              size_bytes, category, owner_email, organization_id, organization_name,
              related_ref, sha256_checksum, uploaded_at
       FROM private.ycs_documents
       WHERE LOWER(owner_email) = LOWER($1)
         AND category = 'candidate_cv'
       ORDER BY uploaded_at DESC`,
      [scope.email],
      { operation: "list_candidate_documents" },
    );
    return {
      configured: true,
      documents: res.ok ? res.rows.map(mapDocumentRow) : [],
    };
  }

  if (scope.role === "employer") {
    const orgIds = await dbResolveActiveEmployerOrgIds(scope);
    if (orgIds.length === 0) {
      return { configured: true, documents: [] };
    }
    const res = await executeParameterizedSql(
      `SELECT d.id, d.reference_code, d.bucket, d.object_key, d.file_name, d.mime_type,
              d.size_bytes, d.category, d.owner_email, d.organization_id, d.organization_name,
              d.related_ref, d.sha256_checksum, d.uploaded_at
       FROM private.ycs_documents d
       WHERE (d.category = 'compliance_contract' AND d.organization_id = ANY($1::text[]))
          OR (
            d.category = 'candidate_cv'
            AND EXISTS (
              SELECT 1
              FROM private.ycs_applications a
              WHERE LOWER(a.candidate_email) = LOWER(d.owner_email)
                AND a.stage IN ('Shortlisted', 'Interview Scheduled')
                AND a.organization_id = ANY($1::text[])
            )
          )
       ORDER BY d.uploaded_at DESC`,
      [orgIds],
      { operation: "list_employer_documents" },
    );
    return {
      configured: true,
      documents: res.ok ? res.rows.map(mapDocumentRow) : [],
    };
  }

  return { configured: true, documents: [] };
}

export async function dbGetScopedDocumentById(
  scope: SearchSessionScope,
  documentId: string,
): Promise<{ configured: boolean; document: DocumentRecord | null }> {
  if (!(await isDatabaseConfigured())) {
    return { configured: false, document: null };
  }

  if (scope.role === "staff" || scope.role === "admin") {
    const res = await executeParameterizedSql(
      `SELECT id, reference_code, bucket, object_key, file_name, mime_type,
              size_bytes, category, owner_email, organization_id, organization_name,
              related_ref, sha256_checksum, uploaded_at
       FROM private.ycs_documents
       WHERE id = $1
       LIMIT 1`,
      [documentId],
      { operation: "get_document_admin" },
    );
    return {
      configured: true,
      document: res.ok && res.rows[0] ? mapDocumentRow(res.rows[0]) : null,
    };
  }

  if (scope.role === "candidate") {
    const res = await executeParameterizedSql(
      `SELECT id, reference_code, bucket, object_key, file_name, mime_type,
              size_bytes, category, owner_email, organization_id, organization_name,
              related_ref, sha256_checksum, uploaded_at
       FROM private.ycs_documents
       WHERE id = $1
         AND LOWER(owner_email) = LOWER($2)
         AND category = 'candidate_cv'
       LIMIT 1`,
      [documentId, scope.email],
      { operation: "get_document_candidate" },
    );
    return {
      configured: true,
      document: res.ok && res.rows[0] ? mapDocumentRow(res.rows[0]) : null,
    };
  }

  if (scope.role === "employer") {
    const orgIds = await dbResolveActiveEmployerOrgIds(scope);
    if (orgIds.length === 0) {
      return { configured: true, document: null };
    }
    const res = await executeParameterizedSql(
      `SELECT d.id, d.reference_code, d.bucket, d.object_key, d.file_name, d.mime_type,
              d.size_bytes, d.category, d.owner_email, d.organization_id, d.organization_name,
              d.related_ref, d.sha256_checksum, d.uploaded_at
       FROM private.ycs_documents d
       WHERE d.id = $1
         AND (
           (d.category = 'compliance_contract' AND d.organization_id = ANY($2::text[]))
           OR (
             d.category = 'candidate_cv'
             AND EXISTS (
               SELECT 1
               FROM private.ycs_applications a
               WHERE LOWER(a.candidate_email) = LOWER(d.owner_email)
                 AND a.stage IN ('Shortlisted', 'Interview Scheduled')
                 AND a.organization_id = ANY($2::text[])
             )
           )
         )
       LIMIT 1`,
      [documentId, orgIds],
      { operation: "get_document_employer" },
    );
    return {
      configured: true,
      document: res.ok && res.rows[0] ? mapDocumentRow(res.rows[0]) : null,
    };
  }

  return { configured: true, document: null };
}

export async function dbGetDocumentById(
  documentId: string,
): Promise<{ configured: boolean; document: DocumentRecord | null }> {
  if (!(await isDatabaseConfigured())) {
    return { configured: false, document: null };
  }
  const res = await executeParameterizedSql(
    `SELECT id, reference_code, bucket, object_key, file_name, mime_type,
            size_bytes, category, owner_email, organization_id, organization_name,
            related_ref, sha256_checksum, uploaded_at
     FROM private.ycs_documents
     WHERE id = $1
     LIMIT 1`,
    [documentId],
    { operation: "get_document_by_id" },
  );
  return {
    configured: true,
    document: res.ok && res.rows[0] ? mapDocumentRow(res.rows[0]) : null,
  };
}

