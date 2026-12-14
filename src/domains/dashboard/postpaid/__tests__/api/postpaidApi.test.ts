import { beforeEach, describe, expect, it, Mock, vi } from 'vitest';

import { ApiClient } from '@src/services/config';

import {
    deletePostpaidDocument,
    getPostpaidApplication,
    getPostpaidBill,
    getPostpaidBills,
    getPostpaidStatement,
    getPostpaidSummary,
    getPostpaidTransactions,
    getPostpaidWallet,
    savePostpaidApplication,
    setPostpaidAutopay,
    startPostpaidMandate,
    submitPostpaidPayment,
    uploadPostpaidDocument,
} from '../../api/postpaidApi';

vi.mock('@src/services/config', () => ({
    ApiClient: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() },
}));

const ctx = { userType: 'corporate', userId: 11 };

beforeEach(() => {
    vi.clearAllMocks();
});

describe('postpaidApi', () => {
    it('reads the application', async () => {
        (ApiClient.get as Mock).mockResolvedValue({ data: { application: null } });

        await expect(getPostpaidApplication(ctx)).resolves.toEqual({ application: null });
        expect(ApiClient.get).toHaveBeenCalledWith('corporate/11/postpaid/application');
    });

    it('reads the application silently when asked', async () => {
        (ApiClient.get as Mock).mockResolvedValue({ data: { application: null } });

        await getPostpaidApplication(ctx, true);

        expect(ApiClient.get).toHaveBeenCalledWith('corporate/11/postpaid/application', {
            skipGlobalErrorHandler: true,
        });
    });

    it('reads the wallet and answers false when the call fails', async () => {
        (ApiClient.get as Mock).mockResolvedValueOnce({ data: { wallet: { id: '7' } } });
        await expect(getPostpaidWallet(ctx)).resolves.toEqual({ wallet: { id: '7' } });
        expect(ApiClient.get).toHaveBeenCalledWith('corporate/11/postpaid/wallet');

        (ApiClient.get as Mock).mockRejectedValueOnce(new Error('down'));
        await expect(getPostpaidWallet(ctx)).resolves.toBe(false);
    });

    it('pages the transactions and sends only the filters that are set', async () => {
        (ApiClient.get as Mock).mockResolvedValue({ data: { count: 0, rows: [] } });

        await expect(
            getPostpaidTransactions(ctx, {
                page: 2,
                itemsPerPage: 10,
                service: 'gift-card',
                from: '',
                to: '2026-11-30',
                q: '',
            })
        ).resolves.toEqual({ count: 0, rows: [] });
        expect(ApiClient.get).toHaveBeenCalledWith('corporate/11/postpaid/transactions', {
            params: { page: 2, itemsPerPage: 10, service: 'gift-card', to: '2026-11-30' },
        });
    });

    it('pages the bills and reads one bill and its statement', async () => {
        (ApiClient.get as Mock)
            .mockResolvedValueOnce({ data: { count: 0, rows: [] } })
            .mockResolvedValueOnce({ data: { bill: { id: '9' } } })
            .mockResolvedValueOnce({ data: { statement: { bill: { id: '9' } } } });

        await expect(
            getPostpaidBills(ctx, { year: '2026', q: '', page: 1, itemsPerPage: 10 })
        ).resolves.toEqual({ count: 0, rows: [] });
        await expect(getPostpaidBill(ctx, 'current')).resolves.toEqual({ id: '9' });
        await expect(getPostpaidStatement(ctx, '2026-11')).resolves.toEqual({ bill: { id: '9' } });
        expect(ApiClient.get).toHaveBeenNthCalledWith(1, 'corporate/11/postpaid/bills', {
            params: { page: 1, itemsPerPage: 10, year: '2026' },
        });
        expect(ApiClient.get).toHaveBeenNthCalledWith(2, 'corporate/11/postpaid/bills/current');
        expect(ApiClient.get).toHaveBeenNthCalledWith(
            3,
            'corporate/11/postpaid/bills/2026-11/statement'
        );
    });

    it('submits a bank transfer, starts a mandate and switches autopay', async () => {
        (ApiClient.post as Mock)
            .mockResolvedValueOnce({ data: { payment: { id: '31' } } })
            .mockResolvedValueOnce({ data: { mandate: { sessionId: 'sess' } } });
        (ApiClient.put as Mock).mockResolvedValue({
            data: { autopayEnabled: false, paymentMethod: 'bankTransfer' },
        });

        await expect(
            submitPostpaidPayment(ctx, { amount: 10, reference: 'UTR1', note: '' })
        ).resolves.toEqual({ id: '31' });
        await expect(startPostpaidMandate(ctx)).resolves.toEqual({ sessionId: 'sess' });
        await expect(setPostpaidAutopay(ctx, false)).resolves.toEqual({
            autopayEnabled: false,
            paymentMethod: 'bankTransfer',
        });
        expect(ApiClient.post).toHaveBeenNthCalledWith(1, 'corporate/11/postpaid/payments', {
            amount: 10,
            reference: 'UTR1',
            note: '',
        });
        expect(ApiClient.post).toHaveBeenNthCalledWith(
            2,
            'corporate/11/postpaid/cards/mandate',
            {}
        );
        expect(ApiClient.put).toHaveBeenCalledWith('corporate/11/postpaid/autopay', {
            enabled: false,
        });
    });

    it('saves and returns the application', async () => {
        (ApiClient.post as Mock).mockResolvedValue({ data: { application: { id: '5' } } });

        await expect(
            savePostpaidApplication(ctx, { answers: { a: 1 }, submit: false })
        ).resolves.toEqual({ ok: true, application: { id: '5' } });
        expect(ApiClient.post).toHaveBeenCalledWith('corporate/11/postpaid/applications', {
            answers: { a: 1 },
            submit: false,
        });
    });

    it('turns a 400 with field errors into a validation outcome and anything else into false', async () => {
        (ApiClient.post as Mock).mockRejectedValueOnce({
            response: {
                data: { data: { fieldErrors: { a: 'A is required' }, documentErrors: {} } },
            },
        });
        await expect(savePostpaidApplication(ctx, { answers: {}, submit: true })).resolves.toEqual({
            ok: false,
            fieldErrors: { a: 'A is required' },
            documentErrors: {},
        });

        (ApiClient.post as Mock).mockRejectedValueOnce(new Error('network'));
        await expect(savePostpaidApplication(ctx, { answers: {}, submit: true })).resolves.toBe(
            false
        );
    });

    it('uploads and deletes documents on the application routes', async () => {
        (ApiClient.post as Mock).mockResolvedValue({ data: { document: { id: '9' } } });
        (ApiClient.delete as Mock).mockResolvedValue({ data: {} });

        await expect(
            uploadPostpaidDocument(ctx, '5', 'pan', {
                base64: 'AAAA',
                format: 'pdf',
                name: 'pan.pdf',
            })
        ).resolves.toEqual({ id: '9' });
        expect(ApiClient.post).toHaveBeenCalledWith(
            'corporate/11/postpaid/applications/5/documents',
            { documentType: 'pan', file: { base64: 'AAAA', format: 'pdf', name: 'pan.pdf' } }
        );

        await expect(deletePostpaidDocument(ctx, '5', '9')).resolves.toBe(true);
        expect(ApiClient.delete).toHaveBeenCalledWith(
            'corporate/11/postpaid/applications/5/documents/9'
        );
    });
});

describe('getPostpaidSummary', () => {
    it('asks for the summary without the global error handling and answers it', async () => {
        (ApiClient.get as unknown as Mock).mockResolvedValue({
            data: { summary: { state: 'draft' } },
        });

        await expect(getPostpaidSummary(ctx)).resolves.toEqual({ state: 'draft' });
        expect(ApiClient.get).toHaveBeenCalledWith('corporate/11/postpaid/summary', {
            skipGlobalErrorHandler: true,
        });
    });

    it('answers false when the call fails', async () => {
        (ApiClient.get as unknown as Mock).mockRejectedValue(new Error('down'));

        await expect(getPostpaidSummary(ctx)).resolves.toBe(false);
    });
});
