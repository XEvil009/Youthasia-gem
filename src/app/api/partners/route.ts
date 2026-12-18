import { NextRequest, NextResponse } from "next/server";
import { requireVerifiedSession } from "@/lib/auth/session-auth";
import {
  dbGetPartnerById,
  dbListPartners,
} from "@/lib/database/scoped-queries";
import {
  databaseErrorResponse,
  isDatabaseConfigured,
  syncMutationBundleToPostgres,
} from "@/lib/database/ycs-repository";
import {
  captureWorkspaceSnapshot,
  createPartnerReferral,
  getLatestAuditLogs,
  listPartners,
  restoreWorkspaceSnapshot,
  updatePartnerStatus,
} from "@/modules/platform/store";
import type { PartnerStatus } from "@/modules/platform/types";

const ALLOWED_STATUSES: readonly PartnerStatus[] = [
  "Pending Review",
  "Approved",
  "Paused",
];

export async function GET(request: NextRequest) {
  const auth = await requireVerifiedSession(request, {
    allowedRoles: ["staff", "admin"],
    roleErrorMessage:
      "Staff or administrator access required for partner referral governance.",
  });
  if (!auth.ok) return auth.response;

  try {
    const dbRes = await dbListPartners();
    if (dbRes.configured) {
      return NextResponse.json({ partners: dbRes.partners });
    }
  } catch (error) {
    return databaseErrorResponse(error);
  }

  return NextResponse.json({ partners: listPartners() });
}

export async function POST(request: NextRequest) {
  const auth = await requireVerifiedSession(request, {
    allowedRoles: ["staff", "admin"],
    roleErrorMessage: "Only YCS staff or administrators may log partner referrals.",
  });
  if (!auth.ok) return auth.response;

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  let dbConfigured = false;
  try {
    dbConfigured = await isDatabaseConfigured();
  } catch (error) {
    return databaseErrorResponse(error);
  }

  const snapshot = captureWorkspaceSnapshot(["partners", "auditLogs"]);
  const result = createPartnerReferral({
    ...body,
    ...(dbConfigured ? { skipStoreInsert: true } : {}),
  });
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }

  try {
    await syncMutationBundleToPostgres({
      partner: result.record,
      auditLogs: getLatestAuditLogs(1),
    });
  } catch (error) {
    restoreWorkspaceSnapshot(snapshot);
    return databaseErrorResponse(error);
  }

  return NextResponse.json({ partner: result.record }, { status: 201 });
}

export async function PATCH(request: NextRequest) {
  const auth = await requireVerifiedSession(request, {
    allowedRoles: ["staff", "admin"],
    roleErrorMessage: "Only YCS staff or administrators may update partner status.",
  });
  if (!auth.ok) return auth.response;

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

  let targetOverride:
    | Awaited<ReturnType<typeof dbGetPartnerById>>["partner"]
    | undefined;
  try {
    if (await isDatabaseConfigured()) {
      targetOverride = (await dbGetPartnerById(id)).partner;
    }
  } catch (error) {
    return databaseErrorResponse(error);
  }

  const snapshot = captureWorkspaceSnapshot(["partners", "auditLogs"]);
  const updated = updatePartnerStatus(id, status, targetOverride);
  if (!updated) {
    return NextResponse.json({ error: "Partner record not found." }, { status: 404 });
  }

  try {
    await syncMutationBundleToPostgres({
      partner: updated,
      auditLogs: getLatestAuditLogs(1),
    });
  } catch (error) {
    restoreWorkspaceSnapshot(snapshot);
    return databaseErrorResponse(error);
  }

  return NextResponse.json({ partner: updated });
}
