import { describe, expect, it } from 'vitest';

import { AccountBehaviour, AccountReview } from '../../../types/postpaid/accounts';
import { behaviourLine, reviewLine } from '../../../utils/postpaid/monthlyReview';

const behaviour = (over: Partial<AccountBehaviour> = {}): AccountBehaviour => ({
    bills: [
        {
            id: '9',
            billMonth: '2026-11',
            status: 'paid',
            totalAmount: '1000.00',
            dueDate: '2026-11-20',
            paidAt: null,
            daysLate: 0,
        },
    ],
    avgDaysLate: 0,
    overdueCount: 0,
    onTimeStreak: 1,
    latestReview: null,
    ...over,
});

const review = (over: Partial<AccountReview> = {}): AccountReview => ({
    id: '900',
    reviewedAt: '2026-12-02T06:00:00.000Z',
    outcome: 'increase',
    reason: 'Monthly review: the last 6 bills were paid on time.',
    fromLimit: '100000.00',
    toLimit: '110000.00',
    approvalId: '55',
    ...over,
});

describe('behaviourLine', () => {
    it('sums the window or says there is nothing to judge', () => {
        expect(behaviourLine(behaviour())).toBe(
            'Last 1 bill: 0 days late on average, 0 overdue, 1 bill on time in a row.'
        );
        expect(behaviourLine(behaviour({ bills: [], avgDaysLate: null, onTimeStreak: 0 }))).toBe(
            'No settled bills to review yet.'
        );
    });
});

describe('reviewLine', () => {
    it('names a proposal and whether it is still waiting', () => {
        expect(reviewLine(review(), '55')).toBe(
            'Reviewed 02 Dec 2026: proposed ₹ 1,00,000.00 → ₹ 1,10,000.00, waiting for approval #55. The last 6 bills were paid on time.'
        );
        expect(reviewLine(review(), null)).toBe(
            'Reviewed 02 Dec 2026: proposed ₹ 1,00,000.00 → ₹ 1,10,000.00. The last 6 bills were paid on time.'
        );
    });

    it('says when the limit was kept', () => {
        expect(
            reviewLine(
                review({
                    outcome: 'keep',
                    toLimit: null,
                    approvalId: null,
                    reason: 'Monthly review: payments are within the review thresholds.',
                }),
                null
            )
        ).toBe('Reviewed 02 Dec 2026: limit kept. Payments are within the review thresholds.');
    });
});
