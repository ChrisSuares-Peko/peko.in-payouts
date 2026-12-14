import { describe, expect, it } from 'vitest';

import { FormDefinition } from '@components/molecular/postpaidForm/types';

import { RuleEngineConfig } from '../../../types/postpaid/ruleEngines';
import { PostpaidSettings } from '../../../types/postpaid/settings';
import {
    engineDiff,
    formDiff,
    formatRetryDays,
    ordinal,
    settingsChangesLine,
    settingsDiff,
    settingsUnchangedLine,
} from '../../../utils/postpaid/approvalDiff';
import { config } from '../../component/postpaid/ruleEngines/ruleEngineFixtures';

const settings: PostpaidSettings = {
    id: '1',
    tenantId: 'peko',
    paymentDays: 20,
    graceDays: 3,
    retryDays: [1, 3],
    eligibleServices: ['gift-card', 'ecommerce', 'tbo_airline', 'utility'],
    approvalLimit: '100000.00',
    lateFee: null,
    paymentMethods: ['autopay', 'bankTransfer'],
    bankAccount: null,
    createdAt: '2026-11-20T00:00:00.000Z',
    updatedAt: '2026-11-20T00:00:00.000Z',
};

const proposed = {
    paymentDays: 20,
    graceDays: 5,
    retryDays: [1, 3],
    eligibleServices: ['gift-card', 'ecommerce', 'tbo_airline', 'utility'],
    approvalLimit: 100000,
    lateFee: 500,
    paymentMethods: ['autopay', 'bankTransfer'] as ('autopay' | 'bankTransfer')[],
};

describe('settingsDiff', () => {
    it('marks only the rows that differ from the saved settings', () => {
        const rows = settingsDiff(settings, proposed);

        expect(rows.filter(row => row.changed).map(row => [row.label, row.now, row.after])).toEqual(
            [
                ['Grace days', '3 days', '5 days'],
                ['Late fee', 'None', '₹ 500.00'],
            ]
        );
        expect(rows.find(row => row.key === 'lateFee')?.note).toBe(
            'Charged once on each bill that turns overdue after the grace days.'
        );
        expect(rows.find(row => row.key === 'graceDays')?.note).toBeUndefined();
    });

    it('sums the changes and the unchanged settings in one line each', () => {
        const rows = settingsDiff(settings, proposed);

        expect(settingsChangesLine(rows)).toBe('Grace days 3 → 5 · Late fee none → ₹ 500.00');
        expect(settingsUnchangedLine(rows)).toBe(
            '5 settings stay the same: 20 days to pay, 4 eligible services, approval limit ₹ 1,00,000.00, no bank account, service limits none'
        );
    });

    it('shows the bank transfer account as one row and leaves retries and methods out', () => {
        const account = {
            accountName: 'Peko Platforms Private Limited',
            accountNumber: '50200012345678',
            ifsc: 'HDFC0001234',
            bankName: 'HDFC Bank',
            branch: '',
        };
        const rows = settingsDiff(settings, { ...proposed, bankAccount: account });
        const bank = rows.find(row => row.key === 'bankAccount');

        expect(rows.map(row => row.key)).toEqual([
            'paymentDays',
            'graceDays',
            'lateFee',
            'eligibleServices',
            'approvalLimit',
            'bankAccount',
            'serviceLimits',
        ]);
        expect(bank).toMatchObject({
            label: 'Bank transfer account',
            now: 'Not set',
            after: 'HDFC Bank · 50200012345678 · HDFC0001234',
            afterShort: '50200012345678',
            phrase: 'bank account 50200012345678',
            changed: true,
        });

        const booked = settingsDiff(
            { ...settings, bankAccount: account },
            {
                ...proposed,
                bankAccount: {
                    ...account,
                    ledgerAccountId: '4600',
                    ledgerAccountName: 'HDFC Current Account',
                },
            }
        ).find(row => row.key === 'bankAccount');
        expect(booked).toMatchObject({
            now: 'HDFC Bank · 50200012345678 · HDFC0001234',
            after: 'HDFC Bank · 50200012345678 · HDFC0001234 · books to HDFC Current Account',
            changed: true,
        });
    });

    it('spells out each capped service and the new-account ramp', () => {
        const rows = settingsDiff(settings, {
            ...proposed,
            serviceLimits: {
                services: {
                    'gift-card': { perTransaction: 10000, perDay: 25000, shareOfLimit: 25 },
                    zzz_unknown: { perDay: 500 },
                },
                newAccount: { days: 30, shareOfLimit: 50 },
            },
        });
        const limits = rows.find(row => row.key === 'serviceLimits');

        expect(limits).toMatchObject({
            now: 'None',
            nowShort: 'none',
            afterShort: '2 services capped, new accounts 50% for 30 days',
            changed: true,
        });
        expect(limits?.after).toMatch(
            /\(gift-card\): ₹ 10,000.00 a purchase, ₹ 25,000.00 a day, 25% of the limit a month; zzz_unknown: ₹ 500.00 a day; New accounts: 50% of the limit for the first 30 days$/
        );
    });

    it('treats every row as new when there are no saved settings', () => {
        const rows = settingsDiff(null, proposed);

        expect(rows.every(row => row.changed && row.now === '–')).toBe(true);
        expect(settingsUnchangedLine(rows)).toBeNull();
        expect(
            settingsChangesLine(
                settingsDiff(settings, { ...proposed, graceDays: 3, lateFee: null })
            )
        ).toBe('No changes');
    });

    it('formats ordinals and retry days', () => {
        expect([1, 2, 3, 4, 11, 12, 13, 21, 22].map(ordinal)).toEqual([
            '1st',
            '2nd',
            '3rd',
            '4th',
            '11th',
            '12th',
            '13th',
            '21st',
            '22nd',
        ]);
        expect(formatRetryDays([1])).toBe('1 day later');
        expect(formatRetryDays([2])).toBe('2 days later');
        expect(formatRetryDays([1, 3])).toBe('1 and 3 days later');
        expect(formatRetryDays([1, 3, 5])).toBe('1, 3 and 5 days later');
        expect(formatRetryDays([])).toBe('None');
    });
});

describe('engineDiff', () => {
    it('lists the changed sections against the live configuration', () => {
        const next: RuleEngineConfig = {
            ...config,
            scorecard: [
                { ...config.scorecard[0], label: 'Legal entity renamed' },
                { ...config.scorecard[0], key: 'years', label: 'Years in business' },
            ],
            tiers: [...config.tiers, { name: 'Growth', minScore: 60, baseLimit: 100000 }],
            rules: [],
            guardrails: { ...config.guardrails, maxLimit: 600000 },
            eligibleServices: undefined,
        };

        expect(engineDiff(config, next)).toEqual({
            lines: [
                'Scorecard: 1 added (Years in business), 1 changed (Legal entity renamed)',
                'Tiers: 1 added (Growth)',
                'Rules: 1 removed (Younger than six months)',
                'Guardrail: maximum limit ₹ 5,00,000.00 → ₹ 6,00,000.00',
                'Eligible services: now inherited from settings',
            ],
            count: 6,
        });
    });

    it('reports a first version and an unchanged draft', () => {
        expect(engineDiff(null, config)).toEqual({ lines: ['First published version.'], count: 0 });
        expect(engineDiff(config, { ...config })).toEqual({
            lines: ['No changes from the live version.'],
            count: 0,
        });
    });
});

describe('formDiff', () => {
    const live: FormDefinition = {
        fields: [
            {
                key: 'companyName',
                section: 'company',
                type: 'text',
                label: 'Company name',
                required: true,
            },
            { key: 'fax', section: 'company', type: 'text', label: 'Fax' },
        ],
        requiredDocuments: [
            { documentType: 'pan', step: 'documents', label: 'Company PAN', required: true },
        ],
        layout: {
            sections: [{ key: 'company', step: 'business', title: 'Company' }],
            reviewGroups: [],
            uploadRules: { accept: ['.pdf'], maxSizeMb: 20 },
        },
    };

    it('lists added, removed and changed questions, documents and sections', () => {
        const next: FormDefinition = {
            fields: [
                {
                    key: 'companyName',
                    section: 'company',
                    type: 'text',
                    label: 'Company name',
                    required: true,
                    help: 'As registered',
                },
                { key: 'gstin', section: 'company', type: 'text', label: 'GSTIN', required: true },
            ],
            requiredDocuments: [
                ...live.requiredDocuments,
                { documentType: 'board', step: 'signatory', label: 'Board resolution' },
            ],
            layout: {
                sections: [{ key: 'company', step: 'business', title: 'Company details' }],
                reviewGroups: [],
                uploadRules: { accept: ['.pdf', '.jpg'], maxSizeMb: 10 },
            },
        };

        expect(formDiff(live, next)).toEqual({
            lines: [
                'Questions: 1 added (GSTIN), 1 removed (Fax), 1 changed (Company name)',
                'Documents: 1 added (Board resolution)',
                'Sections: 1 changed (Company details)',
                'Upload rules: .pdf, .jpg, up to 10 MB',
            ],
            count: 6,
        });
    });

    it('reports a first version and an unchanged draft', () => {
        expect(formDiff(null, live)).toEqual({ lines: ['First published version.'], count: 0 });
        expect(formDiff(live, live)).toEqual({
            lines: ['No changes from the live version.'],
            count: 0,
        });
    });
});
