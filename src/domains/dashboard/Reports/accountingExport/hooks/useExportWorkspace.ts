import { useCallback, useEffect, useMemo, useState } from 'react';

import dayjs from 'dayjs';

import { UserPayload } from '@customtypes/general';
import { useAppDispatch } from '@src/hooks/store';
import useDebounce from '@src/hooks/useDebounce';
import { showToast } from '@src/slices/apiSlice';

import { useChart } from './useChart';
import { useExportActions } from './useExportActions';
import { PAGE_SIZE, PAGE_SIZE_OPTIONS, useExportTransactions } from './useExportTransactions';
import { useMappingDraft } from './useMappingDraft';
import {
    AccessInfo,
    BulkField,
    ExportBucket,
    ExportFilters,
    ExportResponse,
    ExportRow,
    ExportScope,
    ProviderSlug,
} from '../types';
import { isLocked, rowBucketOf, toExportItem } from '../utils/mapping';

const DATE_FORMAT = 'YYYY-MM-DD';

export const PAGE_SIZE_STORAGE_KEY = 'accountingExport.pageSize';

const storedPageSize = (key: string) => {
    try {
        const stored = Number(window.localStorage.getItem(key));
        return PAGE_SIZE_OPTIONS.includes(stored) ? stored : PAGE_SIZE;
    } catch {
        return PAGE_SIZE;
    }
};

const rememberPageSize = (key: string, size: number) => {
    try {
        window.localStorage.setItem(key, String(size));
    } catch {
        // per-viewer convenience only
    }
};

export const defaultFilters = (): ExportFilters => ({
    from: dayjs().subtract(1, 'month').format(DATE_FORMAT),
    to: dayjs().format(DATE_FORMAT),
    category: '',
    paymentMode: '',
    search: '',
});

export interface ExportWorkspaceOptions {
    payload: UserPayload;
    slug: ProviderSlug;
    scope?: ExportScope;
    access: AccessInfo;
    enabled: boolean;
    refetchOverview: () => Promise<unknown>;
    defaultFilters?: () => ExportFilters;
    pageSizeStorageKey?: string;
    blockedReason?: string | null;
}

export const useExportWorkspace = ({
    payload,
    slug,
    scope = 'reports',
    access,
    enabled,
    refetchOverview,
    defaultFilters: makeFilters = defaultFilters,
    pageSizeStorageKey = PAGE_SIZE_STORAGE_KEY,
    blockedReason = null,
}: ExportWorkspaceOptions) => {
    const [filters, setFilters] = useState<ExportFilters>(makeFilters);
    const [searchText, setSearchText] = useState('');
    const debouncedSearch = useDebounce(searchText, 500);
    const [bucket, setBucket] = useState<ExportBucket>('ALL');
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(() => storedPageSize(pageSizeStorageKey));
    const [selectedKeys, setSelectedKeys] = useState<string[]>([]);
    const [retrying, setRetrying] = useState<string | null>(null);
    const dispatch = useAppDispatch();

    useEffect(() => {
        setFilters(previous =>
            previous.search === debouncedSearch
                ? previous
                : { ...previous, search: debouncedSearch }
        );
    }, [debouncedSearch]);

    const chart = useChart(payload, slug, true);
    const listing = useExportTransactions({
        payload,
        enabled,
        filters,
        bucket,
        page,
        pageSize,
        scope,
    });
    const draft = useMappingDraft(listing.rows, chart.vendors, chart.taxes);

    const refreshAll = useCallback(
        async (result?: ExportResponse) => {
            if (result) listing.applyResults(result.results);
            await Promise.all([listing.refetch(), refetchOverview()]);
            setSelectedKeys([]);
        },
        [listing, refetchOverview]
    );

    const exportActions = useExportActions({ payload, slug, scope, onDone: refreshAll });

    const changeFilters = useCallback((patch: Partial<ExportFilters>) => {
        setFilters(previous => ({ ...previous, ...patch }));
        setPage(1);
        setSelectedKeys([]);
    }, []);

    const changePage = useCallback((next: number) => {
        setPage(next);
        setSelectedKeys([]);
    }, []);

    const changePageSize = useCallback(
        (size: number) => {
            rememberPageSize(pageSizeStorageKey, size);
            setPageSize(size);
            setPage(1);
            setSelectedKeys([]);
        },
        [pageSizeStorageKey]
    );

    const changeBucket = useCallback((next: ExportBucket) => {
        setBucket(next);
        setPage(1);
        setSelectedKeys([]);
    }, []);

    const resetFilters = useCallback(() => {
        setFilters(makeFilters());
        setSearchText('');
        setBucket('ALL');
        setPage(1);
        setSelectedKeys([]);
    }, [makeFilters]);

    const afterSwitch = useCallback(async () => {
        setSelectedKeys([]);
        setPage(1);
    }, []);

    const bucketOf = useCallback(
        (row: ExportRow) => rowBucketOf(row, draft.drafts[row.rowKey]),
        [draft.drafts]
    );

    const selectedRows = useMemo(
        () => listing.rows.filter(row => selectedKeys.includes(row.rowKey) && !isLocked(row)),
        [listing.rows, selectedKeys]
    );

    const invalidSelected = useMemo(
        () => selectedRows.filter(row => draft.validate(row.rowKey).length > 0),
        [selectedRows, draft]
    );

    const { remaining } = access;
    let exportDisabledReason: string | null = null;
    if (blockedReason) exportDisabledReason = blockedReason;
    else if (!selectedRows.length) exportDisabledReason = 'Select at least one row';
    else if (invalidSelected.length) {
        exportDisabledReason = `${invalidSelected.length} selected row${invalidSelected.length === 1 ? ' needs' : 's need'} mapping first`;
    } else if (remaining !== null && remaining <= 0) {
        exportDisabledReason = 'Export limit reached for your plan';
    } else if (remaining !== null && selectedRows.length > remaining) {
        exportDisabledReason = `Only ${remaining} export${remaining === 1 ? '' : 's'} left in your plan this period`;
    }

    const handleExport = useCallback(async () => {
        const items = selectedRows.map(row => toExportItem(row, draft.drafts[row.rowKey]));
        await exportActions.exportItems(items);
    }, [selectedRows, draft.drafts, exportActions]);

    const handleRetry = useCallback(
        async (row: ExportRow) => {
            setRetrying(row.entryKey);
            try {
                const rowDraft = draft.drafts[row.rowKey];
                if (!rowDraft) {
                    await exportActions.retry([
                        { corporateTxnId: row.corporateTxnId, kind: row.kind },
                    ]);
                    return;
                }
                const problems = draft.validate(row.rowKey);
                if (problems.length) {
                    dispatch(showToast({ variant: 'warning', description: problems[0] }));
                    return;
                }
                await exportActions.exportItems([toExportItem(row, rowDraft)]);
            } finally {
                setRetrying(null);
            }
        },
        [draft, exportActions, dispatch]
    );

    const handleBulkApply = useCallback(
        (field: BulkField, value: string | null) => {
            draft.applyBulk(
                selectedRows.map(row => row.rowKey),
                field,
                value
            );
        },
        [draft, selectedRows]
    );

    const handleSync = useCallback(async () => {
        const ok = await chart.syncChart();
        if (ok) await refetchOverview();
    }, [chart, refetchOverview]);

    return {
        filters,
        searchText,
        setSearchText,
        bucket,
        page,
        pageSize,
        selectedKeys,
        setSelectedKeys,
        chart,
        listing,
        draft,
        exportActions,
        retrying,
        selectedRows,
        invalidSelected,
        exportDisabledReason,
        changeFilters,
        changePage,
        changePageSize,
        changeBucket,
        resetFilters,
        afterSwitch,
        bucketOf,
        handleExport,
        handleRetry,
        handleBulkApply,
        handleSync,
    };
};
