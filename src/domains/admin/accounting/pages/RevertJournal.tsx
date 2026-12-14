import { useEffect, useState } from 'react';

import { SearchOutlined } from '@ant-design/icons';
import { Alert, Button, Card, Flex, Input, Skeleton, Tooltip, Typography } from 'antd';
import { useNavigate, useParams } from 'react-router-dom';

import GenericTable from '@components/atomic/GenericTable';
import { useAppDispatch, useAppSelector } from '@src/hooks/store';
import { showToast } from '@src/slices/apiSlice';
import { useFindRolesService } from '@utils/findRolesService';

import { NO_PERMISSION_TEXT } from '../components/manualOperations/JournalEditor';
import {
    eventColumns,
    historyColumns,
    orderSummaryItems,
} from '../components/manualOperations/manualJournalColumns';
import RevertJournalModal from '../components/manualOperations/RevertJournalModal';
import SummaryStrip from '../components/serviceDetail/SummaryStrip';
import TabHeader from '../components/serviceDetail/TabHeader';
import { revertJournalPath } from '../config/manualOperations';
import { ACCOUNTING_SERVICE_CATEGORY } from '../config/servicePaths';
import { withFaqTitles } from '../faq/FaqHint';
import useManualJournal from '../hooks/useManualJournal';
import { ManualJournalEvent } from '../types/manualJournal';

export const REVERT_JOURNAL_INTRO =
    'Find the order by its transaction id. An entry that is in the books can be deleted from them; it comes off the order only once the books confirm.';

const RevertJournal = () => {
    const { corporateTxnId = '' } = useParams();
    const navigate = useNavigate();
    const dispatch = useAppDispatch();
    const { services } = useAppSelector(state => state.reducer.services) ?? {};
    const access = useFindRolesService(
        services?.data,
        'Manual Operations',
        ACCOUNTING_SERVICE_CATEGORY
    );
    const canRevert = Boolean(access?.update);

    const [search, setSearch] = useState(corporateTxnId);
    const { lookup, notFound, isLoading, refetch, revert } = useManualJournal(
        corporateTxnId || null
    );
    const [target, setTarget] = useState<ManualJournalEvent | null>(null);
    const [saving, setSaving] = useState(false);
    const [failure, setFailure] = useState<string | null>(null);

    useEffect(() => {
        setSearch(corporateTxnId);
        setTarget(null);
        setFailure(null);
    }, [corporateTxnId]);

    const onSearch = (value: string) => {
        const trimmed = value.trim();
        if (!trimmed) return;
        navigate(revertJournalPath(trimmed));
    };

    const submit = async ({ reason }: { reason: string }) => {
        if (!target) return;
        setSaving(true);
        const result = await revert(target.key, reason.trim());
        setSaving(false);
        if (result.success) {
            dispatch(
                showToast({
                    description: `${target.label} removed from the books`,
                    variant: 'success',
                })
            );
            setTarget(null);
            setFailure(null);
        } else {
            setFailure(result.reason || 'The books did not delete the entry');
            setTarget(null);
        }
        refetch();
    };

    const renderActions = (event: ManualJournalEvent) => {
        const { canRevert: allowed, reason } = event.revert;
        let hint = '';
        if (!canRevert) hint = NO_PERMISSION_TEXT;
        else if (!allowed) hint = reason || '';
        return (
            <Tooltip title={hint}>
                <Button
                    size="small"
                    danger
                    disabled={!canRevert || !allowed}
                    onClick={() => {
                        setFailure(null);
                        setTarget(event);
                    }}
                    aria-label={`Revert ${event.label}`}
                >
                    Revert
                </Button>
            </Tooltip>
        );
    };

    return (
        <Flex vertical gap={20}>
            <TabHeader
                title="Revert Journal"
                description={REVERT_JOURNAL_INTRO}
                action={
                    <Input.Search
                        className="w-[320px] max-w-full"
                        placeholder="Transaction id"
                        enterButton={<SearchOutlined />}
                        value={search}
                        onChange={changed => setSearch(changed.target.value)}
                        onSearch={onSearch}
                        aria-label="Transaction id"
                    />
                }
            />

            {isLoading && !lookup && <Skeleton active paragraph={{ rows: 6 }} />}

            {!isLoading && notFound && (
                <Card className="rounded-xl border border-borderCard shadow-none text-center">
                    <Typography.Title level={5} className="!text-textHeadings">
                        No order with transaction id {corporateTxnId}
                    </Typography.Title>
                    <Typography.Text className="text-textBody">
                        Check the id on Order Journals or on the customer’s receipt and try again.
                    </Typography.Text>
                </Card>
            )}

            {lookup && (
                <>
                    <SummaryStrip
                        items={orderSummaryItems(lookup.order)}
                        faq={{ screen: 'Manual Operations', tab: 'Order' }}
                        distribution="space-between"
                    />
                    {failure && (
                        <Alert
                            type="error"
                            showIcon
                            closable
                            onClose={() => setFailure(null)}
                            message="The entry was not reverted"
                            description={failure}
                        />
                    )}
                    <GenericTable
                        rowKey="key"
                        columns={withFaqTitles(
                            eventColumns(renderActions),
                            'Manual Operations',
                            'Events'
                        )}
                        dataSource={lookup.events}
                        pagination={false}
                    />
                    <Flex vertical gap={8}>
                        <Typography.Text strong>History</Typography.Text>
                        <GenericTable
                            rowKey="id"
                            columns={withFaqTitles(historyColumns, 'Manual Operations', 'History')}
                            dataSource={lookup.history}
                            pagination={false}
                            locale={{
                                emptyText:
                                    'Nothing has been posted or changed by hand for this order',
                            }}
                        />
                    </Flex>
                </>
            )}
            <RevertJournalModal
                event={target}
                isLoading={saving}
                onCancel={() => setTarget(null)}
                onSubmit={submit}
            />
        </Flex>
    );
};

export default RevertJournal;
