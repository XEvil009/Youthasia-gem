import { NextRequest, NextResponse } from "next/server";
import { requireVerifiedSession } from "@/lib/auth/session-auth";
import { dbListAuditLogs } from "@/lib/database/scoped-queries";
import { databaseErrorResponse } from "@/lib/database/ycs-repository";
import { listAuditLogs } from "@/modules/platform/store";

export async function GET(request: NextRequest) {
  const auth = await requireVerifiedSession(request, {
    allowedRoles: ["staff", "admin"],
    roleErrorMessage:
      "Governance audit log access is restricted to staff and administrators.",
  });
  if (!auth.ok) return auth.response;

  try {
    const dbRes = await dbListAuditLogs();
    if (dbRes.configured) {
      return NextResponse.json({ auditLogs: dbRes.auditLogs });
    }
  } catch (error) {
    return databaseErrorResponse(error);
  }

  return NextResponse.json({ auditLogs: listAuditLogs() });
}
