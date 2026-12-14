import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import CtcBreakdownCard from '../../../components/ctcCalculator/CtcBreakdownCard';
import { calculateCtcBreakdown } from '../../../utils/ctcCalculator/calculateCtcBreakdown';
import { CtcDeductionComponent, CtcEarningComponent } from '../../../utils/ctcCalculator/types';

const earnings: CtcEarningComponent[] = [
    { id: 'basic', componentName: 'Basic Salary', calculationType: 'PERCENTAGE', calculationBasis: 'GROSS_SALARY', amountPercentage: 50, calculatedAmount: 0 },
    { id: 'hra', componentName: 'House Rent Allowance', calculationType: 'PERCENTAGE', calculationBasis: 'BASIC_SALARY', amountPercentage: 50, calculatedAmount: 0 },
    { id: 'conv', componentName: 'Conveyance Allowance', calculationType: 'PERCENTAGE', calculationBasis: 'GROSS_SALARY', amountPercentage: 10, calculatedAmount: 0 },
    { id: 'other', componentName: 'Other Allowance', calculationType: 'BALANCING', calculatedAmount: 0 },
];
const deductions: CtcDeductionComponent[] = [
    { id: 'pf', deductionName: 'Provident Fund (PF)', calculationType: 'PERCENTAGE', salaryDeductionType: 'BASIC_SALARY', amountPercentage: 12, calculatedAmount: 0 },
    { id: 'pt', deductionName: 'Professional Tax', calculationType: 'FIXED', amountPercentage: 200, calculatedAmount: 0 },
    { id: 'canteen', deductionName: 'Canteen', calculationType: 'FIXED', amountPercentage: 500, calculatedAmount: 0 },
];

// True when `a` comes before `b` in the page (document order).
const isBefore = (a: Element, b: Element) => {
    const all = Array.from(document.body.querySelectorAll('*'));
    return all.indexOf(a) < all.indexOf(b);
};
const labelsInOrder = (labels: string[]) =>
    labels.map(label => screen.getByText(label)).every((el, i, all) => i === 0 || isBefore(all[i - 1], el));

describe('CtcBreakdownCard — ESI lines on a new structure (Add Employee / CTC Calculator)', () => {
    const breakdown = calculateCtcBreakdown({
        annualCTC: 236000,
        epfPolicy: 'CAPPED_15000',
        earnings,
        deductions,
        esiApplicable: true,
        excludeProfessionalTax: true,
    });

    it('shows both ESI rows in place, totals including them, and no Professional Tax', () => {
        render(<CtcBreakdownCard breakdown={breakdown} editable />);
        expect(screen.getByText('₹ 583 / month')).toBeTruthy();
        expect(screen.getByText('₹ 135 / month')).toBeTruthy();
        expect(screen.getByText('₹ 19,666.67 / month')).toBeTruthy(); // CTC
        // Total Deductions: PF 1,075 + ESI 135 + Canteen 500 (PT ₹200 not counted);
        // Net = 17,918.67 − 1,710.
        expect(screen.getByText('₹ 1,710 / month')).toBeTruthy();
        expect(screen.getByText('₹ 16,208.67 / month')).toBeTruthy();
        expect(screen.queryByText('Professional Tax')).toBeNull();
        expect(
            labelsInOrder([
                "PF Employer's Contribution",
                "ESI Employer's Contribution",
                'Cost to Company (CTC)',
                "PF Employee's Contribution",
                "ESI Employee's Contribution",
                'Canteen',
                'Total Deductions',
            ])
        ).toBe(true);
    });

    it('with EPF off, the employee ESI row leads the deductions', () => {
        const noPf = calculateCtcBreakdown({
            annualCTC: 236000,
            epfPolicy: 'CAPPED_15000',
            epfApplicable: false,
            earnings,
            deductions,
            esiApplicable: true,
            excludeProfessionalTax: true,
        });
        render(<CtcBreakdownCard breakdown={noPf} editable />);
        expect(screen.queryByText("PF Employee's Contribution")).toBeNull();
        expect(labelsInOrder(["ESI Employee's Contribution", 'Canteen'])).toBe(true);
    });

    it('with ESI off for the company, no ESI rows', () => {
        const off = calculateCtcBreakdown({
            annualCTC: 236000,
            epfPolicy: 'CAPPED_15000',
            earnings,
            deductions,
            esiApplicable: false,
            excludeProfessionalTax: true,
        });
        render(<CtcBreakdownCard breakdown={off} editable />);
        expect(screen.queryByText("ESI Employer's Contribution")).toBeNull();
        expect(screen.queryByText("ESI Employee's Contribution")).toBeNull();
    });
});
