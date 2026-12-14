import { renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, Mock, vi } from 'vitest';

import { useAppSelector } from '@src/hooks/store';

import { getApplications } from '../../../api/postpaid/applications';
import usePostpaidApplications from '../../../hooks/postpaid/usePostpaidApplications';

vi.mock('@src/hooks/store', () => ({
    useAppSelector: vi.fn(),
    useAppDispatch: vi.fn(),
}));

vi.mock('../../../api/postpaid/applications', () => ({
    getApplications: vi.fn(),
}));

const row = {
    id: '5',
    reference: 'PPA-5',
    corporateId: '42',
    corporate: null,
    status: 'submitted',
    stage: 'submitted',
    formVersion: 1,
    openRequests: 0,
    submittedAt: null,
    reviewedBy: null,
    decidedAt: null,
    updatedAt: '2026-11-24T00:00:00.000Z',
};

beforeEach(() => {
    vi.clearAllMocks();
    (useAppSelector as unknown as Mock).mockImplementation((selector: any) =>
        selector({ reducer: { auth: { role: 'system_user', id: 9 } } })
    );
});

describe('usePostpaidApplications', () => {
    it('loads the page with the filters and the session', async () => {
        (getApplications as unknown as Mock).mockResolvedValue({ data: [row], recordsTotal: 1 });

        const { result } = renderHook(() =>
            usePostpaidApplications({
                status: 'submitted',
                searchText: 'acme',
                page: 2,
                itemsPerPage: 10,
            })
        );

        await waitFor(() => expect(result.current.isLoading).toBe(false));
        expect(getApplications).toHaveBeenCalledWith({
            userId: 9,
            userType: 'system_user',
            status: 'submitted',
            searchText: 'acme',
            page: 2,
            itemsPerPage: 10,
        });
        expect(result.current.tableData).toEqual([row]);
        expect(result.current.count).toBe(1);
    });

    it('empties the table when the call fails', async () => {
        (getApplications as unknown as Mock).mockResolvedValue(false);

        const { result } = renderHook(() =>
            usePostpaidApplications({ status: '', page: 1, itemsPerPage: 10 })
        );

        await waitFor(() => expect(result.current.isLoading).toBe(false));
        expect(result.current.tableData).toEqual([]);
        expect(result.current.count).toBe(0);
    });
});
