import dayjs from 'dayjs';
import { describe, expect, it } from 'vitest';

import {
    ACCOUNT_STATUS_META,
    billStatusMeta,
} from '../../../component/postpaid/accounts/statusMeta';
import {
    APPLICATION_STATUS_META,
    DOCUMENT_STATUS_META,
    applicationStatusMeta,
} from '../../../component/postpaid/applications/statusMeta';
import { APPROVAL_STATUS_META } from '../../../component/postpaid/approvals/statusMeta';
import { FORM_STATUS_META } from '../../../component/postpaid/forms/statusMeta';
import { paymentStatusMeta } from '../../../component/postpaid/payments/statusMeta';
import { RULE_ENGINE_STATUS_META } from '../../../component/postpaid/ruleEngines/statusMeta';
import { DECISION_META } from '../../../utils/postpaid/ruleEngineForm';

describe('application labels', () => {
    it('names every status in plain words', () => {
        expect(APPLICATION_STATUS_META.submitted).toEqual({ tone: 'info', label: 'New' });
        expect(APPLICATION_STATUS_META.inReview).toEqual({ tone: 'info', label: 'In review' });
        expect(APPLICATION_STATUS_META.infoRequested).toEqual({
            tone: 'warning',
            label: 'Waiting on corporate',
        });
        expect(APPLICATION_STATUS_META.approved).toEqual({ tone: 'success', label: 'Approved' });
        expect(APPLICATION_STATUS_META.rejected).toEqual({
            tone: 'neutral',
            label: 'Not approved',
        });
        expect(APPLICATION_STATUS_META.draft).toEqual({ tone: 'neutral', label: 'Draft' });
    });

    it('shows "Waiting for approval" while a second admin decides', () => {
        expect(applicationStatusMeta('inReview', '31')).toEqual({
            tone: 'info',
            label: 'Waiting for approval',
        });
        expect(applicationStatusMeta('inReview', null)).toEqual({
            tone: 'info',
            label: 'In review',
        });
        expect(applicationStatusMeta('submitted', '31').label).toBe('New');
    });

    it('labels documents by what the reviewer has to do', () => {
        expect(DOCUMENT_STATUS_META.uploaded).toEqual({ tone: 'warning', label: 'To check' });
        expect(DOCUMENT_STATUS_META.verified).toEqual({ tone: 'success', label: 'Verified' });
        expect(DOCUMENT_STATUS_META.rejected).toEqual({
            tone: 'warning',
            label: 'Needs a new file',
        });
        expect(DOCUMENT_STATUS_META.missing).toEqual({ tone: 'neutral', label: 'Not uploaded' });
    });

    it('labels the engine decision', () => {
        expect(DECISION_META.autoApproved.label).toBe('Within your limit');
        expect(DECISION_META.needsApproval.label).toBe('Needs second approval');
        expect(DECISION_META.declined.label).toBe('Declined by a rule');
    });
});

describe('approval, payment and account labels', () => {
    it('calls a pending approval "Waiting"', () => {
        expect(APPROVAL_STATUS_META.pending).toEqual({ tone: 'warning', label: 'Waiting' });
        expect(APPROVAL_STATUS_META.cancelled.label).toBe('Cancelled');
    });

    it('labels bank transfers and autopay charges differently', () => {
        expect(paymentStatusMeta({ method: 'bankTransfer', status: 'initiated' })).toEqual({
            tone: 'info',
            label: 'To verify',
        });
        expect(paymentStatusMeta({ method: 'bankTransfer', status: 'success' }).label).toBe(
            'Verified'
        );
        expect(paymentStatusMeta({ method: 'bankTransfer', status: 'failed' }).label).toBe(
            'Rejected'
        );
        expect(paymentStatusMeta({ method: 'autopay', status: 'initiated' }).label).toBe(
            'Charge in progress'
        );
        expect(paymentStatusMeta({ method: 'autopay', status: 'success' }).label).toBe('Charged');
        expect(paymentStatusMeta({ method: 'autopay', status: 'failed' }).label).toBe(
            'Charge failed'
        );
        expect(paymentStatusMeta({ method: 'autopay', status: 'refunded' })).toEqual({
            tone: 'neutral',
            label: 'Refunded',
        });
    });

    it('never shows a raw account enum', () => {
        expect(ACCOUNT_STATUS_META.frozen).toEqual({ tone: 'warning', label: 'Paused' });
        expect(ACCOUNT_STATUS_META.suspended).toEqual({ tone: 'neutral', label: 'Not available' });
        expect(ACCOUNT_STATUS_META.closed.label).toBe('Closed');
    });

    it('retires archived engines and retired forms alike', () => {
        expect(RULE_ENGINE_STATUS_META.archived).toEqual({ tone: 'neutral', label: 'Retired' });
        expect(FORM_STATUS_META.retired).toEqual({ tone: 'neutral', label: 'Retired' });
        expect(RULE_ENGINE_STATUS_META.active.label).toBe('Active');
    });
});

describe('billStatusMeta', () => {
    const today = dayjs('2026-11-30');

    it('counts down to the due date for an open bill', () => {
        expect(billStatusMeta({ status: 'open', dueDate: '2026-12-05' }, today)).toEqual({
            tone: 'warning',
            label: 'Due in 5 days',
        });
        expect(billStatusMeta({ status: 'open', dueDate: '2026-12-01' }, today).label).toBe(
            'Due in 1 day'
        );
        expect(billStatusMeta({ status: 'open', dueDate: '2026-11-30' }, today).label).toBe(
            'Due today'
        );
        expect(billStatusMeta({ status: 'open', dueDate: '2026-11-28' }, today).label).toBe(
            'Past due'
        );
    });

    it('tells a late payment from one on time', () => {
        expect(
            billStatusMeta({ status: 'paid', dueDate: '2026-11-05', daysLate: 0 }, today)
        ).toEqual({ tone: 'success', label: 'Paid' });
        expect(
            billStatusMeta({ status: 'paid', dueDate: '2026-11-05', daysLate: 3 }, today)
        ).toEqual({ tone: 'warning', label: 'Paid late' });
    });

    it('labels the rest and the missing bill', () => {
        expect(
            billStatusMeta({ status: 'partiallyPaid', dueDate: '2026-11-05' }, today).label
        ).toBe('Partly paid');
        expect(billStatusMeta({ status: 'overdue', dueDate: '2026-11-05' }, today).label).toBe(
            'Overdue'
        );
        expect(billStatusMeta(null, today)).toEqual({ tone: 'neutral', label: 'Not issued yet' });
    });
});
