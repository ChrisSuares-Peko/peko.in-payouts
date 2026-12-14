import { useCallback, useEffect, useMemo, useState } from 'react';

import { UserPayload } from '@customtypes/general';
import { useAppSelector } from '@src/hooks/store';

import { getOverview } from '../api/accountingExport';
import { ExportScope, OverviewResponse, ProviderOverview } from '../types';

export const useAccountingExportPayload = (): UserPayload => {
    const { role, id } = useAppSelector(state => state.reducer.auth);
    return useMemo(() => ({ userId: id, userType: role }), [id, role]);
};

export const useAccountingExportOverview = <T extends OverviewResponse = OverviewResponse>(
    scope: ExportScope = 'reports'
) => {
    const payload = useAccountingExportPayload();
    const [overview, setOverview] = useState<T | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [failed, setFailed] = useState(false);

    const refetch = useCallback(async () => {
        const data = await getOverview<T>(payload, scope);

        if (data) {
            setOverview(data);
            setFailed(false);
        } else {
            setFailed(true);
        }
        setIsLoading(false);
        return data;
    }, [payload, scope]);

    useEffect(() => {
        refetch();
    }, [refetch]);

    const activeProvider: ProviderOverview | null = useMemo(
        () =>
            overview?.active
                ? (overview.providers.find(provider => provider.slug === overview.active) ?? null)
                : null,
        [overview]
    );

    const rateLimited = activeProvider?.integration?.lastErrorCode === 'RATE_LIMIT';

    return { payload, overview, isLoading, failed, refetch, activeProvider, rateLimited };
};
