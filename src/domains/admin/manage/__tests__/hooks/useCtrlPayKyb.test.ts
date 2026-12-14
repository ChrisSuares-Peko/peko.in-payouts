import { act, renderHook, waitFor } from '@testing-library/react';
import { vi, describe, it, expect, beforeEach, Mock } from 'vitest';

import { useAppSelector } from '@src/hooks/store';

import { getCtrlPayKybList, getCtrlPayKybSummary } from '../../api/ctrlPayKyb';
import useCtrlPayKyb from '../../hooks/useCtrlPayKyb';
import { CtrlPayKybListPayload, CtrlPayKybRow } from '../../types/ctrlPayKyb';

vi.mock('@src/hooks/store', () => ({
    useAppSelector: vi.fn(),
}));

vi.mock('../../api/ctrlPayKyb', () => ({
    getCtrlPayKybList: vi.fn(),
    getCtrlPayKybSummary: vi.fn(),
}));

const mockAuth = { reducer: { auth: { role: 'system_user', id: 5 } } };
const baseFilters: CtrlPayKybListPayload = {
    page: 1,
    itemsPerPage: 10,
    searchText: '',
    status: '',
};

const row = (corporateId: number): CtrlPayKybRow => ({
    corporateId,
    companyName: `Company ${corporateId}`,
    contactName: null,
    email: null,
    mobileNo: null,
    accountNumber: null,
    ctrlPayEmail: null,
    connectionStatus: 'CONNECTED',
    applicationStatus: 'DOCUMENT_ANALYSIS_PENDING',
    kybStatus: 'SUBMITTED',
    kybStatusAt: null,
    submittedAt: null,
    walletLiveAt: null,
    connectedAt: '2026-10-20T10:00:00.000Z',
});

const summary = { total: 3, IN_PROGRESS: 1, SUBMITTED: 2, APPROVED: 0, REJECTED: 0, BLOCKED: 0 };

describe('useCtrlPayKyb', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        (useAppSelector as unknown as Mock).mockImplementation((fn: any) => fn(mockAuth));
        (getCtrlPayKybSummary as Mock).mockResolvedValue(summary);
    });

    it('loads the page and the summary for the signed-in system user', async () => {
        (getCtrlPayKybList as Mock).mockResolvedValue({ recordsTotal: 1, rows: [row(77)] });

        const { result } = renderHook(() => useCtrlPayKyb({ ...baseFilters, status: 'SUBMITTED' }));

        expect(result.current.isLoading).toBe(true);
        expect(result.current.isSummaryLoading).toBe(true);
        await waitFor(() => expect(result.current.isLoading).toBe(false));
        await waitFor(() => expect(result.current.isSummaryLoading).toBe(false));

        expect(getCtrlPayKybList).toHaveBeenCalledWith({
            userId: 5,
            userType: 'system_user',
            page: 1,
            itemsPerPage: 10,
            searchText: '',
            status: 'SUBMITTED',
        });
        expect(getCtrlPayKybSummary).toHaveBeenCalledWith('system_user', 5);
        expect(result.current.tableData).toEqual([row(77)]);
        expect(result.current.count).toBe(1);
        expect(result.current.summary).toEqual(summary);
    });

    it('keeps the newest search results when an older request answers last', async () => {
        let answerFirst: (value: unknown) => void = () => {};
        (getCtrlPayKybList as Mock)
            .mockImplementationOnce(
                () =>
                    new Promise(resolve => {
                        answerFirst = resolve;
                    })
            )
            .mockResolvedValueOnce({ recordsTotal: 1, rows: [row(88)] });

        const { result, rerender } = renderHook(filters => useCtrlPayKyb(filters), {
            initialProps: baseFilters,
        });
        rerender({ ...baseFilters, searchText: 'vanta' });
        await waitFor(() => expect(result.current.tableData).toEqual([row(88)]));

        answerFirst({ recordsTotal: 5, rows: [row(1), row(2)] });
        await new Promise(resolve => {
            setTimeout(resolve, 0);
        });

        expect(result.current.tableData).toEqual([row(88)]);
        expect(result.current.count).toBe(1);
        expect(result.current.isLoading).toBe(false);
    });

    it('refreshes the rows in place after a row action, without a loading state', async () => {
        (getCtrlPayKybList as Mock).mockResolvedValueOnce({ recordsTotal: 1, rows: [row(77)] });
        const { result } = renderHook(() => useCtrlPayKyb(baseFilters));
        await waitFor(() => expect(result.current.tableData).toEqual([row(77)]));

        let answerRefresh: (value: unknown) => void = () => {};
        (getCtrlPayKybList as Mock).mockImplementationOnce(
            () =>
                new Promise(resolve => {
                    answerRefresh = resolve;
                })
        );
        act(() => {
            result.current.refetch();
        });

        expect(result.current.isLoading).toBe(false);
        expect(result.current.tableData).toEqual([row(77)]);

        const delinked = { ...row(77), connectionStatus: 'DISCONNECTED' as const };
        await act(async () => {
            answerRefresh({ recordsTotal: 1, rows: [delinked] });
        });

        expect(result.current.tableData).toEqual([delinked]);
        expect(result.current.isLoading).toBe(false);
        expect(getCtrlPayKybList).toHaveBeenCalledTimes(2);
        expect(getCtrlPayKybSummary).toHaveBeenCalledTimes(1);
    });

    it('keeps the rows on screen when the refresh fails', async () => {
        (getCtrlPayKybList as Mock).mockResolvedValueOnce({ recordsTotal: 1, rows: [row(77)] });
        const { result } = renderHook(() => useCtrlPayKyb(baseFilters));
        await waitFor(() => expect(result.current.tableData).toEqual([row(77)]));

        (getCtrlPayKybList as Mock).mockResolvedValueOnce(false);
        await act(async () => {
            await result.current.refetch();
        });

        expect(result.current.tableData).toEqual([row(77)]);
        expect(result.current.count).toBe(1);
        expect(result.current.isLoading).toBe(false);
    });

    it('settles without data when the requests fail', async () => {
        (getCtrlPayKybList as Mock).mockResolvedValue(false);
        (getCtrlPayKybSummary as Mock).mockResolvedValue(false);

        const { result } = renderHook(() => useCtrlPayKyb(baseFilters));

        await waitFor(() => expect(result.current.isLoading).toBe(false));
        await waitFor(() => expect(result.current.isSummaryLoading).toBe(false));
        expect(result.current.tableData).toEqual([]);
        expect(result.current.count).toBe(0);
        expect(result.current.summary).toBeNull();
    });
});
