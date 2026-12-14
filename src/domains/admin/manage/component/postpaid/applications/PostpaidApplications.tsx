import { ReactNode, useCallback, useMemo, useState } from 'react';

import { FileTextOutlined } from '@ant-design/icons';
import { Empty, Flex, Input, Pagination, Select, Tabs, Typography } from 'antd';
import { useNavigate, useSearchParams } from 'react-router-dom';

import GenericTable from '@components/atomic/GenericTable';
import { StatusTag } from '@components/molecular/statusTag';
import { useAppSelector } from '@src/hooks/store';

import buildApplicationColumns from './applicationColumns';
import {
    APPLICATION_TABS,
    ApplicationsTab,
    OPEN_STATUS_OPTIONS,
    OpenStatusFilter,
    SORT_OPTIONS,
    applicationDetailPath,
} from './statusMeta';
import useApplicationReview from '../../../hooks/postpaid/useApplicationReview';
import usePostpaidApplications from '../../../hooks/postpaid/usePostpaidApplications';
import { ApplicationsSort, PostpaidApplicationRow } from '../../../types/postpaid/applications';

const { Title, Text } = Typography;

const PAGE_SIZE = 10;

type Filters = {
    tab: ApplicationsTab;
    openStatus: OpenStatusFilter;
    searchText: string;
    sort: ApplicationsSort;
    page: number;
};

const initialFilters: Filters = {
    tab: 'open',
    openStatus: 'open',
    searchText: '',
    sort: 'oldest',
    page: 1,
};

const isTab = (value: string | null): value is ApplicationsTab =>
    APPLICATION_TABS.some(tab => tab.key === value);

const isOpenStatus = (value: string | null): value is OpenStatusFilter =>
    OPEN_STATUS_OPTIONS.some(option => option.value === value);

export const filtersFromSearch = (params: URLSearchParams): Filters => {
    const tab = params.get('tab');
    const status = params.get('status');
    return {
        ...initialFilters,
        ...(isTab(tab) ? { tab } : {}),
        ...(isOpenStatus(status) ? { tab: 'open', openStatus: status } : {}),
    };
};

const tabLabel = (label: ReactNode, count?: number) => (
    <Flex align="center" gap={6}>
        {label}
        {count !== undefined && <StatusTag tone="muted" dot={false} label={count} />}
    </Flex>
);

const PostpaidApplications = () => {
    const navigate = useNavigate();
    const sessionUsername = useAppSelector(state => state.reducer.auth.username);
    const [searchParams] = useSearchParams();
    const [filters, setFilters] = useState(() => filtersFromSearch(searchParams));
    const [searchDraft, setSearchDraft] = useState('');

    const payload = useMemo(
        () => ({
            status: filters.tab === 'open' ? filters.openStatus : filters.tab,
            searchText: filters.searchText,
            sort: filters.sort,
            page: filters.page,
            itemsPerPage: PAGE_SIZE,
        }),
        [filters]
    );
    const { isLoading, tableData, count, counts, refetch } = usePostpaidApplications(payload);
    const review = useApplicationReview({ onChanged: refetch });

    const open = useCallback(
        (row: PostpaidApplicationRow) => navigate(applicationDetailPath(row.id)),
        [navigate]
    );
    const startReview = useCallback(
        async (row: PostpaidApplicationRow) => {
            if (await review.startReview(row.id)) open(row);
        },
        [review, open]
    );

    const columns = useMemo(
        () =>
            buildApplicationColumns({
                sessionUsername,
                isBusy: review.isBusy,
                onOpen: open,
                onStartReview: startReview,
            }),
        [sessionUsername, review.isBusy, open, startReview]
    );

    return (
        <Flex vertical gap={20}>
            <Flex align="center" gap={12}>
                <Flex align="center" justify="center" className="size-10 rounded-xl bg-bgIconCard">
                    <FileTextOutlined className="text-xl text-brandColor" />
                </Flex>
                <Flex vertical gap={2}>
                    <Title level={4} className="!mb-0">
                        Applications
                    </Title>
                    <Text className="text-sm text-textBody">
                        Corporates applying for a Postpaid limit. Check the documents and the score,
                        then approve, ask for documents or reject.
                    </Text>
                </Flex>
            </Flex>

            <Flex vertical className="rounded-2xl border border-borderCard bg-white p-4 sm:p-6">
                <Tabs
                    activeKey={filters.tab}
                    onChange={key =>
                        setFilters(prev => ({ ...prev, tab: key as ApplicationsTab, page: 1 }))
                    }
                    items={APPLICATION_TABS.map(tab => ({
                        key: tab.key,
                        label: tabLabel(tab.label, counts?.[tab.key]),
                    }))}
                />
                <Flex gap={12} wrap align="center" className="pb-4">
                    <Input.Search
                        aria-label="Search by company or reference"
                        placeholder="Search by company or reference"
                        value={searchDraft}
                        allowClear
                        onChange={event => setSearchDraft(event.target.value)}
                        onSearch={value =>
                            setFilters(prev => ({ ...prev, searchText: value.trim(), page: 1 }))
                        }
                        className="w-full sm:w-[280px]"
                    />
                    {filters.tab === 'open' && (
                        <Select<OpenStatusFilter>
                            aria-label="Filter by status"
                            options={OPEN_STATUS_OPTIONS}
                            value={filters.openStatus}
                            onChange={value =>
                                setFilters(prev => ({ ...prev, openStatus: value, page: 1 }))
                            }
                            className="w-full sm:w-[200px]"
                        />
                    )}
                    <Select<ApplicationsSort>
                        aria-label="Sort"
                        options={SORT_OPTIONS}
                        value={filters.sort}
                        onChange={value => setFilters(prev => ({ ...prev, sort: value, page: 1 }))}
                        className="w-full sm:w-[160px]"
                    />
                </Flex>

                <GenericTable
                    columns={columns}
                    dataSource={tableData}
                    loading={isLoading}
                    rowKey="id"
                    onRow={(row: PostpaidApplicationRow) => ({
                        onClick: () => open(row),
                        className: 'cursor-pointer',
                    })}
                    locale={{
                        emptyText: (
                            <Empty
                                image={Empty.PRESENTED_IMAGE_SIMPLE}
                                description="No applications match these filters."
                            />
                        ),
                    }}
                />
                <Flex justify="space-between" align="center" gap={12} wrap className="pt-4">
                    <Text className="text-xs text-muted">
                        Score and limit come from the automatic assessment that runs when the
                        corporate submits.
                    </Text>
                    {count > 0 && (
                        <Pagination
                            current={filters.page}
                            pageSize={PAGE_SIZE}
                            total={count}
                            showSizeChanger={false}
                            hideOnSinglePage
                            onChange={page => setFilters(prev => ({ ...prev, page }))}
                        />
                    )}
                </Flex>
            </Flex>
        </Flex>
    );
};

export default PostpaidApplications;
