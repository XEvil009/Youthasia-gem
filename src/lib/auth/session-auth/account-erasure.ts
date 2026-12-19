import "server-only";

import { dbCountOtherActiveAdmins, dbEraseUserPersonalData, isDatabaseConfigured } from "@/lib/database/ycs-repository";
import { eraseUserPersonalDataFromStore, recordAuditEvent } from "@/modules/platform/store";
import { createSupabaseAdminClient, isSupabaseAuthConfigured } from "@/lib/supabase/admin";
import { createClient as createSupabaseServerClient } from "@/lib/supabase/server";
import { globalForAuth, getUserStore, getMemoryRateStore, isSupabaseUserSuspended, listAllSupabaseUsers, type SessionPayload, verifyPassword } from "./shared";
import { findFallbackAccountById } from "./accounts-bootstrap";
export async function deleteUserAccountAndData(input: {
  session: SessionPayload;
  currentPassword?: unknown;
  confirmPhrase?: unknown;
}): Promise<
  | { ok: true; deletedUserId: string; deletedDocumentsCount: number }
  | { ok: false; status: number; error: string }
> {
  const { session } = input;
  const confirmPhrase =
    typeof input.confirmPhrase === "string" ? input.confirmPhrase.trim() : "";
  const currentPassword =
    typeof input.currentPassword === "string" ? input.currentPassword : "";

  if (confirmPhrase !== "DELETE MY ACCOUNT") {
    return {
      ok: false,
      status: 400,
      error: 'Type "DELETE MY ACCOUNT" to confirm permanent personal data erasure.',
    };
  }
  if (!currentPassword) {
    return {
      ok: false,
      status: 400,
      error: "Current password is required to delete your account.",
    };
  }
  if (session.sub === "usr-env-admin") {
    return {
      ok: false,
      status: 403,
      error: "Environment-configured administrator accounts cannot be deleted through self-service.",
    };
  }

  if (session.role === "admin") {
    let otherActiveAdmins = 0;
    if (isSupabaseAuthConfigured()) {
      const users = (await listAllSupabaseUsers()) ?? [];
      otherActiveAdmins = users.filter(
        (u) =>
          u.id !== session.sub &&
          u.app_metadata?.ycs_role === "admin" &&
          !isSupabaseUserSuspended(u),
      ).length;
    } else if (await isDatabaseConfigured()) {
      otherActiveAdmins = (await dbCountOtherActiveAdmins(session.sub)) ?? 0;
    } else {
      otherActiveAdmins = getUserStore().filter(
        (u) =>
          u.id !== session.sub &&
          u.role === "admin" &&
          u.accountStatus !== "suspended",
      ).length;
    }
    if (otherActiveAdmins === 0) {
      return {
        ok: false,
        status: 409,
        error: "Cannot delete the last remaining active administrator account.",
      };
    }
  }

  if (isSupabaseAuthConfigured()) {
    const supabase = await createSupabaseServerClient();
    const { data: pwCheck, error: pwErr } = await supabase.auth.signInWithPassword({
      email: session.email,
      password: currentPassword,
    });
    if (pwErr || !pwCheck.user || pwCheck.user.id !== session.sub) {
      return { ok: false, status: 401, error: "Current password is incorrect." };
    }
  } else {
    const user = await findFallbackAccountById(session.sub);
    if (!user) {
      return { ok: false, status: 404, error: "Account not found." };
    }
    if (!verifyPassword(currentPassword, user.passwordHash)) {
      return { ok: false, status: 401, error: "Current password is incorrect." };
    }
  }

  const deletedDocObjects: { bucket: string; objectKey: string }[] = [];
  if (await isDatabaseConfigured()) {
    const dbErased = await dbEraseUserPersonalData({
      userId: session.sub,
      email: session.email,
    });
    if (dbErased === undefined) {
      return { ok: false, status: 500, error: "Unable to erase database records for this account." };
    }
    deletedDocObjects.push(...dbErased.deletedDocumentKeys);
  }

  const storeErased = eraseUserPersonalDataFromStore({
    userId: session.sub,
    email: session.email,
  });
  for (const item of storeErased.deletedDocumentKeys) {
    if (
      !deletedDocObjects.some(
        (existing) => existing.bucket === item.bucket && existing.objectKey === item.objectKey,
      )
    ) {
      deletedDocObjects.push(item);
    }
  }

  // Remove fallback in-memory user record if present
  if (globalForAuth.__ycsAuthUsers) {
    globalForAuth.__ycsAuthUsers = globalForAuth.__ycsAuthUsers.filter(
      (u) => u.id !== session.sub,
    );
  }

  const cleanEmail = session.email.trim().toLowerCase();
  const rateStore = getMemoryRateStore();
  for (const key of [
    `login:email:${cleanEmail}`,
    `otp:user:${session.sub}`,
    `otp:user:${cleanEmail}`,
    `pwdreset:email:${cleanEmail}`,
    `pwdreset_req:email:${cleanEmail}`,
    `mfa:user:${session.sub}`,
  ]) {
    rateStore.delete(key);
  }

  const admin = createSupabaseAdminClient();
  if (admin && deletedDocObjects.length > 0) {
    const byBucket = new Map<string, string[]>();
    for (const doc of deletedDocObjects) {
      const list = byBucket.get(doc.bucket) ?? [];
      list.push(doc.objectKey);
      byBucket.set(doc.bucket, list);
    }
    for (const [bucket, keys] of byBucket.entries()) {
      await admin.storage.from(bucket).remove(keys).catch(() => undefined);
    }
  }

  if (isSupabaseAuthConfigured()) {
    if (admin) {
      const { error: delErr } = await admin.auth.admin.deleteUser(session.sub);
      if (delErr) {
        return { ok: false, status: 500, error: "Unable to delete Supabase authentication account." };
      }
    }
    const supabase = await createSupabaseServerClient();
    await supabase.auth.signOut().catch(() => undefined);
  }

  recordAuditEvent(
    "Privacy Governance",
    "DPDP_ACCOUNT_DELETED",
    session.sub,
    `Completed DPDP account erasure and anonymization for ${session.sub}.`,
  );

  return {
    ok: true,
    deletedUserId: session.sub,
    deletedDocumentsCount: deletedDocObjects.length,
  };
}

