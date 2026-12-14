import { describe, expect, it } from 'vitest';

import { CreditTransaction, PostpaidWallet } from '../../types';
import {
    dashboardPath,
    monthLabel,
    monthName,
    percentUsed,
    serviceLabelOf,
    shortMonthLabel,
    signedMoney,
    usedOf,
} from '../../utils/walletMeta';

const transaction = (over: Partial<CreditTransaction> = {}): CreditTransaction => ({
    id: '1',
    type: 'purchase',
    status: 'completed',
    amount: '623.75',
    balanceAfter: null,
    createdAt: '2026-11-19T09:17:00.000Z',
    service: 'bbps_utility_electricity',
    serviceLabel: 'bbps_utility_electricity',
    description: 'Tata Power, electricity',
    referenceId: 'others:ORD-1',
    billId: null,
    billMonth: '2026-11',
    ...over,
});

describe('walletMeta', () => {
    it('builds the home path and month labels', () => {
        expect(dashboardPath()).toBe('/postpaid/dashboard');
        expect(monthLabel('2026-11')).toBe('November 2026');
        expect(monthName('2026-11')).toBe('November');
        expect(shortMonthLabel('2026-02')).toBe('Feb 2026');
    });

    it('names a checkout access key after its catalogue entry and falls back to the key', () => {
        expect(serviceLabelOf('bbps_utility_electricity')).toBe('Electricity');
        expect(serviceLabelOf('gift-card')).toBe('Gift Cards');
        expect(serviceLabelOf('shipment_services')).toBe('Shipment Services');
        expect(serviceLabelOf('unknown_key')).toBe('unknown_key');
        expect(serviceLabelOf(null)).toBe('-');
    });

    it('derives the used amount and percentage from limit and available credit', () => {
        const wallet = { creditLimit: '50000.00', available: '47626.25' } as PostpaidWallet;

        expect(usedOf(wallet)).toBe('2373.75');
        expect(percentUsed(wallet)).toBe(4.7);
        expect(percentUsed({ creditLimit: '0.00', available: '0.00' } as PostpaidWallet)).toBe(0);
        expect(percentUsed({ creditLimit: '100.00', available: '-20.00' } as PostpaidWallet)).toBe(
            100
        );
    });

    it('shows refunds and repayments as negative amounts', () => {
        expect(signedMoney(transaction())).toBe('₹ 623.75');
        expect(signedMoney(transaction({ type: 'refund', amount: '120.00' }))).toBe('-₹ 120.00');
        expect(signedMoney(transaction({ type: 'repayment', amount: 2000 }))).toBe('-₹ 2,000.00');
    });
});
