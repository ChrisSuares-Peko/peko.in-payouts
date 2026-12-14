import { useCallback, useEffect, useRef, useState } from 'react';

import { UserPayload } from '@customtypes/general';

import { getTransactions } from '../api/accountingExport';
import {
    BucketCounts,
    CardAccount,
    CardFilterOption,
    ExportBucket,
    ExportFilters,
    ExportResultItem,
    ExportRow,
    ExportScope,
    MemberFilterOption,
} from '../types';

export const PAGE_SIZE = 25;
export const PAGE_SIZE_OPTIONS = [10, 25, 50, 100];

const EMPTY_BUCKETS: BucketCounts = { all: 0, ready: 0, needsMapping: 0, failed: 0, exported: 0 };
const NO_CARDS: CardFilterOption[] = [];
const NO_MEMBERS: MemberFilterOption[] = [];

interface Options {
    payload: UserPayload;
    enabled: boolean;
    filters: ExportFilters;
    bucket: ExportBucket;
    page: number;
    pageSize?: number;
    scope?: ExportScope;
}

const matches = (item: ExportResultItem, row: ExportRow) =>
    item.rowKey === row.rowKey ||
    (item.corporateTxnId === row.corporateTxnId && item.kind === row.kind);

export const applyResult = (
    row: ExportRow,
    results: ExportResultItem[],
    now: string
): ExportRow => {
    const hit = results.find(item => matches(item, row));
    if (!hit || hit.status === 'SKIPPED') return row;
    const failed = hit.status === 'FAILED';
    return {
        ...row,
        bucket: hit.status,
        record: {
            id: row.record?.id ?? null,
            batchId: row.record?.batchId ?? null,
            mapping: row.record?.mapping ?? null,
            parentEntryId: row.record?.parentEntryId ?? null,
            attempts: (row.record?.attempts ?? 0) + 1,
            status: hit.status,
            providerEntryId: hit.providerEntryId ?? null,
            errorMessage: failed ? hit.errorMessage || 'Export failed' : null,
            errorHint: failed ? hit.errorHint : null,
            errorAt: failed ? now : null,
            exportedAt: hit.status === 'EXPORTED' ? now : (row.record?.exportedAt ?? null),
        },
    };
};

export const useExportTransactions = ({
    payload,
    enabled,
    filters,
    bucket,
    page,
    pageSize = PAGE_SIZE,
    scope = 'reports',
}: Options) => {
    const [rows, setRows] = useState<ExportRow[]>([]);
    const [count, setCount] = useState(0);
    const [buckets, setBuckets] = useState<BucketCounts>(EMPTY_BUCKETS);
    const [categories, setCategories] = useState<string[]>([]);
    const [cards, setCards] = useState<CardFilterOption[]>(NO_CARDS);
    const [members, setMembers] = useState<MemberFilterOption[]>(NO_MEMBERS);
    const [cardAccount, setCardAccount] = useState<CardAccount | null>(null);
    const [capped, setCapped] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const generation = useRef(0);

    const refetch = useCallback(async () => {
        if (!enabled) return null;
        generation.current += 1;
        const { current } = generation;
        setIsLoading(true);
        const data = await getTransactions(
            payload,
            {
                from: filters.from,
                to: filters.to,
                category: filters.category || undefined,
                paymentMode: filters.paymentMode || undefined,
                cardLast4: filters.cardLast4 || undefined,
                userId: filters.userId || undefined,
                search: filters.search || undefined,
                bucket,
                page,
                itemsPerPage: pageSize,
            },
            scope
        );
        if (current !== generation.current) return null;
        if (data) {
            setRows(data.rows);
            setCount(data.count);
            setBuckets(data.buckets);
            setCategories(data.filters?.categories ?? []);
            setCards(data.filters?.cards ?? NO_CARDS);
            setMembers(data.filters?.members ?? NO_MEMBERS);
            setCardAccount(data.cardAccount ?? null);
            setCapped(Boolean(data.capped));
        }
        setIsLoading(false);
        return data;
    }, [payload, enabled, filters, bucket, page, pageSize, scope]);

    useEffect(() => {
        refetch();
    }, [refetch]);

    const applyResults = useCallback((results: ExportResultItem[]) => {
        if (!results.length) return;
        const now = new Date().toISOString();
        setRows(previous => previous.map(row => applyResult(row, results, now)));
    }, []);

    return {
        rows,
        count,
        buckets,
        categories,
        cards,
        members,
        cardAccount,
        capped,
        isLoading,
        refetch,
        applyResults,
    };
};
