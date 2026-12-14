import { useCallback, useEffect, useState } from 'react';

import { UserPayload } from '@customtypes/general';

import { getHistory } from '../api/accountingExport';
import { ExportScope, HistoryRow, ProviderSlug } from '../types';

export const HISTORY_PAGE_SIZE = 10;

interface Options {
    payload: UserPayload;
    enabled: boolean;
    provider?: ProviderSlug | null;
    page: number;
    scope?: ExportScope;
}

export const useExportHistory = ({
    payload,
    enabled,
    provider,
    page,
    scope = 'reports',
}: Options) => {
    const [rows, setRows] = useState<HistoryRow[]>([]);
    const [count, setCount] = useState(0);
    const [isLoading, setIsLoading] = useState(false);

    const refetch = useCallback(async () => {
        if (!enabled) return null;
        setIsLoading(true);
        const data = await getHistory(
            payload,
            { provider: provider || undefined, page, itemsPerPage: HISTORY_PAGE_SIZE },
            scope
        );

        if (data) {
            setRows(data.rows);
            setCount(data.count);
        }
        setIsLoading(false);
        return data;
    }, [payload, enabled, provider, page, scope]);

    useEffect(() => {
        refetch();
    }, [refetch]);

    return { rows, count, isLoading, refetch };
};
