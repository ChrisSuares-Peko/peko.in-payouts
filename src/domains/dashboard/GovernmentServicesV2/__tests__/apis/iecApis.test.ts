import { beforeEach, describe, expect, it, Mock, vi } from 'vitest';

import { ApiClient } from '@src/services/config';

import { getPeopleKycDocumentsApi, uploadVendorServiceDocumentApi } from '../../apis';
import { SubmitIecFilingPayload, getIecDropdownsApi, getIecFilingStatusApi, submitIecFilingApi } from '../../apis/iec';

vi.mock('@src/services/config', () => ({
    ApiClient: { get: vi.fn(), post: vi.fn() },
}));

const BASE = 'corporate/1/purchase/govt-services/v2';

const payload: SubmitIecFilingPayload = {
    businessApplicationId: '555',
    entityType: 'Private Limited Company',
    salutation: 'Mr.',
    authorizedPersonId: 'P-1',
    authorizedPerson: 'John Doe',
    preferredSectors: ['Import', 'Export'],
    importDetails: ['Rice', 'Consulting'],
    exportDetails: ['Tea'],
    importGoods: ['Rice'],
    importServices: ['Consulting'],
    exportGoods: ['Tea'],
    exportServices: [],
};

describe('Import Export Code APIs', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    describe('submitIecFilingApi', () => {
        it('posts the row id and form data and merges the message into the result', async () => {
            (ApiClient.post as Mock).mockResolvedValue({ data: { applicationId: 99 }, message: 'Filed' });

            await expect(submitIecFilingApi(1, 'corporate', 7, payload)).resolves.toEqual({
                applicationId: 99,
                message: 'Filed',
            });
            expect(ApiClient.post).toHaveBeenCalledWith(`${BASE}/iec/filing`, { applicationRowId: 7, formData: payload });
        });

        it('returns null when the response has no data', async () => {
            (ApiClient.post as Mock).mockResolvedValue({ data: null, message: 'ok' });
            await expect(submitIecFilingApi(1, 'corporate', 7, payload)).resolves.toBeNull();
        });

        it('returns the server error message on failure', async () => {
            (ApiClient.post as Mock).mockRejectedValue({ response: { data: { message: 'Vendor rejected' } } });
            await expect(submitIecFilingApi(1, 'corporate', 7, payload)).resolves.toEqual({ message: 'Vendor rejected' });
        });

        it('returns null on failure without a server message', async () => {
            (ApiClient.post as Mock).mockRejectedValue(new Error('network'));
            await expect(submitIecFilingApi(1, 'corporate', 7, payload)).resolves.toBeNull();
        });
    });

    describe('getIecFilingStatusApi', () => {
        it('returns the status records for the row', async () => {
            const status = [{ label: 'Filed', completedOn: '2026-01-01' }];
            (ApiClient.get as Mock).mockResolvedValue({ data: { status } });

            await expect(getIecFilingStatusApi(1, 'corporate', 7)).resolves.toEqual(status);
            expect(ApiClient.get).toHaveBeenCalledWith(`${BASE}/iec/filing-status`, { params: { applicationRowId: 7 } });
        });

        it('returns an empty list when the response has no status', async () => {
            (ApiClient.get as Mock).mockResolvedValue({ data: null });
            await expect(getIecFilingStatusApi(1, 'corporate', 7)).resolves.toEqual([]);
        });

        it('returns an empty list on failure', async () => {
            (ApiClient.get as Mock).mockRejectedValue(new Error('fail'));
            await expect(getIecFilingStatusApi(1, 'corporate', 7)).resolves.toEqual([]);
        });
    });

    describe('getIecDropdownsApi', () => {
        it('returns the goods and services lists', async () => {
            const data = { goods: ['Rice'], services: ['Consulting'] };
            (ApiClient.get as Mock).mockResolvedValue({ data });

            await expect(getIecDropdownsApi(1, 'corporate')).resolves.toEqual(data);
            expect(ApiClient.get).toHaveBeenCalledWith(`${BASE}/iec/dropdowns`);
        });

        it('returns null when the response has no data', async () => {
            (ApiClient.get as Mock).mockResolvedValue({});
            await expect(getIecDropdownsApi(1, 'corporate')).resolves.toBeNull();
        });

        it('returns null on failure', async () => {
            (ApiClient.get as Mock).mockRejectedValue(new Error('fail'));
            await expect(getIecDropdownsApi(1, 'corporate')).resolves.toBeNull();
        });
    });

    describe('getPeopleKycDocumentsApi', () => {
        it('fetches the KYC documents for the person', async () => {
            const documents = [{ doc_name: 'PAN Card', doc_type: 'pdf', mandatory: 1, document_Nid: 11 }];
            (ApiClient.get as Mock).mockResolvedValue({ data: { total: 1, documents } });

            await expect(getPeopleKycDocumentsApi(1, 'corporate', 'P-1')).resolves.toEqual(documents);
            expect(ApiClient.get).toHaveBeenCalledWith(`${BASE}/people-kyc-documents`, { params: { people_id: 'P-1' } });
        });

        it('returns an empty list when there are no documents', async () => {
            (ApiClient.get as Mock).mockResolvedValue({ data: null });
            await expect(getPeopleKycDocumentsApi(1, 'corporate', 'P-1')).resolves.toEqual([]);
        });

        it('returns an empty list on failure', async () => {
            (ApiClient.get as Mock).mockRejectedValue(new Error('fail'));
            await expect(getPeopleKycDocumentsApi(1, 'corporate', 'P-1')).resolves.toEqual([]);
        });
    });

    describe('uploadVendorServiceDocumentApi', () => {
        it('posts a business-level document without a document source', async () => {
            (ApiClient.post as Mock).mockResolvedValue({ data: { fileUrl: 'https://cdn/gst.pdf' } });

            await expect(
                uploadVendorServiceDocumentApi(1, 'corporate', 'govt_iec', 7, 21, 'GST Certificate', 'BASE64', 'gst.pdf')
            ).resolves.toEqual({ fileUrl: 'https://cdn/gst.pdf' });
            expect(ApiClient.post).toHaveBeenCalledWith(`${BASE}/objection-document`, {
                vendorCatalogId: 'govt_iec',
                applicationRowId: 7,
                documentNid: 21,
                docName: 'GST Certificate',
                fileBase64: 'BASE64',
                fileName: 'gst.pdf',
                documentSource: undefined,
            });
        });

        it('passes the kyc document source through', async () => {
            (ApiClient.post as Mock).mockResolvedValue({ data: { fileUrl: null } });

            await uploadVendorServiceDocumentApi(1, 'corporate', 'govt_iec', 7, 11, 'PAN Card', 'B64', 'pan.pdf', 'kyc');

            expect(ApiClient.post).toHaveBeenCalledWith(
                `${BASE}/objection-document`,
                expect.objectContaining({ documentSource: 'kyc', documentNid: 11 })
            );
        });

        it('returns null when the response has no data', async () => {
            (ApiClient.post as Mock).mockResolvedValue({});
            await expect(
                uploadVendorServiceDocumentApi(1, 'corporate', 'govt_iec', 7, 21, 'GST', 'B64', 'gst.pdf')
            ).resolves.toBeNull();
        });

        it('returns null on failure', async () => {
            (ApiClient.post as Mock).mockRejectedValue(new Error('fail'));
            await expect(
                uploadVendorServiceDocumentApi(1, 'corporate', 'govt_iec', 7, 21, 'GST', 'B64', 'gst.pdf')
            ).resolves.toBeNull();
        });
    });
});
