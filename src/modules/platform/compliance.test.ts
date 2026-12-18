import { describe, expect, it } from "vitest";
import {
  calculateIndiaGstBreakdown,
  calculateIndianStatutoryPayroll,
  calculateWestBengalProfessionalTax,
  validateIndianGstin,
} from "./compliance";

describe("Indian GST & Statutory Payroll Compliance Engine", () => {
  it("computes intra-state West Bengal GST split evenly into CGST + SGST (including odd paise rounding)", () => {
    const res = calculateIndiaGstBreakdown({
      subtotalInr: 100.05,
      placeOfSupplyState: "West Bengal",
      sacCode: "998519",
      buyerGstin: "19ABCDE1234F1Z5",
    });
    expect(res.ok).toBe(true);
    if (!res.ok) return;

    expect(res.data.taxRegime).toBe("INTRA_STATE");
    expect(res.data.sellerState).toBe("West Bengal");
    expect(res.data.placeOfSupplyState).toBe("West Bengal");
    expect(res.data.sacCode).toBe("998519");
    expect(res.data.buyerGstin).toBe("19ABCDE1234F1Z5");
    expect(res.data.igstInr).toBe(0);
    expect(
      Math.round((res.data.cgstInr + res.data.sgstInr) * 100) / 100,
    ).toBe(res.data.gstInr);
    expect(res.data.totalInr).toBe(
      Math.round((res.data.subtotalInr + res.data.gstInr) * 100) / 100,
    );
  });

  it("computes inter-state supply as full IGST with zero CGST/SGST", () => {
    const res = calculateIndiaGstBreakdown({
      subtotalInr: 50000,
      placeOfSupplyState: "Maharashtra",
      sacCode: "998513",
      buyerGstin: "27ABCDE1234F1Z5",
    });
    expect(res.ok).toBe(true);
    if (!res.ok) return;

    expect(res.data.taxRegime).toBe("INTER_STATE");
    expect(res.data.cgstInr).toBe(0);
    expect(res.data.sgstInr).toBe(0);
    expect(res.data.igstInr).toBe(9000);
    expect(res.data.gstInr).toBe(9000);
    expect(res.data.totalInr).toBe(59000);
  });

  it("rejects malformed GSTINs, GSTIN state mismatches against Place of Supply, and unsupported SAC codes", () => {
    expect(validateIndianGstin("INVALID123").ok).toBe(false);

    const badGstin = calculateIndiaGstBreakdown({
      subtotalInr: 25000,
      buyerGstin: "NOT-A-GSTIN",
    });
    expect(badGstin.ok).toBe(false);

    const mismatch = calculateIndiaGstBreakdown({
      subtotalInr: 25000,
      placeOfSupplyState: "West Bengal",
      buyerGstin: "27ABCDE1234F1Z5", // Maharashtra code 27 vs West Bengal
    });
    expect(mismatch.ok).toBe(false);

    const badSac = calculateIndiaGstBreakdown({
      subtotalInr: 25000,
      sacCode: "999999",
    });
    expect(badSac.ok).toBe(false);
  });

  it("computes all 5 West Bengal Professional Tax monthly slabs accurately", () => {
    expect(calculateWestBengalProfessionalTax(10000)).toBe(0);
    expect(calculateWestBengalProfessionalTax(10001)).toBe(110);
    expect(calculateWestBengalProfessionalTax(15000)).toBe(110);
    expect(calculateWestBengalProfessionalTax(15001)).toBe(130);
    expect(calculateWestBengalProfessionalTax(25000)).toBe(130);
    expect(calculateWestBengalProfessionalTax(25001)).toBe(150);
    expect(calculateWestBengalProfessionalTax(40000)).toBe(150);
    expect(calculateWestBengalProfessionalTax(40001)).toBe(200);
  });

  it("calculates Indian statutory payroll for ESIC-eligible (<= 21k) and higher-wage employees with EPF 15k cap", () => {
    // 1. ESIC-eligible monthly gross (INR 18,000, full 26/26 days)
    const eligible = calculateIndianStatutoryPayroll({
      monthlyGrossInr: 18000,
      payableDays: 26,
      presentDays: 26,
    });
    expect(eligible.ok).toBe(true);
    if (!eligible.ok) return;

    const sb1 = eligible.data.statutoryBreakdown;
    expect(eligible.data.grossInr).toBe(18000);
    expect(sb1.basicWageInr).toBe(9000);
    expect(sb1.hraAndAllowancesInr).toBe(9000);
    expect(sb1.epfWageBaseInr).toBe(9000);
    expect(sb1.employeeEpfInr).toBe(1080); // 12% of 9,000
    expect(sb1.esicApplicable).toBe(true);
    expect(sb1.employeeEsicInr).toBe(Math.ceil(18000 * 0.0075)); // 135
    expect(sb1.employerEsicInr).toBe(Math.ceil(18000 * 0.0325)); // 585
    expect(sb1.professionalTaxInr).toBe(130); // 15,001 - 25,000 slab
    expect(eligible.data.deductionsInr).toBe(1080 + 135 + 130);
    expect(eligible.data.netPayableInr).toBe(18000 - eligible.data.deductionsInr);
    expect(sb1.employerCtcInr).toBeGreaterThan(eligible.data.grossInr);

    // 2. Non-ESIC (> 21,000) & Basic > 15,000 capped vs uncapped
    const capped = calculateIndianStatutoryPayroll({
      monthlyGrossInr: 44000,
      payableDays: 26,
      presentDays: 26,
      tdsInr: 500,
      epfWageCappedAt15k: true,
    });
    const uncapped = calculateIndianStatutoryPayroll({
      monthlyGrossInr: 44000,
      payableDays: 26,
      presentDays: 26,
      tdsInr: 500,
      epfWageCappedAt15k: false,
    });
    expect(capped.ok && uncapped.ok).toBe(true);
    if (!capped.ok || !uncapped.ok) return;

    expect(capped.data.statutoryBreakdown.esicApplicable).toBe(false);
    expect(capped.data.statutoryBreakdown.employeeEsicInr).toBe(0);
    expect(capped.data.statutoryBreakdown.epfWageBaseInr).toBe(15000);
    expect(capped.data.statutoryBreakdown.employeeEpfInr).toBe(1800);
    expect(capped.data.statutoryBreakdown.professionalTaxInr).toBe(200);
    expect(uncapped.data.statutoryBreakdown.epfWageBaseInr).toBe(22000);
    expect(uncapped.data.statutoryBreakdown.employeeEpfInr).toBe(2640);
  });

  it("prorates attendance days accurately and rejects deductions exceeding gross earnings", () => {
    const prorated = calculateIndianStatutoryPayroll({
      monthlyGrossInr: 26000,
      payableDays: 26,
      presentDays: 13,
    });
    expect(prorated.ok).toBe(true);
    if (prorated.ok) {
      expect(prorated.data.grossInr).toBe(13000);
      expect(prorated.data.netPayableInr).toBeGreaterThanOrEqual(0);
    }

    const overDeducted = calculateIndianStatutoryPayroll({
      monthlyGrossInr: 20000,
      payableDays: 26,
      presentDays: 10,
      manualDeductionsOverrideInr: 15000,
    });
    expect(overDeducted.ok).toBe(false);
  });
});
