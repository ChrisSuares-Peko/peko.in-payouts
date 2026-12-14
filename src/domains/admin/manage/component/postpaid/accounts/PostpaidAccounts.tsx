import { ReactNode, useMemo, useState } from 'react';

import { WalletOutlined } from '@ant-design/icons';
import { Empty, Flex, Input, Pagination, Tabs, Typography } from 'antd';
import { useNavigate, useSearchParams } from 'react-router-dom';

import GenericTable from '@components/atomic/GenericTable';
import { StatusTag } from '@components/molecular/statusTag';

import buildAccountColumns from './accountColumns';
import AccountStatCards from './AccountStatCards';
import { ACCOUNT_TABS, accountDetailPath } from './statusMeta';
import usePostpaidAccounts from '../../../hooks/postpaid/usePostpaidAccounts';
import { AccountPaymentMethod, AccountsTab } from '../../../types/postpaid/accounts';

const { Title, Text } = Typography;

const PAGE_SIZE = 10;

const initialFilters = {
    tab: 'all' as AccountsTab,
    paymentMethod: '' as AccountPaymentMethod | '',
    searchText: '',
    page: 1,
};

const isTab = (value: string | null): value is AccountsTab =>
    ACCOUNT_TABS.some(tab => tab.key === value);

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

const PostpaidAccounts = () => {
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const [filters, setFilters] = useState(() => filtersFromSearch(searchParams));
    const [searchDraft, setSearchDraft] = useState('');

    const tab = ACCOUNT_TABS.find(item => item.key === filters.tab) ?? ACCOUNT_TABS[0];
    const payload = useMemo(
        () => ({
            status: tab.status,
            paymentMethod: filters.paymentMethod,
            searchText: filters.searchText,
            page: filters.page,
            itemsPerPage: PAGE_SIZE,
        }),
        [tab, filters.paymentMethod, filters.searchText, filters.page]
    );
    const { isLoading, tableData, count, counts, totals } = usePostpaidAccounts(payload);

    const columns = useMemo(
        () => buildAccountColumns({ onOpen: row => navigate(accountDetailPath(row.id)) }),
        [navigate]
    );

    return (
        <Flex vertical gap={20}>
            <Flex align="center" gap={12}>
                <Flex align="center" justify="center" className="size-10 rounded-xl bg-bgIconCard">
                    <WalletOutlined className="text-xl text-brandColor" />
                </Flex>
                <Flex vertical gap={2}>
                    <Title level={4} className="!mb-0">
                        Accounts
                    </Title>
                    <Text className="text-sm text-textBody">
                        Every corporate with a Postpaid limit. Open one to see usage, bills and
                        payments, pause it, or change its limit.
                    </Text>
                </Flex>
            </Flex>

            <AccountStatCards counts={counts} totals={totals} />

            <Flex vertical className="rounded-2xl border border-borderCard bg-white p-4 sm:p-6">
                <Tabs
                    activeKey={filters.tab}
                    onChange={key =>
                        setFilters(prev => ({ ...prev, tab: key as AccountsTab, page: 1 }))
                    }
                    items={ACCOUNT_TABS.map(item => ({
                        key: item.key,
                        label: tabLabel(item.label, counts?.[item.key]),
                    }))}
                />
                <Flex gap={12} wrap align="center" className="pb-4">
                    <Input.Search
                        aria-label="Search by company, email or GSTIN"
                        placeholder="Search by company, email or GSTIN"
                        value={searchDraft}
                        allowClear
                        onChange={event => setSearchDraft(event.target.value)}
                        onSearch={value =>
                            setFilters(prev => ({ ...prev, searchText: value.trim(), page: 1 }))
                        }
                        className="w-full sm:w-[300px]"
                    />
                    {/* Autopay is not offered for now; the payment-method filter comes back with it.
                    <Select<AccountPaymentMethod | ''>
                        aria-label="Filter by payment method"
                        options={PAYMENT_METHOD_FILTER_OPTIONS}
                        value={filters.paymentMethod}
                        onChange={value =>
                            setFilters(prev => ({ ...prev, paymentMethod: value ?? '', page: 1 }))
                        }
                        className="w-full sm:w-[200px]"
                    /> */}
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
                                        ? 'No accounts match these filters.'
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
        </Flex>
    );
};

export default PostpaidAccounts;
