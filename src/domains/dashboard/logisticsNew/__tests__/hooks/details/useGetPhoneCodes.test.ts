import { renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useGetPhoneCodes } from '../../../hooks/details/useGetPhoneCodes';

const { getCountriesPhoneCodeAPIMock } = vi.hoisted(() => ({
    getCountriesPhoneCodeAPIMock: vi.fn(),
}));

vi.mock('../../../api', () => ({
    getCountriesPhoneCodeAPI: getCountriesPhoneCodeAPIMock,
}));

describe('useGetPhoneCodes', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('maps phone codes to select options with index keys', async () => {
        getCountriesPhoneCodeAPIMock.mockResolvedValue({
            phoneCodes: [
                { label: '+91', value: '+91' },
                { label: '+971', value: '+971' },
            ],
        });
        const { result } = renderHook(() => useGetPhoneCodes());
        expect(result.current.isLoading).toBe(true);
        await waitFor(() => expect(result.current.isLoading).toBe(false));
        expect(getCountriesPhoneCodeAPIMock).toHaveBeenCalledTimes(1);
        expect(result.current.phoneCodes).toEqual([
            { label: '+91', value: '+91', key: 0, title: '' },
            { label: '+971', value: '+971', key: 1, title: '' },
        ]);
    });

    it('returns empty options and stops loading when the API fails', async () => {
        getCountriesPhoneCodeAPIMock.mockResolvedValue(false);
        const { result } = renderHook(() => useGetPhoneCodes());
        await waitFor(() => expect(result.current.isLoading).toBe(false));
        expect(result.current.phoneCodes).toEqual([]);
    });
});
