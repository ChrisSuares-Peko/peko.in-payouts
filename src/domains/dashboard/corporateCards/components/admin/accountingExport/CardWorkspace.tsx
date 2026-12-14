import { useCallback, useMemo, useState } from 'react';

import { Alert, Flex } from 'antd';

import { UserPayload } from '@customtypes/general';
import { useFocusMode } from '@src/hooks/useFocusMode';

import CardAccountCard from './CardAccountCard';
import { cardColumnOverrides, expenseOptionsFor } from './cardColumns';
import CardFiltersBar from './CardFiltersBar';
import GuideModal from '../../../../Reports/accountingExport/components/common/GuideModal';
import BucketTabs from '../../../../Reports/accountingExport/components/workspace/BucketTabs';
import BulkApplyBar from '../../../../Reports/accountingExport/components/workspace/BulkApplyBar';
import ConnectionCard from '../../../../Reports/accountingExport/components/workspace/ConnectionCard';
import MappingTable from '../../../../Reports/accountingExport/components/workspace/MappingTable';
import SoftwareManagerModal from '../../../../Reports/accountingExport/components/workspace/SoftwareManagerModal';
import SwitchingPanel from '../../../../Reports/accountingExport/components/workspace/SwitchingPanel';
import { useExportWorkspace } from '../../../../Reports/accountingExport/hooks/useExportWorkspace';
import { SwitchingState } from '../../../../Reports/accountingExport/hooks/useProviderActions';
import {
    BulkField,
    CardOverviewResponse,
    ExportRow,
    ProviderOverview,
    ProviderSlug,
    RowBucket,
} from '../../../../Reports/accountingExport/types';
import { bulkDirection, coaField } from '../../../../Reports/accountingExport/utils/mapping';
import { useCardAccount } from '../../../hooks/admin/useCardAccount';
import {
    CARD_ACCOUNT_BLOCKED_REASON,
    CARD_CAPPED_NOTE,
    CARD_GUIDE,
    CARD_TABLE_FOOTNOTE,
    CARD_TABLE_SCROLL_X,
} from '../../../utils/accountingExportCopy';

interface CardWorkspaceProps {
    payload: UserPayload;
    overview: CardOverviewResponse;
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

const CardWorkspace = ({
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
}: CardWorkspaceProps) => {
    const { slug } = activeProvider;
    const { cardAccount } = overview;
    const focus = useFocusMode('Accounting Export');
    const [managerOpen, setManagerOpen] = useState(false);
    const [guideOpen, setGuideOpen] = useState(false);
    const ws = useExportWorkspace({
        payload,
        slug,
        scope: 'corporate-cards',
        access: overview.access,
        enabled: !switching,
        refetchOverview,
        blockedReason: cardAccount ? null : CARD_ACCOUNT_BLOCKED_REASON,
    });
    const { chart, listing, draft, exportActions, selectedRows } = ws;

    const afterAccountSaved = useCallback(async () => {
        await refetchOverview();
        await listing.refetch();
    }, [refetchOverview, listing]);

    const account = useCardAccount({ payload, slug, onSaved: afterAccountSaved });

    const overrides = useMemo(() => cardColumnOverrides(cardAccount), [cardAccount]);
    const expenseOptions = useMemo(
        () => expenseOptionsFor(chart.accountOptions, cardAccount),
        [chart.accountOptions, cardAccount]
    );

    const bucketOf = useCallback(
        (row: ExportRow): RowBucket => {
            const bucket = ws.bucketOf(row);
            return !cardAccount && bucket === 'READY' ? 'NEEDS_MAPPING' : bucket;
        },
        [ws, cardAccount]
    );

    const handleBulkApply = (field: BulkField, value: string | null) => {
        if (field !== 'debitAccountId') {
            ws.handleBulkApply(field, value);
            return;
        }
        const keysBySide = { debitAccountId: [] as string[], creditAccountId: [] as string[] };
        selectedRows.forEach(row => keysBySide[coaField(row)].push(row.rowKey));
        if (keysBySide.debitAccountId.length)
            draft.applyBulk(keysBySide.debitAccountId, 'debitAccountId', value);
        if (keysBySide.creditAccountId.length)
            draft.applyBulk(keysBySide.creditAccountId, 'creditAccountId', value);
    };

    const isMixed = (field: BulkField) => {
        if (field !== 'debitAccountId') {
            return draft.bulkMixed(
                selectedRows.map(row => row.rowKey),
                field
            );
        }
        const values = new Set(
            selectedRows.map(row => draft.drafts[row.rowKey]?.mapping[coaField(row)] ?? '')
        );
        return values.size > 1;
    };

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

                <CardAccountCard
                    cardAccount={cardAccount}
                    suggestedName={overview.cardAccountSuggestedName}
                    bankOptions={chart.bankOptions}
                    chartLoading={chart.isLoading || chart.syncing}
                    saving={account.saving}
                    disabled={Boolean(switching)}
                    onSave={account.save}
                    onSyncChart={ws.handleSync}
                />

                {switching ? (
                    <SwitchingPanel from={slug} to={switching.to} stage={switching.stage} />
                ) : (
                    <>
                        <CardFiltersBar
                            filters={ws.filters}
                            searchText={ws.searchText}
                            categories={listing.categories}
                            cards={listing.cards}
                            members={listing.members}
                            onChange={ws.changeFilters}
                            onSearchChange={ws.setSearchText}
                            onReset={ws.resetFilters}
                        />

                        {listing.capped && (
                            <Alert type="info" showIcon message={CARD_CAPPED_NOTE} />
                        )}

                        <Flex wrap="wrap" align="center" gap={12}>
                            <BucketTabs
                                value={ws.bucket}
                                counts={listing.buckets}
                                onChange={ws.changeBucket}
                            />
                            <div className="flex-1" />
                            {selectedRows.length > 0 && (
                                <BulkApplyBar
                                    variant="cards"
                                    selectedCount={selectedRows.length}
                                    direction={bulkDirection(selectedRows)}
                                    accountOptions={expenseOptions}

                                    bankOptions={chart.bankOptions}
                                    vendorOptions={chart.vendorOptions}
                                    taxOptions={chart.taxOptions}
                                    isMixed={isMixed}
                                    onApply={handleBulkApply}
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
                            bucketOf={bucketOf}
                            overrides={overrides}
                            footnote={CARD_TABLE_FOOTNOTE}
                            scrollX={CARD_TABLE_SCROLL_X}
                            onField={draft.setField}
                            onRetry={ws.handleRetry}
                            onSelectionChange={ws.setSelectedKeys}
                            onPageChange={ws.changePage}
                            onPageSizeChange={ws.changePageSize}
                        />
                    </>
                )}
            </Flex>

            <GuideModal open={guideOpen} content={CARD_GUIDE} onClose={() => setGuideOpen(false)} />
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

export default CardWorkspace;
