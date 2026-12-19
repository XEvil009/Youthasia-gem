import {
  calculateIndianStatutoryPayroll,
} from "../compliance";
import type {
  AssignmentAttendanceSummary,
  AssignmentStatus,
  AttendanceLedgerRecord,
  AttendanceRecordStatus,
  AttendanceSource,
  LeaveRequestRecord,
  LeaveRequestStatus,
  LeaveType,
  OrganizationRecord,
  PayrollRecord,
  PayrollStatus,
  StaffingAssignmentRecord,
} from "../types";
import {
  getOrganizationStore,
  getAssignmentStore,
  getAttendanceStore,
  getLeaveStore,
  getPayrollStore,
  VALID_EMAIL_RE,
  nextEntityId,
  nextReferenceCode,
  appendAuditLog,
  dispatchNotificationEvent,
} from "./state";

export function listAssignments(): StaffingAssignmentRecord[] {
  return [...getAssignmentStore()];
}

export function createAssignment(input: {
  workerName?: unknown;
  workerEmail?: unknown;
  organizationId?: unknown;
  clientOrganization?: unknown;
  roleTitle?: unknown;
  worksiteCity?: unknown;
  employerOfRecordNote?: unknown;
  startDate?: unknown;
  monthlyGrossInr?: unknown;
  organizationOverride?: OrganizationRecord | null;
  skipStoreInsert?: boolean;
}): { ok: true; record: StaffingAssignmentRecord } | { ok: false; error: string } {
  const workerName = typeof input.workerName === "string" ? input.workerName.trim() : "";
  const workerEmailRaw =
    typeof input.workerEmail === "string" ? input.workerEmail.trim().toLowerCase() : "";
  const organizationId =
    typeof input.organizationId === "string" && input.organizationId.trim()
      ? input.organizationId.trim()
      : undefined;
  let clientOrganization =
    typeof input.clientOrganization === "string" ? input.clientOrganization.trim() : "";
  if (!clientOrganization && organizationId) {
    clientOrganization =
      input.organizationOverride?.displayName ??
      getOrganizationStore().find((org) => org.id === organizationId)?.displayName ??
      "";
  }
  const roleTitle = typeof input.roleTitle === "string" ? input.roleTitle.trim() : "";
  const worksiteCity =
    typeof input.worksiteCity === "string" ? input.worksiteCity.trim() : "";
  const employerOfRecordNote =
    typeof input.employerOfRecordNote === "string"
      ? input.employerOfRecordNote.trim()
      : "";
  const startDate =
    typeof input.startDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(input.startDate)
      ? input.startDate
      : new Date().toISOString().slice(0, 10);
  const monthlyGrossInr = Number(input.monthlyGrossInr);

  if (workerName.length < 2) {
    return { ok: false, error: "Worker name is required." };
  }
  if (workerEmailRaw && !VALID_EMAIL_RE.test(workerEmailRaw)) {
    return { ok: false, error: "Please enter a valid worker email address or leave it blank." };
  }
  if (clientOrganization.length < 2) {
    return { ok: false, error: "Client organization name is required." };
  }
  if (roleTitle.length < 2) {
    return { ok: false, error: "Assigned role title is required." };
  }
  if (worksiteCity.length < 2) {
    return { ok: false, error: "Worksite city is required." };
  }
  if (employerOfRecordNote.length < 10) {
    return {
      ok: false,
      error: "Please specify contractual Employer-of-Record responsibility scope.",
    };
  }
  if (!Number.isFinite(monthlyGrossInr) || monthlyGrossInr < 5000) {
    return { ok: false, error: "Monthly gross INR must be at least 5,000." };
  }

  const record: StaffingAssignmentRecord = {
    id: nextEntityId("asg"),
    referenceCode: nextReferenceCode("YCS-ASG"),
    workerName,
    ...(workerEmailRaw ? { workerEmail: workerEmailRaw } : {}),
    ...(organizationId ? { organizationId } : {}),
    clientOrganization,
    roleTitle,
    worksiteCity,
    employerOfRecordNote,
    startDate,
    monthlyGrossInr: Math.round(monthlyGrossInr),
    status: "Onboarding",
  };

  if (!input.skipStoreInsert) {
    getAssignmentStore().unshift(record);
  }
  appendAuditLog(
    "Staff Coordinator",
    "ASSIGNMENT_CREATED",
    record.referenceCode,
    `Created staffing assignment for ${record.workerName} at ${record.clientOrganization}.`,
  );

  return { ok: true, record };
}

export function updateAssignmentStatus(
  id: string,
  status: AssignmentStatus,
  targetOverride?: StaffingAssignmentRecord | null,
): StaffingAssignmentRecord | null {
  const target =
    targetOverride !== undefined
      ? targetOverride
        ? { ...targetOverride }
        : null
      : getAssignmentStore().find((item) => item.id === id) ?? null;
  if (!target) return null;
  target.status = status;
  appendAuditLog(
    "Staff Coordinator",
    "ASSIGNMENT_STATUS_UPDATED",
    target.referenceCode,
    `Updated staffing assignment ${target.referenceCode} to ${status}.`,
  );
  return target;
}

export function listPayrollRuns(): PayrollRecord[] {
  return [...getPayrollStore()];
}

export function createPayrollRun(input: {
  assignmentId?: unknown;
  periodLabel?: unknown;
  payableDays?: unknown;
  presentDays?: unknown;
  deductionsInr?: unknown;
  tdsInr?: unknown;
  otherDeductionsInr?: unknown;
  epfWageCappedAt15k?: unknown;
  useAttendanceLedger?: unknown;
  assignmentOverride?: StaffingAssignmentRecord;
  attendanceSummaryOverride?: AssignmentAttendanceSummary;
  skipStoreInsert?: boolean;
}): { ok: true; record: PayrollRecord } | { ok: false; error: string } {
  const assignmentId =
    typeof input.assignmentId === "string" ? input.assignmentId.trim() : "";
  const assignment =
    input.assignmentOverride ??
    getAssignmentStore().find((a) => a.id === assignmentId);
  if (!assignment) {
    return { ok: false, error: "Select a valid staffing assignment." };
  }

  const periodLabel =
    typeof input.periodLabel === "string" && input.periodLabel.trim()
      ? input.periodLabel.trim()
      : "December 2026";
  const payableDays = Number(input.payableDays);
  const useAttendanceLedger = input.useAttendanceLedger === true;

  if (!Number.isInteger(payableDays) || payableDays < 1 || payableDays > 31) {
    return { ok: false, error: "Payable days must be between 1 and 31." };
  }

  let presentDays = Number(input.presentDays);
  let attendanceSourceNote: string | undefined;

  if (useAttendanceLedger) {
    const summary =
      input.attendanceSummaryOverride ??
      summarizeAssignmentAttendance(assignment.id, periodLabel, payableDays);
    presentDays = summary.effectivePayablePresentDays;
    attendanceSourceNote = `Attendance ledger: ${summary.presentUnits} worked + ${summary.approvedPaidLeaveDays} paid leave day(s)`;
  }

  const normalizedHalfDays = Math.round(presentDays * 2);
  if (
    !Number.isFinite(presentDays) ||
    Math.abs(presentDays * 2 - normalizedHalfDays) > 0.001 ||
    presentDays < 0 ||
    presentDays > payableDays
  ) {
    return {
      ok: false,
      error: "Present days must be in 0.5-day increments and cannot exceed payable days.",
    };
  }
  const cleanPresentDays = normalizedHalfDays / 2;

  const hasExplicitManualDeductions =
    input.deductionsInr !== undefined &&
    input.deductionsInr !== null &&
    String(input.deductionsInr).trim() !== "";
  const manualDeductionsVal = hasExplicitManualDeductions
    ? Number(input.deductionsInr)
    : undefined;
  if (
    manualDeductionsVal !== undefined &&
    (!Number.isFinite(manualDeductionsVal) || manualDeductionsVal < 0)
  ) {
    return { ok: false, error: "Deductions must be zero or positive." };
  }

  const tdsInr =
    input.tdsInr !== undefined && input.tdsInr !== null && String(input.tdsInr).trim() !== ""
      ? Number(input.tdsInr)
      : 0;
  const otherDeductionsInr =
    input.otherDeductionsInr !== undefined &&
    input.otherDeductionsInr !== null &&
    String(input.otherDeductionsInr).trim() !== ""
      ? Number(input.otherDeductionsInr)
      : 0;

  if (!Number.isFinite(tdsInr) || tdsInr < 0 || !Number.isFinite(otherDeductionsInr) || otherDeductionsInr < 0) {
    return { ok: false, error: "TDS and other deductions must be zero or positive." };
  }

  const statutoryCalc = calculateIndianStatutoryPayroll({
    monthlyGrossInr: assignment.monthlyGrossInr,
    payableDays,
    presentDays: cleanPresentDays,
    tdsInr,
    otherDeductionsInr,
    epfWageCappedAt15k: input.epfWageCappedAt15k !== false,
    manualDeductionsOverrideInr: manualDeductionsVal,
  });

  if (!statutoryCalc.ok) {
    return statutoryCalc;
  }

  const record: PayrollRecord = {
    id: nextEntityId("pay"),
    referenceCode: nextReferenceCode("YCS-PAY"),
    assignmentId: assignment.id,
    workerName: assignment.workerName,
    ...(assignment.organizationId ? { organizationId: assignment.organizationId } : {}),
    clientOrganization: assignment.clientOrganization,
    periodLabel,
    payableDays,
    presentDays: cleanPresentDays,
    grossInr: statutoryCalc.data.grossInr,
    deductionsInr: statutoryCalc.data.deductionsInr,
    netPayableInr: statutoryCalc.data.netPayableInr,
    status: "Draft",
    ...(attendanceSourceNote ? { attendanceSourceNote } : {}),
    statutoryBreakdown: statutoryCalc.data.statutoryBreakdown,
  };

  if (!input.skipStoreInsert) {
    getPayrollStore().unshift(record);
  }
  appendAuditLog(
    "Payroll Operations",
    "PAYROLL_PREPARED",
    record.referenceCode,
    `Prepared ${record.periodLabel} INR payroll for ${record.workerName} (${record.presentDays}/${record.payableDays}d, Net INR ${record.netPayableInr}).`,
  );

  return { ok: true, record };
}

export function updatePayrollStatus(
  id: string,
  status: PayrollStatus,
  overrides?: {
    target?: PayrollRecord | null;
    assignment?: StaffingAssignmentRecord | null;
  },
): PayrollRecord | null {
  const target =
    overrides && "target" in overrides
      ? overrides.target
        ? { ...overrides.target }
        : null
      : getPayrollStore().find((item) => item.id === id) ?? null;
  if (!target) return null;
  target.status = status;
  appendAuditLog(
    "Payroll Operations",
    "PAYROLL_STATUS_UPDATED",
    target.referenceCode,
    `Marked payroll record ${target.referenceCode} as ${status}.`,
  );
  if (status === "Verified" || status === "Approved") {
    const asg =
      overrides && "assignment" in overrides
        ? overrides.assignment ?? undefined
        : getAssignmentStore().find((item) => item.id === target.assignmentId);
    if (asg?.workerEmail) {
      dispatchNotificationEvent({
        eventType: status === "Approved" ? "PAYROLL_APPROVED" : "PAYROLL_VERIFIED",
        category: "PAYROLL_FINANCE",
        priority: "normal",
        title: `${target.periodLabel} INR Payslip ${status}`,
        message: `Payroll statement ${target.referenceCode} (${target.clientOrganization}) is ${status.toLowerCase()} and ready for review.`,
        relatedRef: target.referenceCode,
        recipientEmail: asg.workerEmail,
        recipientScopeLabel: "Assigned Worker",
        outboxSummary: `Notified deployed worker of ${status} payslip ${target.referenceCode}.`,
      });
    }
  }
  return target;
}

/* ==================== INVOICES & BILLING ==================== */

const ALLOWED_ATTENDANCE_STATUSES: readonly AttendanceRecordStatus[] = [
  "Present",
  "Half Day",
  "Absent",
  "On Leave",
  "Pending Review",
];

const ALLOWED_LEAVE_TYPES: readonly LeaveType[] = [
  "Casual Leave",
  "Sick Leave",
  "Earned Leave",
  "Unpaid Leave",
];

const ALLOWED_LEAVE_STATUSES: readonly LeaveRequestStatus[] = [
  "Submitted",
  "Under Review",
  "Approved",
  "Rejected",
  "Cancelled",
];

const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
] as const;

export function formatPeriodLabelFromIsoDate(isoDate: string): string {
  const match = /^(\d{4})-(\d{2})-\d{2}$/.exec(isoDate);
  if (!match) return "December 2026";
  const year = match[1];
  const monthIdx = Number(match[2]) - 1;
  const monthName = MONTH_NAMES[monthIdx] ?? "December";
  return `${monthName} ${year}`;
}

export function listAttendanceRecords(): AttendanceLedgerRecord[] {
  return [...getAttendanceStore()];
}

export function listLeaveRequests(): LeaveRequestRecord[] {
  return [...getLeaveStore()];
}

export function summarizeAttendanceEntries(input: {
  assignmentId: string;
  periodLabel?: string;
  payableDays?: number;
  attendanceEntries: readonly AttendanceLedgerRecord[];
  leaveEntries: readonly LeaveRequestRecord[];
}): AssignmentAttendanceSummary {
  const periodLabel = input.periodLabel ?? "December 2026";
  const cleanPayable = Math.min(31, Math.max(1, Math.round(input.payableDays ?? 26)));
  const normalizedPeriod = periodLabel.trim().toLowerCase();

  const matchingAttendance = input.attendanceEntries.filter(
    (entry) =>
      entry.assignmentId === input.assignmentId &&
      entry.periodLabel.trim().toLowerCase() === normalizedPeriod,
  );

  let presentUnits = 0;
  for (const entry of matchingAttendance) {
    if (entry.status === "Present") presentUnits += 1;
    else if (entry.status === "Half Day") presentUnits += 0.5;
  }

  let approvedPaidLeaveDays = 0;
  let unpaidLeaveDays = 0;
  for (const leave of input.leaveEntries) {
    if (leave.assignmentId !== input.assignmentId || leave.status !== "Approved") continue;
    const leavePeriod = formatPeriodLabelFromIsoDate(leave.startDate).toLowerCase();
    if (leavePeriod !== normalizedPeriod) continue;
    if (leave.leaveType === "Unpaid Leave") {
      unpaidLeaveDays += leave.daysRequested;
    } else {
      approvedPaidLeaveDays += leave.daysRequested;
    }
  }

  const effectivePayablePresentDays = Math.min(
    cleanPayable,
    Math.round((presentUnits + approvedPaidLeaveDays) * 2) / 2,
  );

  return {
    assignmentId: input.assignmentId,
    periodLabel,
    payableDays: cleanPayable,
    presentUnits,
    approvedPaidLeaveDays,
    unpaidLeaveDays,
    recordedEntries: matchingAttendance.length,
    effectivePayablePresentDays,
  };
}

export function summarizeAssignmentAttendance(
  assignmentId: string,
  periodLabel = "December 2026",
  payableDays = 26,
): AssignmentAttendanceSummary {
  return summarizeAttendanceEntries({
    assignmentId,
    periodLabel,
    payableDays,
    attendanceEntries: getAttendanceStore(),
    leaveEntries: getLeaveStore(),
  });
}

export function listAttendanceSummaries(
  periodLabel = "December 2026",
  payableDays = 26,
): AssignmentAttendanceSummary[] {
  return getAssignmentStore().map((asg) =>
    summarizeAssignmentAttendance(asg.id, periodLabel, payableDays),
  );
}

export function recordAttendanceEntry(input: {
  assignmentId?: unknown;
  workDate?: unknown;
  status?: unknown;
  source?: unknown;
  note?: unknown;
  reviewedBy?: string;
  assignmentOverride?: StaffingAssignmentRecord | null;
  skipStoreInsert?: boolean;
}): { ok: true; record: AttendanceLedgerRecord } | { ok: false; error: string } {
  const assignmentId =
    typeof input.assignmentId === "string" ? input.assignmentId.trim() : "";
  const assignment =
    input.assignmentOverride !== undefined
      ? input.assignmentOverride ?? undefined
      : getAssignmentStore().find((a) => a.id === assignmentId);
  if (!assignment) {
    return { ok: false, error: "Select a valid staffing assignment." };
  }

  const workDate =
    typeof input.workDate === "string" ? input.workDate.trim() : "";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(workDate)) {
    return { ok: false, error: "Please provide a valid work date (YYYY-MM-DD)." };
  }

  const status =
    typeof input.status === "string"
      ? (input.status as AttendanceRecordStatus)
      : "Present";
  if (!ALLOWED_ATTENDANCE_STATUSES.includes(status)) {
    return { ok: false, error: "Selected attendance status is not valid." };
  }

  const source: AttendanceSource =
    input.source === "Employee Submission" || input.source === "Leave Approval"
      ? input.source
      : "Staff Entry";
  const note =
    typeof input.note === "string" ? input.note.trim().slice(0, 240) : "";
  const periodLabel = formatPeriodLabelFromIsoDate(workDate);
  const reviewedBy = input.reviewedBy?.trim() || "YCS Payroll Operations";

  const record: AttendanceLedgerRecord = {
    id: nextEntityId("att"),
    referenceCode: nextReferenceCode("YCS-ATT"),
    assignmentId: assignment.id,
    workerName: assignment.workerName,
    ...(assignment.workerEmail ? { workerEmail: assignment.workerEmail } : {}),
    ...(assignment.organizationId ? { organizationId: assignment.organizationId } : {}),
    clientOrganization: assignment.clientOrganization,
    periodLabel,
    workDate,
    status,
    source,
    note: note || `${status} logged for ${assignment.workerName}.`,
    reviewedBy: status === "Pending Review" ? "Pending Review" : reviewedBy,
    updatedAt: new Date().toISOString(),
  };

  if (!input.skipStoreInsert) {
    getAttendanceStore().unshift(record);
  }
  appendAuditLog(
    reviewedBy,
    "ATTENDANCE_LOGGED",
    record.referenceCode,
    `Logged ${record.status} on ${record.workDate} for ${record.workerName}.`,
  );
  return { ok: true, record };
}

export function updateAttendanceEntryStatus(
  id: string,
  status: AttendanceRecordStatus,
  reviewedBy = "YCS Payroll Operations",
  targetOverride?: AttendanceLedgerRecord | null,
): AttendanceLedgerRecord | null {
  if (!ALLOWED_ATTENDANCE_STATUSES.includes(status)) return null;
  const target =
    targetOverride !== undefined
      ? targetOverride
        ? { ...targetOverride }
        : null
      : getAttendanceStore().find((item) => item.id === id) ?? null;
  if (!target) return null;

  target.status = status;
  target.reviewedBy = status === "Pending Review" ? "Pending Review" : reviewedBy;
  target.updatedAt = new Date().toISOString();

  appendAuditLog(
    reviewedBy,
    "ATTENDANCE_STATUS_UPDATED",
    target.referenceCode,
    `Updated attendance ${target.referenceCode} (${target.workDate}) to ${status}.`,
  );
  return target;
}

export function createLeaveRequest(input: {
  assignmentId?: unknown;
  requesterEmail: string;
  leaveType?: unknown;
  startDate?: unknown;
  endDate?: unknown;
  daysRequested?: unknown;
  reasonSummary?: unknown;
  assignmentOverride?: StaffingAssignmentRecord | null;
  skipStoreInsert?: boolean;
}): { ok: true; record: LeaveRequestRecord } | { ok: false; error: string } {
  const assignmentId =
    typeof input.assignmentId === "string" ? input.assignmentId.trim() : "";
  const assignment =
    input.assignmentOverride !== undefined
      ? input.assignmentOverride ?? undefined
      : getAssignmentStore().find((a) => a.id === assignmentId);
  if (!assignment) {
    return { ok: false, error: "Select a valid staffing assignment." };
  }

  const requesterEmail = input.requesterEmail.trim().toLowerCase();
  if (!VALID_EMAIL_RE.test(requesterEmail)) {
    return { ok: false, error: "Valid requester session email is required." };
  }

  const leaveType =
    typeof input.leaveType === "string"
      ? (input.leaveType as LeaveType)
      : "Casual Leave";
  if (!ALLOWED_LEAVE_TYPES.includes(leaveType)) {
    return { ok: false, error: "Invalid leave category selected." };
  }

  const startDate = typeof input.startDate === "string" ? input.startDate.trim() : "";
  const endDate = typeof input.endDate === "string" ? input.endDate.trim() : "";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(startDate) || !/^\d{4}-\d{2}-\d{2}$/.test(endDate)) {
    return { ok: false, error: "Start and end dates must use YYYY-MM-DD format." };
  }
  if (endDate < startDate) {
    return { ok: false, error: "Leave end date cannot precede start date." };
  }

  const daysRequested = Number(input.daysRequested);
  if (!Number.isFinite(daysRequested) || daysRequested < 0.5 || daysRequested > 31) {
    return { ok: false, error: "Requested days must be between 0.5 and 31." };
  }
  const cleanDays = Math.round(daysRequested * 2) / 2;

  const reasonSummary =
    typeof input.reasonSummary === "string" ? input.reasonSummary.trim() : "";
  if (reasonSummary.length < 5 || reasonSummary.length > 240) {
    return {
      ok: false,
      error:
        "Please provide a concise operational summary (5 to 240 characters, no confidential medical details).",
    };
  }

  const record: LeaveRequestRecord = {
    id: nextEntityId("lev"),
    referenceCode: nextReferenceCode("YCS-LEV"),
    assignmentId: assignment.id,
    requesterEmail,
    workerName: assignment.workerName,
    ...(assignment.organizationId ? { organizationId: assignment.organizationId } : {}),
    clientOrganization: assignment.clientOrganization,
    leaveType,
    startDate,
    endDate,
    daysRequested: cleanDays,
    reasonSummary,
    status: "Submitted",
    reviewedBy: "",
    reviewedAt: "",
    createdAt: new Date().toISOString(),
  };

  if (!input.skipStoreInsert) {
    getLeaveStore().unshift(record);
  }
  appendAuditLog(
    "Workforce Leave Desk",
    "LEAVE_SUBMITTED",
    record.referenceCode,
    `${record.workerName} submitted ${record.daysRequested}d ${record.leaveType} (${record.startDate}).`,
  );
  dispatchNotificationEvent({
    eventType: "LEAVE_SUBMITTED",
    category: "HR",
    priority: "normal",
    title: `Leave Request ${record.referenceCode} — ${record.workerName}`,
    message: `${record.daysRequested}d ${record.leaveType} (${record.startDate} to ${record.endDate}) awaiting review.`,
    relatedRef: record.referenceCode,
    recipientRole: "staff",
    recipientScopeLabel: "Staff Operations Desk",
    outboxSummary: `Dispatched leave approval alert for ${record.referenceCode}.`,
  });
  return { ok: true, record };
}

export function updateLeaveRequestStatus(
  id: string,
  status: LeaveRequestStatus,
  reviewedBy = "YCS Staff Coordinator",
  overrides?: {
    target?: LeaveRequestRecord | null;
    lockedPayroll?: PayrollRecord | null;
    existingAttendanceOnDate?: boolean;
    skipStoreInsert?: boolean;
    onAttendanceCreated?: (att: AttendanceLedgerRecord) => void;
  },
): LeaveRequestRecord | null {
  if (!ALLOWED_LEAVE_STATUSES.includes(status)) return null;
  const target =
    overrides && "target" in overrides
      ? overrides.target
        ? { ...overrides.target }
        : null
      : getLeaveStore().find((item) => item.id === id) ?? null;
  if (!target) return null;

  target.status = status;
  target.reviewedBy = reviewedBy;
  target.reviewedAt = new Date().toISOString();

  const periodLabel = formatPeriodLabelFromIsoDate(target.startDate);
  const lockedPayroll =
    overrides && "lockedPayroll" in overrides
      ? overrides.lockedPayroll ?? undefined
      : getPayrollStore().find(
          (run) =>
            run.assignmentId === target.assignmentId &&
            run.periodLabel.toLowerCase() === periodLabel.toLowerCase() &&
            run.status === "Approved",
        );

  if (status === "Approved") {
    const existingEntry =
      overrides?.existingAttendanceOnDate !== undefined
        ? overrides.existingAttendanceOnDate
        : Boolean(
            getAttendanceStore().find(
              (att) =>
                att.assignmentId === target.assignmentId &&
                att.workDate === target.startDate &&
                att.status === "On Leave",
            ),
          );
    if (!existingEntry) {
      const createdAttendance: AttendanceLedgerRecord = {
        id: nextEntityId("att-lv"),
        referenceCode: nextReferenceCode("YCS-ATT"),
        assignmentId: target.assignmentId,
        workerName: target.workerName,
        workerEmail: target.requesterEmail,
        ...(target.organizationId ? { organizationId: target.organizationId } : {}),
        clientOrganization: target.clientOrganization,
        periodLabel,
        workDate: target.startDate,
        status: "On Leave",
        source: "Leave Approval",
        note: `${target.leaveType} approved (${target.daysRequested}d via ${target.referenceCode}).`,
        reviewedBy,
        updatedAt: target.reviewedAt,
      };
      if (!overrides?.skipStoreInsert) {
        getAttendanceStore().unshift(createdAttendance);
      }
      overrides?.onAttendanceCreated?.(createdAttendance);
    }
  }

  appendAuditLog(
    reviewedBy,
    status === "Approved" ? "LEAVE_APPROVED" : "LEAVE_STATUS_UPDATED",
    target.referenceCode,
    `Updated leave request ${target.referenceCode} to ${status}.${
      lockedPayroll
        ? ` Note: Approved payroll ${lockedPayroll.referenceCode} remains immutable.`
        : ""
    }`,
  );
  dispatchNotificationEvent({
    eventType: status === "Approved" ? "LEAVE_APPROVED" : "LEAVE_STATUS_UPDATED",
    category: "HR",
    priority: status === "Rejected" ? "high" : "normal",
    title: `Leave Request ${target.referenceCode} — ${status}`,
    message: `${target.leaveType} (${target.startDate}, ${target.daysRequested}d) is now ${status}.`,
    relatedRef: target.referenceCode,
    recipientEmail: target.requesterEmail,
    recipientScopeLabel: "Assigned Worker",
    outboxSummary: `Notified worker of leave status (${status}) for ${target.referenceCode}.`,
  });
  return target;
}

/* ==================== ROLE-SCOPED WORKSPACE SEARCH ==================== */
