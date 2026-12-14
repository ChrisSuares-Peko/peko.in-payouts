import { useCallback, useState } from 'react';

import { UserPayload } from '@customtypes/general';
import { useAppDispatch } from '@src/hooks/store';
import { showToast } from '@src/slices/apiSlice';

import {
    activateProvider,
    connectProvider,
    disconnectProvider,
    getOrganizations,
    selectOrganization as selectOrganizationApi,
} from '../api/accountingExport';
import { ExportScope, ProviderOrganization, ProviderSlug } from '../types';
import { providerMeta } from '../utils/providers';

export interface SwitchingState {
    to: ProviderSlug;
    stage: number;
}

interface Options {
    payload: UserPayload;
    refetchOverview: () => Promise<unknown>;
    scope?: ExportScope;
}

export const useProviderActions = ({ payload, refetchOverview, scope = 'reports' }: Options) => {
    const dispatch = useAppDispatch();
    const [actionLoading, setActionLoading] = useState(false);
    const [switching, setSwitching] = useState<SwitchingState | null>(null);

    const toast = useCallback(
        (description: string, variant: 'success' | 'error' | 'warning' = 'success') =>
            dispatch(showToast({ description, variant })),
        [dispatch]
    );

    const connect = useCallback(
        async (slug: ProviderSlug) => {
            setActionLoading(true);
            const data = await connectProvider(payload, slug, scope);
            if (data && data.authorizeUrl) {
                window.location.assign(data.authorizeUrl);
                return true;
            }
            setActionLoading(false);
            return false;
        },
        [payload, scope]
    );

    const fetchOrganizations = useCallback(
        async (slug: ProviderSlug): Promise<ProviderOrganization[]> => {
            const data = await getOrganizations(payload, slug);
            return data ? data.organizations : [];
        },
        [payload]
    );

    const selectOrganization = useCallback(
        async (slug: ProviderSlug, organizationId: string) => {
            setActionLoading(true);
            const data = await selectOrganizationApi(payload, slug, organizationId);
            setActionLoading(false);
            if (!data) return false;
            toast(`${providerMeta(slug).name} organisation connected`);
            await refetchOverview();
            return true;
        },
        [payload, refetchOverview, toast]
    );

    const disconnect = useCallback(
        async (slug: ProviderSlug) => {
            setActionLoading(true);
            const data = await disconnectProvider(payload, slug);
            setActionLoading(false);
            if (!data) return false;
            toast(`${providerMeta(slug).name} disconnected`);
            await refetchOverview();
            return true;
        },
        [payload, refetchOverview, toast]
    );

    const activate = useCallback(
        async (slug: ProviderSlug, afterActivate?: () => Promise<unknown>) => {
            setSwitching({ to: slug, stage: 0 });
            const data = await activateProvider(payload, slug);
            if (!data) {
                setSwitching(null);
                return false;
            }
            setSwitching({ to: slug, stage: 1 });
            await refetchOverview();
            setSwitching({ to: slug, stage: 2 });
            if (afterActivate) await afterActivate();
            setSwitching(null);
            toast(`Switched to ${providerMeta(slug).name}`);
            return true;
        },
        [payload, refetchOverview, toast]
    );

    return {
        actionLoading,
        switching,
        connect,
        fetchOrganizations,
        selectOrganization,
        disconnect,
        activate,
    };
};
