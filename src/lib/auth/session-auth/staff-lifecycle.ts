import "server-only";

import { randomBytes, randomInt } from "node:crypto";
import { dbConsumeStaffInvite, dbCreateAuthAccount, dbFindStaffInviteByTokenHash, dbGetOrganizationById, dbInsertStaffInvite, dbListAuthAccounts, dbListStaffInvites, dbSetUserOrganizationMembership, dbUpdateAuthAccountOrganization, dbUpdateAuthAccountStatus, dbUpdateOrganizationAndMembershipStatus, isDatabaseConfigured } from "@/lib/database/ycs-repository";
import { getOrganizationById, setOrganizationMembership, updateOrganizationStatus } from "@/modules/platform/store";
import type { OrganizationMembershipState } from "@/modules/platform/types";
import { createSupabaseAdminClient, isSupabaseAuthConfigured } from "@/lib/supabase/admin";
import { createClient as createSupabaseServerClient } from "@/lib/supabase/server";
import { VALID_EMAIL_RE, MAX_EMAIL_FAILURES, getUserStore, getInviteStore, sha256InviteHash, attachEmployerMemberships, listAllSupabaseUsers, checkRateLimit, recordRateLimitFailure, clearRateLimit, type AccountVerificationState, type AuthUserRecord, type SessionMembershipSummary, type PublicAuthUser, type StaffInviteRecord, hashPassword, mapSupabaseUserToPublicAuthUser } from "./shared";
import { signSessionToken, toPublicUser } from "./tokens";
import { findFallbackAccountByEmail, isEmailRegistered } from "./accounts-bootstrap";
/* ==================== STAFF INVITATIONS & ACCOUNT LIFECYCLE ==================== */

export async function createStaffInvitation(input: {
  email?: unknown;
  invitedByEmail: string;
}): Promise<
  | { ok: true; invite: Omit<StaffInviteRecord, "tokenHash">; inviteToken: string }
  | { ok: false; error: string }
> {
  const email =
    typeof input.email === "string" ? input.email.trim().toLowerCase() : "";
  if (!VALID_EMAIL_RE.test(email)) {
    return { ok: false, error: "Valid staff email address is required." };
  }

  const rawToken = randomBytes(20).toString("hex");
  const record: StaffInviteRecord = {
    id: `inv-stf-${Date.now()}-${randomInt(100, 999)}`,
    email,
    role: "staff",
    organizationName: "Youthasia Consultancy Services",
    tokenHash: sha256InviteHash(rawToken),
    createdByEmail: input.invitedByEmail,
    expiresAt: new Date(Date.now() + 7 * 86400000).toISOString(),
    consumedAt: null,
  };

  if (await isDatabaseConfigured()) {
    const persisted = await dbInsertStaffInvite(record);
    if (!persisted) {
      return { ok: false, error: "Unable to persist staff invitation." };
    }
  } else {
    getInviteStore().unshift(record);
  }

  const { tokenHash: _omit, ...safeInvite } = record;
  void _omit;
  return { ok: true, invite: safeInvite, inviteToken: rawToken };
}

export async function listStaffInvitations(): Promise<
  Omit<StaffInviteRecord, "tokenHash">[]
> {
  const invites = (await isDatabaseConfigured())
    ? ((await dbListStaffInvites()) ?? [])
    : getInviteStore();
  return invites.map(({ tokenHash: _omit, ...rest }) => {
    void _omit;
    return rest;
  });
}

export async function acceptStaffInvitation(input: {
  token?: unknown;
  fullName?: unknown;
  password?: unknown;
  clientIpKey?: string;
}): Promise<
  | { ok: true; user: PublicAuthUser; token: string | null }
  | { ok: false; status: number; error: string; retryAfterSeconds?: number }
> {
  const ipKey = input.clientIpKey || "local";
  const ipLimit = await checkRateLimit(`invite:ip:${ipKey}`);
  if (!ipLimit.allowed) {
    return {
      ok: false,
      status: 429,
      retryAfterSeconds: ipLimit.retryAfterSeconds,
      error: "Too many invitation acceptance attempts. Please try again later.",
    };
  }

  const rawToken = typeof input.token === "string" ? input.token.trim() : "";
  const fullName =
    typeof input.fullName === "string" ? input.fullName.trim() : "";
  const password = typeof input.password === "string" ? input.password : "";

  if (rawToken.length < 16) {
    return { ok: false, status: 400, error: "Valid invitation token is required." };
  }
  if (fullName.length < 2) {
    return { ok: false, status: 400, error: "Full name is required." };
  }
  if (password.length < 8) {
    return {
      ok: false,
      status: 400,
      error: "Staff password must be at least 8 characters.",
    };
  }

  const tokenHash = sha256InviteHash(rawToken);
  const dbActive = await isDatabaseConfigured();
  const invite = dbActive
    ? await dbFindStaffInviteByTokenHash(tokenHash)
    : (getInviteStore().find((item) => item.tokenHash === tokenHash) ?? null);

  if (!invite) {
    await recordRateLimitFailure(`invite:ip:${ipKey}`, MAX_EMAIL_FAILURES);
    return { ok: false, status: 404, error: "Invitation token not found." };
  }
  if (invite.consumedAt) {
    return { ok: false, status: 409, error: "Invitation has already been used." };
  }
  if (invite.expiresAt < new Date().toISOString()) {
    return { ok: false, status: 410, error: "Invitation token has expired." };
  }

  if (isSupabaseAuthConfigured()) {
    const admin = createSupabaseAdminClient();
    if (!admin) {
      return {
        ok: false,
        status: 503,
        error: "SUPABASE_SERVICE_ROLE_KEY is required on the server to activate staff invitations.",
      };
    }

    if (await isEmailRegistered(invite.email)) {
      return {
        ok: false,
        status: 409,
        error: "An account already exists for this invited email.",
      };
    }

    if (dbActive) {
      const consumed = await dbConsumeStaffInvite(invite.id);
      if (!consumed) {
        return {
          ok: false,
          status: 409,
          error: "Invitation has already been used or expired.",
        };
      }
    } else {
      invite.consumedAt = new Date().toISOString();
    }

    const { data: created, error: createError } = await admin.auth.admin.createUser({
      email: invite.email,
      password,
      email_confirm: true,
      user_metadata: {
        full_name: fullName,
        organization_name: invite.organizationName,
      },
      app_metadata: {
        ycs_role: "staff",
        account_status: "active",
        ycs_org_id: "org-ycs-internal",
      },
    });
    if (createError || !created.user) {
      return {
        ok: false,
        status: createError?.message.toLowerCase().includes("already") ? 409 : 500,
        error: createError?.message ?? "Unable to create Supabase staff account.",
      };
    }

    const supabase = await createSupabaseServerClient();
    const { data: signInData } = await supabase.auth.signInWithPassword({
      email: invite.email,
      password,
    });

    await clearRateLimit(`invite:ip:${ipKey}`);
    return {
      ok: true,
      user: mapSupabaseUserToPublicAuthUser(signInData.user ?? created.user),
      token: signInData.session?.access_token ?? null,
    };
  }

  if (await findFallbackAccountByEmail(invite.email)) {
    return {
      ok: false,
      status: 409,
      error: "An account already exists for this invited email.",
    };
  }

  const record: AuthUserRecord = {
    id: `usr-staff-${Date.now()}-${randomInt(100, 999)}`,
    email: invite.email,
    fullName,
    organizationId: "org-ycs-internal",
    organizationName: invite.organizationName,
    role: "staff",
    accountStatus: "active",
    emailVerified: true,
    passwordHash: hashPassword(password),
    verificationCodeHash: null,
    verificationExpiresAt: null,
    verificationAttempts: 0,
    createdAt: new Date().toISOString(),
  };

  if (dbActive) {
    const consumed = await dbConsumeStaffInvite(invite.id);
    if (!consumed) {
      return { ok: false, status: 409, error: "Invitation has already been used or expired." };
    }
    const created = await dbCreateAuthAccount(record);
    if (!created.ok) {
      return {
        ok: false,
        status: created.conflict ? 409 : 500,
        error: created.conflict
          ? "An account already exists for this invited email."
          : "Unable to create staff account.",
      };
    }
  } else {
    invite.consumedAt = new Date().toISOString();
    getUserStore().unshift(record);
  }

  await clearRateLimit(`invite:ip:${ipKey}`);

  const publicUser = toPublicUser(record);
  return {
    ok: true,
    user: publicUser,
    token: signSessionToken(publicUser),
  };
}

export async function listRegisteredAccounts(): Promise<PublicAuthUser[]> {
  if (isSupabaseAuthConfigured()) {
    const users = (await listAllSupabaseUsers()) ?? [];
    const mapped = users
      .map(mapSupabaseUserToPublicAuthUser)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return Promise.all(mapped.map(attachEmployerMemberships));
  }

  if (await isDatabaseConfigured()) {
    const rows = (await dbListAuthAccounts()) ?? [];
    return Promise.all(rows.map((r) => attachEmployerMemberships(toPublicUser(r))));
  }
  return Promise.all(getUserStore().map((r) => attachEmployerMemberships(toPublicUser(r))));
}

export async function assignUserOrganizationMembership(input: {
  organizationId: string;
  userId: string;
  memberRole?: "employer_admin" | "employer_member";
  status: OrganizationMembershipState;
}): Promise<SessionMembershipSummary | null> {
  const orgId = input.organizationId.trim();
  const userId = input.userId.trim();
  if (!orgId || !userId) return null;

  const dbConfigured = await isDatabaseConfigured();
  const org = dbConfigured
    ? ((await dbGetOrganizationById(orgId)) ?? getOrganizationById(orgId))
    : getOrganizationById(orgId);
  if (!org) return null;

  const membership = setOrganizationMembership({
    organizationId: orgId,
    userId,
    memberRole: input.memberRole ?? "employer_member",
    status: input.status,
  });

  if (dbConfigured) {
    const persisted = await dbSetUserOrganizationMembership(membership);
    if (!persisted) return null;
  }

  return {
    organizationId: membership.organizationId,
    status: membership.status,
  };
}

export async function updateRegisteredAccountStatus(
  userId: string,
  accountStatus: AccountVerificationState,
  targetOrganizationId?: string,
): Promise<PublicAuthUser | null> {
  const cleanTargetOrgId = targetOrganizationId?.trim();
  const dbConfigured = await isDatabaseConfigured();

  let targetOrgRecord: ReturnType<typeof getOrganizationById> = null;
  if (cleanTargetOrgId) {
    targetOrgRecord = dbConfigured
      ? ((await dbGetOrganizationById(cleanTargetOrgId)) ?? getOrganizationById(cleanTargetOrgId))
      : getOrganizationById(cleanTargetOrgId);
    if (!targetOrgRecord) {
      return null;
    }
  }

  const membershipStatus: OrganizationMembershipState =
    accountStatus === "active"
      ? "active"
      : accountStatus === "suspended"
        ? "suspended"
        : "pending";
  const orgStatus =
    accountStatus === "active"
      ? "active"
      : accountStatus === "suspended"
        ? "suspended"
        : "pending_review";
  const verificationStatus =
    accountStatus === "active"
      ? "verified"
      : accountStatus === "suspended"
        ? "rejected"
        : "pending";

  if (isSupabaseAuthConfigured()) {
    const admin = createSupabaseAdminClient();
    if (!admin) return null;

    const { data: existing, error: fetchError } = await admin.auth.admin.getUserById(userId);
    if (fetchError || !existing.user) return null;

    const resolvedOrgId =
      cleanTargetOrgId ||
      (typeof existing.user.app_metadata?.ycs_org_id === "string"
        ? existing.user.app_metadata.ycs_org_id.trim()
        : "");

    const { data: updated, error: updateError } = await admin.auth.admin.updateUserById(
      userId,
      {
        ...(targetOrgRecord
          ? {
              user_metadata: {
                ...existing.user.user_metadata,
                organization_name: targetOrgRecord.displayName,
              },
            }
          : {}),
        app_metadata: {
          ...existing.user.app_metadata,
          account_status: accountStatus,
          ...(resolvedOrgId ? { ycs_org_id: resolvedOrgId } : {}),
        },
        ban_duration: accountStatus === "suspended" ? "876000h" : "none",
      },
    );
    if (updateError || !updated.user) return null;

    if (accountStatus === "suspended" && typeof admin.auth.admin.signOut === "function") {
      await admin.auth.admin.signOut(userId, "global").catch(() => undefined);
    }

    const mapped = mapSupabaseUserToPublicAuthUser(updated.user);
    if (mapped.role === "employer" && resolvedOrgId) {
      if (cleanTargetOrgId) {
        const mem = setOrganizationMembership({
          organizationId: resolvedOrgId,
          userId,
          memberRole: "employer_member",
          status: membershipStatus,
        });
        if (dbConfigured) await dbSetUserOrganizationMembership(mem);
      } else {
        updateOrganizationStatus(resolvedOrgId, { status: orgStatus, verificationStatus });
        setOrganizationMembership({
          organizationId: resolvedOrgId,
          userId,
          status: membershipStatus,
        });
        if (dbConfigured) {
          await dbUpdateOrganizationAndMembershipStatus({
            organizationId: resolvedOrgId,
            userId,
            organizationStatus: orgStatus,
            verificationStatus,
            membershipStatus,
          });
        }
      }
    }
    return attachEmployerMemberships(mapped);
  }

  let updatedUser: AuthUserRecord | null = null;
  if (dbConfigured) {
    if (cleanTargetOrgId && targetOrgRecord) {
      await dbUpdateAuthAccountOrganization(
        userId,
        cleanTargetOrgId,
        targetOrgRecord.displayName,
      );
    }
    const dbRow = await dbUpdateAuthAccountStatus(userId, accountStatus);
    updatedUser = dbRow ?? null;
  } else {
    const user = getUserStore().find((u) => u.id === userId);
    if (user) {
      if (cleanTargetOrgId && targetOrgRecord) {
        user.organizationId = cleanTargetOrgId;
        user.organizationName = targetOrgRecord.displayName;
      }
      user.accountStatus = accountStatus;
      if (accountStatus === "suspended") {
        user.tokenVersion = (user.tokenVersion ?? 1) + 1;
      }
      updatedUser = user;
    }
  }

  if (!updatedUser) return null;

  const effectiveOrgId = cleanTargetOrgId || updatedUser.organizationId;
  if (updatedUser.role === "employer" && effectiveOrgId) {
    if (cleanTargetOrgId) {
      const mem = setOrganizationMembership({
        organizationId: effectiveOrgId,
        userId,
        memberRole: "employer_member",
        status: membershipStatus,
      });
      if (dbConfigured) await dbSetUserOrganizationMembership(mem);
    } else {
      updateOrganizationStatus(effectiveOrgId, { status: orgStatus, verificationStatus });
      setOrganizationMembership({
        organizationId: effectiveOrgId,
        userId,
        status: membershipStatus,
      });
      if (dbConfigured) {
        await dbUpdateOrganizationAndMembershipStatus({
          organizationId: effectiveOrgId,
          userId,
          organizationStatus: orgStatus,
          verificationStatus,
          membershipStatus,
        });
      }
    }
  }

  return attachEmployerMemberships(toPublicUser(updatedUser));
}

