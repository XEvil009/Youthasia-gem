import { NextRequest, NextResponse } from "next/server";
import { hasAllowedRole, resolveRequestSession } from "@/lib/auth/session-auth";
import { dispatchTransactionalEmail } from "@/lib/notifications/resend-mailer";
import {
  createLeaveRequest,
  listAssignments,
  listAttendanceRecords,
  listAttendanceSummaries,
  listLeaveRequests,
  listWorkerPayslipsForEmail,
  recordAttendanceEntry,
  summarizeAssignmentAttendance,
  updateAttendanceEntryStatus,
  updateLeaveRequestStatus,
} from "@/modules/platform/store";
import type {
  AttendanceRecordStatus,
  LeaveRequestStatus,
} from "@/modules/platform/types";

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
  const session = await resolveRequestSession(request);
  if (!session) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }
  if (session.accountStatus === "suspended") {
    return NextResponse.json({ error: "Account suspended." }, { status: 403 });
  }

  const periodLabel =
    request.nextUrl.searchParams.get("periodLabel")?.trim() || "December 2026";
  const payableRaw = Number(request.nextUrl.searchParams.get("payableDays") ?? 26);
  const payableDays =
    Number.isFinite(payableRaw) && payableRaw >= 1 && payableRaw <= 31
      ? Math.round(payableRaw)
      : 26;

  if (hasAllowedRole(session, ["staff", "admin"])) {
    return NextResponse.json({
      attendanceRecords: listAttendanceRecords(),
      leaveRequests: listLeaveRequests(),
      summaries: listAttendanceSummaries(periodLabel, payableDays),
    });
  }

  if (session.role === "employer") {
    if (session.accountStatus !== "active" || !session.organizationName) {
      return NextResponse.json({
        attendanceRecords: [],
        leaveRequests: [],
        summaries: [],
      });
    }
    const org = session.organizationName.toLowerCase();
    const orgAssignments = listAssignments().filter(
      (asg) => asg.clientOrganization.toLowerCase() === org,
    );
    return NextResponse.json({
      attendanceRecords: listAttendanceRecords().filter(
        (rec) => rec.clientOrganization.toLowerCase() === org,
      ),
      leaveRequests: listLeaveRequests().filter(
        (lev) => lev.clientOrganization.toLowerCase() === org,
      ),
      summaries: orgAssignments.map((asg) =>
        summarizeAssignmentAttendance(asg.id, periodLabel, payableDays),
      ),
    });
  }

  // Candidate / deployed worker self-service scope strictly matched to session email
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
  const session = await resolveRequestSession(request);
  if (!session) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }
  if (session.accountStatus === "suspended") {
    return NextResponse.json({ error: "Account suspended." }, { status: 403 });
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  if (body.kind === "leave") {
    if (session.role === "employer") {
      return NextResponse.json(
        { error: "Employers review team leave rather than submitting personal leave." },
        { status: 403 },
      );
    }

    const assignmentId =
      typeof body.assignmentId === "string" ? body.assignmentId.trim() : "";
    const assignment = listAssignments().find((item) => item.id === assignmentId);
    if (!assignment) {
      return NextResponse.json(
        { error: "Select a valid staffing assignment." },
        { status: 400 },
      );
    }

    const isStaffOrAdmin = hasAllowedRole(session, ["staff", "admin"]);
    if (!isStaffOrAdmin) {
      // Candidate self-service: strict ownership check prevents targeting another worker's assignment
      if (assignment.workerEmail?.toLowerCase() !== session.email.toLowerCase()) {
        return NextResponse.json(
          { error: "You can only submit leave requests for your own active assignment." },
          { status: 403 },
        );
      }
    }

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
    });

    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }
    return NextResponse.json({ leaveRequest: result.record }, { status: 201 });
  }

  // Recording attendance register entries is strictly staff/admin privileged
  if (!hasAllowedRole(session, ["staff", "admin"])) {
    return NextResponse.json(
      { error: "Only YCS staff or administrators may log verified attendance ledger entries." },
      { status: 403 },
    );
  }

  const result = recordAttendanceEntry({
    assignmentId: body.assignmentId,
    workDate: body.workDate,
    status: body.status,
    source: body.source,
    note: body.note,
    reviewedBy: session.fullName,
  });

  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }
  return NextResponse.json({ attendanceRecord: result.record }, { status: 201 });
}

export async function PATCH(request: NextRequest) {
  const session = await resolveRequestSession(request);
  if (!session) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }
  if (session.accountStatus === "suspended") {
    return NextResponse.json({ error: "Account suspended." }, { status: 403 });
  }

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

  if (body.kind === "leave") {
    const status =
      typeof body.status === "string" ? (body.status as LeaveRequestStatus) : null;
    if (!status || !ALLOWED_LEAVE_STATUSES.includes(status)) {
      return NextResponse.json({ error: "Invalid leave status." }, { status: 400 });
    }

    const existing = listLeaveRequests().find((item) => item.id === id);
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

    const updated = updateLeaveRequestStatus(id, status, session.fullName);
    if (!updated) {
      return NextResponse.json({ error: "Leave request not found." }, { status: 404 });
    }
    if (isStaffOrAdmin && (updated.status === "Approved" || updated.status === "Rejected")) {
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

  const updated = updateAttendanceEntryStatus(id, status, session.fullName);
  if (!updated) {
    return NextResponse.json({ error: "Attendance record not found." }, { status: 404 });
  }
  return NextResponse.json({ attendanceRecord: updated });
}
