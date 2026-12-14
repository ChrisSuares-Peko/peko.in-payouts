import React, { useState, useMemo, useCallback, useEffect } from 'react';

import { ScheduleOutlined } from '@ant-design/icons';
import { Button, Flex, Row, Typography, Tabs, Col } from 'antd';
import { TabsProps } from 'antd/lib';
import dayjs from 'dayjs';
import { Link, useLocation, useNavigate } from 'react-router-dom';

import {
    canUseSchedulingReports,
    SCHEDULING_REPORTS_LABEL,
    SCHEDULING_REPORTS_TAB_SLUG,
    schedulingReportsPath,
} from '@src/domains/dashboard/settings/utils/schedulingReports';
import { useAppSelector } from '@src/hooks/store';
// import useScreenSize from '@src/hooks/useScreenSize';
import { checkSubServiceAccessCorporate } from '@utils/checkAccess';

import AccountingExportTab from '../accountingExport/components/AccountingExportTab';
import { ACCOUNTING_EXPORT_PERMISSION } from '../accountingExport/utils/access';
import {
    ACCOUNTING_EXPORT_TAB_KEY,
    ACCOUNTING_EXPORT_TAB_SLUG,
} from '../accountingExport/utils/tabs';
import AllTransactionsTab from '../allTransactions/components/AllTransactionsTab';
import {
    ALL_TRANSACTIONS_ACCESS_LABEL,
    ALL_TRANSACTIONS_TAB_KEY,
    ALL_TRANSACTIONS_TAB_SLUG,
} from '../allTransactions/constants';
import BillsTab from '../bills/components/BillsTab';
// import ReportTables from '../components/ReportTables';
// import SubscriptionReportTables from '../components/SubscriptionReportTables';
import { useGetCashbackData } from '../hooks/useGetCashbackData';
import { useGetCategories } from '../hooks/useGetCategories';
// import { useGetReportsApi } from '../hooks/useGetReportsApi';
// import { useGetSubscription } from '../hooks/useGetSubscription';
// import { useSubscriptionApi } from '../hooks/useSubscriptionApi';

const { Text } = Typography;

const BILLS_TAB_KEY = 'bills';

const SUB_USER_TAB_KEYS = [ALL_TRANSACTIONS_TAB_KEY];

const TAB_ACCESS_LABELS: Record<string, string> = {
    [ALL_TRANSACTIONS_TAB_KEY]: ALL_TRANSACTIONS_ACCESS_LABEL,
    // '1': 'Transactions',
    // '4': 'Subscription Transactions',
    [BILLS_TAB_KEY]: 'Bills',
    [ACCOUNTING_EXPORT_TAB_KEY]: ACCOUNTING_EXPORT_PERMISSION.label,
};

const TAB_SLUGS: Record<string, string> = {
    [ALL_TRANSACTIONS_TAB_SLUG]: ALL_TRANSACTIONS_TAB_KEY,
    // transactions: '1',
    // 'subscription-transactions': '4',
    bills: BILLS_TAB_KEY,
    [ACCOUNTING_EXPORT_TAB_SLUG]: ACCOUNTING_EXPORT_TAB_KEY,
};

const Reports: React.FC = () => {
    // const { md } = useScreenSize();
    // const size = md ? 'large' : 'small';
    const today = dayjs();
    const todayFormatted = today.format('YYYY-MM-DD');
    const lastMonthSameDate = today.subtract(1, 'month').format('YYYY-MM-DD');
    // Memoize initialValues to avoid re-creation on every render
    const location = useLocation();
    const navigate = useNavigate();
    // const deepLinkAccessKey = (location.state as { accessKey?: string } | null)?.accessKey || '';
    const activeTabFromState = (location.state as { activeTab?: string } | null)?.activeTab;
    const activeTabFromQuery = new URLSearchParams(location.search).get('activeTab');
    const [activeTabKey, setActiveTabKey] = useState<string>(
        () =>
            activeTabFromState ||
            (activeTabFromQuery ? TAB_SLUGS[activeTabFromQuery] || activeTabFromQuery : '') ||
            ALL_TRANSACTIONS_TAB_KEY
    );

    useEffect(() => {
        if (activeTabFromQuery === SCHEDULING_REPORTS_TAB_SLUG) {
            navigate(schedulingReportsPath(), { replace: true });
        }
    }, [activeTabFromQuery, navigate]);

    const initialValues = useMemo(
        () => ({
            searchText: '',
            category: '',
            accessKey: '',
            sort: 'DESC',
            page: 1,
            itemsPerPage: 10,
            filter: '',
            from: lastMonthSameDate,
            to: todayFormatted,
            sortField: '',
        }),
        [todayFormatted, lastMonthSameDate]
    );

    // const [transactionFilters, setTransactionFilters] = useState(() => ({
    //     ...initialValues,
    //     accessKey: deepLinkAccessKey,
    // }));
    const [cashbackFilters, setCashbackFilters] = useState(initialValues);
    // const [subscriptionFilters, setSubscriptionFilters] = useState(initialValues);
    const { category } = useGetCategories();
    // const { orderCount, orderData, orderLoading, initailLoader } = useGetReportsApi(
    //     transactionFilters.searchText,
    //     transactionFilters.category,
    //     transactionFilters.sort,
    //     transactionFilters.page,
    //     transactionFilters.itemsPerPage,
    //     transactionFilters.filter,
    //     transactionFilters.from,
    //     transactionFilters.to,
    //     transactionFilters.sortField,
    //     transactionFilters.accessKey
    // );
    // const handleFilterChange = (newFilterValue: string) => {
    //     setTransactionFilters(prevFilters => {
    //         // Only update filters if the value has changed
    //         if (prevFilters.filter !== newFilterValue) {
    //             return {
    //                 ...prevFilters,
    //                 filter: newFilterValue,
    //             };
    //         }
    //         return prevFilters; // No change, avoid re-render
    //     });
    // };
    useGetCashbackData(
        cashbackFilters.searchText,
        cashbackFilters.category,
        cashbackFilters.sort,
        cashbackFilters.page,
        cashbackFilters.itemsPerPage,
        cashbackFilters.filter,
        cashbackFilters.from,
        cashbackFilters.to,
        cashbackFilters.sortField
    );

    // const { subscription } = useGetSubscription();

    // const { subscriptionCount, subscriptionData, subscriptionLoading } = useSubscriptionApi(
    //     subscriptionFilters.searchText,
    //     subscriptionFilters.category,
    //     subscriptionFilters.sort,
    //     subscriptionFilters.page,
    //     subscriptionFilters.itemsPerPage,
    //     subscriptionFilters.filter,
    //     subscriptionFilters.from,
    //     subscriptionFilters.to,
    //     subscriptionFilters.sortField
    // );

    // const handleSubscriptionFilterChange = (newFilterValue: string) => {
    //     setSubscriptionFilters(prevFilters => {
    //         // Only update filters if the value has changed
    //         if (prevFilters.filter !== newFilterValue) {
    //             return {
    //                 ...prevFilters,
    //                 filter: newFilterValue,
    //             };
    //         }
    //         return prevFilters; // No change, avoid re-render
    //     });
    // };
    let items: TabsProps['items'] = useMemo(
        () => [
            {
                key: ALL_TRANSACTIONS_TAB_KEY,
                label: 'All Transactions',
                children: (
                    <AllTransactionsTab
                        initialFrom={initialValues.from}
                        initialTo={initialValues.to}
                        categories={category}
                    />
                ),
            },
            // {
            //     key: '1',
            //     label: 'Transactions',
            //     children: (
            //         <ReportTables
            //             data={orderData}
            //             count={orderCount}
            //             isLoading={orderLoading}
            //             title="Transactions"
            //             category={category}
            //             filter={transactionFilters}
            //             setFilter={setTransactionFilters}
            //             handleFilterChange={handleFilterChange}
            //             initalStartDate={initialValues.from}
            //             initalEndDate={initialValues.to}
            //             initialValues={initialValues}
            //         />
            //     ),
            // },
            // {
            //     key: '2',
            //     label: 'Cashbacks',
            //     children: (
            //         <ReportTables
            //             handleFilterChange={handleFilterChange}
            //             data={cashbackdata}
            //             count={cashbackCount}
            //             isLoading={cashbackLoading}
            //             title="Cashbacks"
            //             category={category}
            //             filter={cashbackFilters}
            //             setFilter={setCashbackFilters}
            //             initalStartDate={initialValues.from}
            //             initalEndDate={initialValues.to}
            //             initialValues={initialValues}
            //             isCashbackTable
            //         />
            //     ),
            // },
            // {
            //     key: '4',
            //     label: 'Subscription Transactions',
            //     children: (
            //         <SubscriptionReportTables
            //             data={subscriptionData}
            //             count={subscriptionCount}
            //             isLoading={subscriptionLoading}
            //             title="Subscriptions"
            //             subscription={subscription}
            //             filter={subscriptionFilters}
            //             setFilter={setSubscriptionFilters}
            //             handleFilterChange={handleSubscriptionFilterChange}
            //             initalStartDate={initialValues.from}
            //             initalEndDate={initialValues.to}
            //             initialValues={initialValues}
            //         />
            //     ),
            // },
            {
                key: BILLS_TAB_KEY,
                label: 'Bills',
                children: (
                    <BillsTab initialFrom={initialValues.from} initialTo={initialValues.to} />
                ),
            },
            {
                key: ACCOUNTING_EXPORT_TAB_KEY,
                label: (
                    <span className="inline-flex items-start gap-1">
                        Accounting Export
                        <sup className="text-[10px] font-semibold uppercase tracking-wide text-danger">
                            New
                        </sup>
                    </span>
                ),
                children: <AccountingExportTab />,
            },
        ],
        [
            // orderData,
            // orderCount,
            // orderLoading,
            // cashbackCount,
            // cashbackFilters,
            // cashbackLoading,
            // cashbackdata,
            category,
            initialValues,
            // subscription,
            // subscriptionCount,
            // subscriptionData,
            // subscriptionFilters,
            // subscriptionLoading,
            // transactionFilters,
        ]
    );

    const handleTabChange = useCallback(
        (activeKey: string) => {
            setActiveTabKey(activeKey);
            // if (activeKey === '1') {
            //     setTransactionFilters(prev => ({
            //         ...prev,
            //         ...initialValues,
            //     }));
            // } else
            if (activeKey === '2') {
                setCashbackFilters(prev => ({
                    ...prev,
                    ...initialValues,
                }));
            }
            // else if (activeKey === '4') {
            //     setSubscriptionFilters(prev => ({
            //         ...prev,
            //         ...initialValues,
            //     }));
            // }
        },
        [initialValues]
    );

    const { user } = useAppSelector(state => state.reducer.user);
    const focusLabel = useAppSelector(state => state.reducer.focusMode.label);
    if (user?.roleName === 'corporate sub user') {
        items = items.filter(item => SUB_USER_TAB_KEYS.includes(String(item.key)));
    }

    const filteredItems = useMemo(
        () =>
            items.filter(item =>
                checkSubServiceAccessCorporate('Reports', TAB_ACCESS_LABELS[String(item.key)] ?? '')
            ),
        [items]
    );

    useEffect(() => {
        if (filteredItems.length > 0 && !filteredItems.some(item => item.key === activeTabKey)) {
            setActiveTabKey(String(filteredItems[0].key));
        }
    }, [filteredItems, activeTabKey]);

    const showSchedulingReports = canUseSchedulingReports();

    return (
        <Row>
            <Col span={24}>
                {/* {initailLoader ? (
                    <>
                        <Text className="text-lg font-medium sm:text-xl">Reports</Text>
                        <Skeleton paragraph={{ rows: 12 }} className="mt-16" />
                    </>
                ) : ( */}
                <Flex vertical gap={20}>
                    {!focusLabel && (
                        <Flex justify="space-between" align="center" wrap gap={12}>
                            <Text className="text-lg font-medium sm:text-xl">Reports</Text>
                            {showSchedulingReports && (
                                <Link to={schedulingReportsPath()}>
                                    <Button icon={<ScheduleOutlined />}>
                                        {SCHEDULING_REPORTS_LABEL}
                                    </Button>
                                </Link>
                            )}
                        </Flex>
                    )}
                    <Tabs
                        // size={size}
                        activeKey={activeTabKey}
                        items={filteredItems}
                        onChange={handleTabChange}
                        renderTabBar={focusLabel ? () => <span className="hidden" /> : undefined}
                    />
                </Flex>
                {/* )} */}
            </Col>
        </Row>
    );
};

export default Reports;
