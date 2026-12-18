import type {
  GstTaxRegime,
  PayrollStatutoryBreakdown,
} from "./types";

export const SELLER_REGISTERED_STATE = "West Bengal";
export const SELLER_GST_STATE_CODE = "19";

export const ALLOWED_SAC_CODES: readonly {
  code: string;
  label: string;
  defaultGstRatePct: number;
}[] = [
  {
    code: "998519",
    label: "Manpower Recruitment, Staffing & Workforce Supply Services",
    defaultGstRatePct: 18,
  },
  {
    code: "998513",
    label: "Executive Search & Direct Placement Services",
    defaultGstRatePct: 18,
  },
  {
    code: "999293",
    label: "Vocational & Corporate Workforce Training Services",
    defaultGstRatePct: 18,
  },
];

const STATE_NAME_BY_GST_CODE: Record<string, string> = {
  "01": "Jammu and Kashmir",
  "02": "Himachal Pradesh",
  "03": "Punjab",
  "04": "Chandigarh",
  "05": "Uttarakhand",
  "06": "Haryana",
  "07": "Delhi",
  "08": "Rajasthan",
  "09": "Uttar Pradesh",
  "10": "Bihar",
  "11": "Sikkim",
  "12": "Arunachal Pradesh",
  "13": "Nagaland",
  "14": "Manipur",
  "15": "Mizoram",
  "16": "Tripura",
  "17": "Meghalaya",
  "18": "Assam",
  "19": "West Bengal",
  "20": "Jharkhand",
  "21": "Odisha",
  "22": "Chhattisgarh",
  "23": "Madhya Pradesh",
  "24": "Gujarat",
  "26": "Dadra and Nagar Haveli and Daman and Diu",
  "27": "Maharashtra",
  "29": "Karnataka",
  "30": "Goa",
  "31": "Lakshadweep",
  "32": "Kerala",
  "33": "Tamil Nadu",
  "34": "Puducherry",
  "35": "Andaman and Nicobar Islands",
  "36": "Telangana",
  "37": "Andhra Pradesh",
  "38": "Ladakh",
};

export const INDIAN_GST_STATES: readonly string[] = Object.values(
  STATE_NAME_BY_GST_CODE,
).sort((a, b) => a.localeCompare(b));

const GSTIN_REGEX =
  /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;

export function normalizeIndianStateName(raw: string | undefined): string {
  const cleaned = raw?.trim() ?? "";
  if (!cleaned) return SELLER_REGISTERED_STATE;
  const lower = cleaned.toLowerCase();
  for (const canonical of Object.values(STATE_NAME_BY_GST_CODE)) {
    if (canonical.toLowerCase() === lower) {
      return canonical;
    }
  }
  return cleaned;
}

export function validateIndianGstin(raw: string):
  | { ok: true; normalized: string; stateCode: string; stateName: string | null }
  | { ok: false; error: string } {
  const normalized = raw.trim().toUpperCase();
  if (!GSTIN_REGEX.test(normalized)) {
    return {
      ok: false,
      error:
        "Buyer GSTIN must be a valid 15-character Indian GSTIN (e.g. 19ABCDE1234F1Z5).",
    };
  }
  const stateCode = normalized.slice(0, 2);
  const stateName = STATE_NAME_BY_GST_CODE[stateCode] ?? null;
  if (!stateName) {
    return {
      ok: false,
      error: `Buyer GSTIN state code "${stateCode}" is not a recognized Indian GST jurisdiction.`,
    };
  }
  return { ok: true, normalized, stateCode, stateName };
}

export interface IndiaGstCalculationResult {
  sacCode: string;
  sellerState: string;
  placeOfSupplyState: string;
  buyerGstin?: string;
  gstRatePct: number;
  taxRegime: GstTaxRegime;
  subtotalInr: number;
  cgstInr: number;
  sgstInr: number;
  igstInr: number;
  gstInr: number;
  totalInr: number;
}

export function calculateIndiaGstBreakdown(input: {
  subtotalInr: number;
  gstRatePct?: number;
  placeOfSupplyState?: string;
  buyerGstin?: string;
  sacCode?: string;
}): { ok: true; data: IndiaGstCalculationResult } | { ok: false; error: string } {
  if (!Number.isFinite(input.subtotalInr) || input.subtotalInr <= 0) {
    return { ok: false, error: "Taxable subtotal must be a positive INR amount." };
  }

  const subtotalPaise = Math.round(input.subtotalInr * 100);
  const subtotalInr = subtotalPaise / 100;

  const sacCode = (input.sacCode?.trim() || "998519").toUpperCase();
  if (!ALLOWED_SAC_CODES.some((item) => item.code === sacCode)) {
    return {
      ok: false,
      error: `Unsupported SAC code "${sacCode}". Allowed YCS service SAC codes: ${ALLOWED_SAC_CODES.map((c) => c.code).join(", ")}.`,
    };
  }

  const gstRatePct = input.gstRatePct ?? 18;
  if (![0, 5, 12, 18, 28].includes(gstRatePct)) {
    return {
      ok: false,
      error: "GST rate must be a valid Indian GST slab (0%, 5%, 12%, 18%, or 28%).",
    };
  }

  let validatedBuyerGstin: string | undefined;
  let derivedStateFromGstin: string | null = null;
  if (input.buyerGstin && input.buyerGstin.trim().length > 0) {
    const gstinCheck = validateIndianGstin(input.buyerGstin);
    if (!gstinCheck.ok) {
      return gstinCheck;
    }
    validatedBuyerGstin = gstinCheck.normalized;
    derivedStateFromGstin = gstinCheck.stateName;
  }

  const requestedState = input.placeOfSupplyState?.trim();
  const placeOfSupplyState = requestedState
    ? normalizeIndianStateName(requestedState)
    : derivedStateFromGstin ?? SELLER_REGISTERED_STATE;

  if (
    derivedStateFromGstin &&
    requestedState &&
    derivedStateFromGstin.toLowerCase() !== placeOfSupplyState.toLowerCase()
  ) {
    return {
      ok: false,
      error: `Buyer GSTIN jurisdiction (${derivedStateFromGstin}) does not match selected Place of Supply (${placeOfSupplyState}).`,
    };
  }

  const taxRegime: GstTaxRegime =
    placeOfSupplyState.toLowerCase() === SELLER_REGISTERED_STATE.toLowerCase()
      ? "INTRA_STATE"
      : "INTER_STATE";

  const totalGstPaise = Math.round((subtotalPaise * gstRatePct) / 100);
  const gstInr = totalGstPaise / 100;

  let cgstInr = 0;
  let sgstInr = 0;
  let igstInr = 0;

  if (taxRegime === "INTRA_STATE") {
    const cgstPaise = Math.floor(totalGstPaise / 2);
    const sgstPaise = totalGstPaise - cgstPaise;
    cgstInr = cgstPaise / 100;
    sgstInr = sgstPaise / 100;
  } else {
    igstInr = totalGstPaise / 100;
  }

  const totalInr = (subtotalPaise + totalGstPaise) / 100;

  return {
    ok: true,
    data: {
      sacCode,
      sellerState: SELLER_REGISTERED_STATE,
      placeOfSupplyState,
      ...(validatedBuyerGstin ? { buyerGstin: validatedBuyerGstin } : {}),
      gstRatePct,
      taxRegime,
      subtotalInr,
      cgstInr,
      sgstInr,
      igstInr,
      gstInr,
      totalInr,
    },
  };
}

/**
 * West Bengal State Tax on Professions, Trades, Callings and Employments Act
 * Monthly salary slab rates (INR).
 */
export function calculateWestBengalProfessionalTax(
  monthlyEarnedGrossInr: number,
): number {
  if (!Number.isFinite(monthlyEarnedGrossInr) || monthlyEarnedGrossInr <= 10_000) {
    return 0;
  }
  if (monthlyEarnedGrossInr <= 15_000) {
    return 110;
  }
  if (monthlyEarnedGrossInr <= 25_000) {
    return 130;
  }
  if (monthlyEarnedGrossInr <= 40_000) {
    return 150;
  }
  return 200;
}

export interface IndianPayrollCalculationResult {
  grossInr: number;
  deductionsInr: number;
  netPayableInr: number;
  statutoryBreakdown: PayrollStatutoryBreakdown;
}

export function calculateIndianStatutoryPayroll(input: {
  monthlyGrossInr: number;
  payableDays: number;
  presentDays: number;
  tdsInr?: number;
  otherDeductionsInr?: number;
  epfWageCappedAt15k?: boolean;
  manualDeductionsOverrideInr?: number;
}): { ok: true; data: IndianPayrollCalculationResult } | { ok: false; error: string } {
  if (!Number.isFinite(input.monthlyGrossInr) || input.monthlyGrossInr <= 0) {
    return { ok: false, error: "Assignment monthly gross must be positive." };
  }
  if (!Number.isFinite(input.payableDays) || input.payableDays < 1) {
    return { ok: false, error: "Payable days must be at least 1." };
  }
  if (
    !Number.isFinite(input.presentDays) ||
    input.presentDays < 0 ||
    input.presentDays > input.payableDays
  ) {
    return {
      ok: false,
      error: "Present days must be between 0 and total payable days.",
    };
  }

  const grossInr = Math.round(
    (input.monthlyGrossInr / input.payableDays) * input.presentDays,
  );
  const basicWageInr = Math.round(grossInr * 0.5);
  const hraAndAllowancesInr = Math.max(0, grossInr - basicWageInr);

  const epfCapped = input.epfWageCappedAt15k ?? true;
  const epfWageBaseInr = epfCapped
    ? Math.min(basicWageInr, 15_000)
    : basicWageInr;
  const employeeEpfInr = Math.round(epfWageBaseInr * 0.12);
  const totalEmployerPfContribution = Math.round(epfWageBaseInr * 0.12);
  const employerEpsInr = Math.round(
    Math.min(epfWageBaseInr, 15_000) * 0.0833,
  );
  const employerEpfInr = Math.max(
    0,
    totalEmployerPfContribution - employerEpsInr,
  );

  // ESIC statutory ceiling: INR 21,000 monthly gross eligibility
  const esicApplicable = input.monthlyGrossInr <= 21_000;
  const employeeEsicInr = esicApplicable ? Math.ceil(grossInr * 0.0075) : 0;
  const employerEsicInr = esicApplicable ? Math.ceil(grossInr * 0.0325) : 0;

  const professionalTaxInr = calculateWestBengalProfessionalTax(grossInr);
  const tdsInr = Math.max(0, Math.round(input.tdsInr ?? 0));
  const otherDeductionsInr = Math.max(0, Math.round(input.otherDeductionsInr ?? 0));

  const statutoryTotal =
    employeeEpfInr +
    employeeEsicInr +
    professionalTaxInr +
    tdsInr +
    otherDeductionsInr;

  let deductionsInr: number;
  if (input.manualDeductionsOverrideInr !== undefined) {
    if (
      !Number.isFinite(input.manualDeductionsOverrideInr) ||
      input.manualDeductionsOverrideInr < 0
    ) {
      return {
        ok: false,
        error: "Payroll deductions cannot be negative.",
      };
    }
    const roundedOverride = Math.round(input.manualDeductionsOverrideInr);
    if (roundedOverride > grossInr) {
      return {
        ok: false,
        error: "Deductions cannot exceed prorated gross earnings.",
      };
    }
    deductionsInr = roundedOverride;
  } else {
    deductionsInr = Math.min(grossInr, statutoryTotal);
  }

  const netPayableInr = Math.max(0, grossInr - deductionsInr);
  const employerTotalContributionInr =
    employerEpfInr + employerEpsInr + employerEsicInr;

  return {
    ok: true,
    data: {
      grossInr,
      deductionsInr,
      netPayableInr,
      statutoryBreakdown: {
        basicWageInr,
        hraAndAllowancesInr,
        epfWageBaseInr,
        employeeEpfInr,
        employerEpfInr,
        employerEpsInr,
        employeeEsicInr,
        employerEsicInr,
        esicApplicable,
        professionalTaxInr,
        tdsInr,
        otherDeductionsInr,
        totalEmployeeDeductionsInr: deductionsInr,
        employerTotalContributionInr,
        employerCtcInr: grossInr + employerTotalContributionInr,
        ptState: "West Bengal",
      },
    },
  };
}
