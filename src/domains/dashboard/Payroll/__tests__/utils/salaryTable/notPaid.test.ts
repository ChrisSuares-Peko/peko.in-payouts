import { describe, expect, it } from 'vitest';

import { roundMoney } from '@utils/priceFormat';

import { lossOfPayNotPaid, salaryRowGross } from '../../../utils/salaryTable/notPaid';

const pooja = {
    salaryInformation: { basicPay: 21048.39, hraAmount: 10524.19, daAmount: 0, other: 10524.19 },
    lossOfPay: { days: 2, amount: 2903.23, grossBeforeLop: 45000 },
    payDays: { daysInMonth: 31, eligibleDays: 31, isEarningsProrated: false },
};

describe('lossOfPayNotPaid (Salary list "Not paid")', () => {
    it('is 0 without Loss of Pay', () => {
        expect(lossOfPayNotPaid({ ...pooja, lossOfPay: { days: 0, amount: 0, grossBeforeLop: 45000 } })).toBe(0);
    });

    it('Pooja: ₹2,903.23, so Gross Income ₹45,000 − Not paid = ₹42,096.77 paid', () => {
        expect(lossOfPayNotPaid(pooja)).toBe(2903.23);
    });

    it('HR-typed amount: Suresh ₹5,000', () => {
        expect(
            lossOfPayNotPaid({
                salaryInformation: { basicPay: 23750, hraAmount: 11875, other: 11875 },
                lossOfPay: { days: 3, amount: 5000, grossBeforeLop: 52500 },
                payDays: { daysInMonth: 31, eligibleDays: 31 },
            })
        ).toBe(5000);
    });

    it('a paisa of rounding across earnings is included, matching the profile', () => {
        expect(lossOfPayNotPaid({ ...pooja, salaryInformation: { ...pooja.salaryInformation, other: 10524.18 } })).toBe(2903.24);
    });

    it('a joining month keeps the saved LOP amount (part-month days are not Loss of Pay)', () => {
        expect(
            lossOfPayNotPaid({
                salaryInformation: { basicPay: 12338.71, hraAmount: 6169.35, other: 6169.35 },
                lossOfPay: { days: 2, amount: 2903.23, grossBeforeLop: 45000 },
                payDays: { daysInMonth: 31, eligibleDays: 19, isEarningsProrated: true },
            })
        ).toBe(2903.23);
    });

    it('falls back to the saved amount when the record does not reconcile', () => {
        expect(lossOfPayNotPaid({ ...pooja, lossOfPay: { ...pooja.lossOfPay, grossBeforeLop: 60000 } })).toBe(2903.23);
    });
});

describe('salaryRowGross (Gross Income − Not paid − Total Deductions = Net before tax)', () => {
    it('Pooja Singh, October 2026, from the list response', () => {
        const row = salaryRowGross({
            ...pooja,
            fullMonthGross: 45000,
            notPaid: {
                amount: 2903.23,
                reasons: [{ kind: 'LOSS_OF_PAY', label: 'Loss of Pay 2 days', amount: 2903.23 }],
                note: 'Loss of Pay 2 days',
            },
        });
        expect(row).toEqual({ grossIncome: 45000, notPaidAmount: 2903.23, notPaidReasons: ['Loss of Pay 2 days'] });
        expect(roundMoney(row.grossIncome - row.notPaidAmount - 2726)).toBe(39370.77);
    });

    it('a full month: Gross Income as today, nothing under Not paid', () => {
        expect(
            salaryRowGross({
                salaryInformation: { basicPay: 22500, hraAmount: 11250, other: 11250 },
                fullMonthGross: 45000,
                notPaid: null,
            })
        ).toEqual({ grossIncome: 45000, notPaidAmount: 0, notPaidReasons: [] });
    });

    it('a joiner with Loss of Pay: one reason per line', () => {
        const row = salaryRowGross({
            fullMonthGross: 31000,
            notPaid: {
                amount: 14000,
                reasons: [
                    { kind: 'PART_MONTH', label: '12 days before joining (13 Oct)', amount: 12000 },
                    { kind: 'LOSS_OF_PAY', label: 'Loss of Pay 2 days', amount: 2000 },
                ],
                note: '12 days before joining (13 Oct), Loss of Pay 2 days',
            },
        });
        expect(row.notPaidReasons).toEqual(['12 days before joining (13 Oct)', 'Loss of Pay 2 days']);
        expect(row.notPaidAmount).toBe(14000);
    });

    it('an older server without the fields: Loss of Pay only, as before', () => {
        expect(salaryRowGross(pooja)).toEqual({
            grossIncome: 45000,
            notPaidAmount: 2903.23,
            notPaidReasons: ['Loss of Pay 2 days'],
        });
    });
});
