import dayjs from 'dayjs';
import { describe, expect, it } from 'vitest';

import { PostpaidSettings } from '../../../types/postpaid/settings';
import {
    ELIGIBLE_SERVICE_OPTIONS,
    EMPTY_SETTINGS_FORM,
    RETRY_DAY_OPTIONS,
    billRunPreview,
    nextWorkingDay,
    settingsChanges,
    toSettingsFormValues,
    toSettingsPayload,
} from '../../../utils/postpaid/settingsForm';

const row: PostpaidSettings = {
    id: '1',
    tenantId: 'peko',
    paymentDays: 20,
    graceDays: 7,
    retryDays: [1, 3],
    eligibleServices: ['bbps_utility_electricity', 'gift-card'],
    approvalLimit: '100000.00',
    lateFee: null,
    paymentMethods: ['autopay', 'bankTransfer'],
    bankAccount: null,
    createdAt: '2026-11-20T00:00:00.000Z',
    updatedAt: '2026-11-20T00:00:00.000Z',
};

describe('toSettingsFormValues', () => {
    it('gives an empty form when there are no settings yet', () => {
        expect(toSettingsFormValues(null)).toEqual(EMPTY_SETTINGS_FORM);
    });

    it('turns the saved row into input strings', () => {
        expect(toSettingsFormValues(row)).toEqual({
            paymentDays: '20',
            graceDays: '7',
            retryDays: ['1', '3'],
            eligibleServices: ['bbps_utility_electricity', 'gift-card'],
            approvalLimit: '100000',
            lateFee: '',
            paymentMethods: ['autopay', 'bankTransfer'],
            bankAccountName: '',
            bankAccountNumber: '',
            bankIfsc: '',
            bankName: '',
            bankBranch: '',
            bankLedgerAccount: null,
            serviceLimits: [],
            newAccountDays: '',
            newAccountShare: '',
        });
    });

    it('carries the ledger account the bank account is booked to', () => {
        const values = toSettingsFormValues({
            ...row,
            bankAccount: {
                accountName: 'Peko Platforms Private Limited',
                accountNumber: '50200012345678',
                ifsc: 'HDFC0001234',
                bankName: 'HDFC Bank',
                branch: '',
                ledgerAccountId: '460000000012345',
                ledgerAccountName: 'HDFC Current Account',
            },
        });

        expect(values.bankLedgerAccount).toEqual({
            id: '460000000012345',
            name: 'HDFC Current Account',
        });
    });

    it('turns saved service limits into rows and the ramp into two inputs', () => {
        expect(
            toSettingsFormValues({
                ...row,
                serviceLimits: {
                    services: {
                        'gift-card': { perTransaction: '10000.00', perDay: null, shareOfLimit: 25 },
                    },
                    newAccount: { days: 30, shareOfLimit: 50 },
                },
            })
        ).toMatchObject({
            serviceLimits: [
                { service: 'gift-card', perTransaction: '10000', perDay: '', shareOfLimit: '25' },
            ],
            newAccountDays: '30',
            newAccountShare: '50',
        });
    });

    it('flattens a saved bank account into the form', () => {
        expect(
            toSettingsFormValues({
                ...row,
                bankAccount: {
                    accountName: 'Peko Platforms Private Limited',
                    accountNumber: '50200012345678',
                    ifsc: 'HDFC0001234',
                    bankName: 'HDFC Bank',
                    branch: '',
                },
            })
        ).toMatchObject({
            bankAccountName: 'Peko Platforms Private Limited',
            bankAccountNumber: '50200012345678',
            bankIfsc: 'HDFC0001234',
            bankName: 'HDFC Bank',
            bankBranch: '',
        });
    });

    it('keeps a late fee with its decimals', () => {
        expect(toSettingsFormValues({ ...row, lateFee: '250.50' }).lateFee).toBe('250.5');
    });
});

describe('toSettingsPayload', () => {
    it('sends numbers, a null late fee, and bank transfer only with no retry days', () => {
        expect(
            toSettingsPayload({
                paymentDays: '20',
                graceDays: '7',
                retryDays: ['3', '1'],
                eligibleServices: ['gift-card'],
                approvalLimit: '100000',
                lateFee: '',
                paymentMethods: ['autopay', 'bankTransfer'],
                bankAccountName: '',
                bankAccountNumber: '',
                bankIfsc: '',
                bankName: '',
                bankBranch: '',
                bankLedgerAccount: null,
                serviceLimits: [],
                newAccountDays: '',
                newAccountShare: '',
            })
        ).toEqual({
            paymentDays: 20,
            graceDays: 7,
            retryDays: [],
            eligibleServices: ['gift-card'],
            approvalLimit: 100000,
            lateFee: null,
            paymentMethods: ['bankTransfer'],
            bankAccount: null,
            serviceLimits: { services: {}, newAccount: null },
        });
    });

    it('sends the service limits with empty caps as null and the ramp only when both are set', () => {
        const payload = toSettingsPayload({
            ...EMPTY_SETTINGS_FORM,
            serviceLimits: [
                { service: 'gift-card', perTransaction: '10000', perDay: '', shareOfLimit: '25' },
                { service: '', perTransaction: '5', perDay: '', shareOfLimit: '' },
            ],
            newAccountDays: '30',
            newAccountShare: '',
        });

        expect(payload.serviceLimits).toEqual({
            services: { 'gift-card': { perTransaction: 10000, perDay: null, shareOfLimit: 25 } },
            newAccount: null,
        });
        expect(
            toSettingsPayload({
                ...EMPTY_SETTINGS_FORM,
                newAccountDays: '30',
                newAccountShare: '50',
            }).serviceLimits.newAccount
        ).toEqual({ days: 30, shareOfLimit: 50 });
    });

    it('rebuilds the bank account, trimmed, with the IFSC upper-cased', () => {
        expect(
            toSettingsPayload({
                ...EMPTY_SETTINGS_FORM,
                bankAccountName: ' Peko Platforms Private Limited ',
                bankAccountNumber: '50200012345678',
                bankIfsc: 'hdfc0001234',
                bankName: 'HDFC Bank',
                bankBranch: '',
            }).bankAccount
        ).toEqual({
            accountName: 'Peko Platforms Private Limited',
            accountNumber: '50200012345678',
            ifsc: 'HDFC0001234',
            bankName: 'HDFC Bank',
            branch: '',
        });
    });

    it('sends the ledger account with the bank account, and never without one', () => {
        const ledger = { id: '460000000012345', name: 'HDFC Current Account' };
        const bank = {
            ...EMPTY_SETTINGS_FORM,
            bankAccountName: 'Peko Platforms Private Limited',
            bankAccountNumber: '50200012345678',
            bankIfsc: 'HDFC0001234',
            bankName: 'HDFC Bank',
            bankLedgerAccount: ledger,
        };

        expect(toSettingsPayload(bank).bankAccount).toMatchObject({
            ledgerAccountId: '460000000012345',
            ledgerAccountName: 'HDFC Current Account',
        });
        expect(
            toSettingsPayload({ ...EMPTY_SETTINGS_FORM, bankLedgerAccount: ledger }).bankAccount
        ).toBeNull();
    });

    it('sends the late fee as a number when given', () => {
        expect(toSettingsPayload({ ...EMPTY_SETTINGS_FORM, lateFee: '250.50' }).lateFee).toBe(
            250.5
        );
    });
});

describe('options', () => {
    it('offers retry days 1 to 28', () => {
        expect(RETRY_DAY_OPTIONS).toHaveLength(28);
        expect(RETRY_DAY_OPTIONS[0]).toEqual({ label: '1 day later', value: '1' });
        expect(RETRY_DAY_OPTIONS[27]).toEqual({ label: '28 days later', value: '28' });
    });

    it('offers each checkout access key once, labelled with its name', () => {
        const values = ELIGIBLE_SERVICE_OPTIONS.map(option => option.value);
        expect(new Set(values).size).toBe(values.length);
        expect(ELIGIBLE_SERVICE_OPTIONS).toContainEqual({
            label: 'electricity (bbps_utility_electricity)',
            value: 'bbps_utility_electricity',
        });
    });

    it('never offers Peko Postpaid itself as a service to buy on credit', () => {
        const values = ELIGIBLE_SERVICE_OPTIONS.map(option => option.value);
        expect(values).not.toContain('postpaid');
        expect(values).toContain('corporate_cards');
    });
});

describe('settingsChanges', () => {
    it('lists only the fields that differ, as old → new', () => {
        const initial = toSettingsFormValues(row);

        expect(settingsChanges(initial, initial)).toEqual([]);
        expect(
            settingsChanges(
                { ...initial, graceDays: '5', lateFee: '500', retryDays: ['3', '1'] },
                initial
            )
        ).toEqual([
            { key: 'graceDays', label: 'Grace days', from: '7 days', to: '5 days' },
            { key: 'lateFee', label: 'Late fee', from: 'None', to: '₹ 500.00' },
        ]);
        expect(
            settingsChanges(
                {
                    ...initial,
                    serviceLimits: [
                        {
                            service: 'gift-card',
                            perTransaction: '',
                            perDay: '25000',
                            shareOfLimit: '',
                        },
                    ],
                    newAccountDays: '30',
                    newAccountShare: '50',
                },
                initial
            )
        ).toEqual([
            { key: 'serviceLimits', label: 'Capped services', from: 'None', to: '1 service' },
            { key: 'newAccountDays', label: 'New-account period', from: 'Off', to: '30 days' },
            {
                key: 'newAccountShare',
                label: 'New-account share',
                from: 'Off',
                to: '50% of the limit',
            },
        ]);
        expect(
            settingsChanges({ ...initial, paymentDays: '18', paymentMethods: ['autopay'] }, initial)
        ).toEqual([
            { key: 'paymentDays', label: 'Days to pay', from: '20 days', to: '18 days' },
            {
                key: 'paymentMethods',
                label: 'Bill payment methods',
                from: 'Autopay and bank transfer',
                to: 'Autopay',
            },
        ]);
        expect(
            settingsChanges(
                { ...initial, bankLedgerAccount: { id: '4600', name: 'HDFC Current Account' } },
                initial
            )
        ).toEqual([
            {
                key: 'bankLedgerAccount',
                label: 'Ledger account',
                from: 'Not set',
                to: 'HDFC Current Account',
            },
        ]);
    });
});

describe('billRunPreview', () => {
    it('lays out a bill issued today, moving a weekend due date to the Monday after, with no autopay steps', () => {
        const preview = billRunPreview(
            { paymentDays: '19', retryDays: ['1', '3'], graceDays: '5' },
            dayjs('2026-12-14')
        );

        expect(preview?.runLabel).toBe('14 Dec 2026');
        expect(preview?.steps.map(step => [step.date, step.title, step.note])).toEqual([
            ['14 Dec', 'Bill issued', 'On the account’s own day of the month'],
            ['04 Jan', 'Due date', 'Bank transfers are due; 02 Jan is a weekend'],
            ['09 Jan', 'Grace ends', 'Still unpaid: the bill is overdue and Postpaid pauses'],
        ]);

        const weekday = billRunPreview(
            { paymentDays: '20', retryDays: [], graceDays: '7' },
            dayjs('2026-12-12')
        );
        expect(weekday?.steps.map(step => [step.date, step.note])).toEqual([
            ['12 Dec', 'On the account’s own day of the month'],
            ['01 Jan', 'Bank transfers are due, 20 days later'],
            ['08 Jan', 'Still unpaid: the bill is overdue and Postpaid pauses'],
        ]);
        expect(nextWorkingDay(dayjs('2026-12-06')).format('YYYY-MM-DD')).toBe('2026-12-07');
    });

    it('needs the days to pay', () => {
        expect(billRunPreview({ paymentDays: '', retryDays: [], graceDays: '3' })).toBeNull();
    });
});
