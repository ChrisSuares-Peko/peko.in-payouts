import { describe, expect, it } from 'vitest';

import { tdsZeroReason } from '../../utils/salaryTable/tdsZeroReason';

const info = (fy: string, tax: Record<string, number>) => ({
    tdsAmount: 0,
    taxInformation: { fy, regime: 'new', grossAnnual: 900000, ...tax },
});

describe('tdsZeroReason — nil reasons name the salary TDS section', () => {
    it('Section 392 (earlier 192) from Tax Year 2026-27', () => {
        expect(tdsZeroReason(info('2026-27', { taxableIncome: 825000, taxBeforeRebate: 30000, totalTax: 0 }))).toMatch(
            /^Nil under Section 392 \(earlier 192\), within the rebate — /
        );
        expect(tdsZeroReason(info('2026-27', { taxableIncome: 300000, taxBeforeRebate: 0 }))).toMatch(
            /^Nil under Section 392 \(earlier 192\) — estimated annual taxable income/
        );
        expect(tdsZeroReason(info('2026-27', { taxableIncome: 1500000, taxBeforeRebate: 100000, totalTax: 100000 }))).toMatch(
            /^Nil under Section 392 \(earlier 192\) this month — /
        );
    });

    it('Section 192 before', () => {
        expect(tdsZeroReason(info('2025-26', { taxableIncome: 0 }))).toMatch(/^Nil under Section 192 — the standard deduction/);
    });

    it('a month with TDS has no nil reason', () => {
        expect(tdsZeroReason({ tdsAmount: 500, taxInformation: { fy: '2026-27' } })).toBeNull();
    });
});
