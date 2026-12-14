import { beforeEach, describe, expect, it, Mock, vi } from 'vitest';

import { ApiClient } from '@src/services/config';

import { lookupObjectionApplicationApi } from '../../apis/objection';

vi.mock('@src/services/config', () => ({
    ApiClient: { get: vi.fn(), post: vi.fn() },
}));

const URL = 'corporate/1/purchase/govt-services/v2/trademark-objection/application-lookup';

describe('lookupObjectionApplicationApi', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('looks up by application number and returns data', async () => {
        const data = { tm_info: { tm_applied_for: 'Peko', class: '9' }, identical: [], status: 1, search_term: '1234567' };
        (ApiClient.get as Mock).mockResolvedValue({ data });

        await expect(lookupObjectionApplicationApi(1, 'corporate', '1234567')).resolves.toEqual(data);
        expect(ApiClient.get).toHaveBeenCalledWith(URL, { params: { application_number: '1234567' } });
    });

    it('returns null when the response has no data', async () => {
        (ApiClient.get as Mock).mockResolvedValue({ data: null });
        await expect(lookupObjectionApplicationApi(1, 'corporate', '1234567')).resolves.toBeNull();
    });

    it('returns null when data is missing entirely', async () => {
        (ApiClient.get as Mock).mockResolvedValue({});
        await expect(lookupObjectionApplicationApi(1, 'corporate', '1234567')).resolves.toBeNull();
    });

    it('returns null on failure', async () => {
        (ApiClient.get as Mock).mockRejectedValue(new Error('fail'));
        await expect(lookupObjectionApplicationApi(1, 'corporate', '1234567')).resolves.toBeNull();
    });
});
