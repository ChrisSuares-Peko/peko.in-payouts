import React from 'react';

import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import TDSDetailsDrawer from '../../../components/EmployeeSalary/TDSDetailsDrawer';
import { PreviousEmployerCard, SalaryProfileTdsDetails } from '../../../types/salaryProfileTypes/employeeSalaryTable';

const dispatch = vi.fn();
vi.mock('@src/hooks/store', () => ({
    useAppSelector: (select: (s: unknown) => unknown) => select({ reducer: { auth: { id: 1, role: 'corporate' } } }),
    useAppDispatch: () => dispatch,
}));
vi.mock('@src/slices/apiSlice', () => ({ showToast: (payload: unknown) => ({ type: 'toast', payload }) }));

const api = vi.hoisted(() => ({
    savePreviousEmployer: vi.fn(),
    removePreviousEmployer: vi.fn(),
    confirmNoPreviousEmployer: vi.fn(),
}));
vi.mock('../../../api/employeeSalaryApi/employeeSalary', () => api);

const PERIOD = { from: '2026-04-01T00:00:00.000Z', to: '2026-09-30T00:00:00.000Z', label: '1 Apr 2026 – 30 Sep 2026' };
const notRecorded: PreviousEmployerCard = { status: 'NOT_RECORDED', period: PERIOD, figures: null, noPreviousEmployer: null, editable: true };
const withFigures: PreviousEmployerCard = {
    status: 'FIGURES',
    period: PERIOD,
    figures: { employerName: 'Orbit Labs', salaryPaid: 750000, tdsDeducted: 25000, enteredByType: 'HR', enteredAt: '2026-11-10T00:00:00.000Z' },
    noPreviousEmployer: null,
    editable: true,
};

// Neha Kulkarni, joined 1 Oct 2026, November payroll, October paid.
const details = (overrides: Partial<SalaryProfileTdsDetails> = {}): SalaryProfileTdsDetails => ({
    employeeName: 'Neha Kulkarni',
    employeeEmail: 'neha@example.com',
    taxRegime: 'New Tax Regime',
    tdsFrequency: 'Monthly',
    dateOfJoin: '2026-10-01T00:00:00.000Z',
    fy: '2026-27',
    monthlySalary: 110000,
    grossThisMonth: 110000,
    standardDeduction: 75000,
    exemptions: 75000,
    grossAnnual: 660000,
    taxableIncome: 585000,
    slabBreakdown: [],
    taxBeforeRebate: 9250,
    rebate: 9250,
    marginalRelief: 0,
    rebateLimit: 1200000,
    totalRebate: 9250,
    surcharge: 0,
    surchargeRate: 0,
    surchargeThreshold: 0,
    surchargeBeforeRelief: 0,
    cess: 0,
    totalTax: 0,
    tdsMonthly: 0,
    joinerWindow: {
        fromMonth: 10, fromYear: 2026, months: 6, paidMonths: 1, monthsAfter: 4, monthsLeft: 5,
        monthlySalary: 110000, thisMonthSalary: 110000, priorGross: 110000, salaryHere: 660000, priorTds: 0,
        previousEmployer: null, taxLeft: 0,
    },
    previousEmployer: notRecorded,
    ...overrides,
});

const caseTwo = () => details({
    grossAnnual: 1410000,
    taxableIncome: 1335000,
    totalTax: 83460,
    tdsMonthly: 11692,
    joinerWindow: {
        ...details().joinerWindow!,
        previousEmployer: { employerName: 'Orbit Labs', salary: 750000, tds: 25000, periodFrom: PERIOD.from, periodTo: PERIOD.to },
        taxLeft: 58460,
    },
    previousEmployer: withFigures,
});

const renderDrawer = (d: SalaryProfileTdsDetails, onChanged = vi.fn()) =>
    render(
        <TDSDetailsDrawer open onClose={vi.fn()} details={d} employeeId="emp-1" month={11} year={2026} onPreviousEmployerChanged={onChanged} />
    );

beforeEach(() => {
    vi.clearAllMocks();
});

describe('TDS drawer — Part A joiner working', () => {
    it('shows the window, the note and the windowed steps', () => {
        renderDrawer(details());
        expect(screen.getByText('Oct 2026 – Mar 2027 (6 months)')).toBeTruthy();
        expect(screen.getByTestId('joiner-note').textContent).toBe(
            'Joined during this financial year — TDS here covers only the salary this company pays, from Oct 2026 to Mar 2027.'
        );
        expect(screen.getByText('Total exemptions (about ₹12,500 a month over 6 months)')).toBeTruthy();
        expect(screen.getByText('Salary before this month')).toBeTruthy();
        expect(screen.queryByText(/paid before this month|already deducted|month paid/)).toBeNull();
        expect(screen.getByText('This month and the months after: ₹1,10,000 × 5 months (Nov 2026 – Mar 2027)')).toBeTruthy();
        expect(screen.getByText('Salary for the year')).toBeTruthy();
        expect(screen.getByText('Less: TDS for the months before this month (1 month)')).toBeTruthy();
    });

    it('Tax Year 2026-27 labels: the rebate reads Sec 156 · 87A, the net-pay limit names Section 392 (earlier 192)', () => {
        renderDrawer(
            details({
                totalTax: 120000,
                tdsMonthly: 30000,
                joinerWindow: { ...details().joinerWindow!, taxLeft: 120000, tdsBeforeNetPayLimit: 24000, notDeductedThisMonth: 6000 } as any,
            })
        );
        expect(screen.getByText('Less: rebate (Sec 156 · 87A) / marginal relief')).toBeTruthy();
        expect(screen.getByTestId('tds-net-pay-limit').textContent).toBe(
            'TDS under Section 392 (earlier 192) cannot take net pay below ₹0. The ₹6,000 not deducted this month is spread over the months after.'
        );
    });

    it('Step 3 shows taxable income rounded to the nearest ₹10 (Section 516, earlier 288A)', () => {
        renderDrawer(details({ taxableIncome: 1425050, taxableIncomeBeforeRounding: 1425054 }));
        expect(screen.getByText('Rounded to the nearest ₹10 (Section 516, earlier 288A)')).toBeTruthy();
        expect(screen.getByText('₹14,25,054')).toBeTruthy();
    });

    it('no rounding line when the figure did not move, or on a record from before the rounding', () => {
        renderDrawer(details({ taxableIncome: 1425050, taxableIncomeBeforeRounding: 1425050 }));
        expect(screen.queryByText(/earlier 288A/)).toBeNull();
    });

    it('before Tax Year 2026-27 the rebate keeps Section 87A', () => {
        renderDrawer(details({ fy: '2025-26' }));
        expect(screen.getByText('Less: Section 87A rebate / marginal relief')).toBeTruthy();
    });

    it('case 2 — previous employer counted and credited', () => {
        renderDrawer(caseTwo());
        expect(screen.getByTestId('joiner-note').textContent).toBe(
            "Joined during this financial year. The previous employer's salary below is counted in the year's tax, and the TDS deducted there is credited."
        );
        expect(screen.getByText('Salary here')).toBeTruthy();
        expect(screen.getByText('Salary at Orbit Labs (1 Apr 2026 – 30 Sep 2026, Form 12B)')).toBeTruthy();
        expect(screen.getByText('+ ₹7,50,000')).toBeTruthy();
        expect(screen.getByText('Less: TDS here for the months before this month (1 month) and by Orbit Labs (₹ 25,000)')).toBeTruthy();
        expect(screen.getByText('Left to deduct ₹58,460 ÷ 5 months (Nov 2026 – Mar 2027)')).toBeTruthy();
    });

    it('joining month — no earlier month, never "no month paid yet"', () => {
        const joiningMonth = { ...details().joinerWindow!, fromMonth: 11, months: 5, paidMonths: 0, monthsAfter: 4, monthsLeft: 5, priorGross: 0 };
        renderDrawer(details({ joinerWindow: joiningMonth }));
        expect(screen.getByText('Less: TDS for the months before this month (no earlier month)')).toBeTruthy();
        expect(screen.queryByText('Salary before this month')).toBeNull();
        expect(screen.queryByText(/no month paid yet/)).toBeNull();
        const withPrevious = caseTwo();
        renderDrawer({ ...withPrevious, joinerWindow: { ...withPrevious.joinerWindow!, fromMonth: 11, months: 5, paidMonths: 0, priorGross: 0 } });
        expect(screen.getByText('Less: TDS here for the months before this month (no earlier month) and by Orbit Labs (₹ 25,000)')).toBeTruthy();
    });

    it('a month limited to net pay says so and where the rest goes', () => {
        const d = caseTwo();
        d.tdsMonthly = 123750;
        d.joinerWindow = { ...d.joinerWindow!, tdsBeforeNetPayLimit: 515346, notDeductedThisMonth: 391596 };
        renderDrawer(d);
        expect(screen.getByText('Left to deduct ₹58,460 ÷ 5 months (Nov 2026 – Mar 2027)').closest('.ant-row')?.textContent).toContain('₹5,15,346');
        expect(screen.getByText("Limited to this month's net pay")).toBeTruthy();
        expect(screen.getByTestId('tds-net-pay-limit').textContent).toContain('is spread over the months after');
        renderDrawer({ ...d, joinerWindow: { ...d.joinerWindow!, monthsAfter: 0, monthsLeft: 1 } });
        expect(screen.getAllByTestId('tds-net-pay-limit')[1].textContent).toContain('pay with their tax return');
    });

    it('no employer name reads "the previous employer"', () => {
        const d = caseTwo();
        d.joinerWindow!.previousEmployer!.employerName = '';
        renderDrawer(d);
        expect(screen.getByText('Salary at the previous employer (1 Apr 2026 – 30 Sep 2026, Form 12B)')).toBeTruthy();
    });

    it('12-month working is unchanged without a window (A4) and shows no card (case 10)', () => {
        renderDrawer(details({ joinerWindow: null, previousEmployer: null, grossAnnual: 1320000 }));
        expect(screen.getByText('Apr 2026 – Mar 2027 (12 months)')).toBeTruthy();
        expect(screen.queryByTestId('previous-employer-card')).toBeNull();
        expect(screen.queryByTestId('joiner-note')).toBeNull();
    });
});

describe('Previous employer card', () => {
    it('case 1 — not recorded: text and both buttons', () => {
        renderDrawer(details());
        const card = screen.getByTestId('previous-employer-card');
        expect(within(card).getByText(/Enter what the previous employer paid and deducted \(1 Apr 2026 – 30 Sep 2026\)/)).toBeTruthy();
        expect(within(card).getByTestId('previous-employer-add')).toBeTruthy();
        expect(within(card).getByTestId('previous-employer-none')).toBeTruthy();
    });

    it('figures entered: rows, note and Edit only', () => {
        renderDrawer(caseTwo());
        const card = screen.getByTestId('previous-employer-card');
        expect(within(card).getByText('Orbit Labs')).toBeTruthy();
        expect(within(card).getByText('₹ 7,50,000')).toBeTruthy();
        expect(within(card).getByText('₹ 25,000')).toBeTruthy();
        expect(within(card).getByText(/Entered by HR\./)).toBeTruthy();
        expect(within(card).getByTestId('previous-employer-edit')).toBeTruthy();
        expect(within(card).queryByTestId('previous-employer-none')).toBeNull();
    });

    it('blank employer name shows "Not named"', () => {
        renderDrawer(details({ previousEmployer: { ...withFigures, figures: { ...withFigures.figures!, employerName: '' } } }));
        expect(screen.getByText('Not named')).toBeTruthy();
    });

    it('case 7 — none confirmed: the dated line and Add only', () => {
        renderDrawer(details({
            previousEmployer: { status: 'NONE', period: PERIOD, figures: null, noPreviousEmployer: { confirmedAt: '2026-11-10T06:00:00.000Z', enteredByType: 'HR' }, editable: true },
        }));
        const card = screen.getByTestId('previous-employer-card');
        expect(card.textContent).toContain('No previous employer this tax year, confirmed by HR on 10 Nov 2026. TDS runs on the salary this company pays.');
        expect(within(card).getByTestId('previous-employer-add')).toBeTruthy();
        expect(within(card).queryByTestId('previous-employer-none')).toBeNull();
    });

    it('case 11 — a paid month: figures read-only, no buttons', () => {
        renderDrawer(details({ previousEmployer: { ...withFigures, editable: false } }));
        const card = screen.getByTestId('previous-employer-card');
        expect(within(card).getByText('Orbit Labs')).toBeTruthy();
        expect(within(card).queryByRole('button')).toBeNull();
    });
});

describe('Pop-up — case 9 validation and saving', () => {
    const openPopup = async () => {
        fireEvent.click(screen.getByTestId('previous-employer-add'));
        return screen.findByTestId('previous-employer-salary');
    };
    const saveButton = () => screen.getByTestId('previous-employer-save') as HTMLButtonElement;
    const type = (testId: string, value: string) => fireEvent.change(screen.getByTestId(testId), { target: { value } });

    it('Save stays disabled while the salary is blank or ₹0', { timeout: 15000 }, async () => {
        renderDrawer(details());
        await openPopup();
        expect(saveButton().disabled).toBe(true);
        type('previous-employer-salary', '0');
        expect(saveButton().disabled).toBe(true);
    });

    it.each([
        ['paise', '750000.50', 'Enter whole rupees, without paise.'],
        ['minus sign', '-750000', 'Enter the amount without a minus sign.'],
        ['letters', '75abc', 'Enter the amount in digits only.'],
        ['over the cap', '1000000001', 'The salary paid cannot be more than ₹ 100,00,00,000. Check the figure.'],
    ])('salary with %s stays on screen in red and blocks Save', { timeout: 15000 }, async (_l, value, message) => {
        renderDrawer(details());
        await openPopup();
        type('previous-employer-salary', value);
        expect(screen.getByText(message)).toBeTruthy();
        expect((screen.getByTestId('previous-employer-salary') as HTMLInputElement).value).toContain(value.replace(/\d{4,}/, ''));
        expect(saveButton().disabled).toBe(true);
    });

    it('TDS above the salary names the salary entered', { timeout: 15000 }, async () => {
        renderDrawer(details());
        await openPopup();
        type('previous-employer-salary', '750000');
        type('previous-employer-tds', '750001');
        expect(screen.getByText('The TDS deducted cannot be more than the ₹ 7,50,000 the previous employer paid.')).toBeTruthy();
        expect(saveButton().disabled).toBe(true);
    });

    it('case 2 — saves whole rupees, toasts and reloads', { timeout: 15000 }, async () => {
        api.savePreviousEmployer.mockResolvedValue({
            success: true,
            message: "Previous employer saved: ₹ 7,50,000 paid, ₹ 25,000 TDS deducted. The year's tax now runs on the whole salary.",
        });
        const onChanged = vi.fn();
        renderDrawer(details(), onChanged);
        await openPopup();
        fireEvent.change(screen.getByTestId('previous-employer-name'), { target: { value: ' Orbit Labs ' } });
        type('previous-employer-salary', '750000');
        type('previous-employer-tds', '25000');
        expect((screen.getByTestId('previous-employer-salary') as HTMLInputElement).value).toBe('7,50,000');
        fireEvent.click(saveButton());
        await waitFor(() => expect(onChanged).toHaveBeenCalled());
        expect(api.savePreviousEmployer).toHaveBeenCalledWith(
            expect.objectContaining({ employeeId: 'emp-1', month: 11, year: 2026, employerName: 'Orbit Labs', salaryPaid: 750000, tdsDeducted: 25000 })
        );
        expect(dispatch).toHaveBeenCalledWith(expect.objectContaining({
            payload: expect.objectContaining({ variant: 'success', description: expect.stringContaining('₹ 7,50,000 paid') }),
        }));
    });

    it('case 6 — Remove appears for saved figures and toasts', { timeout: 15000 }, async () => {
        api.removePreviousEmployer.mockResolvedValue({ success: true });
        const onChanged = vi.fn();
        renderDrawer(caseTwo(), onChanged);
        fireEvent.click(screen.getByTestId('previous-employer-edit'));
        fireEvent.click(await screen.findByTestId('previous-employer-remove'));
        await waitFor(() => expect(onChanged).toHaveBeenCalled());
        expect(dispatch).toHaveBeenCalledWith(expect.objectContaining({
            payload: expect.objectContaining({ description: 'Previous employer removed. TDS is back to the salary this company pays.' }),
        }));
    });

    it('case 7 — "No previous employer" asks first, then confirms', { timeout: 15000 }, async () => {
        api.confirmNoPreviousEmployer.mockResolvedValue({ success: true });
        const onChanged = vi.fn();
        renderDrawer(details(), onChanged);
        fireEvent.click(screen.getByTestId('previous-employer-none'));
        expect(await screen.findByText('No previous employer for Neha Kulkarni?')).toBeTruthy();
        expect(screen.getByText(/was not employed anywhere between 1 Apr 2026 – 30 Sep 2026\. TDS will run on the salary this company pays\./)).toBeTruthy();
        fireEvent.click(screen.getByRole('button', { name: 'Yes' }));
        await waitFor(() => expect(onChanged).toHaveBeenCalled());
        expect(api.confirmNoPreviousEmployer).toHaveBeenCalledWith(expect.objectContaining({ employeeId: 'emp-1', month: 11, year: 2026 }));
    });

    it('a server refusal shows its message and keeps the pop-up open', { timeout: 15000 }, async () => {
        api.savePreviousEmployer.mockResolvedValue({ success: false, errorMessage: 'Payroll for this month is already paid' });
        const onChanged = vi.fn();
        renderDrawer(details(), onChanged);
        await openPopup();
        type('previous-employer-salary', '750000');
        fireEvent.click(saveButton());
        await waitFor(() => expect(dispatch).toHaveBeenCalledWith(expect.objectContaining({
            payload: expect.objectContaining({ variant: 'error', description: 'Payroll for this month is already paid' }),
        })));
        expect(onChanged).not.toHaveBeenCalled();
        expect(screen.getByTestId('previous-employer-salary')).toBeTruthy();
    });
});

// Step 4: cess and Total Tax Payable to the paisa, then the year's tax as a rounding line
// under both settings (Section 516 rounds only the final tax).
describe('TDS drawer — Step 4 cess with paise and the year rounding line', () => {
    const stepFour = (overrides: Partial<SalaryProfileTdsDetails>, yearRounding: 'TEN' | 'EXACT') =>
        details({
            taxableIncome: 1897090,
            taxBeforeRebate: 179418,
            rebate: 0,
            totalRebate: 0,
            surcharge: 0,
            tdsPlan: { rule: 'AUTO', yearRounding } as any,
            ...overrides,
        });

    it('example 1, "Round to the nearest ₹10": ₹7,176.72 cess, ₹1,86,594.72 total, paise dropped then ₹1,86,590', () => {
        renderDrawer(stepFour({ cess: 7176.72, totalTaxBeforeRounding: 186594.72, totalTax: 186590 }, 'TEN'));
        expect(screen.getByText('Add: Health & Education Cess — 4% of ₹1,79,418')).toBeTruthy();
        expect(screen.getByText('+ ₹7,176.72')).toBeTruthy();
        expect(screen.getByText('₹1,86,594.72')).toBeTruthy();
        const rounding = screen.getByText('Paise dropped, then rounded to the nearest ₹10 (Section 516, earlier 288B)');
        expect(rounding.closest('.ant-row')?.textContent).toContain('₹1,86,590');
        expect(screen.queryByText('Rounded to the nearest rupee')).toBeNull();
    });

    it('example 1, "Exact amount": the same paise figures, then "Rounded to the nearest rupee" ₹1,86,595', () => {
        renderDrawer(stepFour({ cess: 7176.72, totalTaxBeforeRounding: 186594.72, totalTax: 186595 }, 'EXACT'));
        expect(screen.getByText('+ ₹7,176.72')).toBeTruthy();
        expect(screen.getByText('₹1,86,594.72')).toBeTruthy();
        const rounding = screen.getByText('Rounded to the nearest rupee');
        expect(rounding.closest('.ant-row')?.textContent).toContain('₹1,86,595');
        expect(screen.queryByText(/Paise dropped/)).toBeNull();
    });

    it('example 2, tax plus surcharge ₹3,39,957: ₹13,598.28 cess, ₹3,53,555.28 total, rounds up to ₹3,53,560', () => {
        renderDrawer(
            stepFour({ taxBeforeRebate: 309052, surcharge: 30905, cess: 13598.28, totalTaxBeforeRounding: 353555.28, totalTax: 353560 }, 'TEN')
        );
        expect(screen.getByText('Add: Health & Education Cess — 4% of ₹3,39,957')).toBeTruthy();
        expect(screen.getByText('+ ₹13,598.28')).toBeTruthy();
        expect(screen.getByText('₹3,53,555.28')).toBeTruthy();
        const rounding = screen.getByText('Paise dropped, then rounded to the nearest ₹10 (Section 516, earlier 288B)');
        expect(rounding.closest('.ant-row')?.textContent).toContain('₹3,53,560');
    });

    it('amounts with no paise show no ".00"', () => {
        renderDrawer(stepFour({ taxBeforeRebate: 180000, cess: 7200, totalTaxBeforeRounding: 187200, totalTax: 187200 }, 'TEN'));
        expect(screen.getByText('+ ₹7,200')).toBeTruthy();
        expect(screen.queryByText(/\.00/)).toBeNull();
    });
});

// Step 3 taxable income follows "Tax for the year": "Exact amount" keeps the paise (no ₹10
// line), "Round to the nearest ₹10" rounds it. Slab lines and totals show paise.
describe('TDS drawer — Step 3 rounding follows the "Tax for the year" setting', () => {
    const exampleOne = (yearRounding: 'TEN' | 'EXACT', overrides: Partial<SalaryProfileTdsDetails>) =>
        details({
            exemptions: 75000,
            grossAnnual: 1598346.42,
            taxableIncomeBeforeRounding: 1523346.42,
            rebate: 0,
            totalRebate: 0,
            surcharge: 0,
            tdsPlan: { rule: 'AUTO', yearRounding } as any,
            ...overrides,
        });

    it('example 1, "Exact amount": no ₹10 line in Step 3; slabs, total and cess carry paise', () => {
        renderDrawer(
            exampleOne('EXACT', {
                taxableIncome: 1523346.42,
                slabBreakdown: [
                    { from: 400000, to: 800000, rate: 5, taxableAmount: 400000, tax: 20000 },
                    { from: 800000, to: 1200000, rate: 10, taxableAmount: 400000, tax: 40000 },
                    { from: 1200000, to: 1600000, rate: 15, taxableAmount: 323346.42, tax: 48501.96 },
                ] as any,
                taxBeforeRebate: 108501.96,
                cess: 4340.08,
                totalTaxBeforeRounding: 112842.04,
                totalTax: 112842,
            })
        );
        expect(screen.queryByText(/earlier 288A/)).toBeNull();
        expect(screen.getByText('₹15,23,346.42')).toBeTruthy();
        expect(screen.getByText('= ₹48,501.96')).toBeTruthy();
        expect(screen.getByText('= ₹1,08,501.96')).toBeTruthy();
        expect(screen.getByText('+ ₹4,340.08')).toBeTruthy();
        expect(screen.getByText('₹1,12,842.04')).toBeTruthy();
        expect(screen.getByText('Rounded to the nearest rupee').closest('.ant-row')?.textContent).toContain('₹1,12,842');
    });

    it('example 1, "Round to the nearest ₹10": ₹15,23,346.42 rounded to ₹15,23,350, year ₹1,12,840', () => {
        renderDrawer(
            exampleOne('TEN', {
                taxableIncome: 1523350,
                taxBeforeRebate: 108502.5,
                cess: 4340.1,
                totalTaxBeforeRounding: 112842.6,
                totalTax: 112840,
            })
        );
        const line = screen.getByText('Rounded to the nearest ₹10 (Section 516, earlier 288A)');
        expect(line.closest('.ant-row')?.textContent).toContain('₹15,23,350');
        expect(screen.getByText('₹15,23,346.42')).toBeTruthy();
        expect(screen.getByText('= ₹1,08,502.50')).toBeTruthy();
        expect(
            screen.getByText('Paise dropped, then rounded to the nearest ₹10 (Section 516, earlier 288B)').closest('.ant-row')?.textContent
        ).toContain('₹1,12,840');
    });
});
