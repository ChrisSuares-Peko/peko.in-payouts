import { renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, Mock, vi } from 'vitest';

import { useAppSelector } from '@src/hooks/store';

import { getLinkableFields } from '../../../api/postpaid/ruleEngines';
import useLinkableFields from '../../../hooks/postpaid/useLinkableFields';

vi.mock('@src/hooks/store', () => ({
    useAppSelector: vi.fn(),
    useAppDispatch: vi.fn(),
}));

vi.mock('../../../api/postpaid/ruleEngines', () => ({
    getLinkableFields: vi.fn(),
}));

const response = {
    form: { id: '6', name: 'Form', version: 2, status: 'active' },
    fields: [{ key: 'employees', label: 'Employees', type: 'select', section: 'about' }],
};

beforeEach(() => {
    vi.clearAllMocks();
    (useAppSelector as unknown as Mock).mockImplementation((selector: any) =>
        selector({ reducer: { auth: { role: 'system_user', id: 9 } } })
    );
    (getLinkableFields as unknown as Mock).mockResolvedValue(response);
});

describe('useLinkableFields', () => {
    it('loads the form and its scorable fields for the session admin', async () => {
        const { result } = renderHook(() => useLinkableFields());

        await waitFor(() => expect(result.current.isLoading).toBe(false));

        expect(getLinkableFields).toHaveBeenCalledWith('system_user', 9);
        expect(result.current.form).toEqual(response.form);
        expect(result.current.fields).toEqual(response.fields);
    });

    it('answers empty when the call fails', async () => {
        (getLinkableFields as unknown as Mock).mockResolvedValue(false);
        const { result } = renderHook(() => useLinkableFields());

        await waitFor(() => expect(result.current.isLoading).toBe(false));

        expect(result.current.form).toBeNull();
        expect(result.current.fields).toEqual([]);
    });
});
