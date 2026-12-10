import { NextRequest, NextResponse } from "next/server";
import { requireVerifiedSession } from "@/lib/auth/session-auth";
import {
  hydrateStoreFromPostgres,
  syncAuditLogsToPostgres,
  syncEnquiryToPostgres,
} from "@/lib/database/ycs-repository";
import {
  createEnquiry,
  getLatestAuditLogs,
  listEnquiries,
  updateEnquiryStatus,
} from "@/modules/platform/store";
import type { EnquiryStatus } from "@/modules/platform/types";

const ALLOWED_STATUSES: readonly EnquiryStatus[] = [
  "New",
  "In Review",
  "Responded",
];

export async function GET(request: NextRequest) {
  await hydrateStoreFromPostgres();

  const auth = await requireVerifiedSession(request, {
    allowedRoles: ["staff", "admin"],
    roleErrorMessage:
      "Staff or administrator access required to view enquiries.",
  });
  if (!auth.ok) return auth.response;

  return NextResponse.json({ enquiries: listEnquiries() });
}

export async function POST(request: NextRequest) {
  await hydrateStoreFromPostgres();

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON payload." },
      { status: 400 },
    );
  }

  const result = createEnquiry(body);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }

  await syncEnquiryToPostgres(result.record);
  await syncAuditLogsToPostgres(getLatestAuditLogs(1));

  return NextResponse.json({ enquiry: result.record }, { status: 201 });
}

export async function PATCH(request: NextRequest) {
  await hydrateStoreFromPostgres();

  const auth = await requireVerifiedSession(request, {
    allowedRoles: ["staff", "admin"],
    roleErrorMessage:
      "Staff or administrator access required to update enquiry status.",
  });
  if (!auth.ok) return auth.response;

  let body: { id?: unknown; status?: unknown };
  try {
    body = (await request.json()) as { id?: unknown; status?: unknown };
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON payload." },
      { status: 400 },
    );
  }

  const id = typeof body.id === "string" ? body.id : "";
  const status = typeof body.status === "string" ? (body.status as EnquiryStatus) : null;

  if (!id || !status || !ALLOWED_STATUSES.includes(status)) {
    return NextResponse.json(
      { error: "Valid enquiry id and status are required." },
      { status: 400 },
    );
  }

  const updated = updateEnquiryStatus(id, status);
  if (!updated) {
    return NextResponse.json({ error: "Enquiry not found." }, { status: 404 });
  }

  await syncEnquiryToPostgres(updated);
  await syncAuditLogsToPostgres(getLatestAuditLogs(1));

  return NextResponse.json({ enquiry: updated });
}
