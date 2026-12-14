import dayjs from 'dayjs';
import { describe, expect, it } from 'vitest';

import { PostpaidSummaryAccount } from '../../types';
import {
    activeVariant,
    daysUntilDue,
    draftStepsOf,
    headerAriaLabel,
    manualLine,
    needsAttention,
    promoMethodsText,
    usage,
} from '../../utils/summaryMeta';
import { SUMMARY_SCENARIOS, SUMMARY_TODAY } from '../fixtures/summaries';

const today = dayjs(SUMMARY_TODAY);

const accountOf = (key: string) => SUMMARY_SCENARIOS[key].summary.account as PostpaidSummaryAccount;

describe('usage', () => {
    it('reads nothing used as 0% with no bar', () => {
        expect(usage({ creditLimit: '50000.00', used: '0.00' })).toEqual({
            pct: 0,
            pctLabel: '0%',
            barWidth: 0,
            near: false,
        });
    });

    it('shows a sliver of use as <1% with a 1% bar', () => {
        expect(usage({ creditLimit: '50000.00', used: '200.00' })).toMatchObject({
            pctLabel: '<1%',
            barWidth: 1,
            near: false,
        });
    });

    it('rounds the label and keeps the exact bar width', () => {
        const result = usage(accountOf('activeDueAutopay'));

        expect(result.pctLabel).toBe('8%');
        expect(result.barWidth).toBeCloseTo(8.42, 2);
    });

    it('flags 85% and more as near the limit', () => {
        expect(usage(accountOf('activeNearLimit'))).toMatchObject({ pctLabel: '92%', near: true });
        expect(usage({ creditLimit: '100.00', used: '84.99' }).near).toBe(false);
        expect(usage({ creditLimit: '100.00', used: '85.00' }).near).toBe(true);
    });

    it('answers 0% for a zero limit', () => {
        expect(usage({ creditLimit: '0.00', used: '0.00' }).pct).toBe(0);
    });
});

describe('daysUntilDue', () => {
    it('counts whole days, negative once the date has passed', () => {
        expect(daysUntilDue('2026-12-05', today)).toBe(2);
        expect(daysUntilDue('2026-12-03', today)).toBe(0);
        expect(daysUntilDue('2026-12-02', today)).toBe(-1);
    });
});

describe('activeVariant', () => {
    it.each([
        ['activeReady', 'ready'],
        ['activeNoBill', 'noBill'],
        ['activePending', 'pending'],
        ['activeDueAutopay', 'dueAutopay'],
        ['activeDueBankTransfer', 'dueManual'],
        ['activeDueNoMandate', 'dueManual'],
        ['activePastDueAutopay', 'dueManual'],
    ])('%s is %s', (key, variant) => {
        expect(activeVariant(accountOf(key), today)).toBe(variant);
    });
});

describe('manualLine', () => {
    it.each([
        ['pausedOverdue', 'This bill is overdue. Pay it now to avoid a pause.'],
        ['activePastDueAutopay', 'This bill was due on 02 Dec 2026. Pay it now to avoid a pause.'],
        ['activeDueBankTransfer', 'Pay by bank transfer by 05 Dec 2026.'],
        [
            'activeDueNoMandate',
            'Autopay has no card mandate yet. Pay by bank transfer by 05 Dec 2026.',
        ],
    ])('%s reads "%s"', (key, line) => {
        expect(manualLine(accountOf(key), today)).toBe(line);
    });
});

describe('needsAttention', () => {
    it.each([
        ['infoNeeded', true],
        ['pausedManual', true],
        ['pausedOverdue', true],
        ['activeNearLimit', true],
        ['activeDueBankTransfer', true],
        ['activeDueNoMandate', true],
        ['activePastDueAutopay', true],
        ['activeDueAutopay', false],
        ['activePending', false],
        ['activeNoBill', false],
        ['activeReady', false],
        ['draft', false],
        ['approved', false],
    ])('%s needs attention: %s', (key, expected) => {
        expect(needsAttention(SUMMARY_SCENARIOS[key].summary, today)).toBe(expected);
    });
});

describe('headerAriaLabel', () => {
    const labelled = Object.entries(SUMMARY_SCENARIOS).filter(
        ([, scenario]) => scenario.expect.header?.ariaLabel
    );

    it.each(labelled)('%s', (_, scenario) => {
        expect(headerAriaLabel(scenario.summary)).toBe(scenario.expect.header?.ariaLabel);
    });

    it('names a draft, a review and a pause', () => {
        expect(headerAriaLabel(SUMMARY_SCENARIOS.draft.summary)).toBe(
            'Peko Postpaid: finish your application'
        );
        expect(headerAriaLabel(SUMMARY_SCENARIOS.inReview.summary)).toBe(
            'Peko Postpaid: application in review'
        );
        expect(headerAriaLabel(SUMMARY_SCENARIOS.pausedOverdue.summary)).toBe(
            'Peko Postpaid is paused'
        );
    });
});

describe('promoMethodsText', () => {
    it('words the payment methods', () => {
        expect(promoMethodsText(['autopay', 'bankTransfer'])).toBe('by autopay or bank transfer');
        expect(promoMethodsText(['bankTransfer'])).toBe('by bank transfer');
        expect(promoMethodsText(['autopay'])).toBe('by autopay');
    });
});

describe('draftStepsOf', () => {
    it('counts the steps before the next one and names it', () => {
        expect(draftStepsOf('documents')).toEqual({
            done: 1,
            total: 4,
            label: '1 of 4 steps done · Next: Documents',
        });
        expect(draftStepsOf('review')?.label).toBe('3 of 4 steps done · Next: Review and submit');
    });

    it('answers null while the next step is unknown', () => {
        expect(draftStepsOf(null)).toBeNull();
        expect(draftStepsOf(undefined)).toBeNull();
    });
});
