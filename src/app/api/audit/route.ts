import { NextRequest, NextResponse } from "next/server";
import { requireVerifiedSession } from "@/lib/auth/session-auth";
import { hydrateStoreFromPostgres } from "@/lib/database/ycs-repository";
import { listAuditLogs } from "@/modules/platform/store";

export async function GET(request: NextRequest) {
  await hydrateStoreFromPostgres();

  const auth = await requireVerifiedSession(request, {
    allowedRoles: ["staff", "admin"],
    roleErrorMessage:
      "Governance audit log access is restricted to staff and administrators.",
  });
  if (!auth.ok) return auth.response;

  return NextResponse.json({ auditLogs: listAuditLogs() });
}
