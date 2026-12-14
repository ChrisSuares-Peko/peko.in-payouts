import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ApiClient } from '@src/services/config';

import { downloadTransactionDocument } from '../../api/transactionReport';

vi.mock('@src/services/config', () => ({
    ApiClient: { get: vi.fn() },
}));

const REQUEST = {
    userType: 'system_user',
    userId: 7,
    orderId: 15176,
    recipient: 'vendor' as const,
    docType: 'invoice' as const,
};

describe('transaction report document download', () => {
    beforeEach(() => vi.clearAllMocks());

    it('asks the Transaction Report endpoint for the order document', async () => {
        const pdfBuffer = { type: 'Buffer', data: [] };
        (ApiClient.get as any).mockResolvedValue({ data: { pdfBuffer } });

        const result = await downloadTransactionDocument(REQUEST);

        expect(ApiClient.get).toHaveBeenCalledWith(
            'system_user/7/others/transactions/reports/15176/documents/vendor/invoice'
        );
        expect(result).toEqual({ pdfBuffer });
    });

    it('reports a failed request as false', async () => {
        (ApiClient.get as any).mockRejectedValue(new Error('404'));

        expect(await downloadTransactionDocument(REQUEST)).toBe(false);
    });
});
