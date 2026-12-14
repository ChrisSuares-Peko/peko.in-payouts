import { beforeEach, describe, expect, it, Mock, vi } from 'vitest';

import { ApiClient } from '@src/services/config';

import { getUdyamBusinessApi, getUdyamNicTreeApi, getUdyamStatesApi, updateUdyamBankAccountApi } from '../../apis/udyam';

vi.mock('@src/services/config', () => ({
    ApiClient: { get: vi.fn(), post: vi.fn(), put: vi.fn() },
}));

const BASE = 'corporate/1/purchase/govt-services/v2';

const emptyBank = {
    hasVendorBank: false,
    accountName: '',
    accountType: '',
    bankName: '',
    bankAccountNumber: '',
    ifscCode: '',
};

describe('UDYAM Registration APIs', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    describe('getUdyamBusinessApi', () => {
        it('reads people, the business Aadhaar and the bank record by application id', async () => {
            const people = [{ people_id: 'P-1', first_name: 'John' }];
            (ApiClient.get as Mock).mockResolvedValue({
                data: {
                    people_info: people,
                    business_info: {
                        aadhaar: ' 123412341234 ',
                        bank_account: '1',
                        account_name: ' Acme ',
                        accountType: 'CURRENT',
                        bank_name: 'HDFC',
                        account_number: '000111222',
                        ifsc: 'HDFC0001234',
                    },
                },
            });

            await expect(getUdyamBusinessApi(1, 'corporate', 500)).resolves.toEqual({
                people,
                businessAadhaar: '123412341234',
                bank: {
                    hasVendorBank: true,
                    accountName: 'Acme',
                    accountType: 'CURRENT',
                    bankName: 'HDFC',
                    bankAccountNumber: '000111222',
                    ifscCode: 'HDFC0001234',
                },
            });
            expect(ApiClient.get).toHaveBeenCalledWith(`${BASE}/vendor-business-detail`, { params: { application_id: 500 } });
        });

        it('prefers the first non-blank key among the aliases', async () => {
            (ApiClient.get as Mock).mockResolvedValue({
                data: { business_info: { bank_account_number: '  ', account_number: '999', ifsc_code: 'SBIN0000001' } },
            });

            const { bank } = await getUdyamBusinessApi(1, 'corporate', 500);

            expect(bank.bankAccountNumber).toBe('999');
            expect(bank.ifscCode).toBe('SBIN0000001');
        });

        it('falls back to promoter_info and reports no vendor bank when the count is 0', async () => {
            const people = [{ people_id: 'P-2' }];
            (ApiClient.get as Mock).mockResolvedValue({ data: { promoter_info: people, business_info: { bank_account: 0 } } });

            await expect(getUdyamBusinessApi(1, 'corporate', 500)).resolves.toEqual({
                people,
                businessAadhaar: '',
                bank: emptyBank,
            });
        });

        it('returns empty data on failure', async () => {
            (ApiClient.get as Mock).mockRejectedValue(new Error('fail'));

            await expect(getUdyamBusinessApi(1, 'corporate', 500)).resolves.toEqual({
                people: [],
                businessAadhaar: '',
                bank: emptyBank,
            });
        });
    });

    describe('getUdyamStatesApi', () => {
        it('returns the state list', async () => {
            const states = [{ state_code: '33', state_name: 'TAMIL NADU', districts: [] }];
            (ApiClient.get as Mock).mockResolvedValue({ data: { states } });

            await expect(getUdyamStatesApi(1, 'corporate')).resolves.toEqual(states);
            expect(ApiClient.get).toHaveBeenCalledWith(`${BASE}/udyam-states`);
        });

        it('returns an empty list when missing or on failure', async () => {
            (ApiClient.get as Mock).mockResolvedValueOnce({}).mockRejectedValueOnce(new Error('fail'));

            await expect(getUdyamStatesApi(1, 'corporate')).resolves.toEqual([]);
            await expect(getUdyamStatesApi(1, 'corporate')).resolves.toEqual([]);
        });
    });

    describe('getUdyamNicTreeApi', () => {
        it('returns the NIC tree', async () => {
            const tree = { '1-Manufacturing': {} };
            (ApiClient.get as Mock).mockResolvedValue({ data: { tree } });

            await expect(getUdyamNicTreeApi(1, 'corporate')).resolves.toEqual(tree);
            expect(ApiClient.get).toHaveBeenCalledWith(`${BASE}/udyam-nic`);
        });

        it('returns null when missing or on failure', async () => {
            (ApiClient.get as Mock).mockResolvedValueOnce({}).mockRejectedValueOnce(new Error('fail'));

            await expect(getUdyamNicTreeApi(1, 'corporate')).resolves.toBeNull();
            await expect(getUdyamNicTreeApi(1, 'corporate')).resolves.toBeNull();
        });
    });

    describe('updateUdyamBankAccountApi', () => {
        const body = {
            vendorCatalogId: 'govt_udyam',
            applicationRowId: 7,
            bank: { accountName: 'Acme', accountType: 'SAVINGS', bankName: 'HDFC', bankAccountNumber: '123456789', ifscCode: 'HDFC0001234' },
        };

        it('puts the bank record and reports success', async () => {
            (ApiClient.put as Mock).mockResolvedValue({});

            await expect(updateUdyamBankAccountApi(1, 'corporate', body)).resolves.toBe(true);
            expect(ApiClient.put).toHaveBeenCalledWith(`${BASE}/vendor-bank-account`, body);
        });

        it('reports failure', async () => {
            (ApiClient.put as Mock).mockRejectedValue(new Error('bad ifsc'));
            await expect(updateUdyamBankAccountApi(1, 'corporate', body)).resolves.toBe(false);
        });
    });
});
