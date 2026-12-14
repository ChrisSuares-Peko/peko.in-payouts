import dayjs from 'dayjs';
import { describe, it, expect } from 'vitest';

import {
    describeRule,
    describeRuleAmount,
    formatRupees,
    isAllowedNumericText,
    isRevisedOnOrAfter,
    ruleNewCtc,
} from '../../utils/reviseCtc/reviseCtc';

describe('reviseCtc rules', () => {
    it('prices a percentage of the current CTC in whole rupees', () => {
        expect(ruleNewCtc({ type: 'PERCENT', value: 10 }, 600000)).toBe(660000);
        expect(ruleNewCtc({ type: 'PERCENT', value: 7.5 }, 543210)).toBe(583951);
        expect(ruleNewCtc({ type: 'PERCENT', value: -5 }, 600000)).toBe(570000);
    });

    it('adds a fixed amount a year', () => {
        expect(ruleNewCtc({ type: 'FIXED', value: 50000 }, 600000)).toBe(650000);
    });

    it("adds each row's own extra employer PF for the ceiling preset", () => {
        expect(ruleNewCtc({ type: 'PF_CEILING', value: null }, 600000, 15600)).toBe(615600);
        expect(ruleNewCtc({ type: 'PF_CEILING', value: null }, 600000, null)).toBeNull();
    });

    it('gives no figure until the rule and the current CTC are there', () => {
        expect(ruleNewCtc({ type: 'PERCENT', value: null }, 600000)).toBeNull();
        expect(ruleNewCtc({ type: 'PERCENT', value: 10 }, null)).toBeNull();
        expect(ruleNewCtc({ type: 'PERCENT', value: 10 }, 0)).toBeNull();
    });

    it('describes the rule for the review heading and the confirm question', () => {
        expect(describeRule({ type: 'PERCENT', value: 10 })).toBe('CTC up by 10%');
        expect(describeRule({ type: 'FIXED', value: -25000 })).toBe('CTC down by ₹25,000 a year');
        expect(describeRuleAmount({ type: 'PERCENT', value: 10 })).toBe('by 10%');
    });

    it('formats rupees with Indian grouping', () => {
        expect(formatRupees(147767)).toBe('₹1,47,767');
        expect(formatRupees(-1300.4)).toBe('-₹1,300');
    });

    it('marks a revision dated on or after the chosen date, by day', () => {
        const date = dayjs('2026-09-17');
        expect(isRevisedOnOrAfter('2026-09-17T00:00:00.000Z', date)).toBe(true);
        expect(isRevisedOnOrAfter('2026-10-01T00:00:00.000Z', date)).toBe(true);
        expect(isRevisedOnOrAfter('2026-09-01T00:00:00.000Z', date)).toBe(false);
        expect(isRevisedOnOrAfter(null, date)).toBe(false);
        expect(isRevisedOnOrAfter('2026-10-01', null)).toBe(false);
    });

    it('lets only allowed numbers into the amount fields', () => {
        const percent = { decimals: 2, allowNegative: true, min: -99, max: 100 };
        expect(isAllowedNumericText('100', percent)).toBe(true);
        expect(isAllowedNumericText('12.5', percent)).toBe(true);
        expect(isAllowedNumericText('-', percent)).toBe(true);
        expect(isAllowedNumericText('', percent)).toBe(true);
        expect(isAllowedNumericText('120', percent)).toBe(false);
        expect(isAllowedNumericText('100.01', percent)).toBe(false);
        expect(isAllowedNumericText('-100', percent)).toBe(false);
        expect(isAllowedNumericText('12.345', percent)).toBe(false);
        expect(isAllowedNumericText('1a', percent)).toBe(false);
        expect(isAllowedNumericText('5%', percent)).toBe(false);
        expect(isAllowedNumericText('1-2', percent)).toBe(false);

        const ctc = { decimals: 0, allowNegative: false, max: 9_999_999_999 };
        expect(isAllowedNumericText('26,40,000', ctc)).toBe(true);
        expect(isAllowedNumericText('2640000.5', ctc)).toBe(false);
        expect(isAllowedNumericText('-5', ctc)).toBe(false);
        expect(isAllowedNumericText('12e5', ctc)).toBe(false);
        expect(isAllowedNumericText('₹100', ctc)).toBe(false);
        expect(isAllowedNumericText('99999999999', ctc)).toBe(false);
    });
});
