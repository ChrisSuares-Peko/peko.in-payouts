import { describe, expect, it } from 'vitest';

import { limitDifference } from '../../../component/postpaid/approvals/payloadViews/LimitChangePayloadView';
import { PostpaidApprovalRow } from '../../../types/postpaid/approvals';
import { summarizeApproval } from '../../../utils/postpaid/approvalSummary';

const row = (payload: Record<string, unknown>): PostpaidApprovalRow => ({
    id: '55',
    type: 'limitChange',
    referenceId: '7',
    payload,
    amount: '75000.00',
    level: 1,
    status: 'pending',
    requestedBy: 'postpaid',
    approvedBy: null,
    comments: null,
    decidedAt: null,
    createdAt: '2026-11-25T06:00:00.000Z',
});

describe('summarizeApproval for limit changes', () => {
    it('shows the account with the old and new limit', () => {
        expect(
            summarizeApproval(
                row({ creditAccountId: 7, fromLimit: '50000.00', toLimit: '75000.00' })
            )
        ).toBe('Account #7 · ₹ 50,000.00 → ₹ 75,000.00');
    });

    it('copes with a missing payload', () => {
        expect(summarizeApproval({ ...row({}), payload: null })).toBe('Account #– · – → –');
    });
});

describe('limitDifference', () => {
    it('shows the amount and the share of the current limit', () => {
        expect(limitDifference('250000.00', '300000.00')).toBe('+ ₹ 50,000.00 (20% more)');
        expect(limitDifference(100000, 75000)).toBe('− ₹ 25,000.00 (25% less)');
        expect(limitDifference(0, 50000)).toBe('+ ₹ 50,000.00');
        expect(limitDifference(null, 50000)).toBe('–');
    });
});
