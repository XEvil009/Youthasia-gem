import { describe, expect, it } from "vitest";
import {
  createInvoice,
  createLeaveRequest,
  listOutboxEvents,
  listScopedNotifications,
  listWorkerPayslipsForEmail,
  markNotificationRead,
  updateLeaveRequestStatus,
  updateNotificationPreferences,
  updatePayrollStatus,
} from "./store";

describe("In-App Notifications, Outbox & Scoped INR Payslips", () => {
  it("isolates notifications by user/organization and blocks cross-user mark-read IDOR", () => {
    const arjunNotifications = listScopedNotifications({
      email: "arjun.m@example.org",
      role: "candidate",
      accountStatus: "active",
      organizationName: "",
    });
    expect(arjunNotifications.some((n) => n.id === "ntf-seed-1")).toBe(true);
    expect(arjunNotifications.some((n) => n.id === "ntf-seed-2")).toBe(false);
    expect(arjunNotifications.some((n) => n.id === "ntf-seed-3")).toBe(false);

    // Candidate cannot mark Subhajit's payslip alert or Employer's GST invoice alert read
    const blocked = markNotificationRead(
      {
        email: "arjun.m@example.org",
        role: "candidate",
        accountStatus: "active",
        organizationName: "",
      },
      "ntf-seed-2",
    );
    expect(blocked).toBeNull();

    // Pending employer account cannot view active org financial alerts
    const pendingEmployer = listScopedNotifications({
      email: "new.hr@bengalprecision.example.org",
      role: "employer",
      accountStatus: "pending_review",
      organizationId: "org-bpc-howrah",
      organizationName: "Bengal Precision Components",
    });
    expect(pendingEmployer.some((n) => n.id === "ntf-seed-3")).toBe(false);

    // Suspended user receives zero notifications
    const suspended = listScopedNotifications({
      email: "arjun.m@example.org",
      role: "candidate",
      accountStatus: "suspended",
      organizationName: "",
    });
    expect(suspended).toEqual([]);
  });

  it("keeps security alerts non-disableable and respects optional preference toggles", () => {
    const updatedPrefs = updateNotificationPreferences("pref.test@example.org", {
      recruitmentUpdates: false,
      hrPayrollUpdates: false,
      billingNotices: true,
      trainingNotices: false,
    });
    expect(updatedPrefs.securityAlerts).toBe(true);
    expect(updatedPrefs.recruitmentUpdates).toBe(false);
    expect(updatedPrefs.hrPayrollUpdates).toBe(false);
    expect(updatedPrefs.billingNotices).toBe(true);
    expect(updatedPrefs.trainingNotices).toBe(false);
  });

  it("emits scoped notifications and safe outbox events for leave approval and GST invoices", () => {
    const leaveRes = createLeaveRequest({
      assignmentId: "asg-seed-1",
      requesterEmail: "subhajit.m@example.org",
      leaveType: "Casual Leave",
      startDate: "2026-12-22",
      endDate: "2026-12-22",
      daysRequested: 1,
      reasonSummary: "Scheduled shift handover complete with floor lead.",
    });
    expect(leaveRes.ok).toBe(true);
    if (!leaveRes.ok) return;

    updateLeaveRequestStatus(leaveRes.record.id, "Approved", "YCS Staff Coordinator");

    const workerNotices = listScopedNotifications({
      email: "subhajit.m@example.org",
      role: "candidate",
      accountStatus: "active",
      organizationName: "",
    });
    expect(
      workerNotices.some((n) => n.relatedRef === leaveRes.record.referenceCode),
    ).toBe(true);

    const invRes = createInvoice({
      organizationId: "org-eds-kolkata",
      clientOrganization: "Eastern Digital Systems Pvt. Ltd.",
      serviceDescription: "Q4 Technical Staffing Retainer",
      subtotalInr: 50000,
    });
    expect(invRes.ok).toBe(true);
    if (!invRes.ok) return;

    const edsNotices = listScopedNotifications({
      email: "talent@easterndigital.example.org",
      role: "employer",
      accountStatus: "active",
      organizationId: "org-eds-kolkata",
      organizationName: "Eastern Digital Systems Pvt. Ltd.",
    });
    expect(edsNotices.some((n) => n.relatedRef === invRes.record.invoiceNumber)).toBe(true);

    const sameNameDifferentOrgNotices = listScopedNotifications({
      email: "talent@eds-other.example.org",
      role: "employer",
      accountStatus: "active",
      organizationId: "org-eds-other",
      organizationName: "Eastern Digital Systems Pvt. Ltd.",
    });
    expect(
      sameNameDifferentOrgNotices.some((n) => n.relatedRef === invRes.record.invoiceNumber),
    ).toBe(false);

    const outbox = listOutboxEvents();
    const invEvt = outbox.find((e) => e.targetRef === invRes.record.invoiceNumber);
    expect(invEvt?.eventType).toBe("INVOICE_ISSUED");
    expect(invEvt?.deliveryStatus).toBe("DELIVERED_IN_APP");
  });

  it("restricts candidate INR payslips strictly to own Verified or Approved runs", () => {
    // Subhajit has Verified pay-seed-1
    const subhajitPayslips = listWorkerPayslipsForEmail("subhajit.m@example.org");
    expect(subhajitPayslips.some((p) => p.referenceCode === "YCS-PAY-2026-1201")).toBe(true);
    expect(subhajitPayslips.every((p) => p.status === "Verified" || p.status === "Approved")).toBe(
      true,
    );

    // Priyanka's pay-seed-2 is initially Draft, so it must NOT be exposed until Verified/Approved
    const priyankaBefore = listWorkerPayslipsForEmail("priyanka.h@example.org");
    expect(priyankaBefore).toEqual([]);

    updatePayrollStatus("pay-seed-2", "Verified");
    const priyankaAfter = listWorkerPayslipsForEmail("priyanka.h@example.org");
    expect(priyankaAfter.some((p) => p.referenceCode === "YCS-PAY-2026-1202")).toBe(true);
  });
});
