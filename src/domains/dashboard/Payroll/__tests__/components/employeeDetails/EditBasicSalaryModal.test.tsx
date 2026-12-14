import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import EditBasicSalaryModal from '../../../components/employeeDetails/modals/EditBasicSalaryModal';
import { CompanyBasicRule, CtcBreakdown } from '../../../utils/ctcCalculator/types';

const companyGross: CompanyBasicRule = {
    calculationType: 'PERCENTAGE',
    calculationBasis: 'GROSS_SALARY',
    amountPercentage: 50,
};

const breakdownFor = (overrides: Partial<CtcBreakdown> = {}): CtcBreakdown =>
    ({
        annualCTC: 1209000,
        monthlyCTC: 100750,
        basicSalary: 48750,
        grossSalary: 97500,
        earnings: [
            {
                id: 'basic',
                componentName: 'Basic Salary',
                calculationType: 'PERCENTAGE',
                calculationBasis: 'GROSS_SALARY',
                amountPercentage: 50,
                calculatedAmount: 48750,
            },
            {
                id: 'other',
                componentName: 'Other Allowance',
                calculationType: 'BALANCING',
                calculatedAmount: 48750,
            },
        ],
        companyBasicRule: companyGross,
        basicFollowsCompanyRule: true,
        ...overrides,
    }) as CtcBreakdown;

const renderModal = (
    breakdown: CtcBreakdown,
    previewData: Partial<CtcBreakdown> = { basicSalary: 48750, grossSalary: 97500, earnings: breakdown.earnings }
) => {
    const onSave = vi.fn().mockResolvedValue(true);
    const onPreview = vi.fn().mockResolvedValue({ success: true, data: previewData });
    render(
        <EditBasicSalaryModal
            open
            breakdown={breakdown}
            onCancel={vi.fn()}
            onPreview={onPreview}
            onSave={onSave}
        />
    );
    return { onSave, onPreview };
};

// Save is enabled once the server preview for the value entered has arrived.
const saveWhenReady = async () => {
    const save = screen.getByText('Save').closest('button') as HTMLButtonElement;
    await waitFor(() => expect(save.disabled).toBe(false), { timeout: 2000 });
    fireEvent.click(save);
};

const pfDeduction = (amount: number) => ({
    id: 'pf',
    deductionName: 'Provident Fund (PF)',
    calculatedAmount: amount,
});

// Sneha Jain: Basic 50% of Gross ₹16,432, Gross ₹32,864, CTC ₹35,000.
const sneha = () =>
    breakdownFor({
        annualCTC: 420000,
        basicSalary: 16432,
        grossSalary: 32864,
        netTakeHome: 30892.16,
        employerPf: { total: 2136 } as CtcBreakdown['employerPf'],
        deductions: [pfDeduction(1971.84)] as CtcBreakdown['deductions'],
        earnings: [
            { id: 'basic', componentName: 'Basic Salary', calculationType: 'PERCENTAGE', calculationBasis: 'GROSS_SALARY', amountPercentage: 50, calculatedAmount: 16432 },
            { id: 'hra', componentName: 'House Rent Allowance', calculationType: 'PERCENTAGE', calculationBasis: 'BASIC_SALARY', amountPercentage: 50, calculatedAmount: 8216 },
            { id: 'other', componentName: 'Other Allowance', calculationType: 'BALANCING', calculatedAmount: 8216 },
        ] as CtcBreakdown['earnings'],
    });

describe('EditBasicSalaryModal', () => {
    it('shows the company basis and Fixed amount only — no basis switch', () => {
        renderModal(breakdownFor());

        expect(screen.getByLabelText('Percentage of Gross')).toBeTruthy();
        expect(screen.getByLabelText('Fixed amount')).toBeTruthy();
        expect(screen.queryByText('Percentage of CTC')).toBeNull();
        expect(screen.getByText(/Other Allowance absorbs this change/)).toBeTruthy();
    });

    it("follows the company rule when the company's own percentage is saved", async () => {
        const { onSave } = renderModal(breakdownFor());

        await saveWhenReady();

        await waitFor(() =>
            expect(onSave).toHaveBeenCalledWith({
                calculationType: 'PERCENTAGE',
                amountPercentage: 50,
                followCompanyRule: true,
            })
        );
    });

    it("saves a different percentage as the employee's own, with no basis", async () => {
        const { onSave } = renderModal(breakdownFor());

        fireEvent.change(screen.getByRole('spinbutton'), { target: { value: '55' } });
        await saveWhenReady();

        await waitFor(() =>
            expect(onSave).toHaveBeenCalledWith({
                calculationType: 'PERCENTAGE',
                amountPercentage: 55,
            })
        );
    });

    it('labels a % of CTC company basis as fixed text', () => {
        renderModal(
            breakdownFor({
                companyBasicRule: { ...companyGross, calculationBasis: 'CTC' },
            })
        );

        expect(screen.getByLabelText('Percentage of CTC')).toBeTruthy();
        expect(screen.queryByText('Percentage of Gross')).toBeNull();
    });

    it('shows the figures the save produces — CTC held, so PF, Gross and take-home move', async () => {
        const { onPreview } = renderModal(sneha(), {
            basicSalary: 17965.2,
            grossSalary: 32664,
            netTakeHome: 30508.18,
            employerPf: { total: 2336 } as CtcBreakdown['employerPf'],
            deductions: [pfDeduction(2155.82)] as CtcBreakdown['deductions'],
            earnings: [
                { id: 'basic', componentName: 'Basic Salary', calculatedAmount: 17965.2 },
                { id: 'hra', componentName: 'House Rent Allowance', calculatedAmount: 8982.6 },
                { id: 'other', componentName: 'Other Allowance', calculatedAmount: 2449.8 },
            ] as CtcBreakdown['earnings'],
        });

        expect(screen.getByText(/CTC stays fixed at ₹ 35,000 \/ month — Other Allowance absorbs this change/)).toBeTruthy();
        fireEvent.change(screen.getByRole('spinbutton'), { target: { value: '55' } });

        expect(await screen.findByText(/Basic Salary becomes ₹ 17,965\.2/, {}, { timeout: 2000 })).toBeTruthy();
        expect(onPreview).toHaveBeenLastCalledWith({ calculationType: 'PERCENTAGE', amountPercentage: 55 });
        expect(screen.getByText(/HRA \(50% of Basic\) becomes ₹ 8,982\.6/)).toBeTruthy();
        expect(screen.getByText(/Other Allowance becomes ₹ 2,449\.8/)).toBeTruthy();
        expect(screen.getByText('Gross becomes ₹ 32,664 / month.')).toBeTruthy();
        expect(screen.getByText(/PF becomes ₹ 2,155\.82 employee \+ ₹ 2,336 employer \/ month\./)).toBeTruthy();
        expect(screen.getByText(/Take-home \(before income tax\) becomes ₹ 30,508\.18/)).toBeTruthy();
    });

    it('says Gross and PF stay when PF is at its ceiling, with no take-home line', async () => {
        const atCeiling = breakdownFor({
            netTakeHome: 94500,
            employerPf: { total: 3250 } as CtcBreakdown['employerPf'],
            deductions: [pfDeduction(3000)] as CtcBreakdown['deductions'],
        });
        renderModal(atCeiling, {
            basicSalary: 53625,
            grossSalary: 97500,
            netTakeHome: 94500,
            employerPf: { total: 3250 } as CtcBreakdown['employerPf'],
            deductions: [pfDeduction(3000)] as CtcBreakdown['deductions'],
            earnings: [
                { id: 'basic', componentName: 'Basic Salary', calculatedAmount: 53625 },
                { id: 'other', componentName: 'Other Allowance', calculatedAmount: 43875 },
            ] as CtcBreakdown['earnings'],
        });

        fireEvent.change(screen.getByRole('spinbutton'), { target: { value: '55' } });

        expect(await screen.findByText('Gross stays ₹ 97,500 / month.', {}, { timeout: 2000 })).toBeTruthy();
        expect(screen.getByText(/PF stays ₹ 3,000 employee \+ ₹ 3,250 employer \/ month\./)).toBeTruthy();
        expect(screen.queryByText(/Take-home/)).toBeNull();
    });

    it('cannot be saved when the server says the change does not work', async () => {
        const onPreview = vi.fn().mockResolvedValue({ success: false, errorMessage: 'No committed CTC' });
        render(
            <EditBasicSalaryModal open breakdown={breakdownFor()} onCancel={vi.fn()} onPreview={onPreview} onSave={vi.fn()} />
        );

        expect(await screen.findByText('No committed CTC', {}, { timeout: 2000 })).toBeTruthy();
        expect((screen.getByText('Save').closest('button') as HTMLButtonElement).disabled).toBe(true);
    });
});
