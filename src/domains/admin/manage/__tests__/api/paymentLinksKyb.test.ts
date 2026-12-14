import { beforeEach, describe, expect, it, Mock, vi } from 'vitest';

import { ApiClient } from '@src/services/config';

import {
    downloadPaymentLinksKybDocument,
    getPaymentLinksKybApplication,
    getPaymentLinksKybApplications,
    getPaymentLinksKybSummary,
    retryPaymentLinksKybVendorEmail,
    updatePaymentLinksKybApplication,
} from '../../api/paymentLinksKyb';

vi.mock('@src/services/config', () => ({
    ApiClient: {
        get: vi.fn(),
        post: vi.fn(),
        patch: vi.fn(),
    },
}));

const USER = { userType: 'system_user', userId: 7 };
const BASE = 'system_user/7/payment/payment-links/kyb/applications';
const APPLICATION = { credentialId: 42, status: 'UNDER_REVIEW' };
const FILTERS = { searchText: '', status: '' as const, page: 2, itemsPerPage: 10 };

describe('payment links KYB admin api', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    describe('getPaymentLinksKybSummary', () => {
        it('returns the summary counts', async () => {
            (ApiClient.get as Mock).mockResolvedValue({ data: { summary: { SUBMITTED: 3 } } });

            expect(await getPaymentLinksKybSummary(USER)).toEqual({ SUBMITTED: 3 });
            expect(ApiClient.get).toHaveBeenCalledWith(`${BASE}/summary`);
        });

        it('returns false when the request fails', async () => {
            (ApiClient.get as Mock).mockRejectedValue(new Error('down'));

            expect(await getPaymentLinksKybSummary(USER)).toBe(false);
        });
    });

    describe('getPaymentLinksKybApplications', () => {
        it('sends the page and leaves out an empty search and status', async () => {
            (ApiClient.get as Mock).mockResolvedValue({ data: { recordsTotal: 0, data: [] } });

            await getPaymentLinksKybApplications(USER, FILTERS);

            expect(ApiClient.get).toHaveBeenCalledWith(BASE, {
                params: { page: 2, itemsPerPage: 10 },
            });
        });

        it('sends the search and status when they are set', async () => {
            (ApiClient.get as Mock).mockResolvedValue({ data: { recordsTotal: 0, data: [] } });

            await getPaymentLinksKybApplications(USER, {
                ...FILTERS,
                searchText: 'acme',
                status: 'SUBMITTED',
            });

            expect(ApiClient.get).toHaveBeenCalledWith(BASE, {
                params: { page: 2, itemsPerPage: 10, searchText: 'acme', status: 'SUBMITTED' },
            });
        });

        it('returns the rows and the total', async () => {
            const page = { recordsTotal: 1, data: [{ credentialId: 42 }] };
            (ApiClient.get as Mock).mockResolvedValue({ data: page });

            expect(await getPaymentLinksKybApplications(USER, FILTERS)).toEqual(page);
        });

        it('returns false when the request fails', async () => {
            (ApiClient.get as Mock).mockRejectedValue(new Error('down'));

            expect(await getPaymentLinksKybApplications(USER, FILTERS)).toBe(false);
        });
    });

    describe('getPaymentLinksKybApplication', () => {
        it('returns the application of one corporate', async () => {
            (ApiClient.get as Mock).mockResolvedValue({ data: { application: APPLICATION } });

            expect(await getPaymentLinksKybApplication(USER, 42)).toEqual(APPLICATION);
            expect(ApiClient.get).toHaveBeenCalledWith(`${BASE}/42`);
        });

        it('returns false when the request fails', async () => {
            (ApiClient.get as Mock).mockRejectedValue(new Error('down'));

            expect(await getPaymentLinksKybApplication(USER, 42)).toBe(false);
        });
    });

    describe('downloadPaymentLinksKybDocument', () => {
        it('asks for the file as a blob and encodes the document name', async () => {
            const file = new Blob(['%PDF']);
            (ApiClient.get as Mock).mockResolvedValue(file);

            expect(await downloadPaymentLinksKybDocument(USER, 42, 'PaymentLink_Pan/../x')).toBe(
                file
            );
            expect(ApiClient.get).toHaveBeenCalledWith(
                `${BASE}/42/documents/PaymentLink_Pan%2F..%2Fx`,
                { responseType: 'blob' }
            );
        });

        it('returns false when the request fails', async () => {
            (ApiClient.get as Mock).mockRejectedValue(new Error('down'));

            expect(await downloadPaymentLinksKybDocument(USER, 42, 'PaymentLink_Pan')).toBe(false);
        });
    });

    describe('updatePaymentLinksKybApplication', () => {
        it('patches the application and returns the updated application', async () => {
            (ApiClient.patch as Mock).mockResolvedValue({
                message: 'Application updated',
                data: { application: APPLICATION },
            });

            expect(
                await updatePaymentLinksKybApplication(USER, 42, { status: 'UNDER_REVIEW' })
            ).toEqual({
                message: 'Application updated',
                application: APPLICATION,
                vendorEmailError: null,
            });
            expect(ApiClient.patch).toHaveBeenCalledWith(`${BASE}/42`, {
                status: 'UNDER_REVIEW',
            });
        });

        it('passes on the vendor email error', async () => {
            (ApiClient.patch as Mock).mockResolvedValue({
                message: 'Application updated',
                data: { application: APPLICATION, vendorEmailError: 'The email was not sent' },
            });

            const result = await updatePaymentLinksKybApplication(USER, 42, {
                status: 'UNDER_REVIEW',
            });

            expect(result && result.vendorEmailError).toBe('The email was not sent');
        });

        it('returns false when the request fails', async () => {
            (ApiClient.patch as Mock).mockRejectedValue(new Error('down'));

            expect(
                await updatePaymentLinksKybApplication(USER, 42, {
                    keyId: 'key_live_A1b2C3',
                    keySecret: 'secret_D4e5F6',
                })
            ).toBe(false);
        });
    });

    describe('retryPaymentLinksKybVendorEmail', () => {
        it('posts to the retry endpoint and returns the updated application', async () => {
            (ApiClient.post as Mock).mockResolvedValue({
                message: 'Email sent',
                data: { application: APPLICATION },
            });

            expect(await retryPaymentLinksKybVendorEmail(USER, 42)).toEqual({
                message: 'Email sent',
                application: APPLICATION,
                vendorEmailError: null,
            });
            expect(ApiClient.post).toHaveBeenCalledWith(`${BASE}/42/vendor-email/retry`, {});
        });

        it('returns false when the request fails', async () => {
            (ApiClient.post as Mock).mockRejectedValue(new Error('down'));

            expect(await retryPaymentLinksKybVendorEmail(USER, 42)).toBe(false);
        });
    });
});
