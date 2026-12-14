import { beforeEach, describe, expect, it, Mock, vi } from 'vitest';

import { ApiClient } from '@src/services/config';

import { getPeopleApi, submitTanFilingApi } from '../../apis';

vi.mock('@src/services/config', () => ({
    ApiClient: { get: vi.fn(), post: vi.fn() },
}));

const BASE = 'corporate/1/purchase/govt-services/v2';

describe('TAN Registration APIs', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    describe('submitTanFilingApi', () => {
        const formData = { peopleId: 'P-1', authorizedPerson: 'John Doe', dscAvailable: 'Yes' };

        it('posts the catalog id, form data and row id', async () => {
            (ApiClient.post as Mock).mockResolvedValue({ data: { applicationId: 99 } });

            await expect(submitTanFilingApi(1, 'corporate', 'govt_tan', formData, 7)).resolves.toEqual({ applicationId: 99 });
            expect(ApiClient.post).toHaveBeenCalledWith(`${BASE}/tan-filing`, {
                vendorCatalogId: 'govt_tan',
                formData,
                applicationRowId: 7,
            });
        });

        it.each([null, undefined, 0])('omits the row id when it is %s', async (rowId) => {
            (ApiClient.post as Mock).mockResolvedValue({ data: { applicationId: 1 } });

            await submitTanFilingApi(1, 'corporate', 'govt_tan', formData, rowId);

            expect(ApiClient.post).toHaveBeenCalledWith(`${BASE}/tan-filing`, { vendorCatalogId: 'govt_tan', formData });
        });

        it('returns null when the response has no data', async () => {
            (ApiClient.post as Mock).mockResolvedValue({});
            await expect(submitTanFilingApi(1, 'corporate', 'govt_tan', formData, 7)).resolves.toBeNull();
        });

        it('returns null on failure', async () => {
            (ApiClient.post as Mock).mockRejectedValue(new Error('fail'));
            await expect(submitTanFilingApi(1, 'corporate', 'govt_tan', formData, 7)).resolves.toBeNull();
        });
    });

    describe('getPeopleApi', () => {
        it('fetches people by gid and maps them to options', async () => {
            (ApiClient.get as Mock).mockResolvedValue({
                data: [{ people_id: 'P-1', first_name: 'John', last_name: 'Doe' }],
            });

            await expect(getPeopleApi(1, 'corporate', 'GID-1')).resolves.toEqual([
                { label: 'John Doe', value: 'John Doe', peopleId: 'P-1' },
            ]);
            expect(ApiClient.get).toHaveBeenCalledWith(`${BASE}/vendor-director`, { params: { gid: 'GID-1' } });
        });

        it('falls back to the name field with the salutation stripped', async () => {
            (ApiClient.get as Mock).mockResolvedValue({
                data: [
                    { peopleid: 'P-2', name: 'Mr. Ravi Kumar' },
                    { peopleId: 'P-3', name: 'dr Asha Rao ' },
                    { id: 'P-4', name: 'Meera' },
                ],
            });

            await expect(getPeopleApi(1, 'corporate', 'GID-1')).resolves.toEqual([
                { label: 'Ravi Kumar', value: 'Ravi Kumar', peopleId: 'P-2' },
                { label: 'Asha Rao', value: 'Asha Rao', peopleId: 'P-3' },
                { label: 'Meera', value: 'Meera', peopleId: 'P-4' },
            ]);
        });

        it('prefers people_id over the other id fields and uses an empty id when none exist', async () => {
            (ApiClient.get as Mock).mockResolvedValue({
                data: [
                    { people_id: 'A', peopleid: 'B', peopleId: 'C', id: 'D', first_name: 'One' },
                    { first_name: 'Two' },
                ],
            });

            const people = await getPeopleApi(1, 'corporate', 'GID-1');

            expect(people.map((p) => p.peopleId)).toEqual(['A', '']);
        });

        it('drops people without any name', async () => {
            (ApiClient.get as Mock).mockResolvedValue({ data: [{ people_id: 'P-1' }, { people_id: 'P-2', name: 'Mrs. ' }] });
            await expect(getPeopleApi(1, 'corporate', 'GID-1')).resolves.toEqual([]);
        });

        it('returns an empty list when the response has no data', async () => {
            (ApiClient.get as Mock).mockResolvedValue({});
            await expect(getPeopleApi(1, 'corporate', 'GID-1')).resolves.toEqual([]);
        });

        it('returns an empty list on failure', async () => {
            (ApiClient.get as Mock).mockRejectedValue(new Error('fail'));
            await expect(getPeopleApi(1, 'corporate', 'GID-1')).resolves.toEqual([]);
        });
    });
});
