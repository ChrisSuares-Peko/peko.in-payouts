import { beforeEach, describe, expect, it, Mock, vi } from 'vitest';

import { ApiClient } from '@src/services/config';

import {
    checkGstStatusApi,
    gstJurisdictionLookupApi,
    searchHsnCodeApi,
    submitGstFilingApi,
    uploadGstDocumentApi,
} from '../../apis';

vi.mock('@src/services/config', () => ({
    ApiClient: { get: vi.fn(), post: vi.fn() },
}));

const BASE = 'corporate/1/purchase/govt-services/v2';

describe('GST registration APIs', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    describe('checkGstStatusApi', () => {
        it('posts the GSTIN and reports it as verified', async () => {
            (ApiClient.post as Mock).mockResolvedValue({ data: {} });

            await expect(checkGstStatusApi(1, 'corporate', '29ABCDE1234F1Z5')).resolves.toEqual({ verified: true });
            expect(ApiClient.post).toHaveBeenCalledWith(`${BASE}/gst-status-check`, { gstin: '29ABCDE1234F1Z5' });
        });

        it('returns the backend error message on failure', async () => {
            (ApiClient.post as Mock).mockRejectedValue({ response: { data: { message: 'GSTIN is not Active' } } });

            await expect(checkGstStatusApi(1, 'corporate', 'X')).resolves.toEqual({ error: 'GSTIN is not Active' });
        });

        it('falls back to a generic error message', async () => {
            (ApiClient.post as Mock).mockRejectedValue(new Error('network'));

            await expect(checkGstStatusApi(1, 'corporate', 'X')).resolves.toEqual({
                error: 'Unable to verify this GSTIN. Please try again.',
            });
        });
    });

    describe('searchHsnCodeApi', () => {
        it('gets HSN results for the search term', async () => {
            const hsn = [{ code: '1001', description: 'Wheat', display: 'HSN - 1001 - Wheat' }];
            (ApiClient.get as Mock).mockResolvedValue({ data: { hsn } });

            await expect(searchHsnCodeApi(1, 'corporate', 'wheat')).resolves.toEqual(hsn);
            expect(ApiClient.get).toHaveBeenCalledWith(`${BASE}/hsn-search`, { params: { search_term: 'wheat' } });
        });

        it('returns an empty array when data is missing or the call fails', async () => {
            (ApiClient.get as Mock).mockResolvedValueOnce({});
            await expect(searchHsnCodeApi(1, 'corporate', 'x')).resolves.toEqual([]);

            (ApiClient.get as Mock).mockRejectedValueOnce(new Error('fail'));
            await expect(searchHsnCodeApi(1, 'corporate', 'x')).resolves.toEqual([]);
        });
    });

    describe('gstJurisdictionLookupApi', () => {
        it('posts the pincode and returns the jurisdiction', async () => {
            const data = {
                state: 'Karnataka',
                district: 'Bengaluru Urban',
                city: 'Bengaluru',
                place: 'MG Road',
                commissionerate: [{ label: 'Bengaluru East', value: 'CM1' }],
                circle: [],
                division: [],
                range: [],
            };
            (ApiClient.post as Mock).mockResolvedValue({ data });

            await expect(gstJurisdictionLookupApi(1, 'corporate', '560001')).resolves.toEqual(data);
            expect(ApiClient.post).toHaveBeenCalledWith(`${BASE}/gst-jurisdiction`, { pincode: '560001' });
        });

        it('returns null when data is missing or the call fails', async () => {
            (ApiClient.post as Mock).mockResolvedValueOnce({});
            await expect(gstJurisdictionLookupApi(1, 'corporate', '560001')).resolves.toBeNull();

            (ApiClient.post as Mock).mockRejectedValueOnce(new Error('fail'));
            await expect(gstJurisdictionLookupApi(1, 'corporate', '560001')).resolves.toBeNull();
        });
    });

    describe('uploadGstDocumentApi', () => {
        it('posts the document with the application row id', async () => {
            (ApiClient.post as Mock).mockResolvedValue({ data: { docUrl: 'https://x/doc.pdf' } });

            await expect(
                uploadGstDocumentApi(1, 'corporate', 'govt_gst', 'QUJD', 'bill.pdf', 'Electricity Bill', 7)
            ).resolves.toEqual({ docUrl: 'https://x/doc.pdf' });
            expect(ApiClient.post).toHaveBeenCalledWith(`${BASE}/gst-document`, {
                vendorCatalogId: 'govt_gst',
                fileBase64: 'QUJD',
                fileName: 'bill.pdf',
                docType: 'Electricity Bill',
                applicationRowId: 7,
            });
        });

        it('omits the application row id when it is not set', async () => {
            (ApiClient.post as Mock).mockResolvedValue({ data: { docUrl: null } });

            await uploadGstDocumentApi(1, 'corporate', 'govt_gst', 'QUJD', 'bill.pdf', 'Electricity Bill', null);

            expect((ApiClient.post as Mock).mock.calls[0][1]).not.toHaveProperty('applicationRowId');
        });

        it('returns null when data is missing or the call fails', async () => {
            (ApiClient.post as Mock).mockResolvedValueOnce({});
            await expect(uploadGstDocumentApi(1, 'corporate', 'k', 'b', 'f', 't')).resolves.toBeNull();

            (ApiClient.post as Mock).mockRejectedValueOnce(new Error('fail'));
            await expect(uploadGstDocumentApi(1, 'corporate', 'k', 'b', 'f', 't')).resolves.toBeNull();
        });
    });

    describe('submitGstFilingApi', () => {
        it('posts the form data with the application row id', async () => {
            (ApiClient.post as Mock).mockResolvedValue({ data: { applicationId: 99 } });

            await expect(
                submitGstFilingApi(1, 'corporate', 'govt_gst', { businessName: 'Peko' }, 7)
            ).resolves.toEqual({ applicationId: 99 });
            expect(ApiClient.post).toHaveBeenCalledWith(`${BASE}/gst-filing`, {
                vendorCatalogId: 'govt_gst',
                formData: { businessName: 'Peko' },
                applicationRowId: 7,
            });
        });

        it('omits the application row id when it is not set', async () => {
            (ApiClient.post as Mock).mockResolvedValue({ data: { applicationId: 99 } });

            await submitGstFilingApi(1, 'corporate', 'govt_gst', {});

            expect(ApiClient.post).toHaveBeenCalledWith(`${BASE}/gst-filing`, { vendorCatalogId: 'govt_gst', formData: {} });
        });

        it('returns null when data is missing or the call fails', async () => {
            (ApiClient.post as Mock).mockResolvedValueOnce({});
            await expect(submitGstFilingApi(1, 'corporate', 'k', {})).resolves.toBeNull();

            (ApiClient.post as Mock).mockRejectedValueOnce(new Error('fail'));
            await expect(submitGstFilingApi(1, 'corporate', 'k', {})).resolves.toBeNull();
        });
    });
});
