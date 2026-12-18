import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import {
  hasAllowedRole,
  requireVerifiedSession,
  resolveRequestSession,
  type SessionPayload,
} from "@/lib/auth/session-auth";
import {
  dbFindOrganizationById,
  dbGetRequirementById,
  dbListScopedRequirements,
  dbResolveActiveEmployerOrgIds,
} from "@/lib/database/scoped-queries";
import {
  databaseErrorResponse,
  isDatabaseConfigured,
  isDatabasePersistenceError,
  syncMutationBundleToPostgres,
} from "@/lib/database/ycs-repository";
import { guardPublicFormSubmission } from "@/lib/security/public-form-guard";
import {
  captureWorkspaceSnapshot,
  createEmployerRequirement,
  getLatestAuditLogs,
  getLatestNotifications,
  getLatestOutboxEvents,
  hasEmployerOrganizationAccess,
  listEmployerRequirements,
  restoreWorkspaceSnapshot,
  updateEmployerRequirementStatus,
} from "@/modules/platform/store";
import type {
  RequirementReviewStatus,
  SearchSessionScope,
} from "@/modules/platform/types";

const ALLOWED_STATUSES: readonly RequirementReviewStatus[] = [
  "Pending Review",
  "Verified",
  "Approved",
];

function toSessionScope(session: SessionPayload): SearchSessionScope {
  return {
    userId: session.sub,
    email: session.email,
    role: session.role,
    accountStatus: session.accountStatus,
    emailVerified: session.emailVerified,
    organizationId: session.organizationId,
    organizationName: session.organizationName,
    ...(session.memberships ? { organizationMemberships: session.memberships } : {}),
  };
}

export async function GET(request: NextRequest) {
  const auth = await requireVerifiedSession(request);
  if (!auth.ok) return auth.response;
  const { session } = auth;

  if (!hasAllowedRole(session, ["staff", "admin", "employer"])) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }

  const scope = toSessionScope(session);

  try {
    const dbRes = await dbListScopedRequirements(scope);
    if (dbRes.configured) {
      return NextResponse.json({ requirements: dbRes.requirements });
    }
  } catch (error) {
    return databaseErrorResponse(error);
  }

  const allReqs = listEmployerRequirements();
  if (hasAllowedRole(session, ["staff", "admin"])) {
    return NextResponse.json({ requirements: allReqs });
  }

  if (session.accountStatus === "active") {
    return NextResponse.json({
      requirements: allReqs.filter((req) =>
        hasEmployerOrganizationAccess(scope, req.organizationId),
      ),
    });
  }

  return NextResponse.json({
    requirements: allReqs.filter(
      (req) =>
        Boolean(session.organizationId) &&
        req.organizationId === session.organizationId &&
        req.contactEmail.toLowerCase() === session.email.toLowerCase(),
    ),
  });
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

  const session = await resolveRequestSession(request);
  const sessionVerified = Boolean(
    session &&
      session.emailVerified &&
      session.accountStatus !== "suspended" &&
      session.accountStatus !== "pending_verification",
  );

  let guard: Awaited<ReturnType<typeof guardPublicFormSubmission>>;
  try {
    guard = await guardPublicFormSubmission({
      request,
      formKey: "employer_requirement",
      body,
      submitterEmail:
        typeof body.contactEmail === "string" ? body.contactEmail : session?.email,
      sessionVerified,
    });
  } catch (error) {
    if (isDatabasePersistenceError(error)) {
      return databaseErrorResponse(error);
    }
    throw error;
  }
  if (!guard.ok) {
    return NextResponse.json(
      { error: guard.error },
      {
        status: guard.status,
        headers: guard.retryAfterSeconds
          ? { "Retry-After": String(guard.retryAfterSeconds) }
          : undefined,
      },
    );
  }

  let dbConfigured = false;
  try {
    dbConfigured = await isDatabaseConfigured();
  } catch (error) {
    return databaseErrorResponse(error);
  }

  let organizationId: string;
  let organizationName = body.organizationName;

  if (
    session &&
    session.role === "employer" &&
    session.emailVerified &&
    session.accountStatus !== "suspended"
  ) {
    let resolvedOrgId = session.organizationId;
    if (dbConfigured && session.accountStatus === "active") {
      try {
        const activeOrgIds = await dbResolveActiveEmployerOrgIds(toSessionScope(session));
        if (resolvedOrgId && activeOrgIds.includes(resolvedOrgId)) {
          // Keep requested/session primary org
        } else if (activeOrgIds[0]) {
          resolvedOrgId = activeOrgIds[0];
        }
      } catch (error) {
        return databaseErrorResponse(error);
      }
    }

    if (resolvedOrgId) {
      organizationId = resolvedOrgId;
      if (dbConfigured) {
        try {
          const org = (await dbFindOrganizationById(resolvedOrgId)).organization;
          if (org?.displayName) {
            organizationName = org.displayName;
          } else if (session.organizationName) {
            organizationName = session.organizationName;
          }
        } catch (error) {
          return databaseErrorResponse(error);
        }
      } else if (session.organizationName) {
        organizationName = session.organizationName;
      }
    } else {
      organizationId = `org-intake-${randomUUID()}`;
    }
  } else if (
    session &&
    hasAllowedRole(session, ["staff", "admin"]) &&
    typeof body.organizationId === "string" &&
    body.organizationId.trim()
  ) {
    organizationId = body.organizationId.trim();
  } else {
    organizationId = `org-intake-${randomUUID()}`;
  }

  const snapshot = captureWorkspaceSnapshot(["requirements", "auditLogs"]);
  const result = createEmployerRequirement({
    ...body,
    organizationId,
    organizationName,
    ...(dbConfigured ? { skipStoreInsert: true } : {}),
  });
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

  let targetOverride:
    | Awaited<ReturnType<typeof dbGetRequirementById>>["requirement"]
    | undefined;
  try {
    if (await isDatabaseConfigured()) {
      targetOverride = (await dbGetRequirementById(id)).requirement;
    }
  } catch (error) {
    return databaseErrorResponse(error);
  }

  const snapshot = captureWorkspaceSnapshot([
    "requirements",
    "auditLogs",
    "notifications",
    "outboxEvents",
  ]);
  const updated = updateEmployerRequirementStatus(id, status, targetOverride);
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
