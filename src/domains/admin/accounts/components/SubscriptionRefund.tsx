import { useEffect, useState } from 'react';

import { ReloadOutlined } from '@ant-design/icons';
import { Button, Flex, Pagination, Tag, Tooltip, Typography } from 'antd';
import dayjs from 'dayjs';

import GenericTable from '@components/atomic/GenericTable';
import usePartnersForCorporate from '@src/domains/admin/users/hooks/usePartnersForCorporate';
import { useAppSelector } from '@src/hooks/store';
import { formattedDateOnly } from '@utils/dateFormat';
import { useFindRolesService } from '@utils/findRolesService';
import { formatNumberWithLocalString } from '@utils/priceFormat';

import SubscriptionRefundHeader from './SubscriptionRefundHeader';
import SubscriptionRefundModal from './SubscriptionRefundModal';
import SubscriptionUsagePanel from './SubscriptionUsagePanel';
import useFilter from '../hooks/useFilter';
import useGetCorporate from '../hooks/useGetCorporate';
import useSubscriptionRefund from '../hooks/useSubscriptionRefund';
import { RolePermissionAccessData, SubscriptionRow } from '../types/subscriptionRefund';

const KIND_LABEL: Record<string, { label: string; color: string }> = {
    ONE_TIME: { label: 'One-time', color: 'blue' },
    MANDATE: { label: 'Auto-renew', color: 'purple' },
    ADDON: { label: 'Add-on', color: 'gold' },
};

const SubscriptionRefund = () => {
    const todayFormatted = dayjs().format('YYYY-MM-DD');
    const initialFilters = {
        searchText: '',
        corporateId: '',
        partnerId: '',
        from: todayFormatted,
        to: todayFormatted,
        page: 1,
        itemsPerPage: 10,
    };
    const [filters, setFilters] = useState(initialFilters);
    const [search, setSearch] = useState<string>('');
    const { partnerData } = usePartnersForCorporate('');
    const handlePartnerChange = (value: string) => {
        setFilters(prev => ({ ...prev, partnerId: value || '', page: 1 }));
    };
    const {
        tableData,
        isLoading,
        count,
        refundSubscription,
        refreshStatus,
        fetchUsage,
        usage,
        usageLoading,
    } = useSubscriptionRefund(filters);
    const { corporateList } = useGetCorporate(search);
    const [accessPermission, setAccessPermission] = useState<RolePermissionAccessData>();
    const { services } = useAppSelector(state => state.reducer.services) ?? {};
    const service = useFindRolesService(services?.data, 'Subscription Refund');
    const [openModal, setOpenModal] = useState<boolean>(false);
    const [modalData, setModalData] = useState<SubscriptionRow | null>(null);
    const [refreshingId, setRefreshingId] = useState<number | null>(null);

    const corporateUserId = tableData?.[0]?.corporateUserId;

    useEffect(() => {
        if (service) {
            setAccessPermission(service);
        }
    }, [service]);

    useEffect(() => {
        if (filters.corporateId && corporateUserId) {
            fetchUsage(corporateUserId);
        }
    }, [filters.corporateId, corporateUserId, fetchUsage]);

    const {
        handleDateChange,
        handleSearch,
        handlePageChange,
        handleTableChange,
        handleChangeCorporate,
    } = useFilter({
        initalEndDate: initialFilters.to,
        initalStartDate: initialFilters.from,
        setFilters,
    });

    const columns = [
        {
            title: 'Corporate',
            dataIndex: 'corporateName',
            key: 'corporateName',
            width: 160,
            render: (_: any, record: SubscriptionRow) => (
                <Flex vertical gap={2}>
                    <Typography.Text>{record.corporateName || '-'}</Typography.Text>
                    <Typography.Text type="secondary">
                        {record.corporateUsername || ''}
                    </Typography.Text>
                </Flex>
            ),
        },
        {
            title: 'Transaction ID',
            dataIndex: 'corporateTxnId',
            key: 'corporateTxnId',
            width: 150,
            render: (corporateTxnId: string) => <Typography.Text>{corporateTxnId}</Typography.Text>,
        },
        {
            title: 'Plan',
            dataIndex: 'packageName',
            key: 'packageName',
            width: 190,
            render: (_: any, record: SubscriptionRow) => (
                <Flex vertical gap={4}>
                    <Typography.Text>{record.displayName || record.packageName}</Typography.Text>
                    <Flex gap={4} wrap="wrap">
                        <Tag color={KIND_LABEL[record.subscriptionKind]?.color}>
                            {KIND_LABEL[record.subscriptionKind]?.label || record.subscriptionKind}
                        </Tag>
                        <Tag>{record.billingType}</Tag>
                    </Flex>
                </Flex>
            ),
        },
        {
            title: 'Period',
            dataIndex: 'subscriptionStartDate',
            key: 'subscriptionStartDate',
            width: 180,
            render: (_: any, record: SubscriptionRow) => (
                <Typography.Text>
                    {record.subscriptionStartDate
                        ? formattedDateOnly(new Date(record.subscriptionStartDate))
                        : '-'}
                    {record.subscriptionEndDate
                        ? ` → ${formattedDateOnly(new Date(record.subscriptionEndDate))}`
                        : ''}
                </Typography.Text>
            ),
        },
        {
            title: 'Amount',
            dataIndex: 'amount',
            key: 'amount',
            width: 120,
            render: (amount: number) => (
                <Typography.Text>
                    ₹ {formatNumberWithLocalString(Number(amount || 0))}
                </Typography.Text>
            ),
        },
        {
            title: 'Status',
            dataIndex: 'status',
            key: 'status',
            width: 130,
            render: (status: string, record: SubscriptionRow) => {
                if (record.isRefunded) {
                    const refundStatus = record.refundStatus || 'INITIATED';
                    const norm = String(refundStatus).toUpperCase();
                    let color = 'processing';
                    if (norm === 'SUCCESS') color = 'green';
                    else if (norm === 'FAILED' || norm === 'CANCEL') color = 'red';
                    return <Tag color={color}>{`Refund: ${refundStatus}`}</Tag>;
                }
                const normalized = String(status).toUpperCase();
                let color = 'default';
                if (normalized === 'ACTIVE') color = 'green';
                else if (normalized === 'CANCELLED' || normalized === 'EXPIRED') color = 'red';
                return <Tag color={color}>{status}</Tag>;
            },
        },
        {
            title: 'Action',
            dataIndex: 'subscriptionId',
            key: 'subscriptionId',
            width: 110,
            render: (_: any, record: SubscriptionRow) => {
                if (record.isRefunded) {
                    if (record.isRefundFinal) {
                        return <Typography.Text type="secondary">—</Typography.Text>;
                    }
                    return (
                        <Button
                            size="small"
                            icon={<ReloadOutlined />}
                            loading={refreshingId === record.subscriptionId}
                            onClick={async () => {
                                setRefreshingId(record.subscriptionId);
                                await refreshStatus(record);
                                setRefreshingId(null);
                            }}
                        >
                            Refresh
                        </Button>
                    );
                }
                const disabled = !accessPermission?.update || !record.isRefundable;
                return (
                    <Tooltip
                        placement="rightTop"
                        title={
                            !accessPermission?.update
                                ? 'Sorry, you do not have permission to perform this action'
                                : ''
                        }
                    >
                        <Button
                            type="default"
                            size="small"
                            danger
                            disabled={disabled}
                            onClick={() => {
                                setModalData(record);
                                setOpenModal(true);
                            }}
                        >
                            Refund
                        </Button>
                    </Tooltip>
                );
            },
        },
    ];

    return (
        <>
            <SubscriptionRefundHeader
                searchCorporate={search}
                setSearchCorporate={setSearch}
                categoryDatas={corporateList}
                searchText={filters.searchText}
                from={filters.from}
                to={filters.to}
                partnerData={partnerData}
                partnerId={filters.partnerId}
                handlePartnerChange={handlePartnerChange}
                handleCategoryFilters={handleChangeCorporate}
                handleDateChange={handleDateChange}
                handleSearch={handleSearch}
            />

            <SubscriptionUsagePanel
                usage={usage}
                loading={usageLoading}
                corporateSelected={!!filters.corporateId}
            />

            <GenericTable
                rowKey={(record: SubscriptionRow) => record.subscriptionId}
                columns={columns}
                dataSource={tableData}
                pagination={false}
                loading={isLoading}
                onChange={handleTableChange}
            />
            <Pagination
                current={filters.page}
                size="default"
                className="pt-7 text-end"
                onChange={handlePageChange}
                total={count}
                showSizeChanger={false}
            />
            <SubscriptionRefundModal
                open={openModal}
                data={modalData}
                handleCancel={() => setOpenModal(false)}
                handleRefund={refundSubscription}
            />
        </>
    );
};

export default SubscriptionRefund;
