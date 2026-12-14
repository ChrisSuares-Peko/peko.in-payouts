import { describe, expect, it } from 'vitest';

import { PostpaidEligibility } from '../../../postpaid/types';
import {
    availableAfterPayment,
    billAfterPayment,
    hasPostpaidService,
    isSelectableState,
    newIdempotencyKey,
    nothingChargedNote,
    resolveOptionState,
    settlementLine,
    stateFromReason,
} from '../../utils/postpaidCheckout';

const available: PostpaidEligibility = {
    state: 'available',
    creditLimit: '50000.00',
    available: '47626.25',
    paymentMethod: 'autopay',
    billSoFar: '2373.75',
    billMonth: '2026-11',
    dueDate: '2026-12-05',
    autopayCard: {
        id: '1',
        gateway: 'cashfree',
        cardBrand: 'Visa',
        last4: '4417',
        expiryMonth: 8,
        expiryYear: 2028,
        isDefault: true,
        status: 'active',
    },
};

describe('postpaid checkout helpers', () => {
    it('resolves the option state in the designed order', () => {
        expect(
            resolveOptionState({
                isLoading: true,
                isError: false,
                data: available,
                lastAttemptFailed: false,
            })
        ).toBe('loading');
        expect(
            resolveOptionState({
                isLoading: false,
                isError: true,
                data: null,
                lastAttemptFailed: false,
            })
        ).toBe('loadError');
        expect(
            resolveOptionState({
                isLoading: false,
                isError: false,
                data: null,
                lastAttemptFailed: false,
            })
        ).toBe('loadError');
        expect(
            resolveOptionState({
                isLoading: false,
                isError: false,
                data: available,
                lastAttemptFailed: true,
            })
        ).toBe('paymentFailed');
        expect(
            resolveOptionState({
                isLoading: false,
                isError: false,
                data: available,
                lastAttemptFailed: false,
            })
        ).toBe('available');
        expect(
            resolveOptionState({
                isLoading: false,
                isError: false,
                data: { state: 'notEnoughCredit' },
                lastAttemptFailed: true,
            })
        ).toBe('notEnoughCredit');
    });

    it('maps the service refusal reasons and treats everything else as a failed payment', () => {
        expect(stateFromReason('INSUFFICIENT_CREDIT')).toBe('notEnoughCredit');
        expect(stateFromReason('LIMIT_RULE')).toBe('notEnoughCredit');
        expect(stateFromReason('ACCOUNT_FROZEN')).toBe('billOverdue');
        expect(stateFromReason('SERVICE_NOT_ELIGIBLE')).toBe('notEligible');
        expect(stateFromReason('DUPLICATE')).toBe('paymentFailed');
        expect(stateFromReason(undefined)).toBe('paymentFailed');
    });

    it('only lets the available and failed states be paid with', () => {
        expect(isSelectableState('available')).toBe(true);
        expect(isSelectableState('paymentFailed')).toBe(true);
        expect(isSelectableState('notEnoughCredit')).toBe(false);
        expect(isSelectableState('notApplied')).toBe(false);
    });

    it('finds the Postpaid service by its top-level label', () => {
        expect(hasPostpaidService([{ label: 'Postpaid', hasAccess: true }] as never)).toBe(true);
        expect(hasPostpaidService([{ label: 'postpaid ', hasAccess: true }] as never)).toBe(true);
        expect(hasPostpaidService([{ label: 'Postpaid', hasAccess: false }] as never)).toBe(false);
        expect(
            hasPostpaidService([{ label: 'Mobile Recharges & Bills', hasAccess: true }] as never)
        ).toBe(false);
        expect(hasPostpaidService(undefined)).toBe(false);
    });

    it('works out the bill and credit after the payment', () => {
        expect(billAfterPayment(available, 623.75)).toBeCloseTo(2997.5);
        expect(availableAfterPayment(available, 623.75)).toBeCloseTo(47002.5);
        expect(availableAfterPayment({ ...available, available: '100.00' }, 500)).toBe(0);
    });

    it('describes how the bill will be settled', () => {
        expect(settlementLine(available)).toBe('Pay by 05 Dec 2026 by bank transfer.');
        expect(settlementLine({ ...available, autopayCard: null })).toBe(
            'Pay by 05 Dec 2026 by bank transfer.'
        );
        expect(settlementLine({ ...available, paymentMethod: 'bankTransfer' })).toBe(
            'Pay by 05 Dec 2026 by bank transfer.'
        );
        expect(nothingChargedNote(available)).toBe(
            'Nothing is charged today. It’s added to your November bill, due 05 Dec 2026.'
        );
        expect(nothingChargedNote({ ...available, billMonth: undefined, dueDate: undefined })).toBe(
            'Nothing is charged today. It’s added to your current bill.'
        );
    });

    it('issues a fresh idempotency key each time', () => {
        const first = newIdempotencyKey();
        expect(first).toMatch(/^[0-9a-f-]{36}$/);
        expect(newIdempotencyKey()).not.toBe(first);
    });
});
