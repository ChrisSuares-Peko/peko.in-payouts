import { describe, expect, it } from 'vitest';

import postpaidSettingsSchema from '../../../schema/postpaid/postpaidSettingsSchema';

const valid = {
    paymentDays: '20',
    graceDays: '7',
    retryDays: ['1', '3'],
    eligibleServices: ['bbps_utility_electricity', 'gift-card'],
    approvalLimit: '100000',
    lateFee: '',
    paymentMethods: ['autopay', 'bankTransfer'],
};

const errorFor = async (values: Record<string, unknown>) => {
    try {
        await postpaidSettingsSchema.validate(values, { abortEarly: true });
        return null;
    } catch (error) {
        return (error as Error).message;
    }
};

describe('postpaidSettingsSchema', () => {
    it('accepts the spec example', async () => {
        expect(await errorFor(valid)).toBeNull();
    });

    it('accepts capped services and a new-account ramp', async () => {
        expect(
            await errorFor({
                ...valid,
                serviceLimits: [
                    {
                        service: 'gift-card',
                        perTransaction: '10000',
                        perDay: '',
                        shareOfLimit: '25',
                    },
                    {
                        service: 'JRI_prepaid',
                        perTransaction: '',
                        perDay: '5000.50',
                        shareOfLimit: '',
                    },
                ],
                newAccountDays: '30',
                newAccountShare: '50',
            })
        ).toBeNull();
    });

    it.each([
        [
            'a row with no service',
            [{ service: '', perTransaction: '10', perDay: '', shareOfLimit: '' }],
            /choose the service/i,
        ],
        [
            'a row with no cap',
            [{ service: 'gift-card', perTransaction: '', perDay: '', shareOfLimit: '' }],
            /at least one cap/i,
        ],
        [
            'a zero cap',
            [{ service: 'gift-card', perTransaction: '0', perDay: '', shareOfLimit: '' }],
            /above 0/i,
        ],
        [
            'a share above 100',
            [{ service: 'gift-card', perTransaction: '', perDay: '', shareOfLimit: '101' }],
            /1 to 100/i,
        ],
        [
            'the same service twice',
            [
                { service: 'gift-card', perTransaction: '10', perDay: '', shareOfLimit: '' },
                { service: 'gift-card', perTransaction: '', perDay: '20', shareOfLimit: '' },
            ],
            /one limit row/i,
        ],
    ])('rejects %s', async (_, serviceLimits, message) => {
        expect(await errorFor({ ...valid, serviceLimits })).toMatch(message);
    });

    it.each([
        [{ newAccountDays: '30', newAccountShare: '' }],
        [{ newAccountDays: '', newAccountShare: '50' }],
        [{ newAccountDays: '0', newAccountShare: '50' }],
        [{ newAccountDays: '366', newAccountShare: '50' }],
        [{ newAccountDays: '30', newAccountShare: '101' }],
    ])('rejects a half-set or out-of-range ramp %p', async ramp => {
        expect(await errorFor({ ...valid, ...ramp })).toMatch(/period \(1 to 365 days\)/);
    });

    it('accepts no retry days, no eligible services and a late fee', async () => {
        expect(
            await errorFor({ ...valid, retryDays: [], eligibleServices: [], lateFee: '250.50' })
        ).toBeNull();
    });

    it.each([
        ['empty days to pay', { paymentDays: '' }, /days to pay/i],
        ['days to pay below 15', { paymentDays: '14' }, /from 15 to 28/i],
        ['days to pay above 28', { paymentDays: '29' }, /days to pay/i],
        ['fractional days to pay', { paymentDays: '15.5' }, /days to pay/i],
        ['empty grace days', { graceDays: '' }, /grace days/i],
        ['negative grace days', { graceDays: '-1' }, /grace days/i],
        ['more than five retry days', { retryDays: ['1', '2', '3', '4', '5', '6'] }, /retry days/i],
        ['a service key with a space', { eligibleServices: ['bad key'] }, /eligible services/i],
        ['an empty approval limit', { approvalLimit: '' }, /approval limit/i],
        ['an approval limit with three decimals', { approvalLimit: '10.555' }, /approval limit/i],
        ['a negative late fee', { lateFee: '-5' }, /late fee/i],
    ])('rejects %s', async (_label, overrides, pattern) => {
        expect(await errorFor({ ...valid, ...overrides })).toMatch(pattern);
    });

    it('lets grace days equal the retry day plus one', async () => {
        expect(await errorFor({ ...valid, graceDays: '4', retryDays: ['1', '3'] })).toBeNull();
    });
});

describe('bank transfer account', () => {
    const account = {
        bankAccountName: 'Peko Platforms Private Limited',
        bankAccountNumber: '50200012345678',
        bankIfsc: 'hdfc0001234',
        bankName: 'HDFC Bank',
        bankBranch: '',
    };

    it('no longer ties the grace days to retry days', async () => {
        expect(await errorFor({ ...valid, graceDays: '3' })).toBeNull();
    });

    it('accepts no account at all and a complete one', async () => {
        expect(
            await errorFor({
                ...valid,
                ...account,
                ...{ bankAccountName: '', bankAccountNumber: '', bankIfsc: '', bankName: '' },
            })
        ).toBeNull();
        expect(await errorFor({ ...valid, ...account })).toBeNull();
    });

    it.each([
        ['a missing name', { ...account, bankAccountName: '' }],
        ['a short account number', { ...account, bankAccountNumber: '12345678' }],
        ['a bad IFSC', { ...account, bankIfsc: 'HDFC001234' }],
        ['a missing bank', { ...account, bankName: '' }],
    ])('rejects %s once any field is filled', async (_, bank) => {
        expect(await errorFor({ ...valid, ...bank })).toMatch(/account name, a 9 to 18 digit/);
    });
});
