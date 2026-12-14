import { useCallback, useEffect, useMemo, useState } from 'react';

import { UserPayload } from '@customtypes/general';
import { useAppDispatch } from '@src/hooks/store';
import { showToast } from '@src/slices/apiSlice';

import { getChart, syncChart as syncChartApi } from '../api/accountingExport';
import { ChartResponse, ChartTax, ChartVendor, ProviderSlug } from '../types';

export interface SelectOption {
    value: string;
    label: string;
}

export type AccountSide = 'ALL' | 'BANK';

const NO_VENDORS: ChartVendor[] = [];
const NO_TAXES: ChartTax[] = [];

const accountLabel = (code: string | null, name: string) => (code ? `${code} · ${name}` : name);

export const useChart = (payload: UserPayload, slug: ProviderSlug | null, enabled: boolean) => {
    const dispatch = useAppDispatch();
    const [chart, setChart] = useState<ChartResponse | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [syncing, setSyncing] = useState(false);

    const refetch = useCallback(async () => {
        if (!slug || !enabled) return null;
        setIsLoading(true);
        const data = await getChart(payload, slug);
        if (data) setChart(data);
        setIsLoading(false);
        return data;
    }, [payload, slug, enabled]);

    useEffect(() => {
        setChart(null);
        refetch();
    }, [refetch]);

    const syncChart = useCallback(async () => {
        if (!slug) return false;
        setSyncing(true);
        const data = await syncChartApi(payload, slug);
        setSyncing(false);
        if (!data) return false;
        setChart(data);
        dispatch(showToast({ description: 'Chart of accounts synced', variant: 'success' }));
        return true;
    }, [payload, slug, dispatch]);

    const accountOptions = useMemo<SelectOption[]>(
        () =>
            (chart?.accounts ?? []).map(account => ({
                value: account.id,
                label: accountLabel(account.code, account.name),
            })),
        [chart]
    );

    const bankOptions = useMemo<SelectOption[]>(
        () =>
            (chart?.accounts ?? [])
                .filter(account => account.group === 'BANK')
                .map(account => ({
                    value: account.id,
                    label: accountLabel(account.code, account.name),
                })),
        [chart]
    );

    const vendorOptions = useMemo<SelectOption[]>(
        () => (chart?.vendors ?? []).map(vendor => ({ value: vendor.id, label: vendor.name })),
        [chart]
    );

    const taxOptions = useMemo<SelectOption[]>(
        () =>
            (chart?.taxes ?? []).map(tax => ({
                value: tax.id,
                label: `${tax.name} · ${tax.rate}%`,
            })),
        [chart]
    );

    const optionsFor = useCallback(
        (side: AccountSide) => (side === 'BANK' ? bankOptions : accountOptions),
        [bankOptions, accountOptions]
    );

    const accountName = useCallback(
        (id: string | null) => {
            const account = (chart?.accounts ?? []).find(item => item.id === id);
            return account ? accountLabel(account.code, account.name) : null;
        },
        [chart]
    );

    return {
        chart,
        isLoading,
        syncing,
        refetch,
        syncChart,
        accountOptions,
        bankOptions,
        vendorOptions,
        taxOptions,
        vendors: chart?.vendors ?? NO_VENDORS,
        taxes: chart?.taxes ?? NO_TAXES,
        optionsFor,
        accountName,
    };
};
