import { beforeEach, describe, expect, it, Mock, vi } from 'vitest';

import { ApiClient } from '@src/services/config';

import { getEsiBusinessActivitiesApi, submitEsiFilingApi, uploadEsiDocumentApi } from '../../apis/esi';

vi.mock('@src/services/config', () => ({
    ApiClient: { get: vi.fn(), post: vi.fn() },
}));

const BASE = 'corporate/1/purchase/govt-services/v2';

describe('ESI Registration APIs', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    describe('getEsiBusinessActivitiesApi', () => {
        it('fetches activities at level 4 by default', async () => {
            const activities = [{ code: '0111', label: 'Growing of cereals' }];
            (ApiClient.get as Mock).mockResolvedValue({ data: { activities } });

            await expect(getEsiBusinessActivitiesApi(1, 'corporate')).resolves.toEqual(activities);
            expect(ApiClient.get).toHaveBeenCalledWith(`${BASE}/esi/business-activities`, { params: { level: 4 } });
        });

        it('passes a custom level through', async () => {
            (ApiClient.get as Mock).mockResolvedValue({ data: { activities: [] } });

            await getEsiBusinessActivitiesApi(1, 'corporate', 2);

            expect(ApiClient.get).toHaveBeenCalledWith(`${BASE}/esi/business-activities`, { params: { level: 2 } });
        });

        it('returns an empty list when the response has no activities', async () => {
            (ApiClient.get as Mock).mockResolvedValue({});
            await expect(getEsiBusinessActivitiesApi(1, 'corporate')).resolves.toEqual([]);
        });

        it('returns an empty list on failure', async () => {
            (ApiClient.get as Mock).mockRejectedValue(new Error('fail'));
            await expect(getEsiBusinessActivitiesApi(1, 'corporate')).resolves.toEqual([]);
        });
    });

    describe('uploadEsiDocumentApi', () => {
        it('posts to the shared objection-document route with the row id', async () => {
            (ApiClient.post as Mock).mockResolvedValue({ data: { fileUrl: 'https://cdn/deed.pdf' } });

            await expect(
                uploadEsiDocumentApi(1, 'corporate', 'govt_esi', 'BASE64', 'deed.pdf', 31, 'Trust Deed', 7)
            ).resolves.toEqual({ fileUrl: 'https://cdn/deed.pdf' });
            expect(ApiClient.post).toHaveBeenCalledWith(`${BASE}/objection-document`, {
                vendorCatalogId: 'govt_esi',
                fileBase64: 'BASE64',
                fileName: 'deed.pdf',
                documentNid: 31,
                docName: 'Trust Deed',
                applicationRowId: 7,
            });
        });

        it.each([null, undefined, 0])('omits the row id when it is %s', async (rowId) => {
            (ApiClient.post as Mock).mockResolvedValue({ data: { fileUrl: null } });

            await uploadEsiDocumentApi(1, 'corporate', 'govt_esi', 'BASE64', 'deed.pdf', 31, 'Trust Deed', rowId);

            expect((ApiClient.post as Mock).mock.calls[0][1]).not.toHaveProperty('applicationRowId');
        });

        it('returns null when the response has no data or the call fails', async () => {
            (ApiClient.post as Mock).mockResolvedValueOnce({}).mockRejectedValueOnce(new Error('fail'));

            await expect(uploadEsiDocumentApi(1, 'corporate', 'govt_esi', 'B', 'a.pdf', 1, 'A')).resolves.toBeNull();
            await expect(uploadEsiDocumentApi(1, 'corporate', 'govt_esi', 'B', 'a.pdf', 1, 'A')).resolves.toBeNull();
        });
    });

    describe('submitEsiFilingApi', () => {
        const formData = { totalEmployeeCount: '10', businessName: 'Acme' };

        it('posts the catalog id, form data and row id', async () => {
            (ApiClient.post as Mock).mockResolvedValue({ data: { applicationId: 99 } });

            await expect(submitEsiFilingApi(1, 'corporate', 'govt_esi', formData, 7)).resolves.toEqual({ applicationId: 99 });
            expect(ApiClient.post).toHaveBeenCalledWith(`${BASE}/esi-filing`, {
                vendorCatalogId: 'govt_esi',
                formData,
                applicationRowId: 7,
            });
        });

        it('omits the row id when it is missing', async () => {
            (ApiClient.post as Mock).mockResolvedValue({ data: { applicationId: 1 } });

            await submitEsiFilingApi(1, 'corporate', 'govt_esi', formData, null);

            expect(ApiClient.post).toHaveBeenCalledWith(`${BASE}/esi-filing`, { vendorCatalogId: 'govt_esi', formData });
        });

        it('returns null when the response has no data or the call fails', async () => {
            (ApiClient.post as Mock).mockResolvedValueOnce({}).mockRejectedValueOnce(new Error('fail'));

            await expect(submitEsiFilingApi(1, 'corporate', 'govt_esi', formData, 7)).resolves.toBeNull();
            await expect(submitEsiFilingApi(1, 'corporate', 'govt_esi', formData, 7)).resolves.toBeNull();
        });
    });
});
