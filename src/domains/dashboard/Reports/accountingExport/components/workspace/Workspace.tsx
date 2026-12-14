import { useState } from 'react';

import { Flex } from 'antd';

import { UserPayload } from '@customtypes/general';
import { useFocusMode } from '@src/hooks/useFocusMode';

import BucketTabs from './BucketTabs';
import BulkApplyBar from './BulkApplyBar';
import ConnectionCard from './ConnectionCard';
import FiltersBar from './FiltersBar';
import MappingTable from './MappingTable';
import SoftwareManagerModal from './SoftwareManagerModal';
import SwitchingPanel from './SwitchingPanel';
import { useExportWorkspace } from '../../hooks/useExportWorkspace';
import { SwitchingState } from '../../hooks/useProviderActions';
import { OverviewResponse, ProviderOverview, ProviderSlug } from '../../types';
import { bulkDirection } from '../../utils/mapping';
import GuideModal from '../common/GuideModal';

export { defaultFilters } from '../../hooks/useExportWorkspace';

interface WorkspaceProps {
    payload: UserPayload;
    overview: OverviewResponse;
    activeProvider: ProviderOverview;
    rateLimited: boolean;
    switching: SwitchingState | null;
    actionLoading: boolean;
    refetchOverview: () => Promise<unknown>;
    onConnect: (slug: ProviderSlug) => void;
    onSelectOrganization: (slug: ProviderSlug) => void;
    onDisconnect: (slug: ProviderSlug) => Promise<boolean>;
    onActivate: (slug: ProviderSlug, afterActivate?: () => Promise<unknown>) => Promise<boolean>;
}

const Workspace = ({
    payload,
    overview,
    activeProvider,
    rateLimited,
    switching,
    actionLoading,
    refetchOverview,
    onConnect,
    onSelectOrganization,
    onDisconnect,
    onActivate,
}: WorkspaceProps) => {
    const { slug } = activeProvider;
    const focus = useFocusMode('Accounting Export');
    const [managerOpen, setManagerOpen] = useState(false);
    const [guideOpen, setGuideOpen] = useState(false);
    const ws = useExportWorkspace({
        payload,
        slug,
        access: overview.access,
        enabled: !switching,
        refetchOverview,
    });
    const { chart, listing, draft, exportActions, selectedRows } = ws;

    const handleSwitch = async (target: ProviderSlug) => {
        setManagerOpen(false);
        await onActivate(target, ws.afterSwitch);
    };

    return (
        <>
            <Flex vertical gap={16} className="mt-2">
                <ConnectionCard
                    provider={activeProvider}
                    switching={Boolean(switching)}
                    rateLimited={rateLimited}
                    syncing={chart.syncing}
                    exporting={exportActions.exporting}
                    isFull={focus.active}
                    selectedCount={selectedRows.length}
                    exportDisabledReason={ws.exportDisabledReason}
                    access={overview.access}
                    onManage={() => setManagerOpen(true)}
                    onGuide={() => setGuideOpen(true)}
                    onSync={ws.handleSync}
                    onToggleFull={focus.toggle}
                    onExport={ws.handleExport}
                />

                {switching ? (
                    <SwitchingPanel from={slug} to={switching.to} stage={switching.stage} />
                ) : (
                    <>
                        <FiltersBar
                            filters={ws.filters}
                            searchText={ws.searchText}
                            categories={listing.categories}
                            onChange={ws.changeFilters}
                            onSearchChange={ws.setSearchText}
                            onReset={ws.resetFilters}
                        />

                        <Flex wrap="wrap" align="center" gap={12}>
                            <BucketTabs
                                value={ws.bucket}
                                counts={listing.buckets}
                                onChange={ws.changeBucket}
                            />
                            <div className="flex-1" />
                            {selectedRows.length > 0 && (
                                <BulkApplyBar
                                    selectedCount={selectedRows.length}
                                    direction={bulkDirection(selectedRows)}
                                    accountOptions={chart.accountOptions}
                                    bankOptions={chart.bankOptions}
                                    vendorOptions={chart.vendorOptions}
                                    taxOptions={chart.taxOptions}
                                    isMixed={field =>
                                        draft.bulkMixed(
                                            selectedRows.map(row => row.rowKey),
                                            field
                                        )
                                    }
                                    onApply={ws.handleBulkApply}
                                    onClear={() => ws.setSelectedKeys([])}
                                />
                            )}
                        </Flex>

                        <MappingTable
                            rows={listing.rows}
                            count={listing.count}
                            page={ws.page}
                            pageSize={ws.pageSize}
                            isLoading={listing.isLoading || chart.isLoading}
                            selectedKeys={ws.selectedKeys}
                            drafts={draft.drafts}
                            accountOptions={chart.accountOptions}
                            bankOptions={chart.bankOptions}
                            vendorOptions={chart.vendorOptions}
                            taxOptions={chart.taxOptions}
                            states={overview.states}
                            retrying={ws.retrying}
                            bucketOf={ws.bucketOf}
                            onField={draft.setField}
                            onRetry={ws.handleRetry}
                            onSelectionChange={ws.setSelectedKeys}
                            onPageChange={ws.changePage}
                            onPageSizeChange={ws.changePageSize}
                        />
                    </>
                )}
            </Flex>

            <GuideModal open={guideOpen} onClose={() => setGuideOpen(false)} />
            <SoftwareManagerModal
                open={managerOpen}
                providers={overview.providers}
                active={overview.active}
                actionLoading={actionLoading}
                onClose={() => setManagerOpen(false)}
                onSwitch={handleSwitch}
                onConnect={onConnect}
                onSelectOrganization={target => {
                    setManagerOpen(false);
                    onSelectOrganization(target);
                }}
                onDisconnect={onDisconnect}
            />
        </>
    );
};

export default Workspace;
