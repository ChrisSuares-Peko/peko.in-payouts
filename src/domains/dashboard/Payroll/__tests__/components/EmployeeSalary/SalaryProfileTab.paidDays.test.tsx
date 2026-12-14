import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import SalaryProfileTab, { LOP_TOOLTIP } from '../../../components/EmployeeSalary/SalaryProfileTab';
import { SalaryProfilePaidDaysView } from '../../../types/salaryProfileTypes/employeeSalaryTable';

// The tab's one-time-deduction delete hook reads auth from redux; not under test here.
vi.mock('../../../hooks/employeeSalaryHooks/DeductionHooks/useDeleteDeductionApi', () => ({
    useDeleteDeduction: () => ({ deductionDelete: vi.fn(), isLoading: false }),
}));
// The Loss of Pay sheet itself is covered by its own tests; here only that it opens for the month.
vi.mock('../../../components/modals/LossOfPayModal', () => ({
    default: ({ month, year, handleCancel }: { month: number; year: number; handleCancel: () => void }) => (
        <div data-testid="lop-sheet">
            Loss of Pay sheet {month}/{year}
            <button type="button" onClick={handleCancel}>
                close sheet
            </button>
        </div>
    ),
}));

// Pooja Singh, October 2026: ₹45,000 a month, 2 days Loss of Pay. Paid figures as the
// payroll run saves them (21,048.39 + 10,524.19 + 10,524.19 = 42,096.77).
const paidEarnings = [
    { componentName: 'Basic Salary', badge: '50% of Gross', amount: 21048.39, fullAmount: 22500 },
    { componentName: 'HRA', badge: '50% of Basic', amount: 10524.19, fullAmount: 11250 },
    { componentName: 'Special Allowance', badge: 'Balancing', amount: 10524.19, fullAmount: 11250 },
];
const lopView: SalaryProfilePaidDaysView = {
    fullGross: 45000,
    grossPaid: 42096.77,
    daysInMonth: 31,
    paidDays: 29,
    dayUnit: 'DAYS',
    partMonth: null,
    lossOfPay: { days: 2, amount: 2903.23, isAmountOverridden: false },
};

const baseProps = {
    salaryRows: [{ key: 'basic', componentName: 'Basic Salary', category: 'Earning', amount: 21048.39 }],
    totals: { totalEarnings: 42096.77, totalDeductions: 2726, netSalary: 39371 },
    tableLoading: false,
    month: 10,
    year: 2026,
    status: 'PENDING',
    monthlyGrossSalary: 42096.77,
    monthlyCTC: 48600,
    annualCTC: 583200,
    earnings: paidEarnings,
    deductions: [{ componentName: "PF Employee's Contribution", badge: 'Statutory', amount: 2526 }],
    lossOfPay: { days: 2, amount: 2903.23, isAmountOverridden: false, grossBeforeLop: 45000 },
    employeeId: 'emp-1',
};

const fullMonthProps = {
    ...baseProps,
    totals: { totalEarnings: 45000, totalDeductions: 2900, netSalary: 42100 },
    monthlyGrossSalary: 45000,
    earnings: [
        { componentName: 'Basic Salary', badge: '50% of Gross', amount: 22500 },
        { componentName: 'HRA', badge: '50% of Basic', amount: 11250 },
        { componentName: 'Special Allowance', badge: 'Balancing', amount: 11250 },
    ],
    lossOfPay: null,
    paidDaysView: null,
};

const earningsSection = () => screen.getByText('Earnings').closest('div[style]')?.parentElement as HTMLElement;

describe('SalaryProfileTab — full salary, reductions and Gross Salary Paid', () => {
    it('a full month without Loss of Pay looks exactly as it does today', () => {
        const { container } = render(<SalaryProfileTab {...fullMonthProps} />);
        const withoutView = container.innerHTML;
        const { container: again } = render(<SalaryProfileTab {...fullMonthProps} paidDaysView={undefined} />);
        expect(again.innerHTML).toBe(withoutView);

        expect(screen.getAllByText('Monthly Gross Salary').length).toBeGreaterThan(0);
        expect(screen.getAllByText('Gross Salary (Total Earnings)').length).toBeGreaterThan(0);
        expect(screen.queryByText(/Gross salary paid/)).toBeNull();
        expect(screen.queryByText('Paid this month')).toBeNull();
        expect(screen.queryByTestId('salary-profile-lop-line')).toBeNull();
    });

    it('a full month with an incentive: the incentive and the total show no "/ month"', () => {
        // ₹56,750 gross, all 31 days paid, ₹1,500 incentive.
        render(
            <SalaryProfileTab
                {...fullMonthProps}
                month={12}
                totals={{ totalEarnings: 58250, totalDeductions: 3000, netSalary: 55250 }}
                monthlyGrossSalary={58250}
                earnings={[
                    { componentName: 'Basic Salary', badge: '50% of Gross', amount: 28375 },
                    { componentName: 'HRA', badge: '50% of Basic Salary', amount: 14187.5 },
                    { componentName: 'Other Allowance', badge: 'Balancing', amount: 8512.5 },
                    { componentName: 'Conveyance Allowance', badge: '10% of Gross', amount: 5675 },
                    { componentName: 'Incentives', badge: 'One-time', amount: 1500 },
                ]}
                oneTimeEarningCount={1}
            />
        );
        const section = earningsSection();
        expect(within(section).getByText('₹ 28,375 / month')).toBeTruthy();
        expect(within(section).getByText('₹ 14,187.50 / month')).toBeTruthy();
        expect(within(section).getByText('₹ 8,512.50 / month')).toBeTruthy();
        expect(within(section).getByText('₹ 5,675 / month')).toBeTruthy();
        expect(within(section).getByText('₹ 1,500')).toBeTruthy();
        expect(within(section).queryByText('₹ 1,500 / month')).toBeNull();
        const total = screen.getByTestId('salary-profile-total-earnings');
        expect(within(total).getByText('Gross Salary (Total Earnings)')).toBeTruthy();
        expect(within(total).getByText('₹ 58,250')).toBeTruthy();
        expect(screen.queryByText('₹ 58,250 / month')).toBeNull();
        // The summary card is out of scope and keeps the one-time pay in it.
        expect(screen.getByText('Monthly Gross Salary')).toBeTruthy();
    });

    it('a full month with arrears keeps "· this month" on the arrears line and drops "/ month" on the total', () => {
        render(
            <SalaryProfileTab
                {...fullMonthProps}
                totals={{ ...fullMonthProps.totals, totalEarnings: 47000 }}
                earnings={[
                    ...fullMonthProps.earnings,
                    {
                        componentName: 'Arrears',
                        badge: 'One-time — paid & taxed this month',
                        amount: 2000,
                        oneTime: true,
                    },
                ]}
                oneTimeEarningCount={1}
            />
        );
        expect(screen.getByText('₹ 2,000 · this month')).toBeTruthy();
        expect(within(screen.getByTestId('salary-profile-total-earnings')).getByText('₹ 47,000')).toBeTruthy();
    });

    it('a full month without one-time pay keeps "/ month" on the total', () => {
        render(<SalaryProfileTab {...fullMonthProps} oneTimeEarningCount={0} />);
        expect(screen.getByText('₹ 45,000 / month')).toBeTruthy();
        expect(screen.queryByTestId('salary-profile-total-earnings')).toBeNull();
    });

    it('2 days Loss of Pay: each earning at its full rate, Gross Salary, the LOP line, then Gross Salary Paid', () => {
        render(<SalaryProfileTab {...baseProps} paidDaysView={lopView} />);
        const section = earningsSection();
        expect(within(section).getByText('₹ 22,500 / month')).toBeTruthy();
        expect(within(section).getAllByText('₹ 11,250 / month')).toHaveLength(2);
        expect(within(screen.getByTestId('salary-profile-gross-subtotal')).getByText('₹ 45,000 / month')).toBeTruthy();

        const lopLine = screen.getByTestId('salary-profile-lop-line');
        expect(within(lopLine).getByText('Loss of Pay')).toBeTruthy();
        expect(within(lopLine).getByText('2 days')).toBeTruthy();
        expect(within(lopLine).getByText('− ₹ 2,903.23')).toBeTruthy();

        const paid = screen.getByTestId('salary-profile-gross-paid');
        expect(within(paid).getByText('Gross salary paid, 29 of 31 days')).toBeTruthy();
        expect(within(paid).getByText('₹ 42,096.77')).toBeTruthy();

        // Paid amounts are not shown as the component rows any more.
        expect(within(section).queryByText(/21,048\.39/)).toBeNull();
    });

    it('summary card: Gross Salary and Paid This Month with the days note; no separate Loss of Pay note', () => {
        render(<SalaryProfileTab {...baseProps} paidDaysView={lopView} />);
        expect(within(screen.getByTestId('salary-profile-gross')).getByText('₹ 45,000')).toBeTruthy();
        const paid = screen.getByTestId('salary-profile-paid-this-month');
        expect(within(paid).getByText('Paid this month')).toBeTruthy();
        expect(within(paid).getByText('₹ 42,096.77')).toBeTruthy();
        expect(within(paid).getByText('29 of 31 days paid, Loss of Pay 2 days')).toBeTruthy();
        expect(screen.queryByTestId('salary-profile-lop')).toBeNull();
        expect(screen.queryByText('Monthly Gross Salary')).toBeNull();
    });

    it('HR-typed Loss of Pay amount says so', () => {
        render(
            <SalaryProfileTab
                {...baseProps}
                paidDaysView={{
                    ...lopView,
                    fullGross: 52500,
                    grossPaid: 47500,
                    paidDays: 28,
                    lossOfPay: { days: 3, amount: 5000, isAmountOverridden: true },
                }}
            />
        );
        const lopLine = screen.getByTestId('salary-profile-lop-line');
        expect(within(lopLine).getByText('Loss of Pay')).toBeTruthy();
        expect(within(lopLine).getByText('3 days, amount set by HR')).toBeTruthy();
        expect(within(lopLine).getByText('− ₹ 5,000')).toBeTruthy();
    });

    it('the Loss of Pay info shows the exact tooltip text', { timeout: 15000 }, async () => {
        render(<SalaryProfileTab {...baseProps} paidDaysView={lopView} />);
        fireEvent.mouseEnter(screen.getByTestId('salary-profile-lop-info'));
        expect(await screen.findByText(LOP_TOOLTIP, {}, { timeout: 5000 })).toBeTruthy();
        expect(LOP_TOOLTIP).toBe(
            'Unpaid days reduce every earning in proportion. PF, ESI and tax are computed on the amount paid.'
        );
    });

    it('until the month is paid, the link opens that month’s Loss of Pay sheet and reloads on close', () => {
        const onDeductionsChanged = vi.fn();
        render(<SalaryProfileTab {...baseProps} status="APPROVED" paidDaysView={lopView} onDeductionsChanged={onDeductionsChanged} />);
        fireEvent.click(screen.getByTestId('salary-profile-lop-sheet-link'));
        expect(screen.getByTestId('lop-sheet').textContent).toContain('Loss of Pay sheet 10/2026');
        fireEvent.click(screen.getByText('close sheet'));
        expect(screen.queryByTestId('lop-sheet')).toBeNull();
        expect(onDeductionsChanged).toHaveBeenCalledTimes(1);
    });

    it.each(['PAID', 'COMPLETED', 'INITIATED'])('no Loss of Pay sheet link once the month is %s', (status) => {
        render(<SalaryProfileTab {...baseProps} status={status} paidDaysView={lopView} />);
        expect(screen.getByTestId('salary-profile-lop-line')).toBeTruthy();
        expect(screen.queryByTestId('salary-profile-lop-sheet-link')).toBeNull();
    });

    it('joined 13 Oct: Paid for 19 of 31 days (joined 13 Oct), then Gross Salary Paid', () => {
        render(
            <SalaryProfileTab
                {...baseProps}
                lossOfPay={null}
                paidDaysView={{
                    ...lopView,
                    grossPaid: 27580.64,
                    paidDays: 19,
                    lossOfPay: null,
                    partMonth: { eligibleDays: 19, amount: 17419.36, joinedOn: '2026-10-13', lastWorkingDay: null },
                }}
            />
        );
        const part = screen.getByTestId('salary-profile-part-month');
        expect(within(part).getByText('Paid for 19 of 31 days (joined 13 Oct)')).toBeTruthy();
        expect(within(part).getByText('− ₹ 17,419.36')).toBeTruthy();
        expect(within(screen.getByTestId('salary-profile-gross-paid')).getByText('Gross salary paid, 19 of 31 days')).toBeTruthy();
        expect(screen.queryByTestId('salary-profile-lop-line')).toBeNull();
        expect(within(screen.getByTestId('salary-profile-paid-this-month')).getByText('19 of 31 days paid')).toBeTruthy();
    });

    it('leaving 20 Oct: Paid for 20 of 31 days (last working day 20 Oct)', () => {
        render(
            <SalaryProfileTab
                {...baseProps}
                lossOfPay={null}
                paidDaysView={{
                    ...lopView,
                    grossPaid: 29032.26,
                    paidDays: 20,
                    lossOfPay: null,
                    partMonth: { eligibleDays: 20, amount: 15967.74, joinedOn: null, lastWorkingDay: '2026-10-20' },
                }}
            />
        );
        expect(screen.getByText('Paid for 20 of 31 days (last working day 20 Oct)')).toBeTruthy();
    });

    it('company working days payroll says "working days" everywhere', () => {
        render(
            <SalaryProfileTab
                {...baseProps}
                paidDaysView={{ ...lopView, dayUnit: 'WORKING_DAYS', daysInMonth: 22, paidDays: 20 }}
            />
        );
        expect(screen.getByText('Gross salary paid, 20 of 22 working days')).toBeTruthy();
        expect(screen.getByText('20 of 22 working days paid, Loss of Pay 2 days')).toBeTruthy();
    });

    it('joiner with Loss of Pay: both lines, each once', () => {
        render(
            <SalaryProfileTab
                {...baseProps}
                paidDaysView={{
                    ...lopView,
                    grossPaid: 24677.41,
                    paidDays: 17,
                    partMonth: { eligibleDays: 19, amount: 17419.36, joinedOn: '2026-10-13', lastWorkingDay: null },
                }}
            />
        );
        expect(screen.getAllByTestId('salary-profile-part-month')).toHaveLength(1);
        expect(screen.getAllByTestId('salary-profile-lop-line')).toHaveLength(1);
        expect(screen.getByText('Gross salary paid, 17 of 31 days')).toBeTruthy();
    });

    it('one-time pay follows Gross salary paid, and the section still closes on total earnings', () => {
        render(
            <SalaryProfileTab
                {...baseProps}
                totals={{ ...baseProps.totals, totalEarnings: 47096.77 }}
                earnings={[...paidEarnings, { componentName: 'Bonus', badge: 'One-time', amount: 5000 }]}
                paidDaysView={lopView}
            />
        );
        const paid = screen.getByTestId('salary-profile-gross-paid');
        expect(within(paid).getByText('₹ 42,096.77')).toBeTruthy();
        expect(screen.getByText('₹ 5,000')).toBeTruthy();
        expect(screen.queryByText('₹ 5,000 / month')).toBeNull();
        const total = screen.getByTestId('salary-profile-total-earnings');
        expect(within(total).getByText('Gross Salary (Total Earnings)')).toBeTruthy();
        expect(within(total).getByText('₹ 47,096.77')).toBeTruthy();
        expect(screen.queryByText('₹ 47,096.77 / month')).toBeNull();
    });

    it('Paid this month includes one-time pay and matches the total earnings (payslip Gross Earnings)', () => {
        // ₹56,750 gross, 9 days Loss of Pay in a 30-day month, ₹250 incentive.
        render(
            <SalaryProfileTab
                {...baseProps}
                month={11}
                totals={{ totalEarnings: 39975, totalDeductions: 31400, netSalary: 8575 }}
                earnings={[
                    { componentName: 'Basic Salary', badge: '50% of Gross', amount: 19862.5, fullAmount: 28375 },
                    { componentName: 'Other Allowance', badge: 'Balancing', amount: 19862.5, fullAmount: 28375 },
                    { componentName: 'Incentives', badge: 'One-time', amount: 250 },
                ]}
                paidDaysView={{
                    fullGross: 56750,
                    grossPaid: 39725,
                    daysInMonth: 30,
                    paidDays: 21,
                    dayUnit: 'DAYS',
                    partMonth: null,
                    lossOfPay: { days: 9, amount: 17025, isAmountOverridden: false },
                }}
            />
        );
        const paidCard = screen.getByTestId('salary-profile-paid-this-month');
        expect(within(paidCard).getByText('₹ 39,975')).toBeTruthy();
        expect(within(paidCard).getByText('21 of 30 days paid, Loss of Pay 9 days')).toBeTruthy();
        const grossPaid = screen.getByTestId('salary-profile-gross-paid');
        expect(within(grossPaid).getByText('Gross salary paid, 21 of 30 days')).toBeTruthy();
        expect(within(grossPaid).getByText('₹ 39,725')).toBeTruthy();
        expect(screen.getByText('₹ 250')).toBeTruthy();
        expect(within(screen.getByTestId('salary-profile-total-earnings')).getByText('₹ 39,975')).toBeTruthy();
    });

    it('without one-time pay, Paid this month equals Gross salary paid and there is no total row', () => {
        render(<SalaryProfileTab {...baseProps} paidDaysView={lopView} />);
        expect(within(screen.getByTestId('salary-profile-paid-this-month')).getByText('₹ 42,096.77')).toBeTruthy();
        expect(within(screen.getByTestId('salary-profile-gross-paid')).getByText('₹ 42,096.77')).toBeTruthy();
        expect(screen.queryByTestId('salary-profile-total-earnings')).toBeNull();
        expect(screen.queryByText('Gross Salary (Total Earnings)')).toBeNull();
    });

    it('CTC revised mid-month: new rates, "1 to 15 Nov at the earlier CTC", Loss of Pay, then the paid gross', () => {
        render(
            <SalaryProfileTab
                {...baseProps}
                month={11}
                ctcRevision={{ effectiveFrom: '2026-11-16', oldDays: 15, newDays: 15, previousGross: 146750, newGross: 163417 }}
                earnings={[
                    { componentName: 'Basic Salary', badge: '50% of Gross', amount: 74957.27, fullAmount: 81709 },
                    { componentName: 'HRA', badge: '50% of Basic', amount: 37478.64, fullAmount: 40855 },
                    { componentName: 'Special Allowance', badge: 'Balancing', amount: 37478.15, fullAmount: 40853 },
                ]}
                paidDaysView={{
                    fullGross: 163417,
                    grossPaid: 149914.06,
                    daysInMonth: 30,
                    paidDays: 29,
                    dayUnit: 'DAYS',
                    partMonth: null,
                    lossOfPay: { days: 1, amount: 5169.44, isAmountOverridden: false },
                    ctcRevision: {
                        amount: 8333.5,
                        previousGross: 146750,
                        effectiveFrom: '2026-11-16',
                        earlierFrom: '2026-11-01',
                        earlierTo: '2026-11-15',
                    },
                }}
            />
        );
        expect(screen.getByText('₹ 81,709 / month')).toBeTruthy();
        expect(within(screen.getByTestId('salary-profile-gross-subtotal')).getByText('₹ 1,63,417 / month')).toBeTruthy();
        const earlier = screen.getByTestId('salary-profile-earlier-ctc');
        expect(within(earlier).getByText('1 to 15 Nov at the earlier CTC')).toBeTruthy();
        expect(within(earlier).getByText('₹1,46,750 a month')).toBeTruthy();
        expect(within(earlier).getByText('− ₹ 8,333.50')).toBeTruthy();
        expect(within(screen.getByTestId('salary-profile-lop-line')).getByText('− ₹ 5,169.44')).toBeTruthy();
        expect(within(screen.getByTestId('salary-profile-gross-paid')).getByText('Gross salary paid, 29 of 30 days')).toBeTruthy();
        expect(screen.getByText('29 of 30 days paid, Loss of Pay 1 day, CTC revised from 16 Nov')).toBeTruthy();
        expect(screen.queryByTestId('salary-profile-ctc-revision')).toBeNull();
    });

    it('shows no separate rounding line (a paisa of rounding is part of the Loss of Pay figure)', () => {
        render(<SalaryProfileTab {...baseProps} paidDaysView={{ ...lopView, grossPaid: 42096.76, lossOfPay: { days: 2, amount: 2903.24, isAmountOverridden: false } }} />);
        expect(screen.queryByText('Rounding')).toBeNull();
        expect(within(screen.getByTestId('salary-profile-lop-line')).getByText('− ₹ 2,903.24')).toBeTruthy();
    });
});
