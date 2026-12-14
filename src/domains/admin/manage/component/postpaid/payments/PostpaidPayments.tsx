import { ReactNode, useEffect, useMemo, useRef, useState } from 'react';

import { BankOutlined, PlusOutlined } from '@ant-design/icons';
import { Button, Empty, Flex, Input, Pagination, Tabs, Typography } from 'antd';
import { useSearchParams } from 'react-router-dom';

import GenericTable from '@components/atomic/GenericTable';
import { StatusTag } from '@components/molecular/statusTag';

import buildPaymentColumns from './paymentColumns';
import RecordPaymentModal from './RecordPaymentModal';
import { PAYMENT_TABS, REMARKS_MAX } from './statusMeta';
import VerifyPaymentModal from './VerifyPaymentModal';
import usePaymentActions from '../../../hooks/postpaid/usePaymentActions';
import { usePostpaidOverviewState } from '../../../hooks/postpaid/usePostpaidOverview';
import usePostpaidPayments from '../../../hooks/postpaid/usePostpaidPayments';
import { PaymentsTab, PostpaidPaymentRow } from '../../../types/postpaid/payments';
import RemarksModal from '../applications/RemarksModal';

const { Title, Text } = Typography;

const PAGE_SIZE = 10;

const initialFilters = { tab: 'toVerify' as PaymentsTab, searchText: '', page: 1 };

const isTab = (value: string | null): value is PaymentsTab =>
    PAYMENT_TABS.some(tab => tab.key === value);

export const filtersFromSearch = (params: URLSearchParams) => {
    const tab = params.get('tab');
    return { ...initialFilters, ...(isTab(tab) ? { tab } : {}) };
};

const tabLabel = (label: ReactNode, count?: number) => (
    <Flex align="center" gap={6}>
        {label}
        {count !== undefined && <StatusTag tone="muted" dot={false} label={count} />}
    </Flex>
);

const PostpaidPayments = () => {
    const [searchParams] = useSearchParams();
    const [filters, setFilters] = useState(() => filtersFromSearch(searchParams));
    const [searchDraft, setSearchDraft] = useState('');
    const [verifying, setVerifying] = useState<PostpaidPaymentRow | null>(null);
    const [reversing, setReversing] = useState<PostpaidPaymentRow | null>(null);
    const [recording, setRecording] = useState(false);
    const overSla = usePostpaidOverviewState()?.overview?.counts.verification?.overSla ?? 0;
    const openId = searchParams.get('open');
    const opened = useRef(false);

    const tab = PAYMENT_TABS.find(item => item.key === filters.tab) ?? PAYMENT_TABS[0];
    const payload = useMemo(
        () => ({
            status: tab.status,
            method: tab.method,
            searchText: filters.searchText,
            page: filters.page,
            itemsPerPage: PAGE_SIZE,
        }),
        [tab, filters.searchText, filters.page]
    );
    const { isLoading, tableData, count, counts, refetch } = usePostpaidPayments(payload);

    useEffect(() => {
        if (!openId || opened.current) return;
        const row = tableData.find(item => item.id === openId);
        if (row) {
            opened.current = true;
            setVerifying(row);
        }
    }, [openId, tableData]);
    const actions = usePaymentActions({ onChanged: refetch });

    const columns = useMemo(
        () =>
            buildPaymentColumns({
                openingId: actions.openingId,
                onOpenProof: row => actions.openProof(row),
                onVerify: setVerifying,
                onReverse: setReversing,
            }),
        [actions]
    );

    return (
        <Flex vertical gap={20}>
            <Flex align="center" justify="space-between" gap={12} wrap>
                <Flex align="center" gap={12}>
                    <Flex
                        align="center"
                        justify="center"
                        className="size-10 rounded-xl bg-bgIconCard"
                    >
                        <BankOutlined className="text-xl text-brandColor" />
                    </Flex>
                    <Flex vertical gap={2}>
                        <Title level={4} className="!mb-0">
                            Payments
                        </Title>
                        <Text className="text-sm text-textBody">
                            Bank transfers corporates submitted against their bills. Find the credit
                            in the bank statement, then verify what arrived or reject it with a
                            reason.
                            {overSla > 0 && (
                                <Text className="text-sm font-medium text-statusWarningText">
                                    {' '}
                                    {overSla} over the one business day SLA.
                                </Text>
                            )}
                            {/* Autopay charges are listed for reference. */}
                        </Text>
                    </Flex>
                </Flex>
                <Button icon={<PlusOutlined />} onClick={() => setRecording(true)}>
                    Record a bank credit
                </Button>
            </Flex>

            <Flex vertical className="rounded-2xl border border-borderCard bg-white p-4 sm:p-6">
                <Tabs
                    activeKey={filters.tab}
                    onChange={key =>
                        setFilters(prev => ({ ...prev, tab: key as PaymentsTab, page: 1 }))
                    }
                    items={PAYMENT_TABS.map(item => ({
                        key: item.key,
                        label: tabLabel(item.label, counts?.[item.key]),
                    }))}
                />
                <Flex gap={12} wrap align="center" className="pb-4">
                    <Input.Search
                        aria-label="Search by company or UTR"
                        placeholder="Search by company or UTR"
                        value={searchDraft}
                        allowClear
                        onChange={event => setSearchDraft(event.target.value)}
                        onSearch={value =>
                            setFilters(prev => ({ ...prev, searchText: value.trim(), page: 1 }))
                        }
                        className="w-full sm:w-[280px]"
                    />
                </Flex>

                <GenericTable
                    columns={columns}
                    dataSource={tableData}
                    loading={isLoading}
                    rowKey="id"
                    locale={{
                        emptyText: (
                            <Empty
                                image={Empty.PRESENTED_IMAGE_SIMPLE}
                                description={
                                    filters.searchText
                                        ? 'No payments match this search.'
                                        : tab.empty
                                }
                            />
                        ),
                    }}
                />
                {count > 0 && (
                    <Flex justify="end" className="pt-4">
                        <Pagination
                            current={filters.page}
                            pageSize={PAGE_SIZE}
                            total={count}
                            showSizeChanger={false}
                            hideOnSinglePage
                            onChange={page => setFilters(prev => ({ ...prev, page }))}
                        />
                    </Flex>
                )}
            </Flex>

            <VerifyPaymentModal
                paymentId={verifying?.id ?? null}
                actions={actions}
                onClose={() => setVerifying(null)}
            />
            <RecordPaymentModal
                open={recording}
                isBusy={actions.isBusy}
                onCancel={() => setRecording(false)}
                onSubmit={actions.record}
            />
            <RemarksModal
                open={reversing !== null}
                title={`Reverse ${reversing?.reference ?? 'payment'}`}
                description="The verified amount is taken back from the bills and the account; a second admin approves it before it applies."
                label="Reason"
                placeholder="Why this payment is reversed"
                confirmLabel="Send for approval"
                maxLength={REMARKS_MAX}
                isBusy={actions.isBusy}
                onCancel={() => setReversing(null)}
                onConfirm={async remarks => {
                    if (reversing && (await actions.reverse(reversing.id, remarks)))
                        setReversing(null);
                }}
            />
        </Flex>
    );
};

export default PostpaidPayments;
