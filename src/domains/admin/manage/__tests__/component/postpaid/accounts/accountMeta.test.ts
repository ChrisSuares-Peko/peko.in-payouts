import dayjs from 'dayjs';
import { describe, expect, it } from 'vitest';

import {
    accountStatusNote,
    currentBillMeta,
    paysByLabel,
    repaymentRecord,
    tierLine,
    usagePercent,
} from '../../../../component/postpaid/accounts/statusMeta';
import { AccountBill } from '../../../../types/postpaid/accounts';

const today = dayjs('2026-12-01');

const bill = (over: Partial<AccountBill> = {}): AccountBill => ({
    id: '9',
    billMonth: '2026-11',
    periodStart: '2026-11-01',
    periodEnd: '2026-11-30',
    totalAmount: '2373.75',
    paidAmount: '0.00',
    amountDue: '2373.75',
    dueDate: '2026-12-05',
    status: 'open',
    paidAt: null,
    daysLate: null,
    transactionCount: 6,
    ...over,
});

describe('account row helpers', () => {
    it('labels the current bill, not issued when there is none yet', () => {
        expect(currentBillMeta(null)).toEqual({ tone: 'neutral', label: 'Not issued yet' });
        expect(
            currentBillMeta({
                id: null,
                billMonth: '2026-12',
                issued: false,
                status: null,
                totalAmount: null,
                paidAmount: null,
                amountDue: null,
                dueDate: '2027-01-05',
                daysLate: null,
                spendSoFar: '10.00',
            }).label
        ).toBe('Not issued yet');
        expect(
            currentBillMeta(
                {
                    id: '9',
                    billMonth: '2026-11',
                    issued: true,
                    status: 'open',
                    totalAmount: '10.00',
                    paidAmount: '0.00',
                    amountDue: '10.00',
                    dueDate: '2026-12-05',
                    daysLate: null,
                    spendSoFar: null,
                },
                today
            ).label
        ).toBe('Due in 4 days');
    });

    it('computes the usage share and caps it at 100', () => {
        expect(usagePercent({ creditLimit: '40000.00', usedAmount: '12350.00' })).toBe(31);
        expect(usagePercent({ creditLimit: '0.00', usedAmount: '10.00' })).toBe(0);
        expect(usagePercent({ creditLimit: '10.00', usedAmount: '20.00' })).toBe(100);
    });

    it('describes how bills are paid', () => {
        expect(paysByLabel({ paymentMethod: 'bankTransfer', mandate: null })).toBe('Bank transfer');
        expect(paysByLabel({ paymentMethod: 'autopay', mandate: null })).toBe('Autopay');
        expect(
            paysByLabel({
                paymentMethod: 'autopay',
                mandate: { cardBrand: 'Visa', last4: '4417', status: 'active' },
            })
        ).toBe('Autopay · Visa •• 4417');
    });

    it('notes why an account is paused or that a limit change waits', () => {
        expect(
            accountStatusNote({
                status: 'frozen',
                frozenReason: 'overdue',
                pendingApprovalId: null,
            })
        ).toBe('Overdue bill');
        expect(
            accountStatusNote({ status: 'frozen', frozenReason: 'manual', pendingApprovalId: '19' })
        ).toBe('Paused by an admin');
        expect(
            accountStatusNote({ status: 'active', frozenReason: null, pendingApprovalId: '19' })
        ).toBe('Limit change waiting');
        expect(
            accountStatusNote({ status: 'active', frozenReason: null, pendingApprovalId: null })
        ).toBeNull();
        expect(tierLine({ tier: 'Growth', score: 61 })).toBe('Growth · score 61');
        expect(tierLine({ tier: null, score: null })).toBe('');
    });

    it('builds the repayment record', () => {
        const record = repaymentRecord([
            bill(),
            bill({ id: '8', billMonth: '2026-10', status: 'paid', daysLate: 0 }),
            bill({ id: '7', billMonth: '2026-09', status: 'paid', daysLate: 2 }),
            bill({ id: '6', billMonth: '2026-08', status: 'overdue' }),
        ]);

        expect(record.onTime).toBe(1);
        expect(record.total).toBe(4);
        expect(record.rows.map(row => [row.month, row.label, row.ok])).toEqual([
            ['Nov 2026', 'Open', false],
            ['Oct 2026', 'Paid on time', true],
            ['Sep 2026', 'Paid 2 days late', false],
            ['Aug 2026', 'Overdue', false],
        ]);
    });
});
