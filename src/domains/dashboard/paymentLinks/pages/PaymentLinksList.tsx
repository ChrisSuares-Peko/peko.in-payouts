import { SearchOutlined } from '@ant-design/icons';
import { Button, DatePicker, Flex, Input, Select, Skeleton, Tag, Typography } from 'antd';
import type { Dayjs } from 'dayjs';

import GenericTable, { GenericColumns } from '@components/atomic/GenericTable';
import { formatCompleteDate } from '@utils/dateFormat';
import { formatNumberWithLocalStringWithoutDecimalPoint } from '@utils/priceFormat';

import useGetPaymentLinksList, { PAYMENT_LINKS_PAGE_SIZE } from '../hooks/useGetPaymentLinksList';
import usePaymentLinkListFilters from '../hooks/usePaymentLinkListFilters';
import { PaymentLinkFilterOption, PaymentLinkListItem } from '../types/paymentLinkTypes';

const { RangePicker } = DatePicker;

const ALL_STATUSES = 'all_statuses';
const ALL_TYPES = 'all_types';

const STATUS_STYLES: Record<string, { color: string; background: string }> = {
    PENDING: { color: '#2563EB', background: '#EFF6FF' },
    PARTIALLY_PAID: { color: '#D97706', background: '#FFFBEB' },
    SUCCESS: { color: '#16A34A', background: '#F0FDF4' },
    CANCELLED: { color: '#DC2626', background: '#FEF2F2' },
    EXPIRED: { color: '#6B7280', background: '#F3F4F6' },
};
const DEFAULT_STATUS_STYLE = { color: '#374151', background: '#F3F4F6' };

const columns: GenericColumns<PaymentLinkListItem> = [
    {
        title: 'Payment Link Id',
        dataIndex: 'transactionId',
        key: 'transactionId',
        width: 160,
        neverFold: true,
        render: (value: string | null) => (
            <Typography.Text className="text-sm font-medium">{value || '—'}</Typography.Text>
        ),
    },
    {
        title: 'Created At',
        dataIndex: 'createdAt',
        key: 'createdAt',
        width: 210,
        render: (value: string) => (
            <Typography.Text className="text-sm text-gray-500">
                {formatCompleteDate(value)}
            </Typography.Text>
        ),
    },
    {
        title: 'Amount',
        dataIndex: 'amount',
        key: 'amount',
        width: 120,
        render: (value: number) => (
            <Typography.Text className="text-sm font-medium">
                ₹{formatNumberWithLocalStringWithoutDecimalPoint(value)}
            </Typography.Text>
        ),
    },
    {
        title: 'Customer',
        dataIndex: 'customerName',
        key: 'customerName',
        width: 150,
        render: (value: string | null) => (
            <Typography.Text className="text-sm">{value || 'N/A'}</Typography.Text>
        ),
    },
    {
        title: 'Payment Link',
        dataIndex: 'paymentLink',
        key: 'paymentLink',
        width: 220,
        render: (value: string | null) =>
            value ? (
                <Typography.Link
                    href={value}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm"
                >
                    {value}
                </Typography.Link>
            ) : (
                <Typography.Text className="text-sm">—</Typography.Text>
            ),
    },
    {
        title: 'Status',
        dataIndex: 'status',
        key: 'status',
        width: 130,
        render: (value: string, record: PaymentLinkListItem) => (
            <Tag
                bordered={false}
                className="rounded-md text-xs font-medium"
                style={STATUS_STYLES[value] ?? DEFAULT_STATUS_STYLE}
            >
                {record.statusLabel || value}
            </Tag>
        ),
    },
    {
        title: 'Reference Id',
        dataIndex: 'referenceId',
        key: 'referenceId',
        width: 280,
        render: (value: string | null) => (
            <Typography.Text className="text-sm">{value || '—'}</Typography.Text>
        ),
    },
];

const prefixedOptions = (options: PaymentLinkFilterOption[], prefix: string) =>
    options.map(option => ({ value: option.value, label: `${prefix}${option.label}` }));

const PaymentLinksList = () => {
    const {
        isLoading,
        links,
        total,
        page,
        setPage,
        search,
        changeSearch,
        statusFilter,
        changeStatusFilter,
        typeFilter,
        changeTypeFilter,
        dateRange,
        changeDateRange,
    } = useGetPaymentLinksList();
    const { statusOptions, typeOptions, filtersLoading } = usePaymentLinkListFilters();

    const handleDateRangeChange = (dates: [Dayjs | null, Dayjs | null] | null) => {
        changeDateRange(dates?.[0] && dates[1] ? [dates[0], dates[1]] : null);
    };

    return (
        <Flex vertical gap={20} className="p-4 md:p-6">
            <Flex vertical gap={4}>
                <Typography.Title level={3} className="!mb-0 !font-bold">
                    Payment Links
                </Typography.Title>
                <Typography.Text className="text-gray-500">
                    View and manage every payment link you&apos;ve created
                </Typography.Text>
            </Flex>

            <Flex justify="space-between" align="center" wrap="wrap" gap={12}>
                {filtersLoading ? (
                    <Skeleton.Input active className="!min-w-64" />
                ) : (
                    <Flex gap={8} wrap="wrap">
                        {[{ value: '', label: 'All' }, ...statusOptions].map(option => {
                            const selected = option.value === statusFilter;
                            return (
                                <Button
                                    key={option.value || 'all'}
                                    shape="round"
                                    type={selected ? 'primary' : 'text'}
                                    danger={selected}
                                    aria-pressed={selected}
                                    onClick={() => changeStatusFilter(option.value)}
                                    className={
                                        selected
                                            ? '!font-medium'
                                            : '!font-medium !text-gray-500 hover:!bg-gray-100'
                                    }
                                >
                                    {option.label}
                                </Button>
                            );
                        })}
                    </Flex>
                )}
                <Input
                    placeholder="Search in Payment Link Id"
                    prefix={<SearchOutlined className="text-gray-400" />}
                    className="w-full sm:w-64"
                    value={search}
                    onChange={event => changeSearch(event.target.value)}
                    allowClear
                />
            </Flex>

            <Flex gap={12} wrap="wrap">
                {filtersLoading ? (
                    <>
                        <Skeleton.Input active className="!min-w-52" />
                        <Skeleton.Input active className="!min-w-48" />
                    </>
                ) : (
                    <>
                        <Select
                            aria-label="Payment link status"
                            className="w-full sm:w-56"
                            value={statusFilter || ALL_STATUSES}
                            onChange={value =>
                                changeStatusFilter(value && value !== ALL_STATUSES ? value : '')
                            }
                            options={[
                                { value: ALL_STATUSES, label: 'Payment Link Status: All' },
                                ...prefixedOptions(statusOptions, 'Payment Link Status: '),
                            ]}
                        />
                        <Select
                            aria-label="Payment link type"
                            className="w-full sm:w-48"
                            value={typeFilter || ALL_TYPES}
                            onChange={value =>
                                changeTypeFilter(value && value !== ALL_TYPES ? value : '')
                            }
                            options={[
                                { value: ALL_TYPES, label: 'Payment Link Type' },
                                ...typeOptions,
                            ]}
                        />
                    </>
                )}
                <RangePicker
                    className="w-full sm:w-64"
                    value={dateRange}
                    onChange={handleDateRangeChange}
                    format="DD/MM/YYYY"
                    placeholder={['Duration start', 'Duration end']}
                    allowClear
                />
            </Flex>

            <GenericTable
                columns={columns}
                dataSource={links}
                rowKey="id"
                loading={isLoading}
                pagination={{
                    current: page,
                    pageSize: PAYMENT_LINKS_PAGE_SIZE,
                    total,
                    onChange: setPage,
                }}
            />
        </Flex>
    );
};

export default PaymentLinksList;
