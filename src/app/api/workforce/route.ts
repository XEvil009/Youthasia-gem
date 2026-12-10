import { NextRequest, NextResponse } from "next/server";
import { hasAllowedRole, requireVerifiedSession } from "@/lib/auth/session-auth";
import {
  hydrateStoreFromPostgres,
  syncAssignmentToPostgres,
  syncAuditLogsToPostgres,
  syncNotificationsToPostgres,
  syncOutboxEventsToPostgres,
  syncPayrollToPostgres,
} from "@/lib/database/ycs-repository";
import {
  createAssignment,
  createPayrollRun,
  getLatestAuditLogs,
  getLatestNotifications,
  getLatestOutboxEvents,
  listAssignments,
  listPayrollRuns,
  updateAssignmentStatus,
  updatePayrollStatus,
} from "@/modules/platform/store";
import type { AssignmentStatus, PayrollStatus } from "@/modules/platform/types";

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
  await hydrateStoreFromPostgres();

  const auth = await requireVerifiedSession(request);
  if (!auth.ok) return auth.response;
  const { session } = auth;

  if (hasAllowedRole(session, ["staff", "admin"])) {
    return NextResponse.json({
      assignments: listAssignments(),
      payrollRuns: listPayrollRuns(),
    });
  }

  if (session.role === "employer") {
    if (session.accountStatus !== "active" || !session.organizationName) {
      return NextResponse.json({ assignments: [], payrollRuns: [] });
    }
    const org = session.organizationName.toLowerCase();
    return NextResponse.json({
      assignments: listAssignments().filter(
        (asg) => asg.clientOrganization.toLowerCase() === org,
      ),
      payrollRuns: listPayrollRuns().filter(
        (pay) => pay.clientOrganization.toLowerCase() === org,
      ),
    });
  }

  return NextResponse.json({ error: "Forbidden." }, { status: 403 });
}

export async function POST(request: NextRequest) {
  await hydrateStoreFromPostgres();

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

  if (body.kind === "payroll") {
    const result = createPayrollRun(body);
    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }
    await syncPayrollToPostgres(result.record);
    await syncAuditLogsToPostgres(getLatestAuditLogs(1));
    return NextResponse.json({ payrollRun: result.record }, { status: 201 });
  }

  const result = createAssignment(body);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }
  await syncAssignmentToPostgres(result.record);
  await syncAuditLogsToPostgres(getLatestAuditLogs(1));
  return NextResponse.json({ assignment: result.record }, { status: 201 });
}

export async function PATCH(request: NextRequest) {
  await hydrateStoreFromPostgres();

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

  if (body.kind === "payroll") {
    const status =
      typeof body.status === "string" ? (body.status as PayrollStatus) : null;
    if (!status || !ALLOWED_PAYROLL_STATUSES.includes(status)) {
      return NextResponse.json({ error: "Invalid payroll status." }, { status: 400 });
    }
    const updated = updatePayrollStatus(id, status);
    if (!updated) {
      return NextResponse.json({ error: "Payroll record not found." }, { status: 404 });
    }
    await syncPayrollToPostgres(updated);
    await syncAuditLogsToPostgres(getLatestAuditLogs(1));
    if (status === "Approved") {
      await syncNotificationsToPostgres(getLatestNotifications(2));
      await syncOutboxEventsToPostgres(getLatestOutboxEvents(2));
    }
    return NextResponse.json({ payrollRun: updated });
  }

  const status =
    typeof body.status === "string" ? (body.status as AssignmentStatus) : null;
  if (!status || !ALLOWED_ASSIGNMENT_STATUSES.includes(status)) {
    return NextResponse.json({ error: "Invalid assignment status." }, { status: 400 });
  }
  const updated = updateAssignmentStatus(id, status);
  if (!updated) {
    return NextResponse.json({ error: "Assignment not found." }, { status: 404 });
  }
  await syncAssignmentToPostgres(updated);
  await syncAuditLogsToPostgres(getLatestAuditLogs(1));
  return NextResponse.json({ assignment: updated });
}
