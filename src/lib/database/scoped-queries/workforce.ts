import "server-only";

import { executeParameterizedSql, isDatabaseConfigured, mapPayrollRow } from "@/lib/database/ycs-repository";
import { mapAssignmentRow, mapAttendanceRow, mapLeaveRow } from "./mappers";
import { dbResolveActiveEmployerOrgIds } from "./organizations";
import { summarizeAttendanceEntries } from "@/modules/platform/store";
import type { AssignmentAttendanceSummary, AttendanceLedgerRecord, LeaveRequestRecord, PayrollRecord, SearchSessionScope, StaffingAssignmentRecord } from "@/modules/platform/types";
/* ==================== WORKFORCE, ATTENDANCE, LEAVE & PAYROLL ==================== */

export async function dbListScopedAssignments(
  scope: SearchSessionScope,
): Promise<{ configured: boolean; assignments: StaffingAssignmentRecord[] }> {
  if (!(await isDatabaseConfigured())) {
    return { configured: false, assignments: [] };
  }

  if (scope.role === "staff" || scope.role === "admin") {
    const res = await executeParameterizedSql(
      `SELECT id, reference_code, worker_name, worker_email, organization_id, client_organization,
              role_title, worksite_city, employer_of_record_note, start_date,
              monthly_gross_inr, status
       FROM private.ycs_staffing_assignments
       ORDER BY start_date DESC`,
      [],
      { operation: "list_all_assignments" },
    );
    return {
      configured: true,
      assignments: res.ok ? res.rows.map(mapAssignmentRow) : [],
    };
  }

  if (scope.role === "employer") {
    const orgIds = await dbResolveActiveEmployerOrgIds(scope);
    if (orgIds.length === 0) {
      return { configured: true, assignments: [] };
    }
    const res = await executeParameterizedSql(
      `SELECT id, reference_code, worker_name, worker_email, organization_id, client_organization,
              role_title, worksite_city, employer_of_record_note, start_date,
              monthly_gross_inr, status
       FROM private.ycs_staffing_assignments
       WHERE organization_id = ANY($1::text[])
       ORDER BY start_date DESC`,
      [orgIds],
      { operation: "list_employer_assignments" },
    );
    return {
      configured: true,
      assignments: res.ok ? res.rows.map(mapAssignmentRow) : [],
    };
  }

  const res = await executeParameterizedSql(
    `SELECT id, reference_code, worker_name, worker_email, organization_id, client_organization,
            role_title, worksite_city, employer_of_record_note, start_date,
            monthly_gross_inr, status
     FROM private.ycs_staffing_assignments
     WHERE LOWER(worker_email) = LOWER($1)
     ORDER BY start_date DESC`,
    [scope.email],
    { operation: "list_worker_assignments" },
  );
  return {
    configured: true,
    assignments: res.ok ? res.rows.map(mapAssignmentRow) : [],
  };
}

export async function dbGetAssignmentById(
  id: string,
): Promise<{ configured: boolean; assignment: StaffingAssignmentRecord | null }> {
  if (!(await isDatabaseConfigured())) {
    return { configured: false, assignment: null };
  }
  const res = await executeParameterizedSql(
    `SELECT id, reference_code, worker_name, worker_email, organization_id, client_organization,
            role_title, worksite_city, employer_of_record_note, start_date,
            monthly_gross_inr, status
     FROM private.ycs_staffing_assignments
     WHERE id = $1
     LIMIT 1`,
    [id],
    { operation: "get_assignment_by_id" },
  );
  return {
    configured: true,
    assignment: res.ok && res.rows[0] ? mapAssignmentRow(res.rows[0]) : null,
  };
}

export async function dbListScopedAttendanceRecords(
  scope: SearchSessionScope,
): Promise<{ configured: boolean; attendanceRecords: AttendanceLedgerRecord[] }> {
  if (!(await isDatabaseConfigured())) {
    return { configured: false, attendanceRecords: [] };
  }

  if (scope.role === "staff" || scope.role === "admin") {
    const res = await executeParameterizedSql(
      `SELECT id, reference_code, assignment_id, worker_name, worker_email,
              organization_id, client_organization, period_label, work_date, status, source,
              note, reviewed_by, updated_at
       FROM private.ycs_attendance_records
       ORDER BY updated_at DESC`,
      [],
      { operation: "list_all_attendance" },
    );
    return {
      configured: true,
      attendanceRecords: res.ok ? res.rows.map(mapAttendanceRow) : [],
    };
  }

  if (scope.role === "employer") {
    const orgIds = await dbResolveActiveEmployerOrgIds(scope);
    if (orgIds.length === 0) {
      return { configured: true, attendanceRecords: [] };
    }
    const res = await executeParameterizedSql(
      `SELECT id, reference_code, assignment_id, worker_name, worker_email,
              organization_id, client_organization, period_label, work_date, status, source,
              note, reviewed_by, updated_at
       FROM private.ycs_attendance_records
       WHERE organization_id = ANY($1::text[])
       ORDER BY updated_at DESC`,
      [orgIds],
      { operation: "list_employer_attendance" },
    );
    return {
      configured: true,
      attendanceRecords: res.ok ? res.rows.map(mapAttendanceRow) : [],
    };
  }

  const res = await executeParameterizedSql(
    `SELECT id, reference_code, assignment_id, worker_name, worker_email,
            organization_id, client_organization, period_label, work_date, status, source,
            note, reviewed_by, updated_at
     FROM private.ycs_attendance_records
     WHERE LOWER(worker_email) = LOWER($1)
     ORDER BY updated_at DESC`,
    [scope.email],
    { operation: "list_worker_attendance" },
  );
  return {
    configured: true,
    attendanceRecords: res.ok ? res.rows.map(mapAttendanceRow) : [],
  };
}

export async function dbGetAttendanceRecordById(
  id: string,
): Promise<{ configured: boolean; attendanceRecord: AttendanceLedgerRecord | null }> {
  if (!(await isDatabaseConfigured())) {
    return { configured: false, attendanceRecord: null };
  }
  const res = await executeParameterizedSql(
    `SELECT id, reference_code, assignment_id, worker_name, worker_email,
            organization_id, client_organization, period_label, work_date, status, source,
            note, reviewed_by, updated_at
     FROM private.ycs_attendance_records
     WHERE id = $1
     LIMIT 1`,
    [id],
    { operation: "get_attendance_by_id" },
  );
  return {
    configured: true,
    attendanceRecord: res.ok && res.rows[0] ? mapAttendanceRow(res.rows[0]) : null,
  };
}

export async function dbListScopedLeaveRequests(
  scope: SearchSessionScope,
): Promise<{ configured: boolean; leaveRequests: LeaveRequestRecord[] }> {
  if (!(await isDatabaseConfigured())) {
    return { configured: false, leaveRequests: [] };
  }

  if (scope.role === "staff" || scope.role === "admin") {
    const res = await executeParameterizedSql(
      `SELECT id, reference_code, assignment_id, requester_email, worker_name,
              organization_id, client_organization, leave_type, start_date, end_date,
              days_requested, reason_summary, status, reviewed_by, reviewed_at, created_at
       FROM private.ycs_leave_requests
       ORDER BY created_at DESC`,
      [],
      { operation: "list_all_leave_requests" },
    );
    return {
      configured: true,
      leaveRequests: res.ok ? res.rows.map(mapLeaveRow) : [],
    };
  }

  if (scope.role === "employer") {
    const orgIds = await dbResolveActiveEmployerOrgIds(scope);
    if (orgIds.length === 0) {
      return { configured: true, leaveRequests: [] };
    }
    const res = await executeParameterizedSql(
      `SELECT id, reference_code, assignment_id, requester_email, worker_name,
              organization_id, client_organization, leave_type, start_date, end_date,
              days_requested, reason_summary, status, reviewed_by, reviewed_at, created_at
       FROM private.ycs_leave_requests
       WHERE organization_id = ANY($1::text[])
       ORDER BY created_at DESC`,
      [orgIds],
      { operation: "list_employer_leave_requests" },
    );
    return {
      configured: true,
      leaveRequests: res.ok ? res.rows.map(mapLeaveRow) : [],
    };
  }

  const res = await executeParameterizedSql(
    `SELECT id, reference_code, assignment_id, requester_email, worker_name,
            organization_id, client_organization, leave_type, start_date, end_date,
            days_requested, reason_summary, status, reviewed_by, reviewed_at, created_at
     FROM private.ycs_leave_requests
     WHERE LOWER(requester_email) = LOWER($1)
     ORDER BY created_at DESC`,
    [scope.email],
    { operation: "list_worker_leave_requests" },
  );
  return {
    configured: true,
    leaveRequests: res.ok ? res.rows.map(mapLeaveRow) : [],
  };
}

export async function dbGetLeaveRequestById(
  id: string,
): Promise<{ configured: boolean; leaveRequest: LeaveRequestRecord | null }> {
  if (!(await isDatabaseConfigured())) {
    return { configured: false, leaveRequest: null };
  }
  const res = await executeParameterizedSql(
    `SELECT id, reference_code, assignment_id, requester_email, worker_name,
            organization_id, client_organization, leave_type, start_date, end_date,
            days_requested, reason_summary, status, reviewed_by, reviewed_at, created_at
     FROM private.ycs_leave_requests
     WHERE id = $1
     LIMIT 1`,
    [id],
    { operation: "get_leave_by_id" },
  );
  return {
    configured: true,
    leaveRequest: res.ok && res.rows[0] ? mapLeaveRow(res.rows[0]) : null,
  };
}

export async function dbListScopedPayrollRuns(
  scope: SearchSessionScope,
): Promise<{ configured: boolean; payrollRuns: PayrollRecord[] }> {
  if (!(await isDatabaseConfigured())) {
    return { configured: false, payrollRuns: [] };
  }

  if (scope.role === "staff" || scope.role === "admin") {
    const res = await executeParameterizedSql(
      `SELECT id, reference_code, assignment_id, worker_name, organization_id, client_organization,
              period_label, payable_days, present_days, gross_inr,
              deductions_inr, net_payable_inr, status, attendance_source_note, statutory_breakdown
       FROM private.ycs_payroll_runs
       ORDER BY reference_code DESC`,
      [],
      { operation: "list_all_payroll_runs" },
    );
    return {
      configured: true,
      payrollRuns: res.ok ? res.rows.map(mapPayrollRow) : [],
    };
  }

  if (scope.role === "employer") {
    const orgIds = await dbResolveActiveEmployerOrgIds(scope);
    if (orgIds.length === 0) {
      return { configured: true, payrollRuns: [] };
    }
    const res = await executeParameterizedSql(
      `SELECT id, reference_code, assignment_id, worker_name, organization_id, client_organization,
              period_label, payable_days, present_days, gross_inr,
              deductions_inr, net_payable_inr, status, attendance_source_note, statutory_breakdown
       FROM private.ycs_payroll_runs
       WHERE organization_id = ANY($1::text[])
       ORDER BY reference_code DESC`,
      [orgIds],
      { operation: "list_employer_payroll_runs" },
    );
    return {
      configured: true,
      payrollRuns: res.ok ? res.rows.map(mapPayrollRow) : [],
    };
  }

  const res = await executeParameterizedSql(
    `SELECT p.id, p.reference_code, p.assignment_id, p.worker_name, p.organization_id, p.client_organization,
            p.period_label, p.payable_days, p.present_days, p.gross_inr,
            p.deductions_inr, p.net_payable_inr, p.status, p.attendance_source_note, p.statutory_breakdown
     FROM private.ycs_payroll_runs p
     JOIN private.ycs_staffing_assignments a ON a.id = p.assignment_id
     WHERE LOWER(a.worker_email) = LOWER($1)
       AND p.status IN ('Verified', 'Approved')
     ORDER BY p.reference_code DESC`,
    [scope.email],
    { operation: "list_worker_payroll_runs" },
  );
  return {
    configured: true,
    payrollRuns: res.ok ? res.rows.map(mapPayrollRow) : [],
  };
}

export async function dbGetPayrollRunById(
  id: string,
): Promise<{ configured: boolean; payrollRun: PayrollRecord | null }> {
  if (!(await isDatabaseConfigured())) {
    return { configured: false, payrollRun: null };
  }
  const res = await executeParameterizedSql(
    `SELECT id, reference_code, assignment_id, worker_name, organization_id, client_organization,
            period_label, payable_days, present_days, gross_inr,
            deductions_inr, net_payable_inr, status, attendance_source_note, statutory_breakdown
     FROM private.ycs_payroll_runs
     WHERE id = $1
     LIMIT 1`,
    [id],
    { operation: "get_payroll_by_id" },
  );
  return {
    configured: true,
    payrollRun: res.ok && res.rows[0] ? mapPayrollRow(res.rows[0]) : null,
  };
}

export async function dbComputeAssignmentAttendanceSummary(
  assignmentId: string,
  periodLabel = "December 2026",
  payableDays = 26,
): Promise<{ configured: boolean; summary: AssignmentAttendanceSummary | null }> {
  if (!(await isDatabaseConfigured())) {
    return { configured: false, summary: null };
  }
  const [attRes, leaveRes] = await Promise.all([
    executeParameterizedSql(
      `SELECT id, reference_code, assignment_id, worker_name, worker_email,
              organization_id, client_organization, period_label, work_date, status, source,
              note, reviewed_by, updated_at
       FROM private.ycs_attendance_records
       WHERE assignment_id = $1 AND LOWER(period_label) = LOWER($2)`,
      [assignmentId, periodLabel.trim()],
      { operation: "sum_attendance_entries" },
    ),
    executeParameterizedSql(
      `SELECT id, reference_code, assignment_id, requester_email, worker_name,
              organization_id, client_organization, leave_type, start_date, end_date,
              days_requested, reason_summary, status, reviewed_by, reviewed_at, created_at
       FROM private.ycs_leave_requests
       WHERE assignment_id = $1 AND status = 'Approved'`,
      [assignmentId],
      { operation: "sum_leave_entries" },
    ),
  ]);

  const summary = summarizeAttendanceEntries({
    assignmentId,
    periodLabel,
    payableDays,
    attendanceEntries: attRes.ok ? attRes.rows.map(mapAttendanceRow) : [],
    leaveEntries: leaveRes.ok ? leaveRes.rows.map(mapLeaveRow) : [],
  });
  return { configured: true, summary };
}

