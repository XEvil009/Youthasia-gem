import "server-only";

import { executeParameterizedSql, isDatabaseConfigured } from "@/lib/database/ycs-repository";
import { mapOrganizationRow } from "./mappers";
import type { OrganizationRecord, SearchSessionScope } from "@/modules/platform/types";
/* ==================== TENANT MEMBERSHIP RESOLUTION (ORG-ID ONLY) ==================== */

export async function dbResolveActiveEmployerOrgIds(
  scope: SearchSessionScope,
): Promise<string[]> {
  if (scope.role !== "employer") return [];

  const orgIds = new Set<string>();
  if (scope.userId) {
    const res = await executeParameterizedSql<{ id: string }>(
      `SELECT o.id
       FROM private.ycs_organizations o
       JOIN private.ycs_organization_memberships m
         ON m.organization_id = o.id
       WHERE m.user_id = $1
         AND m.status = 'active'
         AND o.status = 'active'`,
      [scope.userId],
      { operation: "resolve_employer_org_memberships" },
    );
    if (res.ok) {
      for (const row of res.rows) {
        if (row.id) orgIds.add(String(row.id));
      }
      if (orgIds.size > 0) {
        return [...orgIds];
      }
    }
  }

  // Fallback for primary active session org bound cleanly by organizationId
  const candidateIds = new Set<string>();
  for (const mem of scope.organizationMemberships ?? []) {
    if (mem.status === "active" && mem.organizationId) {
      candidateIds.add(mem.organizationId);
    }
  }
  if (scope.organizationId && scope.accountStatus === "active") {
    candidateIds.add(scope.organizationId);
  }
  if (candidateIds.size === 0) return [];

  const verifyRes = await executeParameterizedSql<{ id: string }>(
    `SELECT id
     FROM private.ycs_organizations
     WHERE id = ANY($1::text[])
       AND status = 'active'`,
    [[...candidateIds]],
    { operation: "verify_employer_org_status" },
  );
  if (!verifyRes.ok) return [];
  return verifyRes.rows.map((r) => String(r.id));
}

export async function dbListScopedOrganizations(
  scope: SearchSessionScope,
): Promise<{ configured: boolean; organizations: OrganizationRecord[] }> {
  if (!(await isDatabaseConfigured())) {
    return { configured: false, organizations: [] };
  }

  if (scope.role === "staff" || scope.role === "admin") {
    const res = await executeParameterizedSql(
      `SELECT id, display_name, legal_name, status, verification_status,
              created_by_user_id, created_at
       FROM private.ycs_organizations
       ORDER BY created_at DESC`,
      [],
      { operation: "list_all_organizations" },
    );
    return {
      configured: true,
      organizations: res.ok ? res.rows.map(mapOrganizationRow) : [],
    };
  }

  if (scope.role === "employer") {
    const orgIds = await dbResolveActiveEmployerOrgIds(scope);
    if (orgIds.length === 0) {
      return { configured: true, organizations: [] };
    }
    const res = await executeParameterizedSql(
      `SELECT id, display_name, legal_name, status, verification_status,
              created_by_user_id, created_at
       FROM private.ycs_organizations
       WHERE id = ANY($1::text[])
       ORDER BY created_at DESC`,
      [orgIds],
      { operation: "list_scoped_organizations" },
    );
    return {
      configured: true,
      organizations: res.ok ? res.rows.map(mapOrganizationRow) : [],
    };
  }

  return { configured: true, organizations: [] };
}

export async function dbFindOrganizationById(
  orgId: string,
): Promise<{ configured: boolean; organization: OrganizationRecord | null }> {
  if (!(await isDatabaseConfigured())) {
    return { configured: false, organization: null };
  }
  const res = await executeParameterizedSql(
    `SELECT id, display_name, legal_name, status, verification_status,
            created_by_user_id, created_at
     FROM private.ycs_organizations
     WHERE id = $1
     LIMIT 1`,
    [orgId],
    { operation: "find_organization_by_id" },
  );
  return {
    configured: true,
    organization: res.ok && res.rows[0] ? mapOrganizationRow(res.rows[0]) : null,
  };
}

