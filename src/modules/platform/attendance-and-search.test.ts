import { describe, expect, it } from "vitest";
import {
  createAssignment,
  createLeaveRequest,
  createPayrollRun,
  recordAttendanceEntry,
  searchPortalRecords,
  summarizeAssignmentAttendance,
  updateAttendanceEntryStatus,
  updateLeaveRequestStatus,
} from "./store";

describe("HR attendance, leave approvals, payroll integration & role-scoped search", () => {
  it("feeds verified attendance and approved paid leave into prorated INR payroll", () => {
    const asg = createAssignment({
      workerName: "Ananya Paul",
      workerEmail: "ananya.paul@example.org",
      clientOrganization: "Hooghly Packaging Co.",
      roleTitle: "Shift Quality Lead",
      worksiteCity: "Serampore",
      employerOfRecordNote: "Client-supervised plant; EOR scope under MSA-HPC-09.",
      monthlyGrossInr: 26000,
    });
    expect(asg.ok).toBe(true);
    if (!asg.ok) return;

    const present1 = recordAttendanceEntry({
      assignmentId: asg.record.id,
      workDate: "2026-12-01",
      status: "Present",
      source: "Staff Entry",
    });
    const halfDay = recordAttendanceEntry({
      assignmentId: asg.record.id,
      workDate: "2026-12-02",
      status: "Half Day",
      source: "Staff Entry",
    });
    const pendingDay = recordAttendanceEntry({
      assignmentId: asg.record.id,
      workDate: "2026-12-03",
      status: "Pending Review",
      source: "Employee Submission",
    });
    expect(present1.ok && halfDay.ok && pendingDay.ok).toBe(true);
    if (!pendingDay.ok) return;

    // Pending Review does not count until approved by staff
    let summary = summarizeAssignmentAttendance(asg.record.id, "December 2026", 26);
    expect(summary.presentUnits).toBe(1.5);
    expect(summary.effectivePayablePresentDays).toBe(1.5);

    // Approving pending attendance adds 1 full unit
    const verified = updateAttendanceEntryStatus(
      pendingDay.record.id,
      "Present",
      "Staff Verification Desk",
    );
    expect(verified?.status).toBe("Present");

    // Paid Casual Leave approval credits 1 paid leave day into summary
    const leave = createLeaveRequest({
      assignmentId: asg.record.id,
      requesterEmail: "ananya.paul@example.org",
      leaveType: "Casual Leave",
      startDate: "2026-12-05",
      endDate: "2026-12-05",
      daysRequested: 1,
      reasonSummary: "Scheduled regional travel.",
    });
    expect(leave.ok).toBe(true);
    if (!leave.ok) return;

    const approvedLeave = updateLeaveRequestStatus(
      leave.record.id,
      "Approved",
      "YCS HR Reviewer",
    );
    expect(approvedLeave?.status).toBe("Approved");

    summary = summarizeAssignmentAttendance(asg.record.id, "December 2026", 26);
    expect(summary.presentUnits).toBe(2.5);
    expect(summary.approvedPaidLeaveDays).toBe(1);
    expect(summary.effectivePayablePresentDays).toBe(3.5);

    const payroll = createPayrollRun({
      assignmentId: asg.record.id,
      periodLabel: "December 2026",
      payableDays: 26,
      deductionsInr: 200,
      useAttendanceLedger: true,
    });
    expect(payroll.ok).toBe(true);
    if (payroll.ok) {
      // 26,000 * 3.5 / 26 = 3,500 gross - 200 deductions = 3,300 net INR
      expect(payroll.record.presentDays).toBe(3.5);
      expect(payroll.record.grossInr).toBe(3500);
      expect(payroll.record.netPayableInr).toBe(3300);
      expect(payroll.record.attendanceSourceNote).toContain("2.5 worked + 1 paid leave");
    }
  });

  it("enforces strict role, organization, and suspension scoping in searchPortalRecords", () => {
    // Candidate sees own application & published jobs, never other candidates or corporate payroll
    const candOtherQuery = searchPortalRecords(
      {
        email: "someone.else@example.org",
        role: "candidate",
        accountStatus: "active",
        organizationName: "",
      },
      "Arjun Mukherjee",
    );
    expect(candOtherQuery.results.some((r) => r.domain === "applications")).toBe(false);

    const candOwnQuery = searchPortalRecords(
      {
        email: "arjun.m@example.org",
        role: "candidate",
        accountStatus: "active",
        organizationName: "",
      },
      "YCS-APP-2026-412",
    );
    expect(candOwnQuery.results.some((r) => r.referenceCode === "YCS-APP-2026-412")).toBe(
      true,
    );

    // Pending-review employer cannot search payroll or invoices
    const pendingEmployer = searchPortalRecords(
      {
        email: "hr@bengalprecision.example.org",
        role: "employer",
        accountStatus: "pending_review",
        organizationId: "org-bpc-howrah",
        organizationName: "Bengal Precision Components",
      },
      "Subhajit",
    );
    expect(
      pendingEmployer.results.some(
        (r) => r.domain === "payroll" || r.domain === "assignments" || r.domain === "invoices",
      ),
    ).toBe(false);

    // Active employer sees only own organization records
    const activeEmployer = searchPortalRecords(
      {
        email: "hr@bengalprecision.example.org",
        role: "employer",
        accountStatus: "active",
        organizationId: "org-bpc-howrah",
        organizationName: "Bengal Precision Components",
      },
      "December 2026",
      "payroll",
    );
    expect(activeEmployer.results.length).toBeGreaterThan(0);
    expect(activeEmployer.results.every((r) => r.subtitle.includes("Bengal Precision"))).toBe(
      true,
    );
    expect(activeEmployer.results.some((r) => r.subtitle.includes("Eastern Digital"))).toBe(
      false,
    );

    // Employer sharing identical display name but different organizationId sees zero records
    const duplicateNameEmployer = searchPortalRecords(
      {
        email: "hr@bengalprecision-clone.example.org",
        role: "employer",
        accountStatus: "active",
        organizationId: "org-bpc-clone",
        organizationName: "Bengal Precision Components",
      },
      "December 2026",
      "payroll",
    );
    expect(duplicateNameEmployer.results).toHaveLength(0);

    // Suspended accounts always get empty results
    const suspended = searchPortalRecords(
      {
        email: "staff@ycs.example.org",
        role: "staff",
        accountStatus: "suspended",
        organizationName: "YCS",
      },
      "Kolkata",
    );
    expect(suspended.results).toHaveLength(0);
  });
});
