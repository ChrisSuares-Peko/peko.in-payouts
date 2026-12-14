import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import SalaryProfileTab from '../../../components/EmployeeSalary/SalaryProfileTab';

// The tab's one-time-deduction delete hook reads auth from redux; not under test here.
vi.mock('../../../hooks/employeeSalaryHooks/DeductionHooks/useDeleteDeductionApi', () => ({
    useDeleteDeduction: () => ({ deductionDelete: vi.fn(), isLoading: false }),
}));

const baseProps = {
    salaryRows: [{ key: 'basic', componentName: 'Basic Salary', category: 'Earning', amount: 50000 }],
    totals: { totalEarnings: 100000, totalDeductions: 5000, netSalary: 95000 },
    tableLoading: false,
    month: 10,
    year: 2026,
    status: 'UPCOMING',
    deductions: [
        { componentName: "PF Employee's Contribution", badge: 'Statutory', amount: 3000 },
        { componentName: 'Income Tax (TDS)', badge: 'Section 192', amount: 2000 },
    ],
};

describe('SalaryProfileTab — Edit TDS (Old Tax Regime only)', () => {
    it('shows no Edit TDS action when editing is not allowed (New Tax Regime / locked month)', () => {
        render(<SalaryProfileTab {...baseProps} tdsEdit={{ allowed: false, effectiveFrom: null, applyToFutureMonths: null }} onSaveTds={vi.fn()} />);
        expect(screen.queryByTestId('edit-tds-button')).toBeNull();
    });

    it('shows Edit TDS when allowed, and the modal says where the HR-entered amount applies from', { timeout: 15000 }, async () => {
        render(
            <SalaryProfileTab
                {...baseProps}
                tdsEdit={{ allowed: true, effectiveFrom: { month: 10, year: 2026 }, applyToFutureMonths: true, note: 'As per CA working' }}
                onSaveTds={vi.fn()}
            />
        );
        fireEvent.click(screen.getByTestId('edit-tds-button'));
        expect(await screen.findByText('TDS for October 2026', {}, { timeout: 5000 })).toBeTruthy();
        expect(screen.getByText('Set by HR from Oct 2026, As per CA working.')).toBeTruthy();
        expect((screen.getByTestId('tds-note-input') as HTMLInputElement).value).toBe('As per CA working');
    });

    it('on a later month, "This month only" says the other months keep the standing figure', { timeout: 15000 }, async () => {
        render(
            <SalaryProfileTab
                {...baseProps}
                month={11}
                tdsEdit={{ allowed: true, effectiveFrom: { month: 10, year: 2026 }, applyToFutureMonths: true }}
                onSaveTds={vi.fn()}
            />
        );
        fireEvent.click(screen.getByTestId('edit-tds-button'));
        expect(await screen.findByText(/Other months stay on ₹ 2,000, set\s+from Oct 2026\./, {}, { timeout: 5000 })).toBeTruthy();
    });

    it("gives no standing-figure hint on the month whose own entry is the standing one", { timeout: 15000 }, async () => {
        render(
            <SalaryProfileTab
                {...baseProps}
                tdsEdit={{ allowed: true, effectiveFrom: { month: 10, year: 2026 }, applyToFutureMonths: true }}
                onSaveTds={vi.fn()}
            />
        );
        fireEvent.click(screen.getByTestId('edit-tds-button'));
        fireEvent.click(await screen.findByTestId('tds-apply-this-month', {}, { timeout: 5000 }));
        expect(screen.queryByText(/Other months stay on/)).toBeNull();
    });

    it('saves the entered amount for this month only by default', { timeout: 15000 }, async () => {
        const onSaveTds = vi.fn().mockResolvedValue(true);
        render(<SalaryProfileTab {...baseProps} tdsEdit={{ allowed: true, effectiveFrom: null, applyToFutureMonths: null }} onSaveTds={onSaveTds} />);

        fireEvent.click(screen.getByTestId('edit-tds-button'));
        const input = await screen.findByTestId('tds-amount-input', {}, { timeout: 5000 });
        fireEvent.change(input, { target: { value: '18000' } });
        await act(async () => {
            fireEvent.click(screen.getByRole('button', { name: 'Save' }));
        });

        await waitFor(() => expect(onSaveTds).toHaveBeenCalledWith(18000, false, ''), { timeout: 5000 });
    });

    it('blocks TDS above the month net pay', { timeout: 15000 }, async () => {
        const onSaveTds = vi.fn().mockResolvedValue(true);
        render(
            <SalaryProfileTab
                {...baseProps}
                tdsEdit={{ allowed: true, effectiveFrom: null, applyToFutureMonths: null, maxAmount: 54000 }}
                onSaveTds={onSaveTds}
            />
        );

        fireEvent.click(screen.getByTestId('edit-tds-button'));
        const input = await screen.findByTestId('tds-amount-input', {}, { timeout: 5000 });
        fireEvent.change(input, { target: { value: '200000' } });

        expect(await screen.findByText(/TDS under Section 392 \(earlier 192\) can't be more than ₹54,000, the net pay for/)).toBeTruthy();
        expect(screen.getByRole('button', { name: 'Save' })).toHaveProperty('disabled', true);

        fireEvent.change(input, { target: { value: '54000' } });
        expect(screen.queryByText(/can't be more than/)).toBeNull();
        expect(screen.getByRole('button', { name: 'Save' })).toHaveProperty('disabled', false);
    });

    it('saves for this month and later, with the note, when chosen', { timeout: 15000 }, async () => {
        const onSaveTds = vi.fn().mockResolvedValue(true);
        render(<SalaryProfileTab {...baseProps} tdsEdit={{ allowed: true, effectiveFrom: null, applyToFutureMonths: null }} onSaveTds={onSaveTds} />);

        fireEvent.click(screen.getByTestId('edit-tds-button'));
        const input = await screen.findByTestId('tds-amount-input', {}, { timeout: 5000 });
        fireEvent.change(input, { target: { value: '18000' } });
        fireEvent.click(screen.getByTestId('tds-apply-future'));
        fireEvent.change(screen.getByTestId('tds-note-input'), { target: { value: ' As per CA working ' } });
        await act(async () => {
            fireEvent.click(screen.getByRole('button', { name: 'Save' }));
        });

        await waitFor(() => expect(onSaveTds).toHaveBeenCalledWith(18000, true, 'As per CA working'), { timeout: 5000 });
    });

    it('labels a this-month-only entry in the modal', { timeout: 15000 }, async () => {
        render(
            <SalaryProfileTab
                {...baseProps}
                tdsEdit={{ allowed: true, effectiveFrom: { month: 10, year: 2026 }, applyToFutureMonths: false }}
                onSaveTds={vi.fn()}
            />
        );
        fireEvent.click(screen.getByTestId('edit-tds-button'));
        expect(await screen.findByText('Set by HR for Oct 2026 only.', {}, { timeout: 5000 })).toBeTruthy();
    });
});
