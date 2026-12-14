import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import ReviseSalaryModal from '../../../../components/employeeDetails/modals/ReviseSalaryModal';
import { CtcBreakdown } from '../../../../utils/ctcCalculator/types';

// Revise CTC is the reference screen for the ESI ticket: for the same CTC it must show the
// same ESI figures and totals as Add Employee / the CTC Calculator (Professional Tax aside).
// The employee here is covered by ESI today and has a ₹200 Professional Tax.
const current: CtcBreakdown = {
    annualCTC: 200000,
    monthlyCTC: 16666.67,
    basicSalary: 0,
    grossSalary: 0,
    earnings: [
        { id: 'basic', componentName: 'Basic Salary', calculationType: 'PERCENTAGE', calculationBasis: 'GROSS_SALARY', amountPercentage: 50, calculatedAmount: 0 },
        { id: 'hra', componentName: 'House Rent Allowance', calculationType: 'PERCENTAGE', calculationBasis: 'BASIC_SALARY', amountPercentage: 50, calculatedAmount: 0 },
        { id: 'conv', componentName: 'Conveyance Allowance', calculationType: 'PERCENTAGE', calculationBasis: 'GROSS_SALARY', amountPercentage: 10, calculatedAmount: 0 },
        { id: 'other', componentName: 'Other Allowance', calculationType: 'BALANCING', calculatedAmount: 0 },
    ],
    employerPf: { pfWage: 0, ceiling: 15000, employeeEpf: 0, employerEps: 0, employerEpf: 0, edli: 0, adminCharges: 0, adminEdli: 0, employerTotal: 0, totalDeposit: 0, total: 0 },
    epfPolicy: 'CAPPED_15000',
    epfApplicable: true,
    esi: { eligible: true, employerContribution: 0, employeeContribution: 0, continuingAboveCeiling: false, coverageUntilMonth: null, coverageUntilYear: null },
    costToCompany: 0,
    deductions: [
        { id: 'pf', deductionName: 'Provident Fund (PF)', calculationType: 'PERCENTAGE', salaryDeductionType: 'BASIC_SALARY', amountPercentage: 12, calculatedAmount: 0 },
        { id: 'pt', deductionName: 'Professional Tax', calculationType: 'FIXED', amountPercentage: 200, calculatedAmount: 200 },
    ],
    totalDeductions: 0,
    netTakeHome: 0,
    warnings: [],
    isOverBudget: false,
};

// True when `a` comes before `b` in the page (document order).
const isBefore = (a: Element, b: Element) => {
    const all = Array.from(document.body.querySelectorAll('*'));
    return all.indexOf(a) < all.indexOf(b);
};

const rowValue = (label: string) =>
    ((screen.getByText(label).closest('.group') as HTMLElement).textContent || '').match(/₹ [\d,.]+ \/ month/)?.[0];
const footerValue = (label: string) =>
    (screen.getByText(label).parentElement?.textContent || '').match(/₹ [\d,.]+ \/ month/)?.[0];

describe('Revise CTC (reference) — same CTC, same ESI figures as Add Employee', { timeout: 30000 }, () => {
    it('₹2,36,000: ESI ₹583 / ₹135, CTC ₹19,666.67; only Professional Tax differs', () => {
        render(
            <ReviseSalaryModal open employeeName="Test" breakdown={current} revisionHistory={[]} onCancel={vi.fn()} onSave={vi.fn()} />
        );
        fireEvent.change(screen.getByPlaceholderText('e.g. 12,00,000'), { target: { value: '236000' } });

        expect(footerValue('Gross Income')).toBe('₹ 17,918.67 / month');
        expect(rowValue("PF Employer's Contribution")).toBe('₹ 1,165 / month');
        expect(rowValue("ESI Employer's Contribution")).toBe('₹ 583 / month');
        expect(footerValue('Cost to Company (CTC)')).toBe('₹ 19,666.67 / month');
        expect(rowValue("PF Employee's Contribution")).toBe('₹ 1,075 / month');
        expect(rowValue("ESI Employee's Contribution")).toBe('₹ 135 / month');
        // Professional Tax is listed and counted here (unchanged): 1,210 + 200.
        expect(rowValue('Professional Tax')).toBe('₹ 200 / month');
        expect(footerValue('Total Deductions')).toBe('₹ 1,410 / month');
        expect(screen.getByText('₹ 16,508.67 / month')).toBeTruthy(); // = 16,708.67 − PT 200

        // New position: ESI Employee directly below PF Employee, above Professional Tax.
        const pf = screen.getByText("PF Employee's Contribution");
        const esi = screen.getByText("ESI Employee's Contribution");
        const pt = screen.getByText('Professional Tax');
        expect(isBefore(pf, esi)).toBe(true);
        expect(isBefore(esi, pt)).toBe(true);
    });
});
