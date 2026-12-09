import { NextRequest, NextResponse } from "next/server";
import { hasAllowedRole, resolveRequestSession } from "@/lib/auth/session-auth";
import { listAuditLogs } from "@/modules/platform/store";

export async function GET(request: NextRequest) {
  const session = await resolveRequestSession(request);
  if (!session) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }
  if (!hasAllowedRole(session, ["staff", "admin"])) {
    return NextResponse.json(
      { error: "Governance audit log access is restricted to staff and administrators." },
      { status: 403 },
    );
  }
  return NextResponse.json({ auditLogs: listAuditLogs() });
}
