import { NextRequest, NextResponse } from "next/server";
import { hasAllowedRole, requireVerifiedSession } from "@/lib/auth/session-auth";
import {
  databaseErrorResponse,
  hydrateDomainsFromPostgres,
  syncMutationBundleToPostgres,
} from "@/lib/database/ycs-repository";
import {
  captureWorkspaceSnapshot,
  createEmployerRequirement,
  getLatestAuditLogs,
  getLatestNotifications,
  getLatestOutboxEvents,
  listEmployerRequirements,
  restoreWorkspaceSnapshot,
  updateEmployerRequirementStatus,
} from "@/modules/platform/store";
import type { RequirementReviewStatus } from "@/modules/platform/types";

const ALLOWED_STATUSES: readonly RequirementReviewStatus[] = [
  "Pending Review",
  "Verified",
  "Approved",
];

export async function GET(request: NextRequest) {
  const auth = await requireVerifiedSession(request);
  if (!auth.ok) return auth.response;
  const { session } = auth;

  try {
    await hydrateDomainsFromPostgres(["requirements"]);
  } catch (error) {
    return databaseErrorResponse(error);
  }

  const allReqs = listEmployerRequirements();
  if (hasAllowedRole(session, ["staff", "admin"])) {
    return NextResponse.json({ requirements: allReqs });
  }

  if (session.role === "employer") {
    const org = session.organizationName.toLowerCase();
    return NextResponse.json({
      requirements: allReqs.filter(
        (req) =>
          req.contactEmail.toLowerCase() === session.email ||
          (org.length > 0 && req.organizationName.toLowerCase() === org),
      ),
    });
  }

  return NextResponse.json({ error: "Forbidden." }, { status: 403 });
}

export async function POST(request: NextRequest) {
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON payload." },
      { status: 400 },
    );
  }

  const snapshot = captureWorkspaceSnapshot(["requirements", "auditLogs"]);
  const result = createEmployerRequirement(body);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }

  try {
    await syncMutationBundleToPostgres({
      requirement: result.record,
      auditLogs: getLatestAuditLogs(1),
    });
  } catch (error) {
    restoreWorkspaceSnapshot(snapshot);
    return databaseErrorResponse(error);
  }

  return NextResponse.json({ requirement: result.record }, { status: 201 });
}

export async function PATCH(request: NextRequest) {
  const auth = await requireVerifiedSession(request, {
    allowedRoles: ["staff", "admin"],
    roleErrorMessage: "Only YCS staff or administrators may verify hiring mandates.",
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
  const status =
    typeof body.status === "string" ? (body.status as RequirementReviewStatus) : null;

  if (!id || !status || !ALLOWED_STATUSES.includes(status)) {
    return NextResponse.json(
      { error: "Valid requirement id and status are required." },
      { status: 400 },
    );
  }

  try {
    await hydrateDomainsFromPostgres(["requirements"]);
  } catch (error) {
    return databaseErrorResponse(error);
  }

  const snapshot = captureWorkspaceSnapshot([
    "requirements",
    "auditLogs",
    "notifications",
    "outboxEvents",
  ]);
  const updated = updateEmployerRequirementStatus(id, status);
  if (!updated) {
    return NextResponse.json(
      { error: "Hiring requirement not found." },
      { status: 404 },
    );
  }

  try {
    await syncMutationBundleToPostgres({
      requirement: updated,
      auditLogs: getLatestAuditLogs(1),
      notifications: getLatestNotifications(2),
      outboxEvents: getLatestOutboxEvents(2),
    });
  } catch (error) {
    restoreWorkspaceSnapshot(snapshot);
    return databaseErrorResponse(error);
  }

  return NextResponse.json({ requirement: updated });
}
