import { describe, expect, it } from 'vitest';

import { formatCompactINR } from '../format';

describe('formatCompactINR', () => {
    it('rounds to one decimal, as the prototype shows the top customers', () => {
        expect(formatCompactINR(1909400)).toBe('₹19.1 L');
        expect(formatCompactINR(1639534)).toBe('₹16.4 L');
        expect(formatCompactINR(1216190)).toBe('₹12.2 L');
        expect(formatCompactINR(933240)).toBe('₹9.3 L');
        expect(formatCompactINR(156937)).toBe('₹1.6 L');
        expect(formatCompactINR(218018896)).toBe('₹21.8 Cr');
        expect(formatCompactINR(80715)).toBe('₹80.7K');
    });

    it('drops a trailing .0 and rounds an exact half up despite float error', () => {
        expect(formatCompactINR(700000)).toBe('₹7 L');
        expect(formatCompactINR(145000)).toBe('₹1.5 L');
        expect(formatCompactINR(2300)).toBe('₹2.3K');
    });

    it('moves up a unit when rounding reaches it, instead of showing 100K or 100 L', () => {
        expect(formatCompactINR(99940)).toBe('₹99.9K');
        expect(formatCompactINR(99950)).toBe('₹1 L');
        expect(formatCompactINR(9996000)).toBe('₹1 Cr');
        expect(formatCompactINR(999.6)).toBe('₹1K');
    });

    it('shows whole rupees below a thousand, and ₹0 for nothing', () => {
        expect(formatCompactINR(120.4)).toBe('₹120');
        expect(formatCompactINR(0)).toBe('₹0');
        expect(formatCompactINR(Number.NaN)).toBe('₹0');
    });
});
