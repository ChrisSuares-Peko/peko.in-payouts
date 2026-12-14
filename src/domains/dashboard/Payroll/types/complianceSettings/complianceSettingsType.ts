export type EpfPayload = {
    epfNumber: string;
    pfWagesPolicy: 'CAPPED_15000' | 'FULL_BASIC';
    enableProRatedPfWage: boolean;
    considerSalaryComponents: boolean;
};

export type EpfApplicabilityHistoryEntry = {
    isApplicable: boolean;
    effectiveMonth: number;
    effectiveYear: number;
    changedAt: string;
    changedBy?: string | null;
};

// GET/PUT .../compliance-settings/epf-applicability — the establishment-level EPF switch
// plus what the settings page needs to decide whether it can be turned off.
export type EpfApplicability = {
    isApplicable: boolean;
    activeEmployeeCount: number;
    mandatoryThreshold: number;
    canDisable: boolean;
    hasProcessedPayroll: boolean;
    // The earliest payroll month a flip made right now changes.
    nextEffectiveMonth: number;
    nextEffectiveYear: number;
    // Every month a flip made right now changes, in order; every later month changes too.
    affectedPeriods?: AffectedPeriod[];
    history: EpfApplicabilityHistoryEntry[];
    // "Show PF Employee's Contribution in Earnings" — display only, default OFF.
    showEmployeePfInEarnings: boolean;
    // What PF is worked out on — "Basic + DA + HRA" (every earning ticked "Counts as PF wages").
    pfWagesBase?: string;
    earningsLineHistory: {
        showInEarnings: boolean;
        effectiveMonth: number;
        effectiveYear: number;
        changedAt: string;
        changedBy?: string | null;
    }[];
};

export type EpfApplicabilityResponse = {
    status: boolean;
    responseCode: string;
    message: string;
    data: EpfApplicability;
};

// GET/PUT .../compliance-settings/statutory-deductions — the statutory rows listed first in
// HR Settings > Salary Components > Deductions, each with its company-wide status. EPF's
// status is the same switch as Compliance Settings > EPF; Income Tax (TDS) has no switch.
export type StatutoryDeductionKey = 'epf' | 'esi' | 'professionalTax' | 'laborWelfareFund' | 'tds';
export type StatutoryDeductionSwitchKey = Exclude<StatutoryDeductionKey, 'tds'>;

// A payroll month a company switch flip changes — every salary not marked as Paid. In a
// partly paid month only the unpaid salaries change.
export type AffectedPeriod = {
    month: number;
    year: number;
    partiallyPaid: boolean;
};

export type StatutoryDeductionsStatus = {
    nextEffectiveMonth: number;
    nextEffectiveYear: number;
    // Every month a flip made right now changes, in order; every later month changes too.
    affectedPeriods?: AffectedPeriod[];
    hasProcessedPayroll: boolean;
    isDearnessAllowanceActive: boolean;
    // What PF is worked out on company-wide — "Basic + DA + HRA".
    pfWagesBase?: string;
    items: {
        epf: {
            isApplicable: boolean;
            activeEmployeeCount: number;
            mandatoryThreshold: number;
            canDisable: boolean;
        };
        esi: { isApplicable: boolean };
        professionalTax: { isApplicable: boolean };
        laborWelfareFund: { isApplicable: boolean };
        tds: { isApplicable: boolean };
    };
};

export type StatutoryDeductionsStatusResponse = {
    status: boolean;
    responseCode: string;
    message: string;
    data: StatutoryDeductionsStatus;
};

export type saveEpfResponse = {
    status: boolean;
    responseCode: string;
    message: string;
    data: EpfPayload;
};

export type EsiPayload = {
    esiNumber: string;
};

export type saveEsiResponse = {
    status: boolean;
    responseCode: string;
    message: string;
    data: EsiPayload;
};
export type TaxPayload = {
    ptNumber: string;
};

export type LabWelfarePayload = {
    workState: string;
    registrationNumber?: string;
};

export interface BsrDetails {
    bankName?: string;
    bsrCode: string;
}

export interface AuthorizedSignatoryDetails {
    name: string;
    // Father's Name/Signature are no longer collected by the redesigned TDS form, but stay
    // optional here (rather than removed) since a save still merges onto whatever an org
    // already has saved for them server-side.
    fathersName?: string;
    signature?: string; // This could be a URL or file path to the signature image
    placeOfSigning?: string;
}

export interface TdsSettingsPayload {
    tan: string;
    taxRegime?: string;
    assignedCommissioner?: string;
    address?: string;
    bsr: BsrDetails;
    authorizedSignatoryDetails: AuthorizedSignatoryDetails;
}

// GET/PUT .../compliance-settings/tds-calculation — TDS > TDS calculation.
export type TdsYearRounding = 'EXACT' | 'TEN';
export type TdsMonthlyRule = 'AUTO' | 'MONTH';

export type TdsCalculationPayload = {
    yearRounding: TdsYearRounding;
    monthlyRule: TdsMonthlyRule;
    // Calendar month 1–12; only used under MONTH.
    adjustMonth: number;
};

export type TdsCalculation = TdsCalculationPayload & {
    // e.g. "March 2027" — the saved month in the current tax year.
    adjustMonthLabel: string;
    // Current month to March of the current tax year, without months already fully paid.
    adjustMonthOptions: { month: number; year: number; label: string }[];
    fy: string;
    changed?: boolean;
};

export type TdsCalculationResponse = {
    status: boolean;
    responseCode: string;
    message: string;
    data: TdsCalculation;
};

export type saveLabWelfareResponse = {
    status: boolean;
    responseCode: string;
    message: string;
    data: LabWelfarePayload;
};

export type ComplianceSettingsResponse = {
    status: boolean;
    responseCode: string;
    message: string;
    data: {
        epf: {
            epfNumber: string;
            pfWagesPolicy: 'CAPPED_15000' | 'FULL_BASIC';
            enableProRatedPfWage: boolean;
            considerSalaryComponents: boolean;
            isApplicable?: boolean;
            applicabilityHistory?: EpfApplicabilityHistoryEntry[];
            showEmployeePfInEarnings?: boolean;
        };
        esi: {
            esiNumber: string;
            deductionCycle: 'Monthly' | 'Quarterly' | 'Half-Yearly' | 'Yearly';
            employeeContribution: number;
            employerContribution: number;
        };
        professionalTax: {
            ptNumber: string;
            deductionCycle: 'Monthly' | 'Quarterly' | 'Half-Yearly' | 'Yearly';
            incomeSlabs: {
                incomeStartRange: number;
                incomeEndRange: number;
                taxAmount: number;
                _id: string;
            }[];
        };
        laborWelfareFund: {
            workState: string;
            registrationNumber?: string;
        };
    };
    _id: string;
};

export type UpdateComplianceSettingsPayload = {
    epf?: {
        epfNumber?: string;
        pfWagesPolicy?: 'CAPPED_15000' | 'FULL_BASIC';
        enableProRatedPfWage?: boolean;
        considerSalaryComponents?: boolean;
    };
    esi?: {
        esiNumber?: string;
        deductionCycle?: 'Monthly' | 'Quarterly' | 'Half-Yearly' | 'Yearly';
        employeeContribution?: number;
        employerContribution?: number;
        enableEmployerContribution?: boolean;
    };
    professionalTax?: {
        ptNumber?: string;
        deductionCycle?: 'Monthly' | 'Quarterly' | 'Half-Yearly' | 'Yearly';
        incomeSlabs?: Array<{
            incomeStartRange: number;
            incomeEndRange: number;
            taxAmount: number;
        }>;
    };
    laborWelfareFund?: {
        workState?: string;
        registrationNumber?: string;
    };
};
