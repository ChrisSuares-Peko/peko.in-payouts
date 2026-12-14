import { describe, expect, it } from 'vitest';

import { calculateCtcBreakdown } from '../../../utils/ctcCalculator/calculateCtcBreakdown';
import { roundPfToRupee } from '../../../utils/ctcCalculator/calculateEmployerPf';
import { CtcDeductionComponent, CtcEarningComponent } from '../../../utils/ctcCalculator/types';

// Employee PF is a whole rupee everywhere it is shown: 50 paise or more rounds up, less is
// dropped — the same figure payroll deducts.

const earnings: CtcEarningComponent[] = [
    {
        id: 'basic',
        componentName: 'Basic Salary',
        calculationType: 'PERCENTAGE',
        calculationBasis: 'GROSS_SALARY',
        amountPercentage: 50,
        calculatedAmount: 0,
    },
    {
        id: 'hra',
        componentName: 'House Rent Allowance',
        calculationType: 'PERCENTAGE',
        calculationBasis: 'COMPONENT',
        calculationBasedOn: 'basic',
        amountPercentage: 50,
        calculatedAmount: 0,
    },
    { id: 'other', componentName: 'Other Allowance', calculationType: 'BALANCING', calculatedAmount: 0 },
];

const deductions: CtcDeductionComponent[] = [
    {
        id: 'pf',
        deductionName: 'Provident Fund (PF)',
        calculationType: 'PERCENTAGE',
        salaryDeductionType: 'BASIC_SALARY',
        amountPercentage: 12,
        calculatedAmount: 0,
    },
];

const amountOf = (list: { componentName?: string; deductionName?: string; calculatedAmount: number }[], name: string) =>
    list.find(c => (c.componentName || c.deductionName) === name)?.calculatedAmount;
const sum = (list: { calculatedAmount: number }[]) => list.reduce((s, c) => s + c.calculatedAmount, 0);

describe('roundPfToRupee', () => {
    it.each([
        [1952.16, 1952], // 16,268 × 12% — rounds down
        [1242.846, 1243], // 10,357.05 × 12% — rounds up
        [1761.504, 1762], // 14,679.20 × 12% — 50 paise rounds up
        [1761.4999999999998, 1762], // floating-point 50 paise still rounds up
        [1761.49, 1761],
        [3000, 3000],
        [0, 0],
    ])('%s → %s', (exact, expected) => {
        expect(roundPfToRupee(exact)).toBe(expected);
    });
});

// Employer PF here follows Task 34954 (admin charges and EDLI added with their paise, then
// rounded once), so the same CTCs land on a gross ₹1 lower than before 34954 — the gross is
// still chosen the same way; only the employer PF it nets out changed.
describe('CTC Calculator — employee PF in whole rupees', () => {
    it('ticket sample: CTC ₹4,15,800 a year (₹34,650 a month), PF shown in earnings', () => {
        const result = calculateCtcBreakdown({
            annualCTC: 415800,
            epfPolicy: 'CAPPED_15000',
            showPfInEarnings: true,
            earnings,
            deductions,
        });

        // Basic ₹16,267.50 → 12% = ₹1,952.10 → ₹1,952.
        expect(result.basicSalary).toBe(16267.5);
        expect(result.grossSalary).toBe(32535);
        expect(amountOf(result.earnings, 'House Rent Allowance')).toBe(8133.75);
        expect(amountOf(result.earnings, "PF Employee's Contribution")).toBe(1952);
        expect(amountOf(result.earnings, 'Other Allowance')).toBe(6181.75);
        expect(sum(result.earnings)).toBe(32535);

        expect(amountOf(result.deductions, 'Provident Fund (PF)')).toBe(1952);
        expect(result.totalDeductions).toBe(1952);
        expect(result.netTakeHome).toBe(30583);

        // ₹1,952 + (81.34 + 81.34 = 162.68 → ₹163) = ₹2,115.
        expect(result.employerPf.employerTotal).toBe(2115);
        expect(result.employerPf.adminEdli).toBe(163);
        expect(result.costToCompany).toBe(34650);
    });

    // Basic ₹9,500 → 12% = ₹1,140. (Gross here is under the ESI ceiling; the CTC line is not
    // asserted — this solver's costToCompany leaves employer ESI out.)
    it('ticket case: CTC ₹2,50,236 a year — employee PF is a whole rupee (₹1,140)', () => {
        const result = calculateCtcBreakdown({
            annualCTC: 250236,
            epfPolicy: 'CAPPED_15000',
            showPfInEarnings: true,
            earnings,
            deductions,
        });

        expect(result.basicSalary).toBe(9500);
        expect(amountOf(result.deductions, 'Provident Fund (PF)')).toBe(1140);
        expect(amountOf(result.earnings, "PF Employee's Contribution")).toBe(1140);
        expect(amountOf(result.earnings, 'Other Allowance')).toBe(3610);
        expect(sum(result.earnings)).toBeCloseTo(result.grossSalary, 2);
        expect(result.totalDeductions).toBe(1140);
        expect(result.netTakeHome).toBe(result.grossSalary - 1140);
    });

    it('PF not shown in earnings: deductions still whole rupee, earnings unchanged', () => {
        const result = calculateCtcBreakdown({
            annualCTC: 415800,
            epfPolicy: 'CAPPED_15000',
            showPfInEarnings: false,
            earnings,
            deductions,
        });

        expect(amountOf(result.earnings, "PF Employee's Contribution")).toBeUndefined();
        expect(amountOf(result.earnings, 'Other Allowance')).toBe(8133.75);
        expect(amountOf(result.deductions, 'Provident Fund (PF)')).toBe(1952);
        expect(result.netTakeHome).toBe(30583);
    });
});
