import { beforeEach, describe, expect, it, Mock, vi } from 'vitest';

import { ApiClient } from '@src/services/config';

import {
    getFssaiDistrictsApi,
    getFssaiKindOfBusinessApi,
    getFssaiStatesApi,
    getFssaiSubdivisionsApi,
    getFssaiVillagesApi,
    searchFssaiFoodProductsApi,
    submitFssaiFilingApi,
    uploadFssaiDocumentApi,
} from '../../apis/fssai';

vi.mock('@src/services/config', () => ({
    ApiClient: { get: vi.fn(), post: vi.fn() },
}));

const BASE = 'corporate/1/purchase/govt-services/v2';

describe('FSSAI Registration APIs', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    describe('list lookups', () => {
        const rows = [{ id: '1', name: 'One' }];

        it.each([
            ['getFssaiKindOfBusinessApi', () => getFssaiKindOfBusinessApi(1, 'corporate', '12'), 'fssai/kind-of-business', { params: { vendorCatalogId: '12' } }, 'kindOfBusiness'],
            ['searchFssaiFoodProductsApi', () => searchFssaiFoodProductsApi(1, 'corporate', 'milk', '12'), 'fssai/food-products', { params: { search: 'milk', vendorCatalogId: '12' } }, 'products'],
            ['getFssaiStatesApi', () => getFssaiStatesApi(1, 'corporate'), 'fssai/states', undefined, 'states'],
            ['getFssaiDistrictsApi', () => getFssaiDistrictsApi(1, 'corporate', 'S1'), 'fssai/districts', { params: { state_id: 'S1' } }, 'districts'],
            ['getFssaiSubdivisionsApi', () => getFssaiSubdivisionsApi(1, 'corporate', 'D1'), 'fssai/subdivisions', { params: { district_id: 'D1' } }, 'subdivisions'],
            ['getFssaiVillagesApi', () => getFssaiVillagesApi(1, 'corporate', 'SD1'), 'fssai/villages', { params: { subdivision_id: 'SD1' } }, 'villages'],
        ] as const)('%s fetches and unwraps its list', async (_, call, path, config, key) => {
            (ApiClient.get as Mock).mockResolvedValue({ data: { [key]: rows } });

            await expect(call()).resolves.toEqual(rows);

            const args = (ApiClient.get as Mock).mock.calls[0];
            expect(args[0]).toBe(`${BASE}/${path}`);
            expect(args[1]).toEqual(config);
        });

        it.each([
            ['getFssaiKindOfBusinessApi', () => getFssaiKindOfBusinessApi(1, 'corporate', '12')],
            ['searchFssaiFoodProductsApi', () => searchFssaiFoodProductsApi(1, 'corporate', 'milk', '12')],
            ['getFssaiStatesApi', () => getFssaiStatesApi(1, 'corporate')],
            ['getFssaiDistrictsApi', () => getFssaiDistrictsApi(1, 'corporate', 'S1')],
            ['getFssaiSubdivisionsApi', () => getFssaiSubdivisionsApi(1, 'corporate', 'D1')],
            ['getFssaiVillagesApi', () => getFssaiVillagesApi(1, 'corporate', 'SD1')],
        ])('%s returns an empty list when data is missing or the call fails', async (_, call) => {
            (ApiClient.get as Mock).mockResolvedValueOnce({}).mockRejectedValueOnce(new Error('fail'));

            await expect(call()).resolves.toEqual([]);
            await expect(call()).resolves.toEqual([]);
        });
    });

    describe('uploadFssaiDocumentApi', () => {
        it('posts to the shared objection-document route with the row id', async () => {
            (ApiClient.post as Mock).mockResolvedValue({ data: { fileUrl: 'https://cdn/bill.pdf' } });

            await expect(
                uploadFssaiDocumentApi(1, 'corporate', 'govt_fssai', 'BASE64', 'bill.pdf', 21, 'Utility Bill', 7)
            ).resolves.toEqual({ fileUrl: 'https://cdn/bill.pdf' });
            expect(ApiClient.post).toHaveBeenCalledWith(`${BASE}/objection-document`, {
                vendorCatalogId: 'govt_fssai',
                fileBase64: 'BASE64',
                fileName: 'bill.pdf',
                documentNid: 21,
                docName: 'Utility Bill',
                applicationRowId: 7,
            });
        });

        it.each([null, undefined, 0])('omits the row id when it is %s', async (rowId) => {
            (ApiClient.post as Mock).mockResolvedValue({ data: { fileUrl: null } });

            await uploadFssaiDocumentApi(1, 'corporate', 'govt_fssai', 'B', 'a.pdf', 21, 'A', rowId);

            expect((ApiClient.post as Mock).mock.calls[0][1]).not.toHaveProperty('applicationRowId');
        });

        it('returns null when the response has no data or the call fails', async () => {
            (ApiClient.post as Mock).mockResolvedValueOnce({}).mockRejectedValueOnce(new Error('fail'));

            await expect(uploadFssaiDocumentApi(1, 'corporate', 'govt_fssai', 'B', 'a.pdf', 1, 'A')).resolves.toBeNull();
            await expect(uploadFssaiDocumentApi(1, 'corporate', 'govt_fssai', 'B', 'a.pdf', 1, 'A')).resolves.toBeNull();
        });
    });

    describe('submitFssaiFilingApi', () => {
        const formData = { filingMethod: 'Online' };

        it('posts the catalog id, form data and row id', async () => {
            (ApiClient.post as Mock).mockResolvedValue({ data: { applicationId: 99 } });

            await expect(submitFssaiFilingApi(1, 'corporate', 'govt_fssai', formData, 7)).resolves.toEqual({ applicationId: 99 });
            expect(ApiClient.post).toHaveBeenCalledWith(`${BASE}/fssai-filing`, {
                vendorCatalogId: 'govt_fssai',
                formData,
                applicationRowId: 7,
            });
        });

        it('omits the row id when it is missing', async () => {
            (ApiClient.post as Mock).mockResolvedValue({ data: { applicationId: 1 } });

            await submitFssaiFilingApi(1, 'corporate', 'govt_fssai', formData, null);

            expect(ApiClient.post).toHaveBeenCalledWith(`${BASE}/fssai-filing`, { vendorCatalogId: 'govt_fssai', formData });
        });

        it('returns null when the response has no data or the call fails', async () => {
            (ApiClient.post as Mock).mockResolvedValueOnce({}).mockRejectedValueOnce(new Error('fail'));

            await expect(submitFssaiFilingApi(1, 'corporate', 'govt_fssai', formData, 7)).resolves.toBeNull();
            await expect(submitFssaiFilingApi(1, 'corporate', 'govt_fssai', formData, 7)).resolves.toBeNull();
        });
    });
});
