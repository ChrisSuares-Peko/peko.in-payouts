import { useCallback, useState } from 'react';

import { Button, Result, Skeleton } from 'antd';

import ConnectState from './connect/ConnectState';
import OrgSelectModal from './connect/OrgSelectModal';
import LockedState from './locked/LockedState';
import Workspace from './workspace/Workspace';
import { useAccountingExportOverview } from '../hooks/useAccountingExportOverview';
import { useOAuthReturn } from '../hooks/useOAuthReturn';
import { useProviderActions } from '../hooks/useProviderActions';
import { ProviderOrganization, ProviderSlug } from '../types';
import { providerMeta } from '../utils/providers';

const AccountingExportTab = () => {
    const { payload, overview, isLoading, failed, refetch, activeProvider, rateLimited } =
        useAccountingExportOverview();
    const actions = useProviderActions({ payload, refetchOverview: refetch });
    const [orgModalSlug, setOrgModalSlug] = useState<ProviderSlug | null>(null);
    const [organizations, setOrganizations] = useState<ProviderOrganization[]>([]);
    const [orgLoading, setOrgLoading] = useState(false);

    const openOrgModal = useCallback(
        async (slug: ProviderSlug) => {
            setOrgModalSlug(slug);
            setOrganizations([]);
            setOrgLoading(true);
            setOrganizations(await actions.fetchOrganizations(slug));
            setOrgLoading(false);
        },
        [actions]
    );

    useOAuthReturn({ ready: !isLoading && Boolean(overview), onSelectOrganization: openOrgModal });

    const confirmOrganization = async (organizationId: string) => {
        if (!orgModalSlug) return;
        const ok = await actions.selectOrganization(orgModalSlug, organizationId);
        if (ok) setOrgModalSlug(null);
    };

    const disconnectProvider = async (slug: ProviderSlug) => {
        const ok = await actions.disconnect(slug);
        if (ok) setOrgModalSlug(null);
        return ok;
    };

    if (isLoading) return <Skeleton active paragraph={{ rows: 10 }} className="mt-4" />;

    if (failed || !overview) {
        return (
            <Result
                status="warning"
                title="Accounting Export is unavailable right now"
                subTitle="We could not load your export settings. Please try again in a moment."
                extra={
                    <Button type="primary" danger onClick={() => refetch()}>
                        Try again
                    </Button>
                }
            />
        );
    }

    if (!overview.access.included) return <LockedState />;

    return (
        <>
            {activeProvider ? (
                <Workspace
                    payload={payload}
                    overview={overview}
                    activeProvider={activeProvider}
                    rateLimited={rateLimited}
                    switching={actions.switching}
                    actionLoading={actions.actionLoading}
                    refetchOverview={refetch}
                    onConnect={actions.connect}
                    onSelectOrganization={openOrgModal}
                    onDisconnect={actions.disconnect}
                    onActivate={actions.activate}
                />
            ) : (
                <ConnectState
                    payload={payload}
                    overview={overview}
                    actionLoading={actions.actionLoading}
                    orgPicker={
                        orgModalSlug
                            ? { slug: orgModalSlug, organizations, isLoading: orgLoading }
                            : null
                    }
                    onConfirmOrganization={confirmOrganization}
                    onCancelOrganization={() => setOrgModalSlug(null)}
                    onConnect={actions.connect}
                    onSelectOrganization={openOrgModal}
                    onActivate={slug => actions.activate(slug)}
                    onDisconnect={disconnectProvider}
                />
            )}
            {activeProvider && (
                <OrgSelectModal
                    open={Boolean(orgModalSlug)}
                    providerName={orgModalSlug ? providerMeta(orgModalSlug).name : ''}
                    organizations={organizations}
                    isLoading={orgLoading}
                    confirming={actions.actionLoading}
                    onCancel={() => setOrgModalSlug(null)}
                    onConfirm={confirmOrganization}
                    onReconnect={orgModalSlug ? () => actions.connect(orgModalSlug) : undefined}
                    onDisconnect={orgModalSlug ? () => disconnectProvider(orgModalSlug) : undefined}
                />
            )}
        </>
    );
};

export default AccountingExportTab;
