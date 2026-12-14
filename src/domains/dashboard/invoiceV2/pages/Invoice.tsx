import React, { useMemo, useState } from 'react';

import {
    DownloadOutlined,
    PlusOutlined,
    SearchOutlined,
    StopOutlined,
    SyncOutlined,
} from '@ant-design/icons';
import { Badge, Button, DatePicker, Dropdown, Flex, Grid, Input, Switch, Typography } from 'antd';
import { Content } from 'antd/es/layout/layout';
import type { FilterValue, SorterResult } from 'antd/es/table/interface';
import dayjs, { Dayjs } from 'dayjs';
import { useNavigate } from 'react-router-dom';

import GenericTable from '@components/atomic/GenericTable';
import TypographyText from '@components/atomic/typography/typographyText';
import useDebounceSearch from '@src/hooks/useDebounceSearch';
import { paths } from '@src/routes/paths';

import emptyWalletImg from '../assets/icons/empty-wallet.svg';
import moneySendImg from '../assets/icons/money-send2.svg';
import statusUpImg from '../assets/icons/status-up2.svg';
import CancelDocumentModal from '../components/cancelledInvoices/CancelDocumentModal';
import MakeRecurringModal from '../components/general/MakeRecurringModal';
import MarkAsPaidModal from '../components/invoice/MarkAsPaidModal';
import StatCard from '../components/shared/StatCard';
import StatCardsSkeleton from '../components/shared/StatCardsSkeleton';
import { KPI_COLORS } from '../constants/dashboard';
import { useCancelledInvoiceCount } from '../hooks/cancelledInvoices/useCancelledInvoices';
import useInvoiceExport from '../hooks/invoice/useInvoiceExport';
import useInvoice from '../hooks/useInvoice';
import { StatCardItem } from '../types';
import { InvoiceRow } from '../types/invoice';
import { formatAmount } from '../utils/helperFunctions';
import getInvoiceColumns, { TABLE_HEADER_STYLE } from '../utils/table_column/invoiceColumns';

const Invoice: React.FC = () => {
    const navigate = useNavigate();
    const screens = Grid.useBreakpoint();
    const isMobile = !screens.md;
    const isTablet = !!screens.md && !screens.xl;
    const [filters, setFilters] = useState({
        searchText: '',
        page: 1,
        itemsPerPage: 10,
        sort: 'DESC' as 'ASC' | 'DESC',
        sortField: '',
        startDate: '',
        endDate: '',
        status: '',
        includeCreditNotes: false,
    });
    const { exportInvoices, exportingFormat } = useInvoiceExport(filters);
    const { searchText, updateSearchText } = useDebounceSearch(setFilters);
    const {
        invoiceList,
        stats,
        isLoading,
        isStatsLoading,
        isMarkingPaid,
        markAsPaid,
        refreshInvoices,
    } = useInvoice(filters);
    const { cancelledCount, refetchCancelledCount } = useCancelledInvoiceCount();
    const [cancellingInvoice, setCancellingInvoice] = useState<InvoiceRow | null>(null);
    const [payingInvoice, setPayingInvoice] = useState<InvoiceRow | null>(null);
    const [recurringInvoice, setRecurringInvoice] = useState<InvoiceRow | null>(null);

    const invoiceStats = useMemo<StatCardItem[]>(
        () => [
            {
                id: 'total',
                value: String(stats?.totalInvoices || 0),
                label: 'Total Invoices (all time)',
                bgColor: KPI_COLORS.total,
                icon: statusUpImg,
            },
            {
                id: 'received',
                value: formatAmount(stats?.totalReceived || 0),
                label: 'Amount Received (all time)',
                bgColor: KPI_COLORS.received,
                icon: moneySendImg,
            },
            {
                id: 'outstanding',
                value: formatAmount(stats?.outstandingAmount || 0),
                label: 'Outstanding Amount (all time)',
                bgColor: KPI_COLORS.outstanding,
                icon: emptyWalletImg,
            },
        ],
        [stats]
    );

    const handleDateRange = (_: any, [start, end]: [string, string]) => {
        setFilters(prev => ({
            ...prev,
            startDate: start || '',
            endDate: end || '',
            page: 1,
        }));
    };

    const handleTableChange = (
        _: any,
        tableFilters: Record<string, FilterValue | null>,
        sorter: SorterResult<InvoiceRow> | SorterResult<InvoiceRow>[]
    ) => {
        const s = Array.isArray(sorter) ? sorter[0] : sorter;
        const statusValues = tableFilters?.status as string[] | null;
        setFilters(prev => ({
            ...prev,
            sortField: (s?.field as string) || '',
            sort: s?.order === 'ascend' ? 'ASC' : 'DESC',
            status: statusValues?.join(',') || '',
            page: 1,
        }));
    };

    const handleCancelInvoice = (row: InvoiceRow) => {
        setCancellingInvoice(row);
    };

    const handleViewInvoice = (id: string) => {
        navigate(`/${paths.invoice.index}/${paths.invoice.invoicedetails.replace(':id', id)}`);
    };

    const handleViewCreditNote = (id: string) => {
        navigate(`/${paths.invoice.index}/${paths.invoice.creditNoteDetails.replace(':id', id)}`);
    };

    const statusFilter = filters.status ? filters.status.split(',') : [];
    const rangePickerValue =
        filters.startDate && filters.endDate
            ? ([dayjs(filters.startDate), dayjs(filters.endDate)] as [Dayjs, Dayjs])
            : null;
    const columns = getInvoiceColumns(
        (row: InvoiceRow) =>
            navigate(`/${paths.invoice.index}/${paths.invoice.edit.replace(':id', row.id)}`),
        handleCancelInvoice,
        handleViewInvoice,
        statusFilter.length ? statusFilter : undefined,
        (row: InvoiceRow) => setRecurringInvoice(row),
        (row: InvoiceRow) => setPayingInvoice(row),
        (row: InvoiceRow) =>
            navigate(`/${paths.invoice.index}/${paths.invoice.create}?duplicateFrom=${row.id}`),
        // Opens the invoice on its Reminders section, where a reminder is set up / sent.
        (row: InvoiceRow) =>
            navigate(
                `/${paths.invoice.index}/${paths.invoice.invoicedetails.replace(':id', row.id)}#reminders`
            ),
        handleViewCreditNote
    );

    return (
        <Content className="px-0">
            <Flex justify="space-between" align="center" gap={12} wrap="wrap" className="mt-4 mb-6">
                <TypographyText className="text-[#101828] text-xl font-semibold leading-7">
                    All Invoices
                </TypographyText>
                <Flex gap={8} wrap="wrap">
                    <Badge count={cancelledCount} size="small" overflowCount={99}>
                        <Button
                            icon={<StopOutlined />}
                            className="h-9 w-full sm:w-auto px-4 font-medium text-sm rounded-lg"
                            onClick={() =>
                                navigate(
                                    `/${paths.invoice.index}/${paths.invoice.cancelledInvoices}`
                                )
                            }
                        >
                            Cancelled Invoices
                        </Button>
                    </Badge>
                    <Button
                        icon={<SyncOutlined />}
                        className="h-9 w-full sm:w-auto px-4 font-medium text-sm rounded-lg"
                        onClick={() =>
                            navigate(`/${paths.invoice.index}/${paths.invoice.recurring}`)
                        }
                    >
                        Recurring Invoices
                    </Button>
                    <Button
                        type="primary"
                        icon={<PlusOutlined />}
                        className="h-9 w-full sm:w-auto px-4 bg-brandColor border-brandColor text-white font-medium text-sm rounded-lg hover:bg-brandColor"
                        onClick={() => navigate(`/${paths.invoice.index}/${paths.invoice.create}`)}
                    >
                        Create Invoice
                    </Button>
                </Flex>
            </Flex>

            <Flex gap={16} wrap="wrap" className="mb-6">
                {isStatsLoading ? (
                    <StatCardsSkeleton count={3} verticalOnMobile={isMobile} />
                ) : (
                    <Flex vertical={isMobile} gap={16} wrap="wrap" className="w-full">
                        {invoiceStats.map(s => (
                            <StatCard key={s.id} {...s} />
                        ))}
                    </Flex>
                )}
            </Flex>

            <Flex vertical gap={20} className="pt-7">
                <Flex
                    vertical={isTablet || isMobile}
                    justify="space-between"
                    align={isTablet || isMobile ? 'stretch' : 'center'}
                    gap={12}
                >
                    <TypographyText className="text-[#101828] text-lg font-semibold leading-6">
                        Invoice List
                    </TypographyText>
                    <Flex
                        vertical={isMobile}
                        align="center"
                        gap={12}
                        wrap="wrap"
                        className="w-full md:w-auto"
                    >
                        <DatePicker.RangePicker
                            className="h-10 w-full md:w-auto rounded-lg border-[#E4E4E7]"
                            onChange={handleDateRange}
                            format="YYYY-MM-DD"
                            value={rangePickerValue}
                        />
                        <Input
                            prefix={<SearchOutlined className="text-[#CBD5E1]" />}
                            placeholder="Search Invoice..."
                            value={searchText}
                            onChange={updateSearchText}
                            className="w-full md:w-[260px] h-10 rounded-lg border-[#E4E4E7]"
                        />
                        <Flex align="center" gap={8} className="h-10">
                            <Switch
                                aria-label="Include credit notes"
                                size="small"
                                checked={filters.includeCreditNotes}
                                onChange={checked =>
                                    setFilters(prev => ({
                                        ...prev,
                                        includeCreditNotes: checked,
                                        page: 1,
                                    }))
                                }
                            />
                            <Typography.Text aria-hidden>Include credit notes</Typography.Text>
                        </Flex>
                        <Dropdown
                            trigger={['click']}
                            disabled={!!exportingFormat}
                            menu={{
                                items: [
                                    { key: 'excel', label: 'Excel (.xlsx)' },
                                    { key: 'csv', label: 'CSV (.csv)' },
                                ],
                                onClick: ({ key }) => exportInvoices(key as 'csv' | 'excel'),
                            }}
                        >
                            <Button
                                icon={<DownloadOutlined />}
                                loading={!!exportingFormat}
                                className="h-10 w-full md:w-auto px-4 font-medium text-sm rounded-lg"
                            >
                                Export
                            </Button>
                        </Dropdown>
                    </Flex>
                </Flex>

                <Flex
                    vertical
                    className="rounded-2xl overflow-hidden outline outline-1 outline-[#EFF1F4] [&>div:first-child]:hidden"
                >
                    {/* Search, filters and paging all run on the server. */}
                    <GenericTable
                        dataSource={invoiceList?.invoiceData ?? []}
                        columns={columns}
                        rowKey="id"
                        pagination={{
                            current: filters.page,
                            pageSize: filters.itemsPerPage,
                            total: invoiceList?.recordsTotal ?? 0,
                            showSizeChanger: true,
                            onChange: (page: number, itemsPerPage: number) =>
                                setFilters(prev => ({ ...prev, page, itemsPerPage })),
                        }}
                        className="w-full"
                        loading={isLoading}
                        onChange={handleTableChange}
                        components={{
                            header: {
                                cell: ({
                                    style,
                                    ...rest
                                }: React.ThHTMLAttributes<HTMLTableCellElement>) => (
                                    <th {...rest} style={{ ...style, ...TABLE_HEADER_STYLE }} />
                                ),
                            },
                        }}
                    />
                </Flex>
            </Flex>

            <MarkAsPaidModal
                invoice={payingInvoice}
                saving={isMarkingPaid}
                onClose={() => setPayingInvoice(null)}
                onConfirm={values =>
                    payingInvoice ? markAsPaid(payingInvoice.id, values) : Promise.resolve(false)
                }
            />

            <MakeRecurringModal
                open={!!recurringInvoice}
                onClose={() => setRecurringInvoice(null)}
                sourceInvoice={recurringInvoice}
            />

            <CancelDocumentModal
                open={!!cancellingInvoice}
                documentId={cancellingInvoice?.id ?? null}
                documentNumber={
                    cancellingInvoice
                        ? `${cancellingInvoice.prefix ?? ''}${cancellingInvoice.invoiceNumber}`
                        : undefined
                }
                documentType="INVOICE"
                onClose={() => setCancellingInvoice(null)}
                onCancelled={() => {
                    refreshInvoices();
                    refetchCancelledCount();
                }}
                onViewDocument={() => cancellingInvoice && handleViewInvoice(cancellingInvoice.id)}
            />
        </Content>
    );
};

export default Invoice;
