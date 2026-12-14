import { describe, expect, it } from 'vitest';

import { EMPTY_MONEY, formatCredit, formatMoney } from '../../../utils/postpaid/money';

describe('formatMoney', () => {
    it('prints rupees with Indian grouping and two decimals', () => {
        expect(formatMoney(100000)).toBe('₹ 1,00,000.00');
        expect(formatMoney('250.5')).toBe('₹ 250.50');
        expect(formatMoney(0)).toBe('₹ 0.00');
    });

    it('prints an en dash for nothing', () => {
        expect(formatMoney(null)).toBe(EMPTY_MONEY);
        expect(formatMoney(undefined)).toBe('–');
        expect(formatMoney('')).toBe('–');
    });
});

describe('formatCredit', () => {
    it('prefixes a minus sign for credits', () => {
        expect(formatCredit(6120)).toBe('− ₹ 6,120.00');
    });

    it('keeps the dash for nothing', () => {
        expect(formatCredit(null)).toBe('–');
    });
});
