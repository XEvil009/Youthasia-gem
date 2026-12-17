import { NextRequest, NextResponse } from "next/server";
import {
  deleteUserAccountAndData,
  MFA_PROOF_COOKIE_NAME,
  requireVerifiedSession,
} from "@/lib/auth/session-auth";
import {
  databaseErrorResponse,
  isDatabasePersistenceError,
  syncAuditLogsToPostgres,
} from "@/lib/database/ycs-repository";
import { getLatestAuditLogs } from "@/modules/platform/store";

export async function DELETE(request: NextRequest) {
  const auth = await requireVerifiedSession(request);
  if (!auth.ok) {
    return auth.response;
  }

  let body: { currentPassword?: unknown; confirmPhrase?: unknown };
  try {
    body = (await request.json()) as {
      currentPassword?: unknown;
      confirmPhrase?: unknown;
    };
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  let result: Awaited<ReturnType<typeof deleteUserAccountAndData>>;
  try {
    result = await deleteUserAccountAndData({
      session: auth.session,
      currentPassword: body.currentPassword,
      confirmPhrase: body.confirmPhrase,
    });
  } catch (error) {
    if (isDatabasePersistenceError(error)) {
      return databaseErrorResponse(error);
    }
    throw error;
  }

  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }

  try {
    await syncAuditLogsToPostgres(getLatestAuditLogs(1));
  } catch (error) {
    return databaseErrorResponse(error);
  }

  const response = NextResponse.json({
    ok: true,
    deletedUserId: result.deletedUserId,
    deletedDocumentsCount: result.deletedDocumentsCount,
    message:
      "Your YCS account and personal data have been erased or anonymized in compliance with the Digital Personal Data Protection (DPDP) Act.",
  });
  response.cookies.set(MFA_PROOF_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return response;
}
