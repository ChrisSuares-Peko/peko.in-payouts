import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
    exportRows,
    getChart,
    getTransactions,
    retryExport,
} from '../../../accountingExport/api/accountingExport';
import { useExportWorkspace } from '../../../accountingExport/hooks/useExportWorkspace';
import { AccessInfo, ExportRow } from '../../../accountingExport/types';

vi.mock('@src/hooks/store', () => ({
    useAppDispatch: vi.fn(() => vi.fn()),
    useAppSelector: vi.fn(),
}));
vi.mock('../../../accountingExport/api/accountingExport', () => ({
    getTransactions: vi.fn(),
    getChart: vi.fn(),
    syncChart: vi.fn(),
    exportRows: vi.fn(),
    retryExport: vi.fn(),
}));

const payload = { userId: 1, userType: 'corporate' };
const access: AccessInfo = { included: true, limit: null, used: 0, remaining: null };
const limited: AccessInfo = { included: true, limit: 5, used: 5, remaining: 0 };
const refetchOverview = vi.fn().mockResolvedValue(undefined);

const row = (overrides: Partial<ExportRow> = {}): ExportRow =>
    ({
        rowKey: 'ORDER:1:SERVICE',
        entryKey: '1:SERVICE',
        kind: 'SERVICE',
        entryType: 'expense',
        direction: 'OUT',
        exportable: true,
        refundOf: null,
        sourceType: 'ORDER',
        corporateTxnId: '1',
        amount: 100,
        defaults: {
            sourceOfSupply: null,
            destinationOfSupply: null,
            gstTreatment: 'business_none',
            gstin: null,
            description: 'x',
        },
        suggestedMapping: null,
        dependsOn: null,
        bucket: 'NEEDS_MAPPING',
        record: null,
        vendorName: null,
        gst: null,
        ...overrides,
    }) as ExportRow;

const listing = (rows: ExportRow[]) => ({
    rows,
    count: rows.length,
    buckets: { all: rows.length, ready: 0, needsMapping: rows.length, failed: 0, exported: 0 },
    filters: { categories: ['Fuel'] },
    active: 'zoho-books' as const,
});

const chart = { accounts: [], vendors: [], taxes: [], syncedAt: 'now' };

const baseOptions = {
    payload,
    slug: 'zoho-books' as const,
    access,
    enabled: true,
    refetchOverview,
};

beforeEach(() => {
    vi.clearAllMocks();
    window.localStorage.clear();
    (getChart as any).mockResolvedValue(chart);
    (getTransactions as any).mockResolvedValue(listing([row()]));
});

describe('useExportWorkspace', () => {
    it('loads the listing for the last month with the default page size and the given scope', async () => {
        const { result } = renderHook(() =>
            useExportWorkspace({ ...baseOptions, scope: 'corporate-cards' })
        );

        await waitFor(() => expect(result.current.listing.rows).toHaveLength(1));

        const [, query, scope] = (getTransactions as any).mock.calls[0];
        expect(query).toMatchObject({ bucket: 'ALL', page: 1, itemsPerPage: 25 });
        expect(query.from < query.to).toBe(true);
        expect(scope).toBe('corporate-cards');
        expect(result.current.pageSize).toBe(25);
        expect(result.current.exportDisabledReason).toBe('Select at least one row');
    });

    it('resets the page and the selection when filters, bucket or page size change', async () => {
        const { result } = renderHook(() => useExportWorkspace(baseOptions));
        await waitFor(() => expect(result.current.listing.rows).toHaveLength(1));

        act(() => {
            result.current.changePage(3);
            result.current.setSelectedKeys(['ORDER:1:SERVICE']);
        });
        expect(result.current.page).toBe(3);
        expect(result.current.selectedKeys).toEqual(['ORDER:1:SERVICE']);

        act(() => result.current.changeFilters({ category: 'Fuel' }));
        expect(result.current.page).toBe(1);
        expect(result.current.selectedKeys).toEqual([]);
        expect(result.current.filters.category).toBe('Fuel');

        act(() => {
            result.current.changePage(2);
            result.current.changeBucket('READY');
        });
        expect(result.current.bucket).toBe('READY');
        expect(result.current.page).toBe(1);

        act(() => result.current.changePageSize(50));
        expect(result.current.pageSize).toBe(50);
        expect(window.localStorage.getItem('accountingExport.pageSize')).toBe('50');

        act(() => result.current.resetFilters());
        expect(result.current.bucket).toBe('ALL');
        expect(result.current.filters.category).toBe('');
    });

    it('explains why the export button is disabled, letting a blocking reason win', async () => {
        const { result, rerender } = renderHook(
            (props: { blockedReason: string | null; access: AccessInfo }) =>
                useExportWorkspace({
                    ...baseOptions,
                    access: props.access,
                    blockedReason: props.blockedReason,
                }),
            { initialProps: { blockedReason: null as string | null, access } }
        );
        await waitFor(() => expect(result.current.listing.rows).toHaveLength(1));

        act(() => result.current.setSelectedKeys(['ORDER:1:SERVICE']));
        expect(result.current.exportDisabledReason).toBe('1 selected row needs mapping first');

        act(() => {
            result.current.draft.setField('ORDER:1:SERVICE', 'debitAccountId', 'a');
            result.current.draft.setField('ORDER:1:SERVICE', 'creditAccountId', 'b');
        });
        expect(result.current.exportDisabledReason).toBeNull();

        rerender({ blockedReason: null, access: limited });
        expect(result.current.exportDisabledReason).toBe('Export limit reached for your plan');

        rerender({ blockedReason: 'Set up the corporate card account first', access });
        expect(result.current.exportDisabledReason).toBe('Set up the corporate card account first');
    });

    it('retries a failed row without a draft through the retry endpoint and refreshes afterwards', async () => {
        const failed = row({ record: { status: 'FAILED' } as ExportRow['record'] });
        (getTransactions as any).mockResolvedValue(listing([failed]));
        (retryExport as any).mockResolvedValue({
            batchId: 'b',
            results: [],
            authError: false,
            rateLimited: false,
            limitReached: false,
        });
        const { result } = renderHook(() => useExportWorkspace(baseOptions));
        await waitFor(() => expect(result.current.listing.rows).toHaveLength(1));

        await act(async () => {
            await result.current.handleRetry({ ...failed, rowKey: 'ORDER:missing:SERVICE' });
        });

        expect(retryExport).toHaveBeenCalledWith(
            payload,
            'zoho-books',
            [{ corporateTxnId: '1', kind: 'SERVICE' }],
            'reports'
        );
        expect(exportRows).not.toHaveBeenCalled();
        expect(refetchOverview).toHaveBeenCalled();
    });
});
