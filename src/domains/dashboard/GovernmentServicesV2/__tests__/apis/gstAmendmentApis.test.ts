import { beforeEach, describe, expect, it, Mock, vi } from 'vitest';

import { ApiClient } from '@src/services/config';

import { submitGstAmendmentFilingApi } from '../../apis';

vi.mock('@src/services/config', () => ({
    ApiClient: { get: vi.fn(), post: vi.fn() },
}));

const URL = 'corporate/1/purchase/govt-services/v2/gst-amendment-filing';
const formData = { gstin: '29ABCDE1234F1Z5', businessName: 'Peko Pvt Ltd' };

describe('submitGstAmendmentFilingApi', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('posts the filing with the application row id and returns data', async () => {
        (ApiClient.post as Mock).mockResolvedValue({ data: { applicationId: 99 } });

        await expect(submitGstAmendmentFilingApi(1, 'corporate', 'govt_gst_amendment', formData, 7)).resolves.toEqual({
            applicationId: 99,
        });
        expect(ApiClient.post).toHaveBeenCalledWith(URL, {
            vendorCatalogId: 'govt_gst_amendment',
            formData,
            applicationRowId: 7,
        });
    });

    it.each([undefined, null, 0])('omits applicationRowId when it is %s', async (rowId) => {
        (ApiClient.post as Mock).mockResolvedValue({ data: { applicationId: 99 } });

        await submitGstAmendmentFilingApi(1, 'corporate', 'govt_gst_amendment', formData, rowId);

        expect(ApiClient.post).toHaveBeenCalledWith(URL, { vendorCatalogId: 'govt_gst_amendment', formData });
    });

    it('returns null when the response has no data', async () => {
        (ApiClient.post as Mock).mockResolvedValue({});
        await expect(submitGstAmendmentFilingApi(1, 'corporate', 'k', formData)).resolves.toBeNull();
    });

    it('returns null on failure', async () => {
        (ApiClient.post as Mock).mockRejectedValue(new Error('fail'));
        await expect(submitGstAmendmentFilingApi(1, 'corporate', 'k', formData)).resolves.toBeNull();
    });
});
