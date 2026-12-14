import { beforeEach, describe, expect, it, Mock, vi } from 'vitest';

import { ApiClient } from '@src/services/config';

import { submitPtFilingApi, uploadPtDocumentApi } from '../../apis/pt';

vi.mock('@src/services/config', () => ({
    ApiClient: { get: vi.fn(), post: vi.fn() },
}));

const BASE = 'corporate/1/purchase/govt-services/v2';

describe('Professional Tax Registration APIs', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    describe('uploadPtDocumentApi', () => {
        it('posts to the shared objection-document route with the row id', async () => {
            (ApiClient.post as Mock).mockResolvedValue({ data: { fileUrl: 'https://cdn/receipt.pdf' } });

            await expect(
                uploadPtDocumentApi(1, 'corporate', 'govt_pt', 'BASE64', 'receipt.pdf', 41, 'Property Tax Receipt', 7)
            ).resolves.toEqual({ fileUrl: 'https://cdn/receipt.pdf' });
            expect(ApiClient.post).toHaveBeenCalledWith(`${BASE}/objection-document`, {
                vendorCatalogId: 'govt_pt',
                fileBase64: 'BASE64',
                fileName: 'receipt.pdf',
                documentNid: 41,
                docName: 'Property Tax Receipt',
                applicationRowId: 7,
            });
        });

        it.each([null, undefined, 0])('omits the row id when it is %s', async (rowId) => {
            (ApiClient.post as Mock).mockResolvedValue({ data: { fileUrl: null } });

            await uploadPtDocumentApi(1, 'corporate', 'govt_pt', 'BASE64', 'a.pdf', 41, 'A', rowId);

            expect((ApiClient.post as Mock).mock.calls[0][1]).not.toHaveProperty('applicationRowId');
        });

        it('returns null when the response has no data or the call fails', async () => {
            (ApiClient.post as Mock).mockResolvedValueOnce({}).mockRejectedValueOnce(new Error('fail'));

            await expect(uploadPtDocumentApi(1, 'corporate', 'govt_pt', 'B', 'a.pdf', 1, 'A')).resolves.toBeNull();
            await expect(uploadPtDocumentApi(1, 'corporate', 'govt_pt', 'B', 'a.pdf', 1, 'A')).resolves.toBeNull();
        });
    });

    describe('submitPtFilingApi', () => {
        const formData = { certificateType: 'ptec', businessName: 'Acme' };

        it('posts the catalog id, form data and row id', async () => {
            (ApiClient.post as Mock).mockResolvedValue({ data: { applicationId: 99 } });

            await expect(submitPtFilingApi(1, 'corporate', 'govt_pt', formData, 7)).resolves.toEqual({ applicationId: 99 });
            expect(ApiClient.post).toHaveBeenCalledWith(`${BASE}/pt-filing`, {
                vendorCatalogId: 'govt_pt',
                formData,
                applicationRowId: 7,
            });
        });

        it('omits the row id when it is missing', async () => {
            (ApiClient.post as Mock).mockResolvedValue({ data: { applicationId: 1 } });

            await submitPtFilingApi(1, 'corporate', 'govt_pt', formData, null);

            expect(ApiClient.post).toHaveBeenCalledWith(`${BASE}/pt-filing`, { vendorCatalogId: 'govt_pt', formData });
        });

        it('returns null when the response has no data or the call fails', async () => {
            (ApiClient.post as Mock).mockResolvedValueOnce({}).mockRejectedValueOnce(new Error('fail'));

            await expect(submitPtFilingApi(1, 'corporate', 'govt_pt', formData, 7)).resolves.toBeNull();
            await expect(submitPtFilingApi(1, 'corporate', 'govt_pt', formData, 7)).resolves.toBeNull();
        });
    });
});
