import { describe, expect, it } from "vitest";
import {
  createAssignment,
  createEmployerRequirement,
  createEnquiry,
  createInterview,
  createInvoice,
  createJob,
  createJobApplication,
  createPartnerReferral,
  createPayrollRun,
  createSupportTicket,
  createTrainingRegistration,
  listApplications,
  listAuditLogs,
  updateInvoice,
  updateJobStatus,
  updateSupportTicket,
} from "./store";

describe("YCS v2 platform & MVP operational store validation", () => {
  it("validates and creates an enquiry with reference code", () => {
    const invalid = createEnquiry({
      name: "A",
      email: "bad-email",
      phone: "123",
      message: "short",
      consentAccepted: false,
    });
    expect(invalid.ok).toBe(false);

    const valid = createEnquiry({
      name: "Rohan Das",
      email: "rohan.das@example.org",
      phone: "+91 98300 12345",
      category: "Employer Hiring Requirement",
      message: "Looking for 3 accounts executives in Kolkata next quarter.",
      consentAccepted: true,
    });

    expect(valid.ok).toBe(true);
    if (valid.ok) {
      expect(valid.record.referenceCode).toMatch(/^YCS-ENQ-/);
      expect(valid.record.status).toBe("New");
    }
  });

  it("rejects duplicate active job applications for the same vacancy and email", () => {
    const first = createJobApplication({
      jobId: "job-002",
      candidateName: "Moumita Roy",
      candidateEmail: "moumita.roy@example.org",
      candidatePhone: "+91 98300 99887",
      currentLocation: "Howrah",
      experienceYears: "3 years",
      noticePeriod: "15 days",
      cvSummary: "3 years handling GST reconciliation, TallyPrime, and monthly payroll inputs.",
      consentAccepted: true,
    });
    expect(first.ok).toBe(true);

    const duplicate = createJobApplication({
      jobId: "job-002",
      candidateName: "Moumita Roy",
      candidateEmail: "moumita.roy@example.org",
      candidatePhone: "+91 98300 99887",
      currentLocation: "Howrah",
      experienceYears: "3 years",
      noticePeriod: "15 days",
      cvSummary: "3 years handling GST reconciliation, TallyPrime, and monthly payroll inputs.",
      consentAccepted: true,
    });
    expect(duplicate.ok).toBe(false);
  });

  it("validates employer hiring requirement headcount and consent", () => {
    const invalid = createEmployerRequirement({
      organizationName: "Test Org",
      contactName: "Priya Sen",
      contactEmail: "priya@testorg.example.org",
      contactPhone: "+91 98300 44556",
      roleTitle: "QA Analyst",
      workMode: "Hybrid",
      headcount: 0,
      locationCity: "Kolkata",
      consentAccepted: true,
    });
    expect(invalid.ok).toBe(false);

    const valid = createEmployerRequirement({
      organizationName: "Test Org",
      contactName: "Priya Sen",
      contactEmail: "priya@testorg.example.org",
      contactPhone: "+91 98300 44556",
      roleTitle: "QA Analyst",
      workMode: "Hybrid",
      headcount: 2,
      locationCity: "Kolkata",
      consentAccepted: true,
    });
    expect(valid.ok).toBe(true);
    if (valid.ok) {
      expect(valid.record.status).toBe("Pending Review");
      expect(valid.record.referenceCode).toMatch(/^YCS-REQ-/);
    }
  });

  it("publishes dynamic vacancies, schedules interviews, and logs audit events", () => {
    const createdJob = createJob({
      title: "Safety Compliance Supervisor",
      employerDisplay: "Haldia Logistics Hub",
      city: "Haldia",
      workMode: "On-site",
      salaryMinInr: 28000,
      salaryMaxInr: 36000,
      compensationPeriod: "Monthly salary",
      summary: "Coordinate daily PPE audits and loading bay compliance logs.",
    });
    expect(createdJob.ok).toBe(true);
    if (!createdJob.ok) return;

    const app = createJobApplication({
      jobId: createdJob.record.id,
      candidateName: "Tanmay Bose",
      candidateEmail: "tanmay.bose@example.org",
      candidatePhone: "+91 98300 55112",
      currentLocation: "Haldia",
      cvSummary: "Four years supervising industrial warehouse safety and shift compliance.",
      consentAccepted: true,
    });
    expect(app.ok).toBe(true);
    if (!app.ok) return;

    const interview = createInterview({
      applicationId: app.record.id,
      scheduledAt: "2026-12-18T11:00",
      mode: "In-Person",
      locationOrLink: "Haldia Port Office Gate 2",
      interviewer: "Operations Head",
    });
    expect(interview.ok).toBe(true);

    const updatedApp = listApplications().find((item) => item.id === app.record.id);
    expect(updatedApp?.stage).toBe("Interview Scheduled");

    const paused = updateJobStatus(createdJob.record.id, "Paused");
    expect(paused?.status).toBe("Paused");

    const blockedApp = createJobApplication({
      jobId: createdJob.record.id,
      candidateName: "Another Candidate",
      candidateEmail: "another.candidate@example.org",
      candidatePhone: "+91 98300 55113",
      currentLocation: "Kolkata",
      cvSummary: "Experienced compliance lead available immediately for regional assignment.",
      consentAccepted: true,
    });
    expect(blockedApp.ok).toBe(false);
  });

  it("calculates prorated INR payroll and 18% GST invoices accurately", () => {
    const asg = createAssignment({
      workerName: "Ritu Kar",
      clientOrganization: "Durgapur Steel Components",
      roleTitle: "Accounts Coordinator",
      worksiteCity: "Durgapur",
      employerOfRecordNote: "Client-supervised facility; EOR defined under MSA-DSC-01.",
      monthlyGrossInr: 26000,
    });
    expect(asg.ok).toBe(true);
    if (!asg.ok) return;

    const pay = createPayrollRun({
      assignmentId: asg.record.id,
      periodLabel: "December 2026",
      payableDays: 26,
      presentDays: 20,
      deductionsInr: 1500,
    });
    expect(pay.ok).toBe(true);
    if (pay.ok) {
      expect(pay.record.grossInr).toBe(20000);
      expect(pay.record.netPayableInr).toBe(18500);
    }

    const inv = createInvoice({
      clientOrganization: "Durgapur Steel Components",
      serviceDescription: "Managed staffing cycle December 2026",
      subtotalInr: 50000,
    });
    expect(inv.ok).toBe(true);
    if (inv.ok) {
      expect(inv.record.gstInr).toBe(9000);
      expect(inv.record.totalInr).toBe(59000);
      const paid = updateInvoice(inv.record.id, {
        status: "Paid",
        paymentReference: "UTR-TEST-991",
      });
      expect(paid?.status).toBe("Paid");
      expect(paid?.paymentReference).toBe("UTR-TEST-991");
    }
  });

  it("handles support tickets, training cohort registrations, partners, and audit trail", () => {
    const ticket = createSupportTicket({
      requesterName: "Bikram Sen",
      requesterEmail: "bikram.sen@example.org",
      requesterRole: "Candidate",
      category: "Application Support",
      subject: "Need interview venue landmarks",
      message: "Kindly share nearest metro stop for Sector V office.",
    });
    expect(ticket.ok).toBe(true);
    if (ticket.ok) {
      const resolved = updateSupportTicket(ticket.record.id, {
        status: "Resolved",
        staffReply: "Salt Lake Sector V Metro Station is 400m from the office.",
      });
      expect(resolved?.status).toBe("Resolved");
    }

    const reg = createTrainingRegistration({
      programmeId: "trn-02",
      learnerName: "Koushik Dey",
      learnerEmail: "koushik.dey@example.org",
      learnerPhone: "+91 98300 77665",
      city: "Siliguri",
    });
    expect(reg.ok).toBe(true);

    const partner = createPartnerReferral({
      partnerName: "Siliguri Skill Collective",
      contactEmail: "team@siliguriskill.example.org",
      region: "North Bengal",
      referredEntity: "Teesta Cold Chain Pvt. Ltd.",
    });
    expect(partner.ok).toBe(true);

    expect(listAuditLogs().length).toBeGreaterThan(3);
  });
});
