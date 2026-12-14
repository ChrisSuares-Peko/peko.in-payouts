import { describe, expect, it } from 'vitest';

import { calculateCtcBreakdown } from '../../../utils/ctcCalculator/calculateCtcBreakdown';
import {
    calculateEmployerPfContribution,
    resolveEdliAndAdminCharges,
} from '../../../utils/ctcCalculator/calculateEmployerPf';
import { CtcDeductionComponent, CtcEarningComponent } from '../../../utils/ctcCalculator/types';

// PF Employer's Contribution = A + B. A: 12% of PF wages, rounded (= employee PF).
// B: EDLI 0.5% + admin charges 0.5%, added with their paise, then rounded to the rupee once.

describe("PF Employer's Contribution — EDLI and admin charges added, then rounded once", () => {
    it("HR's sheet: PF wages ₹23,300 → ₹3,029 and ₹22,462 → ₹2,920", () => {
        const one = calculateEmployerPfContribution(23300, 'CAPPED_15000', 10, 2026);
        expect(one.adminEdli).toBe(233);
        expect(one.employerTotal).toBe(3029);

        const two = calculateEmployerPfContribution(22462, 'CAPPED_15000', 10, 2026);
        expect(two.edli).toBe(112.31);
        expect(two.adminCharges).toBe(112.31);
        expect(two.adminEdli).toBe(225);
        expect(two.employerTotal).toBe(2920);
    });

    it('at the PF wage ceiling the figure stays ₹3,250', () => {
        expect(calculateEmployerPfContribution(89025, 'CAPPED_15000', 10, 2026).employerTotal).toBe(3250);
    });

    it('matches the backend rule for each part (0.5 paise up, 50 paise up)', () => {
        expect(resolveEdliAndAdminCharges(22461)).toEqual({ edli: 112.31, adminCharges: 112.31, adminEdli: 225 });
        expect(resolveEdliAndAdminCharges(23250).adminEdli).toBe(233);
    });
});

// Structure from the ticket: Basic 50% of gross, HRA 50% of Basic, Conveyance 10% of gross,
// Other Allowance balancing, PF on Basic. FULL_BASIC so the figures don't depend on today's
// PF wage ceiling (Basic is under ₹25,000 either way).
const earnings: CtcEarningComponent[] = [
    { id: 'basic', componentName: 'Basic Salary', calculationType: 'PERCENTAGE', calculationBasis: 'GROSS_SALARY', amountPercentage: 50, calculatedAmount: 0 },
    { id: 'hra', componentName: 'House Rent Allowance', calculationType: 'PERCENTAGE', calculationBasis: 'BASIC_SALARY', amountPercentage: 50, calculatedAmount: 0 },
    { id: 'conv', componentName: 'Conveyance Allowance', calculationType: 'PERCENTAGE', calculationBasis: 'GROSS_SALARY', amountPercentage: 10, calculatedAmount: 0 },
    { id: 'other', componentName: 'Other Allowance', calculationType: 'BALANCING', calculatedAmount: 0 },
];
const deductions: CtcDeductionComponent[] = [
    { id: 'pf', deductionName: 'Provident Fund (PF)', calculationType: 'PERCENTAGE', salaryDeductionType: 'BASIC_SALARY', amountPercentage: 12, calculatedAmount: 0 },
];

describe('CTC Calculator — the employer PF row and its (i) breakdown', () => {
    // Ticket's "should show" columns. Gross is still chosen the same way; it lands on a
    // different rupee only because the employer PF it nets out has changed.
    it.each([
        { annualCTC: 595548, basic: 23300, gross: 46600, twelve: 2796, adminEdli: 233, employerPf: 3029, ctc: 49629 },
        { annualCTC: 574128, basic: 22462, gross: 44924, twelve: 2695, adminEdli: 225, employerPf: 2920, ctc: 47844 },
    ])('Annual CTC ₹$annualCTC → PF Employer\'s Contribution ₹$employerPf, CTC ₹$ctc', expected => {
        const b = calculateCtcBreakdown({ annualCTC: expected.annualCTC, epfPolicy: 'FULL_BASIC', earnings, deductions });
        const pf = b.employerPf;
        expect(b.basicSalary).toBe(expected.basic);
        expect(b.grossSalary).toBe(expected.gross);
        expect(pf.employerEps + pf.employerEpf).toBe(expected.twelve);
        expect(pf.adminEdli).toBe(expected.adminEdli);
        expect(pf.employerTotal).toBe(expected.employerPf);
        expect(b.costToCompany).toBe(expected.ctc);
        // The (i) breakdown adds up to the figure shown, which has no paise.
        expect(pf.employerEps + pf.employerEpf + pf.adminEdli).toBe(pf.employerTotal);
        expect(Number.isInteger(pf.employerTotal)).toBe(true);
    });
});
