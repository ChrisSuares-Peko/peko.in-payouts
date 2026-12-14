import { describe, expect, it, vi } from 'vitest';

import { buildPdfFileName } from '../../../hooks/invoiceDetails/useInvoiceDetails';

vi.mock('@src/hooks/hooks', () => ({ useAppDispatch: () => vi.fn() }));
vi.mock('@src/hooks/store', () => ({ useAppSelector: vi.fn() }));

describe('buildPdfFileName', () => {
    it('names the file after the invoice number and customer', () => {
        expect(buildPdfFileName('INV2050', 'QA-TEST Karnataka')).toBe(
            'INV2050_QA-TEST-Karnataka.pdf'
        );
    });

    it('strips characters that are invalid in file names', () => {
        expect(buildPdfFileName('INV/26-27/001', 'A:B*C?')).toBe('INV26-27001_ABC.pdf');
    });

    it('uses only the number when there is no customer name', () => {
        expect(buildPdfFileName('CN-7', null)).toBe('CN-7.pdf');
    });

    it('returns empty string when nothing is known, so the caller falls back', () => {
        expect(buildPdfFileName('', undefined)).toBe('');
    });
});
