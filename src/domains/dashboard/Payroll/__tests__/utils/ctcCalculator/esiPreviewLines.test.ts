import { describe, expect, it } from 'vitest';

import { calculateCtcBreakdown } from '../../../utils/ctcCalculator/calculateCtcBreakdown';
import { CtcDeductionComponent, CtcEarningComponent } from '../../../utils/ctcCalculator/types';

// Structure from the ticket: Basic 50% of gross, HRA 50% of Basic, Conveyance 10% of gross,
// Other Allowance balancing, PF on Basic.
const earnings: CtcEarningComponent[] = [
    { id: 'basic', componentName: 'Basic Salary', calculationType: 'PERCENTAGE', calculationBasis: 'GROSS_SALARY', amountPercentage: 50, calculatedAmount: 0 },
    { id: 'hra', componentName: 'House Rent Allowance', calculationType: 'PERCENTAGE', calculationBasis: 'BASIC_SALARY', amountPercentage: 50, calculatedAmount: 0 },
    { id: 'conv', componentName: 'Conveyance Allowance', calculationType: 'PERCENTAGE', calculationBasis: 'GROSS_SALARY', amountPercentage: 10, calculatedAmount: 0 },
    { id: 'other', componentName: 'Other Allowance', calculationType: 'BALANCING', calculatedAmount: 0 },
];
const pf: CtcDeductionComponent = { id: 'pf', deductionName: 'Provident Fund (PF)', calculationType: 'PERCENTAGE', salaryDeductionType: 'BASIC_SALARY', amountPercentage: 12, calculatedAmount: 0 };
const pt: CtcDeductionComponent = { id: 'pt', deductionName: 'Professional Tax', calculationType: 'FIXED', amountPercentage: 200, calculatedAmount: 0 };

const preview = (annualCTC: number, extra: Partial<Parameters<typeof calculateCtcBreakdown>[0]> = {}) =>
    calculateCtcBreakdown({
        annualCTC,
        epfPolicy: 'CAPPED_15000',
        earnings,
        deductions: [pf],
        esiApplicable: true,
        excludeProfessionalTax: true,
        ...extra,
    });

describe('New-structure preview — ESI lines (gross ≤ ₹21,000, ESI on for the company)', () => {
    it('Annual CTC ₹2,36,000 shows the ticket\'s "Should show" figures', () => {
        const b = preview(236000);
        expect(b.grossSalary).toBeCloseTo(17918.67, 2);
        expect(b.employerPf.employerTotal).toBe(1165);
        expect(b.esi).toMatchObject({ eligible: true, employerContribution: 583, employeeContribution: 135 });
        expect(b.costToCompany).toBeCloseTo(19666.67, 2);
        expect(b.deductions.find(d => d.id === 'pf')?.calculatedAmount).toBeCloseTo(1075, 0);
        expect(b.totalDeductions).toBeCloseTo(1210, 0);
        expect(b.netTakeHome).toBeCloseTo(16708.67, 0);
    });

    // Ticket's limit check. Gross is today's (₹20,956 — the ticket's "shown now" CTC
    // ₹22,318 is 20,956 + PF 1,362); only the ESI lines and the two totals change.
    it('Annual CTC ₹2,76,000 (gross just under ₹21,000): ESI ₹682 / ₹158, CTC ₹23,000', () => {
        const b = preview(276000);
        expect(b.grossSalary).toBeCloseTo(20956, 2);
        expect(b.esi).toMatchObject({ eligible: true, employerContribution: 682, employeeContribution: 158 });
        expect(b.costToCompany).toBeCloseTo(23000, 2);
        expect(b.netTakeHome).toBeCloseTo(20956 - 1257 - 158, 2); // PF Employee rounded to the rupee
    });

    it('Annual CTC ₹3,00,000 (gross above ₹21,000): no ESI lines, totals unchanged', () => {
        const b = preview(300000);
        const today = preview(300000, { esiApplicable: false });
        expect(b.grossSalary).toBeGreaterThan(21000);
        expect(b.esi?.eligible).toBe(false);
        expect(b.costToCompany).toBe(today.costToCompany);
        expect(b.totalDeductions).toBe(today.totalDeductions);
        expect(b.netTakeHome).toBe(today.netTakeHome);
    });

    it('CTC = Gross + employer PF + employer ESI; Net = Gross − Total Deductions', () => {
        const b = preview(236000);
        expect(b.costToCompany).toBeCloseTo(b.grossSalary + b.employerPf.total + (b.esi?.employerContribution || 0), 6);
        expect(b.netTakeHome).toBeCloseTo(b.grossSalary - b.totalDeductions, 6);
    });

    it('gross and earnings are unchanged by the ESI lines', () => {
        const withEsi = preview(236000);
        const without = preview(236000, { esiApplicable: false });
        expect(withEsi.grossSalary).toBe(without.grossSalary);
        expect(withEsi.earnings).toEqual(without.earnings);
    });

    it('ESI switched off for the company: no ESI lines, totals as before', () => {
        const b = preview(236000, { esiApplicable: false });
        expect(b.esi).toBeUndefined();
        expect(b.costToCompany).toBeCloseTo(19083.67, 2);
        expect(b.netTakeHome).toBeCloseTo(16843.67, 0);
    });

    it('Professional Tax is kept for saving but not counted', () => {
        const b = preview(236000, { deductions: [pf, pt] });
        expect(b.hideProfessionalTax).toBe(true);
        expect(b.deductions.find(d => d.id === 'pt')?.calculatedAmount).toBe(200);
        expect(b.totalDeductions).toBeCloseTo(1210, 0);
    });

    it('Revise Salary path (no flags) is unchanged: no ESI, Professional Tax counted', () => {
        const b = calculateCtcBreakdown({ annualCTC: 236000, epfPolicy: 'CAPPED_15000', earnings, deductions: [pf, pt] });
        expect(b.esi).toBeUndefined();
        expect(b.hideProfessionalTax).toBeUndefined();
        expect(b.costToCompany).toBeCloseTo(19083.67, 2);
        expect(b.totalDeductions).toBeCloseTo(1275, 0);
    });
});
