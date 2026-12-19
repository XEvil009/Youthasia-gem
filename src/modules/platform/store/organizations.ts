import type {
  OrganizationMembershipRecord,
  OrganizationMembershipState,
  OrganizationRecord,
  OrganizationStatus,
  OrganizationVerificationStatus,
  SearchSessionScope,
} from "../types";
import {
  getOrganizationStore,
  getMembershipStore,
  nextEntityId,
} from "./state";

export function listOrganizations(): OrganizationRecord[] {
  return getOrganizationStore().map((item) => ({ ...item }));
}

export function getOrganizationById(id: string): OrganizationRecord | null {
  const clean = id.trim();
  if (!clean) return null;
  const found = getOrganizationStore().find((item) => item.id === clean);
  return found ? { ...found } : null;
}

export function createOrganizationRecord(input: {
  id?: string;
  displayName: string;
  legalName?: string;
  status?: OrganizationStatus;
  verificationStatus?: OrganizationVerificationStatus;
  createdByUserId?: string;
}): OrganizationRecord {
  const cleanName = input.displayName.trim();
  const id = input.id?.trim() || nextEntityId("org");
  const existing = getOrganizationStore().find((item) => item.id === id);
  if (existing) {
    return { ...existing };
  }
  const record: OrganizationRecord = {
    id,
    displayName: cleanName,
    legalName: input.legalName?.trim() || cleanName,
    status: input.status ?? "pending_review",
    verificationStatus: input.verificationStatus ?? "pending",
    ...(input.createdByUserId ? { createdByUserId: input.createdByUserId } : {}),
    createdAt: new Date().toISOString(),
  };
  getOrganizationStore().unshift(record);
  return { ...record };
}

export function updateOrganizationStatus(
  id: string,
  updates: {
    status?: OrganizationStatus;
    verificationStatus?: OrganizationVerificationStatus;
  },
  targetOverride?: OrganizationRecord | null,
): OrganizationRecord | null {
  const target =
    targetOverride !== undefined
      ? targetOverride
        ? { ...targetOverride }
        : null
      : getOrganizationStore().find((item) => item.id === id.trim()) ?? null;
  if (!target) return null;
  if (updates.status) target.status = updates.status;
  if (updates.verificationStatus) target.verificationStatus = updates.verificationStatus;
  return { ...target };
}

export function listOrganizationMemberships(
  userId?: string,
): OrganizationMembershipRecord[] {
  const cleanUserId = userId?.trim();
  return getMembershipStore()
    .filter((item) => (cleanUserId ? item.userId === cleanUserId : true))
    .map((item) => ({ ...item }));
}

export function setOrganizationMembership(input: {
  organizationId: string;
  userId: string;
  memberRole?: "employer_admin" | "employer_member";
  status: OrganizationMembershipState;
}): OrganizationMembershipRecord {
  const orgId = input.organizationId.trim();
  const userId = input.userId.trim();
  const nowIso = new Date().toISOString();
  const store = getMembershipStore();
  const existing = store.find(
    (item) => item.organizationId === orgId && item.userId === userId,
  );
  if (existing) {
    if (input.memberRole) existing.memberRole = input.memberRole;
    existing.status = input.status;
    existing.updatedAt = nowIso;
    return { ...existing };
  }
  const record: OrganizationMembershipRecord = {
    id: nextEntityId("mem"),
    organizationId: orgId,
    userId,
    memberRole: input.memberRole ?? "employer_admin",
    status: input.status,
    createdAt: nowIso,
    updatedAt: nowIso,
  };
  store.unshift(record);
  return { ...record };
}

export function getActiveEmployerOrganizationIds(
  scope: SearchSessionScope,
): Set<string> {
  const allowed = new Set<string>();
  if (
    scope.role !== "employer" ||
    scope.accountStatus !== "active" ||
    scope.emailVerified === false
  ) {
    return allowed;
  }

  const candidateOrgIds: string[] = [];
  if (Array.isArray(scope.organizationMemberships)) {
    for (const mem of scope.organizationMemberships) {
      if (mem.status === "active" && mem.organizationId.trim()) {
        candidateOrgIds.push(mem.organizationId.trim());
      }
    }
  } else if (scope.userId) {
    const storeMemberships = getMembershipStore().filter(
      (item) => item.userId === scope.userId,
    );
    if (storeMemberships.length > 0) {
      for (const mem of storeMemberships) {
        if (mem.status === "active" && mem.organizationId.trim()) {
          candidateOrgIds.push(mem.organizationId.trim());
        }
      }
    } else if (scope.organizationId?.trim()) {
      candidateOrgIds.push(scope.organizationId.trim());
    }
  } else if (scope.organizationId?.trim()) {
    candidateOrgIds.push(scope.organizationId.trim());
  }

  const orgStore = getOrganizationStore();
  for (const orgId of candidateOrgIds) {
    const org = orgStore.find((item) => item.id === orgId);
    if (org && org.status !== "active") {
      continue;
    }
    allowed.add(orgId);
  }
  return allowed;
}

export function hasEmployerOrganizationAccess(
  scope: SearchSessionScope,
  targetOrgId?: string | null,
): boolean {
  const cleanTarget = targetOrgId?.trim();
  if (!cleanTarget) return false;
  return getActiveEmployerOrganizationIds(scope).has(cleanTarget);
}
