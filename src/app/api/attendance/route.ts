import { NextRequest, NextResponse } from "next/server";
import {
  hasAllowedRole,
  requireVerifiedSession,
  type SessionPayload,
} from "@/lib/auth/session-auth";
import {
  dbGetAssignmentById,
  dbGetAttendanceRecordById,
  dbGetLeaveRequestById,
  dbListScopedAssignments,
  dbListScopedAttendanceRecords,
  dbListScopedLeaveRequests,
  dbListScopedPayrollRuns,
} from "@/lib/database/scoped-queries";
import {
  databaseErrorResponse,
  executeParameterizedSql,
  isDatabaseConfigured,
  isDatabasePersistenceError,
  mapPayrollRow,
  syncMutationBundleToPostgres,
} from "@/lib/database/ycs-repository";
import { dispatchTransactionalEmail } from "@/lib/notifications/resend-mailer";
import {
  captureWorkspaceSnapshot,
  createLeaveRequest,
  formatPeriodLabelFromIsoDate,
  getLatestAttendanceRecords,
  getLatestAuditLogs,
  getLatestNotifications,
  getLatestOutboxEvents,
  hasEmployerOrganizationAccess,
  listAssignments,
  listAttendanceRecords,
  listAttendanceSummaries,
  listLeaveRequests,
  listWorkerPayslipsForEmail,
  recordAttendanceEntry,
  restoreWorkspaceSnapshot,
  summarizeAssignmentAttendance,
  summarizeAttendanceEntries,
  updateAttendanceEntryStatus,
  updateLeaveRequestStatus,
} from "@/modules/platform/store";
import type {
  AttendanceLedgerRecord,
  AttendanceRecordStatus,
  LeaveRequestStatus,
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

const ALLOWED_ATTENDANCE_STATUSES: readonly AttendanceRecordStatus[] = [
  "Present",
  "Half Day",
  "Absent",
  "On Leave",
  "Pending Review",
];

const ALLOWED_LEAVE_STATUSES: readonly LeaveRequestStatus[] = [
  "Submitted",
  "Under Review",
  "Approved",
  "Rejected",
  "Cancelled",
];

export async function GET(request: NextRequest) {
  const auth = await requireVerifiedSession(request);
  if (!auth.ok) return auth.response;
  const { session } = auth;

  const isStaffOrAdmin = hasAllowedRole(session, ["staff", "admin"]);
  const isEmployer = session.role === "employer";
  const scope = toSessionScope(session);

  const periodLabel =
    request.nextUrl.searchParams.get("periodLabel")?.trim() || "December 2026";
  const payableRaw = Number(request.nextUrl.searchParams.get("payableDays") ?? 26);
  const payableDays =
    Number.isFinite(payableRaw) && payableRaw >= 1 && payableRaw <= 31
      ? Math.round(payableRaw)
      : 26;

  try {
    if (await isDatabaseConfigured()) {
      const [asgRes, attRes, levRes, payRes] = await Promise.all([
        dbListScopedAssignments(scope),
        dbListScopedAttendanceRecords(scope),
        dbListScopedLeaveRequests(scope),
        !isStaffOrAdmin && !isEmployer
          ? dbListScopedPayrollRuns(scope)
          : Promise.resolve(null),
      ]);

      const summaries = asgRes.assignments.map((asg) =>
        summarizeAttendanceEntries({
          assignmentId: asg.id,
          periodLabel,
          payableDays,
          attendanceEntries: attRes.attendanceRecords,
          leaveEntries: levRes.leaveRequests,
        }),
      );

      if (isStaffOrAdmin || isEmployer) {
        return NextResponse.json({
          attendanceRecords: attRes.attendanceRecords,
          leaveRequests: levRes.leaveRequests,
          summaries,
        });
      }

      return NextResponse.json({
        attendanceRecords: attRes.attendanceRecords,
        leaveRequests: levRes.leaveRequests,
        workerAssignments: asgRes.assignments,
        workerPayrollRuns: payRes?.payrollRuns ?? [],
        summaries,
      });
    }
  } catch (error) {
    return databaseErrorResponse(error);
  }

  if (isStaffOrAdmin) {
    return NextResponse.json({
      attendanceRecords: listAttendanceRecords(),
      leaveRequests: listLeaveRequests(),
      summaries: listAttendanceSummaries(periodLabel, payableDays),
    });
  }

  if (isEmployer) {
    const orgAssignments = listAssignments().filter((asg) =>
      hasEmployerOrganizationAccess(scope, asg.organizationId),
    );
    return NextResponse.json({
      attendanceRecords: listAttendanceRecords().filter((rec) =>
        hasEmployerOrganizationAccess(scope, rec.organizationId),
      ),
      leaveRequests: listLeaveRequests().filter((lev) =>
        hasEmployerOrganizationAccess(scope, lev.organizationId),
      ),
      summaries: orgAssignments.map((asg) =>
        summarizeAssignmentAttendance(asg.id, periodLabel, payableDays),
      ),
    });
  }

  const emailLower = session.email.toLowerCase();
  const workerAssignments = listAssignments().filter(
    (asg) => asg.workerEmail?.toLowerCase() === emailLower,
  );
  return NextResponse.json({
    attendanceRecords: listAttendanceRecords().filter(
      (rec) => rec.workerEmail?.toLowerCase() === emailLower,
    ),
    leaveRequests: listLeaveRequests().filter(
      (lev) => lev.requesterEmail.toLowerCase() === emailLower,
    ),
    workerAssignments,
    workerPayrollRuns: listWorkerPayslipsForEmail(session.email),
    summaries: workerAssignments.map((asg) =>
      summarizeAssignmentAttendance(asg.id, periodLabel, payableDays),
    ),
  });
}

export async function POST(request: NextRequest) {
  const auth = await requireVerifiedSession(request);
  if (!auth.ok) return auth.response;
  const { session } = auth;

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

  const assignmentId =
    typeof body.assignmentId === "string" ? body.assignmentId.trim() : "";

  if (body.kind === "leave") {
    if (session.role === "employer") {
      return NextResponse.json(
        { error: "Employers review team leave rather than submitting personal leave." },
        { status: 403 },
      );
    }

    let assignment: Awaited<ReturnType<typeof dbGetAssignmentById>>["assignment"] = null;
    if (dbConfigured) {
      try {
        assignment = assignmentId
          ? (await dbGetAssignmentById(assignmentId)).assignment
          : null;
      } catch (error) {
        return databaseErrorResponse(error);
      }
    } else {
      assignment = listAssignments().find((item) => item.id === assignmentId) ?? null;
    }

    if (!assignment) {
      return NextResponse.json(
        { error: "Select a valid staffing assignment." },
        { status: 400 },
      );
    }

    const isStaffOrAdmin = hasAllowedRole(session, ["staff", "admin"]);
    if (!isStaffOrAdmin) {
      if (assignment.workerEmail?.toLowerCase() !== session.email.toLowerCase()) {
        return NextResponse.json(
          { error: "You can only submit leave requests for your own active assignment." },
          { status: 403 },
        );
      }
    }

    const snapshot = captureWorkspaceSnapshot([
      "leaveRequests",
      "auditLogs",
      "notifications",
      "outboxEvents",
    ]);
    const result = createLeaveRequest({
      assignmentId: assignment.id,
      requesterEmail: isStaffOrAdmin
        ? assignment.workerEmail || session.email
        : session.email,
      leaveType: body.leaveType,
      startDate: body.startDate,
      endDate: body.endDate,
      daysRequested: body.daysRequested,
      reasonSummary: body.reasonSummary,
      ...(dbConfigured ? { assignmentOverride: assignment, skipStoreInsert: true } : {}),
    });

    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }

    try {
      await syncMutationBundleToPostgres({
        leaveRequest: result.record,
        auditLogs: getLatestAuditLogs(1),
        notifications: getLatestNotifications(2),
        outboxEvents: getLatestOutboxEvents(2),
      });
    } catch (error) {
      restoreWorkspaceSnapshot(snapshot);
      return databaseErrorResponse(error);
    }

    return NextResponse.json({ leaveRequest: result.record }, { status: 201 });
  }

  if (!hasAllowedRole(session, ["staff", "admin"])) {
    return NextResponse.json(
      { error: "Only YCS staff or administrators may log verified attendance ledger entries." },
      { status: 403 },
    );
  }

  let assignmentOverride:
    | Awaited<ReturnType<typeof dbGetAssignmentById>>["assignment"]
    | undefined;
  if (dbConfigured) {
    try {
      assignmentOverride = assignmentId
        ? (await dbGetAssignmentById(assignmentId)).assignment
        : null;
    } catch (error) {
      return databaseErrorResponse(error);
    }
  }

  const snapshot = captureWorkspaceSnapshot(["attendanceRecords", "auditLogs"]);
  const result = recordAttendanceEntry({
    assignmentId: body.assignmentId,
    workDate: body.workDate,
    status: body.status,
    source: body.source,
    note: body.note,
    reviewedBy: session.fullName,
    ...(dbConfigured
      ? { assignmentOverride: assignmentOverride ?? null, skipStoreInsert: true }
      : {}),
  });

  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }

  try {
    await syncMutationBundleToPostgres({
      attendance: result.record,
      auditLogs: getLatestAuditLogs(1),
    });
  } catch (error) {
    restoreWorkspaceSnapshot(snapshot);
    return databaseErrorResponse(error);
  }

  return NextResponse.json({ attendanceRecord: result.record }, { status: 201 });
}

export async function PATCH(request: NextRequest) {
  const auth = await requireVerifiedSession(request);
  if (!auth.ok) return auth.response;
  const { session } = auth;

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

  if (body.kind === "leave") {
    const status =
      typeof body.status === "string" ? (body.status as LeaveRequestStatus) : null;
    if (!status || !ALLOWED_LEAVE_STATUSES.includes(status)) {
      return NextResponse.json({ error: "Invalid leave status." }, { status: 400 });
    }

    let existing: Awaited<ReturnType<typeof dbGetLeaveRequestById>>["leaveRequest"] = null;
    try {
      existing = dbConfigured
        ? (await dbGetLeaveRequestById(id)).leaveRequest
        : listLeaveRequests().find((item) => item.id === id) ?? null;
    } catch (error) {
      return databaseErrorResponse(error);
    }

    if (!existing) {
      return NextResponse.json({ error: "Leave request not found." }, { status: 404 });
    }

    const isStaffOrAdmin = hasAllowedRole(session, ["staff", "admin"]);
    if (!isStaffOrAdmin) {
      const isOwner =
        existing.requesterEmail.toLowerCase() === session.email.toLowerCase();
      if (!isOwner || status !== "Cancelled" || existing.status !== "Submitted") {
        return NextResponse.json(
          { error: "Only YCS coordinators may approve or reject leave requests." },
          { status: 403 },
        );
      }
    }

    let lockedPayroll: ReturnType<typeof mapPayrollRow> | null = null;
    let existingAttendanceOnDate = false;
    if (dbConfigured) {
      const periodLabel = formatPeriodLabelFromIsoDate(existing.startDate);
      try {
        const [payRes, attRes] = await Promise.all([
          executeParameterizedSql(
            `SELECT id, reference_code, assignment_id, worker_name, organization_id, client_organization,
                    period_label, payable_days, present_days, gross_inr,
                    deductions_inr, net_payable_inr, status, attendance_source_note, statutory_breakdown
             FROM private.ycs_payroll_runs
             WHERE assignment_id = $1
               AND LOWER(period_label) = LOWER($2)
               AND status = 'Approved'
             LIMIT 1`,
            [existing.assignmentId, periodLabel],
            { operation: "check_locked_payroll_for_leave" },
          ),
          status === "Approved"
            ? executeParameterizedSql<{ id: string }>(
                `SELECT id
                 FROM private.ycs_attendance_records
                 WHERE assignment_id = $1
                   AND work_date = $2::date
                   AND status = 'On Leave'
                 LIMIT 1`,
                [existing.assignmentId, existing.startDate],
                { operation: "check_leave_attendance_entry" },
              )
            : Promise.resolve({ ok: true as const, rows: [] }),
        ]);
        lockedPayroll = payRes.ok && payRes.rows[0] ? mapPayrollRow(payRes.rows[0]) : null;
        existingAttendanceOnDate = attRes.ok && attRes.rows.length > 0;
      } catch (error) {
        return databaseErrorResponse(error);
      }
    }

    let createdAttendance: AttendanceLedgerRecord | undefined;
    const snapshot = captureWorkspaceSnapshot([
      "leaveRequests",
      "attendanceRecords",
      "auditLogs",
      "notifications",
      "outboxEvents",
    ]);
    const updated = updateLeaveRequestStatus(
      id,
      status,
      session.fullName,
      dbConfigured
        ? {
            target: existing,
            lockedPayroll,
            existingAttendanceOnDate,
            skipStoreInsert: true,
            onAttendanceCreated: (att) => {
              createdAttendance = att;
            },
          }
        : undefined,
    );
    if (!updated) {
      return NextResponse.json({ error: "Leave request not found." }, { status: 404 });
    }

    const latestAttendance = dbConfigured
      ? createdAttendance
      : status === "Approved"
        ? getLatestAttendanceRecords(1)[0]
        : undefined;

    try {
      await syncMutationBundleToPostgres({
        leaveRequest: updated,
        attendance: latestAttendance ?? null,
        auditLogs: getLatestAuditLogs(1),
        notifications: getLatestNotifications(2),
        outboxEvents: getLatestOutboxEvents(2),
      });
    } catch (error) {
      restoreWorkspaceSnapshot(snapshot);
      return databaseErrorResponse(error);
    }

    if (isStaffOrAdmin && (updated.status === "Approved" || updated.status === "Rejected")) {
      try {
        await dispatchTransactionalEmail({
          recipientEmail: updated.requesterEmail,
          eventType: "LEAVE_REVIEWED",
          category: "HR",
          targetRef: updated.referenceCode,
          recipientScope: updated.requesterEmail,
          outboxSummary: `Dispatched leave ${updated.status} email for ${updated.referenceCode}.`,
          template: {
            kind: "leave_reviewed",
            recipientName: updated.workerName,
            referenceCode: updated.referenceCode,
            leaveType: updated.leaveType,
            status: updated.status,
          },
          updateExistingOutboxByTargetRef: true,
        });
      } catch (err) {
        if (!isDatabasePersistenceError(err)) {
          // Best-effort email outbox update after leave commit
        }
      }
    }
    return NextResponse.json({ leaveRequest: updated });
  }

  if (!hasAllowedRole(session, ["staff", "admin"])) {
    return NextResponse.json(
      { error: "Only YCS staff or administrators may verify attendance statuses." },
      { status: 403 },
    );
  }

  const status =
    typeof body.status === "string" ? (body.status as AttendanceRecordStatus) : null;
  if (!status || !ALLOWED_ATTENDANCE_STATUSES.includes(status)) {
    return NextResponse.json({ error: "Invalid attendance status." }, { status: 400 });
  }

  let targetOverride:
    | Awaited<ReturnType<typeof dbGetAttendanceRecordById>>["attendanceRecord"]
    | undefined;
  if (dbConfigured) {
    try {
      targetOverride = (await dbGetAttendanceRecordById(id)).attendanceRecord;
    } catch (error) {
      return databaseErrorResponse(error);
    }
  }

  const snapshot = captureWorkspaceSnapshot(["attendanceRecords", "auditLogs"]);
  const updated = updateAttendanceEntryStatus(
    id,
    status,
    session.fullName,
    targetOverride,
  );
  if (!updated) {
    return NextResponse.json({ error: "Attendance record not found." }, { status: 404 });
  }

  try {
    await syncMutationBundleToPostgres({
      attendance: updated,
      auditLogs: getLatestAuditLogs(1),
    });
  } catch (error) {
    restoreWorkspaceSnapshot(snapshot);
    return databaseErrorResponse(error);
  }

  return NextResponse.json({ attendanceRecord: updated });
}
