import { describe, expect, it } from 'vitest';

import { PostpaidApprovalRow } from '../../../types/postpaid/approvals';
import { PostpaidSettings } from '../../../types/postpaid/settings';
import { summarizeApproval, versionLine } from '../../../utils/postpaid/approvalSummary';

const base: PostpaidApprovalRow = {
    id: '3',
    type: 'settings',
    referenceId: '0',
    payload: null,
    amount: null,
    level: 1,
    status: 'pending',
    requestedBy: 'postpaid',
    approvedBy: null,
    comments: null,
    decidedAt: null,
    createdAt: '2026-11-20T00:00:00.000Z',
};

const settings: PostpaidSettings = {
    id: '1',
    tenantId: 'peko',
    paymentDays: 20,
    graceDays: 3,
    retryDays: [1, 3],
    eligibleServices: ['gift-card', 'ecommerce'],
    approvalLimit: '100000.00',
    lateFee: null,
    paymentMethods: ['autopay', 'bankTransfer'],
    bankAccount: null,
    createdAt: '2026-11-20T00:00:00.000Z',
    updatedAt: '2026-11-20T00:00:00.000Z',
};

const settingsRow = {
    ...base,
    payload: {
        tenantId: 'peko',
        values: {
            paymentDays: 20,
            graceDays: 7,
            retryDays: [1, 3],
            eligibleServices: ['gift-card', 'ecommerce'],
            approvalLimit: 100000,
            lateFee: null,
        },
    },
};

describe('summarizeApproval', () => {
    it('lists only the settings that change once the saved settings are known', () => {
        expect(summarizeApproval(settingsRow, { settings })).toBe('Grace days 3 → 7');
    });

    it('lists the proposed values while the saved settings are unknown', () => {
        expect(summarizeApproval(settingsRow)).toBe(
            'Days to pay 20 days · Grace days 7 · Late fee none · Eligible services 2 eligible services · Approval limit ₹ 1,00,000.00 · Bank transfer account not set · Service limits none'
        );
    });

    it('names the engine or form with the version it replaces', () => {
        expect(
            summarizeApproval({
                ...base,
                type: 'ruleEngine',
                referenceId: '7',
                payload: { name: 'Default engine', version: 2 },
            })
        ).toBe('Default engine v1 → v2');
        expect(
            summarizeApproval(
                { ...base, type: 'onboardingForm', payload: { name: 'Form', version: 3 } },
                { changes: 4 }
            )
        ).toBe('Form v2 → v3 · 4 changes');
        expect(versionLine({ name: 'Form', version: 1 })).toBe('Form v1');
    });

    it('falls back to the reference for anything else', () => {
        expect(
            summarizeApproval({ ...base, type: 'ruleEngine', payload: null, referenceId: '42' })
        ).toBe('Reference #42');
    });
});

describe('application summary', () => {
    const row: PostpaidApprovalRow = {
        ...base,
        id: '8',
        type: 'application',
        referenceId: '5',
        payload: { applicationId: 5, creditLimit: 250000, score: 60, tier: 'B' },
        amount: '250000.00',
    };

    it('names the application, limit, tier and score', () => {
        expect(summarizeApproval(row)).toBe('PPA-5 · ₹ 2,50,000.00 · B, score 60');
    });

    it('says why a second admin decides once the approval limit is known', () => {
        expect(summarizeApproval(row, { settings })).toBe(
            'PPA-5 · ₹ 2,50,000.00 · B, score 60 · above the ₹ 1,00,000.00 approval limit'
        );
        expect(
            summarizeApproval(
                { ...row, payload: { ...row.payload, creditLimit: 50000 } },
                { settings }
            )
        ).toBe('PPA-5 · ₹ 50,000.00 · B, score 60 · flagged by a rule');
    });
});
