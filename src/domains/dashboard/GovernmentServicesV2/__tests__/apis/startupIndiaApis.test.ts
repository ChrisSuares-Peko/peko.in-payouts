import { beforeEach, describe, expect, it, Mock, vi } from 'vitest';

import { ApiClient } from '@src/services/config';

import {
    generateStartupIndiaProfileApi,
    getStartupIndiaPeopleKycApi,
    submitStartupIndiaFilingApi,
    uploadStartupIndiaPeopleDocumentApi,
} from '../../apis/startupIndia';
import { EMPTY_STARTUP_INDIA_VALUES } from '../../utils/startupIndiaForm';

vi.mock('@src/services/config', () => ({
    ApiClient: { get: vi.fn(), post: vi.fn() },
}));

const BASE = 'corporate/1/purchase/govt-services/v2/startup-india';

describe('Startup India APIs', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    describe('submitStartupIndiaFilingApi', () => {
        it('posts the row id and form data and merges the response message', async () => {
            (ApiClient.post as Mock).mockResolvedValue({ data: { applicationId: 99 }, message: 'Filed' });

            await expect(submitStartupIndiaFilingApi(1, 'corporate', 7, EMPTY_STARTUP_INDIA_VALUES)).resolves.toEqual({
                applicationId: 99,
                message: 'Filed',
            });
            expect(ApiClient.post).toHaveBeenCalledWith(`${BASE}/filing`, {
                applicationRowId: 7,
                formData: EMPTY_STARTUP_INDIA_VALUES,
            });
        });

        it('returns null when the response has no data or the call fails', async () => {
            (ApiClient.post as Mock).mockResolvedValueOnce({ message: 'x' }).mockRejectedValueOnce(new Error('fail'));

            await expect(submitStartupIndiaFilingApi(1, 'corporate', 7, EMPTY_STARTUP_INDIA_VALUES)).resolves.toBeNull();
            await expect(submitStartupIndiaFilingApi(1, 'corporate', 7, EMPTY_STARTUP_INDIA_VALUES)).resolves.toBeNull();
        });
    });

    describe('getStartupIndiaPeopleKycApi', () => {
        it('fetches the checklist for one person', async () => {
            const documents = [{ documentType: 'PAN', mandatory: 1, documentNid: 1, fileName: null, docLink: null }];
            (ApiClient.get as Mock).mockResolvedValue({ data: { documents } });

            await expect(getStartupIndiaPeopleKycApi(1, 'corporate', 7, 'P-1')).resolves.toEqual(documents);
            expect(ApiClient.get).toHaveBeenCalledWith(`${BASE}/people-kyc`, { params: { applicationRowId: 7, peopleId: 'P-1' } });
        });

        it('returns an empty list for a response without documents', async () => {
            (ApiClient.get as Mock).mockResolvedValue({});
            await expect(getStartupIndiaPeopleKycApi(1, 'corporate', 7, 'P-1')).resolves.toEqual([]);
        });

        it('returns null on failure, unlike an empty checklist', async () => {
            (ApiClient.get as Mock).mockRejectedValue(new Error('fail'));
            await expect(getStartupIndiaPeopleKycApi(1, 'corporate', 7, 'P-1')).resolves.toBeNull();
        });
    });

    describe('uploadStartupIndiaPeopleDocumentApi', () => {
        const body = { applicationRowId: 7, peopleId: 'P-1', documentNid: 3, fileBase64: 'B64', fileName: 'pan.pdf' };

        it('posts the body and reports success', async () => {
            (ApiClient.post as Mock).mockResolvedValue({});

            await expect(uploadStartupIndiaPeopleDocumentApi(1, 'corporate', body)).resolves.toBe(true);
            expect(ApiClient.post).toHaveBeenCalledWith(`${BASE}/people-document`, body);
        });

        it('reports failure', async () => {
            (ApiClient.post as Mock).mockRejectedValue(new Error('fail'));
            await expect(uploadStartupIndiaPeopleDocumentApi(1, 'corporate', body)).resolves.toBe(false);
        });
    });

    describe('generateStartupIndiaProfileApi', () => {
        const body = { businessName: 'Acme', industry: 'Analytics', sector: 'Data Science', categories: ['SaaS'], website: '', about: 'We build' };

        it('posts to the officeAndBusiness generate route', async () => {
            const narratives = { whoWeAre: 'a', problemStatement: 'b', solution: 'c', uniqueness: 'd', revenueGrowth: 'e' };
            (ApiClient.post as Mock).mockResolvedValue({ data: narratives });

            await expect(generateStartupIndiaProfileApi(1, 'corporate', body)).resolves.toEqual(narratives);
            expect(ApiClient.post).toHaveBeenCalledWith('corporate/1/officeAndBusiness/startup-india/generate', body);
        });

        it('returns null when the response has no data or the call fails', async () => {
            (ApiClient.post as Mock).mockResolvedValueOnce({}).mockRejectedValueOnce(new Error('fail'));

            await expect(generateStartupIndiaProfileApi(1, 'corporate', body)).resolves.toBeNull();
            await expect(generateStartupIndiaProfileApi(1, 'corporate', body)).resolves.toBeNull();
        });
    });
});
