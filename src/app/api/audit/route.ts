import { NextResponse } from "next/server";
import { listAuditLogs } from "@/modules/platform/store";

export async function GET() {
  return NextResponse.json({ auditLogs: listAuditLogs() });
}
