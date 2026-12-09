import { NextRequest, NextResponse } from "next/server";
import { hasAllowedRole, resolveRequestSession } from "@/lib/auth/session-auth";
import {
  createPartnerReferral,
  listPartners,
  updatePartnerStatus,
} from "@/modules/platform/store";
import type { PartnerStatus } from "@/modules/platform/types";

const ALLOWED_STATUSES: readonly PartnerStatus[] = [
  "Pending Review",
  "Approved",
  "Paused",
];

export async function GET(request: NextRequest) {
  const session = await resolveRequestSession(request);
  if (!session) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }
  if (!hasAllowedRole(session, ["staff", "admin"])) {
    return NextResponse.json(
      { error: "Staff or administrator access required for partner referral governance." },
      { status: 403 },
    );
  }
  return NextResponse.json({ partners: listPartners() });
}

export async function POST(request: NextRequest) {
  const session = await resolveRequestSession(request);
  if (!session) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }
  if (!hasAllowedRole(session, ["staff", "admin"])) {
    return NextResponse.json(
      { error: "Only YCS staff or administrators may log partner referrals." },
      { status: 403 },
    );
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const result = createPartnerReferral(body);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }

  return NextResponse.json({ partner: result.record }, { status: 201 });
}

export async function PATCH(request: NextRequest) {
  const session = await resolveRequestSession(request);
  if (!session) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }
  if (!hasAllowedRole(session, ["staff", "admin"])) {
    return NextResponse.json(
      { error: "Only YCS staff or administrators may update partner status." },
      { status: 403 },
    );
  }

  let body: { id?: unknown; status?: unknown };
  try {
    body = (await request.json()) as { id?: unknown; status?: unknown };
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const id = typeof body.id === "string" ? body.id : "";
  const status = typeof body.status === "string" ? (body.status as PartnerStatus) : null;

  if (!id || !status || !ALLOWED_STATUSES.includes(status)) {
    return NextResponse.json(
      { error: "Valid partner id and status are required." },
      { status: 400 },
    );
  }

  const updated = updatePartnerStatus(id, status);
  if (!updated) {
    return NextResponse.json({ error: "Partner record not found." }, { status: 404 });
  }

  return NextResponse.json({ partner: updated });
}
