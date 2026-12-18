import { NextRequest, NextResponse } from "next/server";
import {
  hasAllowedRole,
  requireVerifiedSession,
  type SessionPayload,
} from "@/lib/auth/session-auth";
import {
  dbComputeAssignmentAttendanceSummary,
  dbFindOrganizationById,
  dbGetAssignmentById,
  dbGetPayrollRunById,
  dbListScopedAssignments,
  dbListScopedPayrollRuns,
} from "@/lib/database/scoped-queries";
import {
  databaseErrorResponse,
  isDatabaseConfigured,
  syncMutationBundleToPostgres,
} from "@/lib/database/ycs-repository";
import {
  captureWorkspaceSnapshot,
  createAssignment,
  createPayrollRun,
  getLatestAuditLogs,
  getLatestNotifications,
  getLatestOutboxEvents,
  hasEmployerOrganizationAccess,
  listAssignments,
  listPayrollRuns,
  restoreWorkspaceSnapshot,
  updateAssignmentStatus,
  updatePayrollStatus,
} from "@/modules/platform/store";
import type {
  AssignmentStatus,
  PayrollStatus,
  SearchSessionScope,
} from "@/modules/platform/types";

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

const ALLOWED_ASSIGNMENT_STATUSES: readonly AssignmentStatus[] = [
  "Onboarding",
  "Active",
  "Completed",
];

const ALLOWED_PAYROLL_STATUSES: readonly PayrollStatus[] = [
  "Draft",
  "Verified",
  "Approved",
];

export async function GET(request: NextRequest) {
  const auth = await requireVerifiedSession(request);
  if (!auth.ok) return auth.response;
  const { session } = auth;

  if (!hasAllowedRole(session, ["staff", "admin", "employer"])) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }

  const scope = toSessionScope(session);

  try {
    if (await isDatabaseConfigured()) {
      const [asgRes, payRes] = await Promise.all([
        dbListScopedAssignments(scope),
        dbListScopedPayrollRuns(scope),
      ]);
      return NextResponse.json({
        assignments: asgRes.assignments,
        payrollRuns: payRes.payrollRuns,
      });
    }
  } catch (error) {
    return databaseErrorResponse(error);
  }

  if (hasAllowedRole(session, ["staff", "admin"])) {
    return NextResponse.json({
      assignments: listAssignments(),
      payrollRuns: listPayrollRuns(),
    });
  }

  return NextResponse.json({
    assignments: listAssignments().filter((asg) =>
      hasEmployerOrganizationAccess(scope, asg.organizationId),
    ),
    payrollRuns: listPayrollRuns().filter((pay) =>
      hasEmployerOrganizationAccess(scope, pay.organizationId),
    ),
  });
}

export async function POST(request: NextRequest) {
  const auth = await requireVerifiedSession(request, {
    allowedRoles: ["staff", "admin"],
    roleErrorMessage:
      "Only YCS staff or administrators may manage workforce assignments and payroll.",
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

  if (body.kind === "payroll") {
    let assignmentOverride:
      | Awaited<ReturnType<typeof dbGetAssignmentById>>["assignment"]
      | undefined;
    let attendanceSummaryOverride:
      | Awaited<ReturnType<typeof dbComputeAssignmentAttendanceSummary>>["summary"]
      | undefined;

    if (dbConfigured) {
      const assignmentId =
        typeof body.assignmentId === "string" ? body.assignmentId.trim() : "";
      const periodLabel =
        typeof body.periodLabel === "string" && body.periodLabel.trim()
          ? body.periodLabel.trim()
          : "December 2026";
      const payableDays = Number.isInteger(Number(body.payableDays))
        ? Number(body.payableDays)
        : 26;

      try {
        const asgRes = await dbGetAssignmentById(assignmentId);
        assignmentOverride = asgRes.assignment;
        if (assignmentOverride && body.useAttendanceLedger === true) {
          const sumRes = await dbComputeAssignmentAttendanceSummary(
            assignmentOverride.id,
            periodLabel,
            payableDays,
          );
          attendanceSummaryOverride = sumRes.summary;
        }
      } catch (error) {
        return databaseErrorResponse(error);
      }
    }

    const snapshot = captureWorkspaceSnapshot(["payrollRuns", "auditLogs"]);
    const result = createPayrollRun({
      ...body,
      ...(dbConfigured
        ? {
            assignmentOverride: assignmentOverride ?? undefined,
            attendanceSummaryOverride: attendanceSummaryOverride ?? undefined,
            skipStoreInsert: true,
          }
        : {}),
    });
    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }

    try {
      await syncMutationBundleToPostgres({
        payroll: result.record,
        auditLogs: getLatestAuditLogs(1),
      });
    } catch (error) {
      restoreWorkspaceSnapshot(snapshot);
      return databaseErrorResponse(error);
    }

    return NextResponse.json({ payrollRun: result.record }, { status: 201 });
  }

  let organizationOverride:
    | Awaited<ReturnType<typeof dbFindOrganizationById>>["organization"]
    | undefined;
  if (dbConfigured) {
    const organizationId =
      typeof body.organizationId === "string" && body.organizationId.trim()
        ? body.organizationId.trim()
        : "";
    if (organizationId) {
      try {
        organizationOverride = (await dbFindOrganizationById(organizationId)).organization;
      } catch (error) {
        return databaseErrorResponse(error);
      }
    }
  }

  const snapshot = captureWorkspaceSnapshot(["assignments", "auditLogs"]);
  const result = createAssignment({
    ...body,
    ...(dbConfigured
      ? { organizationOverride: organizationOverride ?? null, skipStoreInsert: true }
      : {}),
  });
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }

  try {
    await syncMutationBundleToPostgres({
      assignment: result.record,
      auditLogs: getLatestAuditLogs(1),
    });
  } catch (error) {
    restoreWorkspaceSnapshot(snapshot);
    return databaseErrorResponse(error);
  }

  return NextResponse.json({ assignment: result.record }, { status: 201 });
}

export async function PATCH(request: NextRequest) {
  const auth = await requireVerifiedSession(request, {
    allowedRoles: ["staff", "admin"],
    roleErrorMessage:
      "Only YCS staff or administrators may update workforce or payroll statuses.",
  });
  if (!auth.ok) return auth.response;

  let body: { kind?: unknown; id?: unknown; status?: unknown };
  try {
    body = (await request.json()) as { kind?: unknown; id?: unknown; status?: unknown };
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const id = typeof body.id === "string" ? body.id : "";
  if (!id) {
    return NextResponse.json({ error: "Valid record id is required." }, { status: 400 });
  }

  let dbConfigured = false;
  try {
    dbConfigured = await isDatabaseConfigured();
  } catch (error) {
    return databaseErrorResponse(error);
  }

  if (body.kind === "payroll") {
    const status =
      typeof body.status === "string" ? (body.status as PayrollStatus) : null;
    if (!status || !ALLOWED_PAYROLL_STATUSES.includes(status)) {
      return NextResponse.json({ error: "Invalid payroll status." }, { status: 400 });
    }

    let overrides:
      | {
          target: Awaited<ReturnType<typeof dbGetPayrollRunById>>["payrollRun"];
          assignment: Awaited<ReturnType<typeof dbGetAssignmentById>>["assignment"];
        }
      | undefined;

    if (dbConfigured) {
      try {
        const payRes = await dbGetPayrollRunById(id);
        const asg = payRes.payrollRun
          ? (await dbGetAssignmentById(payRes.payrollRun.assignmentId)).assignment
          : null;
        overrides = {
          target: payRes.payrollRun,
          assignment: asg,
        };
      } catch (error) {
        return databaseErrorResponse(error);
      }
    }

    const snapshot = captureWorkspaceSnapshot([
      "payrollRuns",
      "auditLogs",
      "notifications",
      "outboxEvents",
    ]);
    const updated = updatePayrollStatus(id, status, overrides);
    if (!updated) {
      return NextResponse.json({ error: "Payroll record not found." }, { status: 404 });
    }

    try {
      await syncMutationBundleToPostgres({
        payroll: updated,
        auditLogs: getLatestAuditLogs(1),
        notifications:
          status === "Verified" || status === "Approved"
            ? getLatestNotifications(2)
            : undefined,
        outboxEvents:
          status === "Verified" || status === "Approved"
            ? getLatestOutboxEvents(2)
            : undefined,
      });
    } catch (error) {
      restoreWorkspaceSnapshot(snapshot);
      return databaseErrorResponse(error);
    }

    return NextResponse.json({ payrollRun: updated });
  }

  const status =
    typeof body.status === "string" ? (body.status as AssignmentStatus) : null;
  if (!status || !ALLOWED_ASSIGNMENT_STATUSES.includes(status)) {
    return NextResponse.json({ error: "Invalid assignment status." }, { status: 400 });
  }

  let assignmentOverride:
    | Awaited<ReturnType<typeof dbGetAssignmentById>>["assignment"]
    | undefined;
  if (dbConfigured) {
    try {
      assignmentOverride = (await dbGetAssignmentById(id)).assignment;
    } catch (error) {
      return databaseErrorResponse(error);
    }
  }

  const snapshot = captureWorkspaceSnapshot(["assignments", "auditLogs"]);
  const updated = updateAssignmentStatus(id, status, assignmentOverride);
  if (!updated) {
    return NextResponse.json({ error: "Assignment not found." }, { status: 404 });
  }

  try {
    await syncMutationBundleToPostgres({
      assignment: updated,
      auditLogs: getLatestAuditLogs(1),
    });
  } catch (error) {
    restoreWorkspaceSnapshot(snapshot);
    return databaseErrorResponse(error);
  }

  return NextResponse.json({ assignment: updated });
}
