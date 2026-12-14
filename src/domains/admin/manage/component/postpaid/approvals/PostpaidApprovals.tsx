import { ReactNode, useEffect, useMemo, useRef, useState } from 'react';

import { SafetyCertificateOutlined } from '@ant-design/icons';
import { Empty, Flex, Pagination, Select, Tabs, Typography } from 'antd';
import { useSearchParams } from 'react-router-dom';

import GenericTable from '@components/atomic/GenericTable';
import { StatusTag } from '@components/molecular/statusTag';
import { useAppSelector } from '@src/hooks/store';

import buildApprovalColumns from './approvalColumns';
import ApprovalDecisionModal from './ApprovalDecisionModal';
import { APPROVAL_TABS, APPROVAL_TYPE_OPTIONS } from './statusMeta';
import usePostpaidApprovals from '../../../hooks/postpaid/usePostpaidApprovals';
import usePostpaidSettings from '../../../hooks/postpaid/usePostpaidSettings';
import {
    ApprovalsTab,
    PostpaidApprovalRow,
    PostpaidApprovalType,
} from '../../../types/postpaid/approvals';

const { Title, Text } = Typography;

const PAGE_SIZE = 10;

const initialFilters = {
    tab: 'waitingForMe' as ApprovalsTab,
    type: '' as PostpaidApprovalType | '',
    page: 1,
};

const isTab = (value: string | null): value is ApprovalsTab =>
    APPROVAL_TABS.some(tab => tab.key === value);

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

const PostpaidApprovals = () => {
    const { username: sessionUsername } = useAppSelector(state => state.reducer.auth);
    const [searchParams] = useSearchParams();
    const [filters, setFilters] = useState(() => filtersFromSearch(searchParams));
    const [reviewing, setReviewing] = useState<PostpaidApprovalRow | null>(null);
    const openId = searchParams.get('open');
    const opened = useRef(false);
    const { settings } = usePostpaidSettings();

    const tab = APPROVAL_TABS.find(item => item.key === filters.tab) ?? APPROVAL_TABS[0];
    const payload = useMemo(
        () => ({
            status: tab.status,
            mine: tab.mine,
            type: filters.type,
            page: filters.page,
            itemsPerPage: PAGE_SIZE,
        }),
        [tab, filters.type, filters.page]
    );
    const { isLoading, tableData, count, counts, refetch } = usePostpaidApprovals(payload);

    useEffect(() => {
        if (!openId || opened.current) return;
        const row = tableData.find(item => item.id === openId);
        if (row) {
            opened.current = true;
            setReviewing(row);
        }
    }, [openId, tableData]);

    const columns = useMemo(
        () => buildApprovalColumns({ sessionUsername, settings, onReview: setReviewing }),
        [sessionUsername, settings]
    );

    return (
        <Flex vertical gap={20}>
            <Flex align="center" gap={12}>
                <Flex align="center" justify="center" className="size-10 rounded-xl bg-bgIconCard">
                    <SafetyCertificateOutlined className="text-xl text-brandColor" />
                </Flex>
                <Flex vertical gap={2}>
                    <Title level={4} className="!mb-0">
                        Approvals
                    </Title>
                    <Text className="text-sm text-textBody">
                        Changes a second admin has to approve: settings, rule engines, forms, new
                        account limits and limit changes. You can’t decide your own.
                    </Text>
                </Flex>
            </Flex>

            <Flex vertical className="rounded-2xl border border-borderCard bg-white p-4 sm:p-6">
                <Tabs
                    activeKey={filters.tab}
                    onChange={key =>
                        setFilters(prev => ({ ...prev, tab: key as ApprovalsTab, page: 1 }))
                    }
                    items={APPROVAL_TABS.map(item => ({
                        key: item.key,
                        label: tabLabel(item.label, counts?.[item.key]),
                    }))}
                />
                <Flex gap={12} wrap align="center" className="pb-4">
                    <Select<PostpaidApprovalType | ''>
                        aria-label="Filter by type"
                        options={APPROVAL_TYPE_OPTIONS}
                        value={filters.type}
                        onChange={value =>
                            setFilters(prev => ({ ...prev, type: value ?? '', page: 1 }))
                        }
                        className="w-full sm:w-[200px]"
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
                                    filters.type ? 'No changes match this filter.' : tab.empty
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

            <ApprovalDecisionModal
                row={reviewing}
                sessionUsername={sessionUsername}
                settings={settings}
                onClose={() => setReviewing(null)}
                onDecided={refetch}
            />
        </Flex>
    );
};

export default PostpaidApprovals;
