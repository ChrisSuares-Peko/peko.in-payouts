import { describe, expect, it } from 'vitest';

import {
    amountToPay,
    cardLabel,
    creditLeftOver,
    otherBillsDue,
    paymentStatusMeta,
    remainingDue,
} from '../../utils/paymentMeta';

describe('paymentMeta', () => {
    it('words a payment status by its method', () => {
        expect(paymentStatusMeta({ method: 'bankTransfer', status: 'initiated' })).toEqual({
            tone: 'info',
            label: 'Awaiting verification',
        });
        expect(paymentStatusMeta({ method: 'bankTransfer', status: 'success' })).toEqual({
            tone: 'success',
            label: 'Received',
        });
        expect(paymentStatusMeta({ method: 'bankTransfer', status: 'failed' })).toEqual({
            tone: 'warning',
            label: 'Not accepted',
        });
        expect(paymentStatusMeta({ method: 'autopay', status: 'initiated' })).toEqual({
            tone: 'info',
            label: 'Charge in progress',
        });
        expect(paymentStatusMeta({ method: 'autopay', status: 'success' })).toEqual({
            tone: 'success',
            label: 'Charged',
        });
        expect(paymentStatusMeta({ method: 'autopay', status: 'failed' })).toEqual({
            tone: 'warning',
            label: 'Charge failed',
        });
        expect(paymentStatusMeta({ method: 'card', status: 'refunded' })).toEqual({
            tone: 'neutral',
            label: 'Refunded',
        });
    });

    it('works out what is still due after the transfers under verification', () => {
        const issued = { issued: true, totalDue: '2373.75' };
        expect(remainingDue({ ...issued, amountDue: '2373.75', pendingAmount: '1000.00' })).toBe(
            '1373.75'
        );
        expect(remainingDue({ ...issued, amountDue: '2373.75', pendingAmount: '2373.75' })).toBe(
            '0.00'
        );
        expect(
            remainingDue({
                ...issued,
                totalDue: '100.00',
                amountDue: '100.00',
                pendingAmount: '250.00',
            })
        ).toBe('0.00');
        expect(remainingDue({ issued: false, totalDue: 0, amountDue: 500, pendingAmount: 0 })).toBe(
            '500.00'
        );
    });

    it('asks for everything due across bills, and names what comes from other bills', () => {
        const twoBills = {
            issued: true,
            totalDue: '3373.75',
            amountDue: '2373.75',
            pendingAmount: '0.00',
        };
        expect(amountToPay(twoBills)).toBe('3373.75');
        expect(otherBillsDue(twoBills)).toBe('1000.00');
        expect(remainingDue({ ...twoBills, pendingAmount: '3000.00' })).toBe('373.75');

        const current = {
            issued: false,
            totalDue: '1000.00',
            amountDue: '250.00',
            pendingAmount: '0.00',
        };
        expect(amountToPay(current)).toBe('1000.00');
        expect(otherBillsDue(current)).toBe('1000.00');

        const early = {
            issued: false,
            totalDue: '0.00',
            amountDue: '250.00',
            pendingAmount: '0.00',
        };
        expect(amountToPay(early)).toBe('250.00');
        expect(otherBillsDue(early)).toBe('0.00');
    });

    it('takes the verified advance credit off what is still payable', () => {
        const cycle = {
            issued: false,
            totalDue: '0.00',
            amountDue: '2373.75',
            pendingAmount: '0.00',
        };

        expect(amountToPay({ ...cycle, creditBalance: '1000.00' })).toBe('1373.75');
        expect(remainingDue({ ...cycle, creditBalance: '1000.00' })).toBe('1373.75');
        expect(creditLeftOver({ ...cycle, creditBalance: '1000.00' })).toBe('0.00');
    });

    it('asks for nothing once the credit covers the cycle spend, and keeps the leftover', () => {
        const cycle = {
            issued: false,
            totalDue: '0.00',
            amountDue: '2373.75',
            pendingAmount: '0.00',
        };

        expect(amountToPay({ ...cycle, creditBalance: '2373.75' })).toBe('0.00');
        expect(creditLeftOver({ ...cycle, creditBalance: '2373.75' })).toBe('0.00');

        expect(amountToPay({ ...cycle, creditBalance: '3000.00' })).toBe('0.00');
        expect(creditLeftOver({ ...cycle, creditBalance: '3000.00' })).toBe('626.25');
    });

    it('still asks for the cycle while the advance transfer is unverified', () => {
        const cycle = {
            issued: false,
            totalDue: '0.00',
            amountDue: '2373.75',
            pendingAmount: '2373.75',
            creditBalance: '0.00',
        };

        expect(amountToPay(cycle)).toBe('2373.75');
        expect(remainingDue(cycle)).toBe('0.00');
    });

    it('never names more from other bills than the whole ask', () => {
        const twoBills = {
            issued: true,
            totalDue: '3373.75',
            amountDue: '2373.75',
            pendingAmount: '0.00',
            creditBalance: '3000.00',
        };

        expect(amountToPay(twoBills)).toBe('373.75');
        expect(otherBillsDue(twoBills)).toBe('373.75');
    });

    it('labels a saved card by brand and last digits', () => {
        expect(
            cardLabel({
                id: '4',
                gateway: 'cashfree',
                cardBrand: 'visa',
                last4: '4417',
                expiryMonth: 8,
                expiryYear: 2028,
                isDefault: true,
                status: 'active',
            })
        ).toBe('Visa •• 4417');
        expect(
            cardLabel({
                id: '4',
                gateway: 'cashfree',
                cardBrand: null,
                last4: null,
                expiryMonth: null,
                expiryYear: null,
                isDefault: true,
                status: 'active',
            })
        ).toBe('Card mandate');
        expect(cardLabel(null)).toBeNull();
    });
});
