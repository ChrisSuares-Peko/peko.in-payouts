import { useEffect, useState } from 'react';

import {
    FileSearchOutlined,
    SafetyCertificateOutlined,
    SearchOutlined,
    WarningFilled,
} from '@ant-design/icons';
import { Button, Empty, Flex, Input, Pagination, Select, Tag, Tooltip, Typography } from 'antd';

import GenericTable from '@components/atomic/GenericTable';
import { useAppSelector } from '@src/hooks/store';
import useDebounceSearch from '@src/hooks/useDebounceSearch';
import { formattedDateOnly } from '@utils/dateFormat';
import { useFindRolesService } from '@utils/findRolesService';

import KybStatusTag from './KybStatusTag';
import PaymentLinksKybDrawer from './PaymentLinksKybDrawer';
import PaymentLinksKybOverview from './PaymentLinksKybOverview';
import { kybStatusMeta } from './statusMeta';
import usePaymentLinksKybApplications from '../../hooks/paymentLinksKyb/usePaymentLinksKybApplications';
import {
    PaymentLinksKybFilters,
    PaymentLinksKybRow,
    PaymentLinksKybStatus,
} from '../../types/paymentLinksKyb';

const PAYMENT_LINKS_KYB_SERVICE = 'Payment Links KYB';

const initialFilters: PaymentLinksKybFilters = {
    searchText: '',
    status: '',
    page: 1,
    itemsPerPage: 10,
};

const NotSet = ({ text }: { text: string }) => (
    <Typography.Text className="text-xs italic text-textGreyLight">{text}</Typography.Text>
);

const PaymentLinksKyb = () => {
    const [filters, setFilters] = useState(initialFilters);
    const [selectedId, setSelectedId] = useState<number | null>(null);
    const [drawerOpen, setDrawerOpen] = useState(false);
    const { searchText, updateSearchText } = useDebounceSearch(setFilters);

    const { services } = useAppSelector(state => state.reducer.services) ?? {};
    const service = useFindRolesService(services?.data, PAYMENT_LINKS_KYB_SERVICE);
    const canUpdate = service?.update === true;

    const { rows, count, isLoading, loadFailed, summary, summaryLoading, reload, refresh } =
        usePaymentLinksKybApplications(filters);
    const hasActiveFilters = Boolean(filters.searchText || filters.status);
    const lastPage = Math.max(1, Math.ceil(count / filters.itemsPerPage));

    useEffect(() => {
        if (!isLoading && !loadFailed && filters.page > lastPage) {
            setFilters(previous => ({ ...previous, page: lastPage }));
        }
    }, [isLoading, loadFailed, filters.page, lastPage]);

    const statusOptions = summary
        ? (Object.keys(summary) as PaymentLinksKybStatus[]).map(status => ({
              value: status,
              label: kybStatusMeta(status).label,
          }))
        : [];

    const selectStatus = (status: PaymentLinksKybStatus | '') =>
        setFilters(previous => ({ ...previous, status, page: 1 }));

    const openApplication = (row: PaymentLinksKybRow) => {
        setSelectedId(row.credentialId);
        setDrawerOpen(true);
    };

    const columns = [
        {
            title: 'Corporate',
            key: 'corporate',
            width: 240,
            render: (_: unknown, row: PaymentLinksKybRow) => {
                const name = row.companyName || row.contactPersonName || 'Unnamed corporate';
                return (
                    <Flex vertical className="max-w-[240px]">
                        <Typography.Text
                            ellipsis={{ tooltip: name }}
                            className="font-medium text-textHeadings"
                        >
                            {name}
                        </Typography.Text>
                        {row.accountNumber && (
                            <Typography.Text className="text-xs text-textGreyLight">
                                {row.accountNumber}
                            </Typography.Text>
                        )}
                        {row.email && (
                            <Typography.Text
                                ellipsis={{ tooltip: row.email }}
                                className="text-xs text-textGreyLight"
                            >
                                {row.email}
                            </Typography.Text>
                        )}
                    </Flex>
                );
            },
        },
        {
            title: 'Entity Type',
            dataIndex: 'businessTypeLabel',
            key: 'businessTypeLabel',
            width: 180,
            render: (label: string | null) =>
                label ? <Typography.Text>{label}</Typography.Text> : <NotSet text="Not chosen" />,
        },
        {
            title: 'Status',
            dataIndex: 'status',
            key: 'status',
            width: 150,
            render: (status: PaymentLinksKybStatus, row: PaymentLinksKybRow) => (
                <Flex align="center" gap={6}>
                    <KybStatusTag status={status} />
                    {status === 'UNDER_REVIEW' && row.vendorEmailStatus === false && (
                        <Tooltip title="The email to the payment partner did not go out. Open the application to retry.">
                            <WarningFilled
                                className="text-sm text-warning"
                                aria-label="Vendor email not sent"
                            />
                        </Tooltip>
                    )}
                </Flex>
            ),
        },
        {
            title: 'KYB Reference',
            dataIndex: 'kybReference',
            key: 'kybReference',
            width: 170,
            render: (reference: string | null) =>
                reference ? (
                    <Typography.Text copyable={{ text: reference }} className="font-mono text-sm">
                        {reference}
                    </Typography.Text>
                ) : (
                    <NotSet text="Not submitted" />
                ),
        },
        {
            title: 'API Keys',
            dataIndex: 'credentialsConfigured',
            key: 'credentialsConfigured',
            width: 120,
            render: (configured: boolean) =>
                configured ? (
                    <Tag bordered={false} color="success" className="!m-0 !rounded-full">
                        Configured
                    </Tag>
                ) : (
                    <NotSet text="Not added" />
                ),
        },
        {
            title: 'Submitted',
            dataIndex: 'submittedAt',
            key: 'submittedAt',
            width: 150,
            render: (submittedAt: string | null) =>
                submittedAt ? (
                    <Typography.Text className="text-sm">
                        {formattedDateOnly(new Date(submittedAt))}
                    </Typography.Text>
                ) : (
                    <NotSet text="Not submitted" />
                ),
        },
        {
            title: 'Action',
            key: 'action',
            width: 110,
            render: (_: unknown, row: PaymentLinksKybRow) => (
                <Button
                    size="small"
                    icon={<FileSearchOutlined />}
                    aria-label={`Review ${row.companyName || row.credentialId}`}
                    onClick={() => openApplication(row)}
                >
                    Review
                </Button>
            ),
        },
    ];

    const emptyText = loadFailed ? (
        <Empty
            image={Empty.PRESENTED_IMAGE_SIMPLE}
            description="We could not load the applications."
        >
            <Button onClick={reload}>Try Again</Button>
        </Empty>
    ) : (
        <Empty
            image={Empty.PRESENTED_IMAGE_SIMPLE}
            description={
                hasActiveFilters
                    ? 'No applications match your filters.'
                    : 'No corporate has started business verification yet.'
            }
        />
    );

    return (
        <Flex vertical gap={20}>
            <Flex align="center" gap={12}>
                <Flex
                    align="center"
                    justify="center"
                    className="size-10 shrink-0 rounded-xl bg-bgIconCard"
                >
                    <SafetyCertificateOutlined className="text-xl text-brandColor" />
                </Flex>
                <Flex vertical gap={2}>
                    <Typography.Title level={4} className="!mb-0">
                        Payment Links KYB
                    </Typography.Title>
                    <Typography.Text className="text-sm text-textBody">
                        Review the documents corporates upload, send them to the payment partner,
                        and add the API keys that switch on Payment Links.
                    </Typography.Text>
                </Flex>
            </Flex>

            <PaymentLinksKybOverview
                summary={summary}
                loading={summaryLoading}
                activeStatus={filters.status}
                onSelectStatus={selectStatus}
            />

            <Flex vertical className="rounded-2xl border border-borderCard bg-white p-4 sm:p-6">
                <Flex
                    gap={12}
                    wrap
                    align="center"
                    justify="space-between"
                    className="border-b border-borderDivider pb-4"
                >
                    <Flex gap={12} wrap align="center" className="w-full sm:w-auto">
                        <Input
                            allowClear
                            prefix={<SearchOutlined className="text-textGreyColor" />}
                            placeholder="Search by company, account number or KYB reference"
                            value={searchText}
                            onChange={updateSearchText}
                            maxLength={100}
                            className="w-full sm:w-80"
                        />
                        <Select<PaymentLinksKybStatus>
                            allowClear
                            placeholder="Filter by status"
                            options={statusOptions}
                            disabled={!summary}
                            value={filters.status || undefined}
                            onChange={value => selectStatus(value || '')}
                            className="w-full sm:w-44"
                        />
                    </Flex>
                    {!isLoading && !loadFailed && (
                        <Tag
                            bordered={false}
                            className="!m-0 !rounded-full bg-bgLightGray px-3 py-1 text-xs font-medium text-textGreyColor"
                        >
                            {count} {count === 1 ? 'application' : 'applications'}
                        </Tag>
                    )}
                </Flex>

                <Flex vertical className="pt-4">
                    <GenericTable
                        columns={columns}
                        dataSource={rows}
                        loading={isLoading}
                        rowKey="credentialId"
                        locale={{ emptyText }}
                    />
                    {count > filters.itemsPerPage && (
                        <Flex justify="end" className="pt-4">
                            <Pagination
                                current={filters.page}
                                pageSize={filters.itemsPerPage}
                                total={count}
                                showSizeChanger={false}
                                onChange={page => setFilters(previous => ({ ...previous, page }))}
                            />
                        </Flex>
                    )}
                </Flex>
            </Flex>

            <PaymentLinksKybDrawer
                credentialId={selectedId}
                open={drawerOpen}
                canUpdate={canUpdate}
                onClose={() => setDrawerOpen(false)}
                onChanged={refresh}
            />
        </Flex>
    );
};

export default PaymentLinksKyb;
