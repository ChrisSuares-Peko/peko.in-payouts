import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, Mock, vi } from 'vitest';

import { useAppDispatch, useAppSelector } from '@src/hooks/store';

import { PayslipDetail } from '../../components/PayslipDetailModal';
import { useEmployeeProfile } from '../../hooks/useEmployeeProfile';
import { useMyPayslips } from '../../hooks/useMyPayslips';
import Payslips from '../../pages/Payslips';

vi.mock('@src/hooks/store', () => ({ useAppSelector: vi.fn(), useAppDispatch: vi.fn() }));
vi.mock('../../hooks/useEmployeeProfile', () => ({ useEmployeeProfile: vi.fn() }));
vi.mock('../../hooks/useMyPayslips', () => ({ useMyPayslips: vi.fn() }));
vi.mock('../../api/payslips', () => ({ downloadMyPayslipApi: vi.fn() }));

// Captures what the page hands the detail modal.
let shown: PayslipDetail | null = null;
vi.mock('../../components/PayslipDetailModal', () => ({
    default: (props: { open: boolean; payslip: PayslipDetail | null }) => {
        if (props.open) shown = props.payslip;
        return null;
    },
}));

// Neha Gupta, September 2026: ₹97,500 a month, 2 days Loss of Pay of 30 — paid ₹91,000
// gross; deductions ₹3,200; net ₹87,800.
const nehaRow = {
    id: 'sal-9',
    year: 2026,
    month: 9,
    payingDate: '2026-09-30T00:00:00.000Z',
    paymentStatus: 'PAID',
    totalPayable: 87800,
    salaryInformation: {
        basicPay: 45500,
        hraAmount: 22750,
        other: 22750,
        epfAmount: 3000,
        deductionAmount: 3200,
        tdsAmount: 0,
    },
    payDays: { daysInMonth: 30, eligibleDays: 30, lopDays: 2, paidDays: 28 },
    earningsLayout: {
        components: [
            { componentName: 'Basic Salary', calculatedAmount: 48750 },
            { componentName: 'HRA', calculatedAmount: 24375 },
            { componentName: 'Special Allowance', calculatedAmount: 24375 },
        ],
        grossSalary: 97500,
        reductions: [{ label: 'Loss of Pay, 2 days', amount: 6500 }],
        oneOffs: [],
        grossEarnings: 91000,
        grossEarningsLabel: 'Gross Earnings (28 of 30 days)',
    },
};

// An older record that charged days not on payroll as a separate amount.
const legacyRow = {
    id: 'sal-8',
    year: 2026,
    month: 8,
    paymentStatus: 'PAID',
    totalPayable: 40000,
    salaryInformation: { basicPay: 45000, epfAmount: 2000, deductionAmount: 2000, tdsAmount: 0 },
    nonWorkingDaysDeduction: 3000,
};

const setup = (rows: unknown[]) => {
    (useAppDispatch as Mock).mockReturnValue(vi.fn());
    (useAppSelector as Mock).mockImplementation((selector: (s: unknown) => unknown) =>
        selector({ reducer: { auth: { role: 'employee', id: 'user-1' } } })
    );
    (useEmployeeProfile as Mock).mockReturnValue({ loading: false, profile: {}, reload: vi.fn() });
    (useMyPayslips as Mock).mockReturnValue({ rows, loading: false });
};

const openRow = (index: number) => fireEvent.click(screen.getAllByText('View')[index]);

describe('ESS payslip earnings — same lines as the Salary Profile and the PDF', () => {
    beforeEach(() => {
        shown = null;
    });

    it('Neha: full rates, Gross salary, Loss of Pay as a negative, Gross Earnings (28 of 30 days); deductions and net unchanged', () => {
        setup([nehaRow]);
        render(<Payslips />);
        openRow(0);
        expect(shown?.earnings).toEqual([
            { label: 'Basic Salary', amount: 48750 },
            { label: 'HRA', amount: 24375 },
            { label: 'Special Allowance', amount: 24375 },
            { label: 'Gross salary', amount: 97500, kind: 'subtotal' },
            { label: 'Loss of Pay, 2 days', amount: 6500, kind: 'reduction' },
        ]);
        expect(shown?.grossPay).toBe(91000);
        expect(shown?.grossLabel).toBe('Gross Earnings (28 of 30 days)');
        expect(shown?.totalDeductions).toBe(3200);
        expect(shown?.netPay).toBe(87800);
        expect(shown?.paidDays).toBe('28 (LOP 2)');
    });

    it('unpaid days are never a deduction: taken off earnings, and left out of YTD deductions', () => {
        setup([nehaRow, legacyRow]);
        render(<Payslips />);
        openRow(1); // August (legacy)
        expect(shown?.deductions.map(d => d.label)).toEqual(["PF Employee's Contribution"]);
        expect(shown?.earnings).toContainEqual({ label: 'Days not on payroll', amount: 3000, kind: 'reduction' });
        expect(shown?.grossPay).toBe(42000);
        expect((shown?.grossPay ?? 0) - (shown?.totalDeductions ?? 0)).toBe(shown?.netPay);
        expect(shown?.ytdDeductions).toBe(2000);

        openRow(0); // September: YTD covers August and September
        expect(shown?.ytdDeductions).toBe(5200);
        expect(shown?.ytdNet).toBe(127800);
        expect(shown?.ytdGross).toBe(133000);
    });

    it('a full month lists the paid components as before', () => {
        setup([{ ...nehaRow, earningsLayout: null, salaryInformation: { ...nehaRow.salaryInformation, basicPay: 48750, hraAmount: 24375, other: 24375 } }]);
        render(<Payslips />);
        openRow(0);
        expect(shown?.earnings.map(e => e.label)).toEqual(['Basic Salary', 'HRA', 'Other Allowance']);
        expect(shown?.grossLabel).toBeUndefined();
    });
});
