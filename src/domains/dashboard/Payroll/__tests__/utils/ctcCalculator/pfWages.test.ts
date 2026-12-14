import { describe, expect, it } from 'vitest';

import { calculateCtcBreakdown } from '../../../utils/ctcCalculator/calculateCtcBreakdown';
import { mapSalaryComponentsToEarnings } from '../../../utils/ctcCalculator/mapOrgComponentsToCtcModel';
import { isDearnessAllowanceName, resolvePfWages } from '../../../utils/ctcCalculator/pfWages';

// Mirrors the backend's pfWages.test.js (Ganesh Pawar's worked example). Within ₹2 —
// EDLI, admin charges and employer ESI are each rounded on their own.

const org = (extra: any[]) => [
    { id: 'basic', componentName: 'Basic Salary', calculationType: 'PERCENTAGE', calculationBasis: 'GROSS_SALARY', amountPercentage: 50, status: 'ACTIVE' },
    ...extra,
    { id: 'other', componentName: 'Other Allowance', calculationType: 'BALANCING', status: 'ACTIVE', countsAsPfWages: true },
];
const da = { id: 'da', componentName: 'Dearness Allowance', calculationType: 'PERCENTAGE', calculationBasis: 'BASIC_SALARY', amountPercentage: 10, status: 'ACTIVE', countsAsPfWages: true };
const hra = { id: 'hra', componentName: 'House Rent Allowance', calculationType: 'PERCENTAGE', calculationBasis: 'BASIC_SALARY', amountPercentage: 50, status: 'ACTIVE', countsAsPfWages: true };
const city = { id: 'city', componentName: 'City Allowance', calculationType: 'PERCENTAGE', calculationBasis: 'GROSS_SALARY', amountPercentage: 10, status: 'ACTIVE', countsAsPfWages: true };
const pf = { id: 'pf', deductionName: 'Provident Fund (PF)', calculationType: 'PERCENTAGE' as const, amountPercentage: 12, calculatedAmount: 0 };

const breakdown = (extra: any[]) =>
    calculateCtcBreakdown({
        annualCTC: 250236,
        epfPolicy: 'CAPPED_15000',
        earnings: mapSalaryComponentsToEarnings(org(extra)),
        deductions: [pf],
    });

describe('Counts as PF wages — CTC calculator', () => {
    it.each([
        { label: 'Basic only', extra: [], pfWages: 9500, gross: 19000, employerPf: 1236 },
        { label: '+ DA', extra: [da], pfWages: 10388, gross: 18888, employerPf: 1351 },
        { label: '+ HRA', extra: [da, hra], pfWages: 14678, gross: 18348, employerPf: 1907 },
        { label: '+ City Allowance', extra: [da, hra, city], pfWages: 16328, gross: 18141, employerPf: 2123 },
    ])('$label', ({ extra, pfWages, gross, employerPf }) => {
        const result = breakdown(extra);
        expect(Math.abs((result.pfWages || 0) - pfWages)).toBeLessThanOrEqual(2);
        expect(Math.abs(result.grossSalary - gross)).toBeLessThanOrEqual(2);
        expect(Math.abs(result.employerPf.total - employerPf)).toBeLessThanOrEqual(1);
        const employeePf = result.deductions.find(d => d.deductionName === 'Provident Fund (PF)')!.calculatedAmount;
        expect(Math.abs(employeePf - result.employerPf.employeeEpf)).toBeLessThanOrEqual(1);
    });

    it('the Balancing component never counts, even if flagged', () => {
        const earnings = mapSalaryComponentsToEarnings(org([]));
        expect(earnings.find(e => e.componentName === 'Other Allowance')!.countsAsPfWages).toBe(false);
        expect(earnings.find(e => e.componentName === 'Basic Salary')!.countsAsPfWages).toBe(true);
    });

    it('resolvePfWages ignores unflagged earnings', () => {
        expect(
            resolvePfWages(
                [
                    { componentName: 'Basic Salary', calculationType: 'FIXED', calculatedAmount: 10000 },
                    { componentName: 'House Rent Allowance', calculationType: 'FIXED', calculatedAmount: 5000 },
                ],
                10000
            )
        ).toBe(10000);
    });

    it('50% wage test: Basic + DA only — a PF-wages HRA does not count', () => {
        const at = (basicPct: number, extra: any[]) =>
            calculateCtcBreakdown({
                annualCTC: 600000,
                epfPolicy: 'CAPPED_15000',
                earnings: mapSalaryComponentsToEarnings([
                    { id: 'basic', componentName: 'Basic Salary', calculationType: 'PERCENTAGE', calculationBasis: 'GROSS_SALARY', amountPercentage: basicPct, status: 'ACTIVE' },
                    ...extra,
                    { id: 'other', componentName: 'Other Allowance', calculationType: 'BALANCING', status: 'ACTIVE' },
                ]),
                deductions: [pf],
            });
        const belowFloor = (r: any) => r.warnings.some((w: string) => w.startsWith('The Basic Salary is below 50%'));
        // Basic 30% of Gross with HRA ticked into PF wages — still below 50%.
        expect(belowFloor(at(30, [hra]))).toBe(true);
        // Basic 40% of Gross + DA 25% of Basic (10% of Gross) — wages are 50% of Gross.
        const da25 = { ...da, amountPercentage: 25 };
        expect(belowFloor(at(40, [da25]))).toBe(false);
    });

    it('recognises Dearness Allowance names', () => {
        expect(isDearnessAllowanceName('DA')).toBe(true);
        expect(isDearnessAllowanceName('Dearness')).toBe(true);
        expect(isDearnessAllowanceName('City Allowance')).toBe(false);
    });
});
