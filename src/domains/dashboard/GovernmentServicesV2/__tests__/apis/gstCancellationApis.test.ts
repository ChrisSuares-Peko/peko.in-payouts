import { beforeEach, describe, expect, it, Mock, vi } from 'vitest';

import { ApiClient } from '@src/services/config';

import {
    addVendorDirectorApi,
    checkGstStatusApi,
    getVendorBusinessDetailApi,
    submitGstCancellationFilingApi,
    verifyVendorPanApi,
} from '../../apis';

vi.mock('@src/services/config', () => ({
    ApiClient: { get: vi.fn(), post: vi.fn() },
}));

const BASE = 'corporate/1/purchase/govt-services/v2';

describe('GST Cancellation & vendor-director APIs', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    describe('submitGstCancellationFilingApi', () => {
        const formData = { gstin: '29ABCDE1234F1Z5', businessName: 'Peko' };

        it('posts the filing with the application row id and returns data', async () => {
            (ApiClient.post as Mock).mockResolvedValue({ data: { applicationId: 99 } });

            await expect(submitGstCancellationFilingApi(1, 'corporate', 'CAT-1', formData, 7)).resolves.toEqual({
                applicationId: 99,
            });
            expect(ApiClient.post).toHaveBeenCalledWith(`${BASE}/gst-cancellation-filing`, {
                vendorCatalogId: 'CAT-1',
                formData,
                applicationRowId: 7,
            });
        });

        it.each([null, undefined])('omits applicationRowId when it is %s', async (rowId) => {
            (ApiClient.post as Mock).mockResolvedValue({ data: { applicationId: 99 } });

            await submitGstCancellationFilingApi(1, 'corporate', 'CAT-1', formData, rowId);

            expect(ApiClient.post).toHaveBeenCalledWith(`${BASE}/gst-cancellation-filing`, {
                vendorCatalogId: 'CAT-1',
                formData,
            });
        });

        it('returns null when there is no data', async () => {
            (ApiClient.post as Mock).mockResolvedValue({});
            await expect(submitGstCancellationFilingApi(1, 'corporate', 'CAT-1', formData)).resolves.toBeNull();
        });

        it('returns null on failure', async () => {
            (ApiClient.post as Mock).mockRejectedValue(new Error('fail'));
            await expect(submitGstCancellationFilingApi(1, 'corporate', 'CAT-1', formData)).resolves.toBeNull();
        });
    });

    describe('addVendorDirectorApi', () => {
        const director = { first_name: 'John', last_name: 'Doe', gid: 'G1', application_id: 555 };

        it('posts the director and returns the people id and message', async () => {
            (ApiClient.post as Mock).mockResolvedValue({ data: { peopleId: 'P1' }, message: 'Saved' });

            await expect(addVendorDirectorApi(1, 'corporate', director)).resolves.toEqual({ peopleId: 'P1', message: 'Saved' });
            expect(ApiClient.post).toHaveBeenCalledWith(`${BASE}/vendor-director`, director);
        });

        it('defaults peopleId to null and uses a default message', async () => {
            (ApiClient.post as Mock).mockResolvedValue({});

            await expect(addVendorDirectorApi(1, 'corporate', director)).resolves.toEqual({
                peopleId: null,
                message: 'Director added successfully',
            });
        });

        it('returns null on failure', async () => {
            (ApiClient.post as Mock).mockRejectedValue(new Error('fail'));
            await expect(addVendorDirectorApi(1, 'corporate', director)).resolves.toBeNull();
        });
    });

    describe('getVendorBusinessDetailApi', () => {
        const business = { application_id: 555, business_name: 'Peko' };

        it('requests by application id and maps the vendor keys', async () => {
            (ApiClient.get as Mock).mockResolvedValue({
                data: {
                    business_info: business,
                    promoters_info: [{ people_id: 'P1' }],
                    shareholders_info: [{ share: 1 }],
                },
            });

            await expect(getVendorBusinessDetailApi(1, 'corporate', 555)).resolves.toEqual({
                business,
                directors: [{ people_id: 'P1' }],
                shareholding: [{ share: 1 }],
            });
            expect(ApiClient.get).toHaveBeenCalledWith(`${BASE}/vendor-business-detail`, { params: { application_id: 555 } });
        });

        it('falls back to people_info and ownership_info', async () => {
            (ApiClient.get as Mock).mockResolvedValue({
                data: { business, people_info: [{ people_id: 'P2' }], ownership_info: [{ own: 1 }] },
            });

            await expect(getVendorBusinessDetailApi(1, 'corporate', 555)).resolves.toEqual({
                business,
                directors: [{ people_id: 'P2' }],
                shareholding: [{ own: 1 }],
            });
        });

        it('falls back to the legacy directors/shareholding keys', async () => {
            (ApiClient.get as Mock).mockResolvedValue({
                data: { directors: [{ id: 'D1' }], shareholding: [{ s: 1 }] },
            });

            await expect(getVendorBusinessDetailApi(1, 'corporate', 555)).resolves.toEqual({
                business: null,
                directors: [{ id: 'D1' }],
                shareholding: [{ s: 1 }],
            });
        });

        it('defaults to empty lists', async () => {
            (ApiClient.get as Mock).mockResolvedValue({ data: {} });

            await expect(getVendorBusinessDetailApi(1, 'corporate', 555)).resolves.toEqual({
                business: null,
                directors: [],
                shareholding: [],
            });
        });

        it('returns null when there is no data or the call fails', async () => {
            (ApiClient.get as Mock).mockResolvedValue({ data: null });
            await expect(getVendorBusinessDetailApi(1, 'corporate', 555)).resolves.toBeNull();

            (ApiClient.get as Mock).mockRejectedValue(new Error('fail'));
            await expect(getVendorBusinessDetailApi(1, 'corporate', 555)).resolves.toBeNull();
        });
    });

    describe('checkGstStatusApi', () => {
        it('posts the gstin and reports verified on success', async () => {
            (ApiClient.post as Mock).mockResolvedValue({});

            await expect(checkGstStatusApi(1, 'corporate', '29ABCDE1234F1Z5')).resolves.toEqual({ verified: true });
            expect(ApiClient.post).toHaveBeenCalledWith(`${BASE}/gst-status-check`, { gstin: '29ABCDE1234F1Z5' });
        });

        it('surfaces the backend error message', async () => {
            (ApiClient.post as Mock).mockRejectedValue({ response: { data: { message: 'GSTIN is cancelled' } } });

            await expect(checkGstStatusApi(1, 'corporate', '29ABCDE1234F1Z5')).resolves.toEqual({ error: 'GSTIN is cancelled' });
        });

        it('falls back to a generic error message', async () => {
            (ApiClient.post as Mock).mockRejectedValue(new Error('network'));

            await expect(checkGstStatusApi(1, 'corporate', '29ABCDE1234F1Z5')).resolves.toEqual({
                error: 'Unable to verify this GSTIN. Please try again.',
            });
        });
    });

    describe('verifyVendorPanApi', () => {
        it('posts the pan and returns data', async () => {
            (ApiClient.post as Mock).mockResolvedValue({ data: { full_name: 'John Doe' } });

            await expect(verifyVendorPanApi(1, 'corporate', 'ABCDE1234F')).resolves.toEqual({ full_name: 'John Doe' });
            expect(ApiClient.post).toHaveBeenCalledWith(`${BASE}/verify-pan`, { pan: 'ABCDE1234F' });
        });

        it('returns null when there is no data or the call fails', async () => {
            (ApiClient.post as Mock).mockResolvedValue({});
            await expect(verifyVendorPanApi(1, 'corporate', 'ABCDE1234F')).resolves.toBeNull();

            (ApiClient.post as Mock).mockRejectedValue(new Error('fail'));
            await expect(verifyVendorPanApi(1, 'corporate', 'ABCDE1234F')).resolves.toBeNull();
        });
    });
});
