import dayjs from 'dayjs';
import { describe, expect, it } from 'vitest';

import { recordManuallySchema } from '../../schema/collectPayment/recordManuallySchema';
import { createInvoiceSchema } from '../../schema/createInvoiceSchema';
import { exceedsCashLimit } from '../../utils/cashLimit';

const errorAt = (path: string, values: Record<string, unknown>) => {
    try {
        createInvoiceSchema.validateSyncAt(path, values, { context: values });
        return null;
    } catch (e: any) {
        return e.message as string;
    }
};

describe('invoice date', () => {
    it('rejects a future invoice date', () => {
        const tomorrow = dayjs().add(1, 'day').format('YYYY-MM-DD');
        expect(errorAt('invoice.invoiceDate', { invoice: { invoiceDate: tomorrow } })).toMatch(
            /future/
        );
    });

    it('accepts today and past dates', () => {
        const today = dayjs().format('YYYY-MM-DD');
        expect(errorAt('invoice.invoiceDate', { invoice: { invoiceDate: today } })).toBeNull();
        expect(
            errorAt('invoice.invoiceDate', { invoice: { invoiceDate: '2026-01-15' } })
        ).toBeNull();
    });
});

describe('unit price precision', () => {
    const price = (unitPrice: string) => errorAt('items[0].unitPrice', { items: [{ unitPrice }] });

    it('tells the user instead of silently truncating a third decimal', () => {
        expect(price('1000.555')).toMatch(/at most 2 decimal places/);
    });

    it('accepts up to 2 decimals', () => {
        expect(price('1000.55')).toBeNull();
        expect(price('1000')).toBeNull();
    });
});

describe('cash limit (Sec 269ST)', () => {
    it('flags cash of Rs 2,00,000 or more on INR invoices only', () => {
        expect(exceedsCashLimit('Cash', 200000)).toBe(true);
        expect(exceedsCashLimit('CASH', '321500', 'INR')).toBe(true);
        expect(exceedsCashLimit('Cash', 199999.99)).toBe(false);
        expect(exceedsCashLimit('Bank Transfer', 500000)).toBe(false);
        expect(exceedsCashLimit('Cash', 500000, 'USD')).toBe(false);
    });

    it('blocks Record Manually with cash above the limit', () => {
        const base = {
            amountPaid: '321500',
            paymentDate: '2026-11-05',
            referenceId: '',
            notes: '',
        };
        expect(() =>
            recordManuallySchema.validateSync({ ...base, paymentMethod: 'Cash', currency: 'INR' })
        ).toThrow(/269ST/);
        expect(() =>
            recordManuallySchema.validateSync({ ...base, paymentMethod: 'Bank Transfer' })
        ).not.toThrow();
    });
});
