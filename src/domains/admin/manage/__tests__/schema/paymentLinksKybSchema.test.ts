import { describe, expect, it } from 'vitest';
import * as Yup from 'yup';

import {
    API_KEY_MAX,
    REJECTION_REASON_MAX,
    REJECTION_REASON_MIN,
    paymentLinksKybCredentialsSchema,
    paymentLinksKybDecisionSchema,
} from '../../schema/paymentLinksKybSchema';

const fieldError = async (schema: Yup.AnyObjectSchema, path: string, values: object) => {
    try {
        await schema.validateAt(path, values);
        return null;
    } catch (error) {
        return (error as Yup.ValidationError).message;
    }
};

const reasonError = (rejectionReason: string) =>
    fieldError(paymentLinksKybDecisionSchema, 'rejectionReason', {
        status: 'REJECTED',
        rejectionReason,
    });

describe('paymentLinksKybDecisionSchema', () => {
    it('asks for a status', async () => {
        expect(
            await fieldError(paymentLinksKybDecisionSchema, 'status', {
                status: '',
                rejectionReason: '',
            })
        ).toBe('Please select a status');
    });

    it.each(['UNDER_REVIEW', 'VERIFIED'])(
        'does not ask for a reason when moving to %s',
        async status => {
            expect(
                await fieldError(paymentLinksKybDecisionSchema, 'rejectionReason', {
                    status,
                    rejectionReason: '',
                })
            ).toBeNull();
        }
    );

    it('asks for a reason when rejecting', async () => {
        expect(await reasonError('')).toBe('Please enter the rejection reason');
    });

    it('rejects a leading space instead of trimming it', async () => {
        expect(await reasonError(' GST certificate is blurred')).toBe(
            'Rejection reason cannot start with whitespace'
        );
    });

    it('rejects a trailing space', async () => {
        expect(await reasonError('GST certificate is blurred ')).toBe(
            'Rejection reason cannot end with whitespace'
        );
    });

    it('rejects consecutive spaces', async () => {
        expect(await reasonError('GST certificate  is blurred')).toBe(
            'Rejection reason cannot contain consecutive whitespaces'
        );
    });

    it('rejects a reason shorter than the minimum', async () => {
        expect(await reasonError('a'.repeat(REJECTION_REASON_MIN - 1))).toBe(
            `Rejection reason must be at least ${REJECTION_REASON_MIN} characters`
        );
    });

    it('accepts a reason exactly at the minimum and at the maximum', async () => {
        expect(await reasonError('a'.repeat(REJECTION_REASON_MIN))).toBeNull();
        expect(await reasonError('a'.repeat(REJECTION_REASON_MAX))).toBeNull();
    });

    it('rejects a reason longer than the maximum', async () => {
        expect(await reasonError('a'.repeat(REJECTION_REASON_MAX + 1))).toBe(
            `Rejection reason cannot exceed ${REJECTION_REASON_MAX} characters`
        );
    });

    it('accepts a complete rejection', async () => {
        expect(
            await paymentLinksKybDecisionSchema.isValid({
                status: 'REJECTED',
                rejectionReason: 'The GST certificate is blurred',
            })
        ).toBe(true);
    });
});

describe('paymentLinksKybCredentialsSchema', () => {
    const credentialError = (path: 'keyId' | 'keySecret', value: string) =>
        fieldError(paymentLinksKybCredentialsSchema, path, {
            keyId: 'key_live_A1b2C3',
            keySecret: 'secret_D4e5F6',
            [path]: value,
        });

    it.each([
        ['keyId', 'Please enter the key ID'],
        ['keySecret', 'Please enter the key secret'],
    ] as const)('asks for the %s', async (path, message) => {
        expect(await credentialError(path, '')).toBe(message);
    });

    it.each([' key_live_A1b2C3', 'key_live A1b2C3', 'key_live_A1b2C3 ', 'key_live_A1b2C3\t'])(
        'rejects whitespace anywhere in the key ID (%j)',
        async value => {
            expect(await credentialError('keyId', value)).toBe('Key ID cannot contain whitespace');
        }
    );

    it('rejects whitespace in the key secret', async () => {
        expect(await credentialError('keySecret', 'secret D4e5F6')).toBe(
            'Key secret cannot contain whitespace'
        );
    });

    it('accepts keys exactly at the maximum length', async () => {
        expect(await credentialError('keyId', 'a'.repeat(API_KEY_MAX))).toBeNull();
        expect(await credentialError('keySecret', 'a'.repeat(API_KEY_MAX))).toBeNull();
    });

    it('rejects keys longer than the maximum', async () => {
        expect(await credentialError('keyId', 'a'.repeat(API_KEY_MAX + 1))).toBe(
            `Key ID cannot exceed ${API_KEY_MAX} characters`
        );
        expect(await credentialError('keySecret', 'a'.repeat(API_KEY_MAX + 1))).toBe(
            `Key secret cannot exceed ${API_KEY_MAX} characters`
        );
    });

    it('accepts a complete pair of keys', async () => {
        expect(
            await paymentLinksKybCredentialsSchema.isValid({
                keyId: 'key_live_A1b2C3',
                keySecret: 'secret_D4e5F6',
            })
        ).toBe(true);
    });
});
