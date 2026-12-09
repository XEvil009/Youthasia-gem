import { describe, expect, it } from "vitest";
import {
  createEmployerRequirement,
  createEnquiry,
  createJobApplication,
} from "./store";

describe("YCS v2 platform store validation", () => {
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
});
