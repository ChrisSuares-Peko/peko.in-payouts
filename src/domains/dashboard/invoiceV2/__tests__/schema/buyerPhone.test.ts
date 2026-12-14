import { describe, expect, it } from 'vitest';

import { createInvoiceSchema } from '../../schema/createInvoiceSchema';

// Validates only the buyer phone, with the invoice type in context (as Formik does).
const phoneError = (phoneNumber: string, type: 'DOMESTIC' | 'INTERNATIONAL') => {
    const values = { buyer: { phoneNumber }, invoice: { type, isCashSale: false } };
    try {
        createInvoiceSchema.validateSyncAt('buyer.phoneNumber', values, { context: values });
        return null;
    } catch (e: any) {
        return e.message as string;
    }
};

describe('buyer phone validation', () => {
    it('domestic invoices still need a 10-digit Indian number', () => {
        expect(phoneError('9000000001', 'DOMESTIC')).toBeNull();
        expect(phoneError('+971501234567', 'DOMESTIC')).toMatch(/10-digit/);
    });

    it('export invoices accept international numbers with country code and spaces', () => {
        expect(phoneError('+971 50 123 4567', 'INTERNATIONAL')).toBeNull();
        expect(phoneError('+14155550123', 'INTERNATIONAL')).toBeNull();
        expect(phoneError('442071838750', 'INTERNATIONAL')).toBeNull();
    });

    it('export invoices still reject numbers that are too short or too long', () => {
        expect(phoneError('+12345', 'INTERNATIONAL')).toMatch(/international number/);
        expect(phoneError('+1234567890123456', 'INTERNATIONAL')).toMatch(/international number/);
    });

    it('phone is required for both types', () => {
        expect(phoneError('', 'INTERNATIONAL')).toMatch(/mobile number/);
        expect(phoneError('', 'DOMESTIC')).toMatch(/mobile number/);
    });
});
