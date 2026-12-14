import { describe, expect, it } from 'vitest';

import { buildDefaultTerms, syncTermsDueDays } from '../../constants/settings';

describe('default terms follow the due-days setting', () => {
    it('builds the payment line from the due days (not a hard-coded 15)', () => {
        expect(buildDefaultTerms('Bengaluru', 14)).toContain('Payment due within 14 days');
        expect(buildDefaultTerms('Bengaluru')).toContain('Payment due within 14 days');
        expect(buildDefaultTerms('Bengaluru', 1)).toContain('Payment due within 1 day of');
    });

    it('rewrites only the "Payment due within N days" sentence', () => {
        const terms = '<p>Payment due within 15 days of invoice date</p><p>Late fee 18%</p>';
        expect(syncTermsDueDays(terms, 30)).toBe(
            '<p>Payment due within 30 days of invoice date</p><p>Late fee 18%</p>'
        );
    });

    it('leaves custom terms without that sentence untouched', () => {
        const terms = '<p>Net 30, bank transfer only</p>';
        expect(syncTermsDueDays(terms, 30)).toBe(terms);
    });

    it('ignores invalid day values', () => {
        const terms = 'Payment due within 15 days';
        expect(syncTermsDueDays(terms, 0)).toBe(terms);
        expect(syncTermsDueDays(terms, Number.NaN)).toBe(terms);
    });
});
