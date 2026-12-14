import { roundMoney } from '@utils/priceFormat';

import type { SalaryListNotPaid } from '../../types/salaryProfileTypes/employeeSalaryTable';

// A salary row as the Salary Details / Run Payroll listings receive it — only the saved
// payroll figures this reads.
type NotPaidSource = {
    salaryInformation?: {
        basicPay?: number;
        hraAmount?: number;
        daAmount?: number;
        other?: number;
        increamentAmount?: number;
        bonus?: number;
        incentiveAmount?: number;
        overtimeAmount?: number;
    } | null;
    lossOfPay?: { days?: number; amount?: number; grossBeforeLop?: number; isAmountOverridden?: boolean } | null;
    payDays?: { daysInMonth?: number; eligibleDays?: number; isEarningsProrated?: boolean } | null;
    fullMonthGross?: number | null;
    notPaid?: SalaryListNotPaid | null;
};

/**
 * Loss of Pay not paid, read from the saved record: the full-month gross (grossBeforeLop)
 * less the earnings paid, or the saved amount in a part month. Only used for a list
 * response that does not carry fullMonthGross / notPaid yet (see salaryRowGross).
 */
export const lossOfPayNotPaid = (row: NotPaidSource): number => {
    const days = Number(row.lossOfPay?.days) || 0;
    if (days <= 0) return 0;
    const saved = roundMoney(row.lossOfPay?.amount || 0);
    const fullGross = roundMoney(row.lossOfPay?.grossBeforeLop || 0);
    const daysInMonth = Number(row.payDays?.daysInMonth) || 0;
    const isPartMonth =
        row.payDays?.isEarningsProrated === true && Number(row.payDays?.eligibleDays) < daysInMonth;
    if (isPartMonth || !(fullGross > 0)) return saved;
    const si = row.salaryInformation || {};
    const paid =
        Number(si.basicPay || 0) + Number(si.hraAmount || 0) + Number(si.daAmount || 0) + Number(si.other || 0);
    const unpaid = roundMoney(fullGross - paid);
    return Math.abs(unpaid - saved) <= 0.05 ? unpaid : saved;
};

const formatDays = (days: number) => (Number.isInteger(days) ? String(days) : days.toFixed(1));

/**
 * Gross Income and Not paid for a Salary Details / Review Salary Details row.
 *
 * Gross Income is the full-month structure plus any one-time payment this month; Not paid
 * is what the month did not pay (Loss of Pay, days before joining / after the last working
 * day), with one reason per line. Both come from the list response (fullMonthGross /
 * notPaid, worked out from the saved record on the server), so
 *   Gross Income − Not paid − Total Deductions = Net Salary (before tax).
 */
export const salaryRowGross = (row: NotPaidSource) => {
    const si = row.salaryInformation || {};
    const grossPaid = roundMoney(
        Number(si.basicPay || 0) +
            Number(si.hraAmount || 0) +
            Number(si.daAmount || 0) +
            Number(si.other || 0) +
            Number(si.increamentAmount || 0) +
            Number(si.bonus || 0) +
            Number(si.incentiveAmount || 0) +
            Number(si.overtimeAmount || 0)
    );
    if (typeof row.fullMonthGross === 'number') {
        return {
            grossIncome: roundMoney(row.fullMonthGross),
            notPaidAmount: roundMoney(row.notPaid?.amount || 0),
            notPaidReasons: (row.notPaid?.reasons || []).map(r => r.label),
        };
    }
    // An older server: Loss of Pay only, as before.
    const notPaidAmount = lossOfPayNotPaid(row);
    const days = Number(row.lossOfPay?.days) || 0;
    return {
        grossIncome: roundMoney(grossPaid + notPaidAmount),
        notPaidAmount,
        notPaidReasons: notPaidAmount > 0
            ? [`Loss of Pay ${formatDays(days)} day${days === 1 ? '' : 's'}${row.lossOfPay?.isAmountOverridden ? ' (amount set by HR)' : ''}`]
            : [],
    };
};
