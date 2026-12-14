import React, { useState } from 'react';

import { SearchOutlined } from '@ant-design/icons';
import { DatePicker, Flex, Grid, Input } from 'antd';
import { Content } from 'antd/es/layout/layout';
import dayjs, { Dayjs } from 'dayjs';
import { useNavigate } from 'react-router-dom';

import GenericTable from '@components/atomic/GenericTable';
import TypographyText from '@components/atomic/typography/typographyText';
import useDebounceSearch from '@src/hooks/useDebounceSearch';
import { paths } from '@src/routes/paths';

import RestoreInvoiceModal from '../components/cancelledInvoices/RestoreInvoiceModal';
import { TABLE_HEADER_STYLE } from '../constants/style';
import { useCancelledInvoices } from '../hooks/cancelledInvoices/useCancelledInvoices';
import useRestoreInvoice from '../hooks/cancelledInvoices/useRestoreInvoice';
import { DocumentRowResponse } from '../types/documents';
import getCancelledInvoiceColumns from '../utils/table_column/cancelledInvoiceColumns';

const CancelledInvoices: React.FC = () => {
    const navigate = useNavigate();
    const screens = Grid.useBreakpoint();
    const isMobile = !screens.md;
    const [filters, setFilters] = useState({
        searchText: '',
        page: 1,
        itemsPerPage: 10,
        startDate: '',
        endDate: '',
    });
    const { searchText, updateSearchText } = useDebounceSearch(setFilters);
    const { cancelledList, isLoading, refetch } = useCancelledInvoices(filters);
    const { restoreTarget, isRestoring, openRestore, closeRestore, confirmRestore } =
        useRestoreInvoice(refetch);

    const handleDateRange = (_: any, [start, end]: [string, string]) => {
        setFilters(prev => ({ ...prev, startDate: start || '', endDate: end || '', page: 1 }));
    };

    const columns = getCancelledInvoiceColumns(
        (id: string) =>
            navigate(
                `/${paths.sales.index}/${paths.sales.invoices}/${paths.sales.invoicedetails.replace(':id', id)}`
            ),
        (row: DocumentRowResponse) =>
            openRestore({ id: row.id, number: `${row.prefix ?? ''}${row.invoiceNumber}` })
    );
    const rangePickerValue =
        filters.startDate && filters.endDate
            ? ([dayjs(filters.startDate), dayjs(filters.endDate)] as [Dayjs, Dayjs])
            : null;

    return (
        <Content className="px-0">
            <Flex vertical gap={4} className="mt-4 mb-6">
                <TypographyText className="text-xl font-semibold leading-7">
                    Cancelled Invoices
                </TypographyText>
                <TypographyText className="text-sm text-textGray">
                    Cancelled invoices keep their numbers. Restore one to move it back to All
                    Invoices.
                </TypographyText>
            </Flex>

            <Flex vertical gap={20}>
                <Flex
                    vertical={isMobile}
                    justify="flex-end"
                    align={isMobile ? 'stretch' : 'center'}
                    gap={12}
                >
                    <DatePicker.RangePicker
                        className="h-10 w-full md:w-auto rounded-lg"
                        onChange={handleDateRange}
                        format="YYYY-MM-DD"
                        value={rangePickerValue}
                    />
                    <Input
                        prefix={<SearchOutlined />}
                        placeholder="Search invoice or customer..."
                        value={searchText}
                        onChange={updateSearchText}
                        className="w-full md:w-[260px] h-10 rounded-lg"
                    />
                </Flex>

                <Flex
                    vertical
                    className="rounded-2xl overflow-hidden border border-borderGray [&>div:first-child]:hidden"
                >
                    <GenericTable
                        dataSource={cancelledList?.invoiceData ?? []}
                        columns={columns}
                        rowKey="id"
                        pagination={{
                            current: filters.page,
                            pageSize: filters.itemsPerPage,
                            total: cancelledList?.recordsTotal ?? 0,
                            showSizeChanger: true,
                            onChange: (page: number, itemsPerPage: number) =>
                                setFilters(prev => ({ ...prev, page, itemsPerPage })),
                        }}
                        className="w-full"
                        loading={isLoading}
                        locale={{ emptyText: 'No cancelled invoices' }}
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

            <RestoreInvoiceModal
                open={!!restoreTarget}
                invoiceNumber={restoreTarget?.number}
                isRestoring={isRestoring}
                onClose={closeRestore}
                onConfirm={confirmRestore}
            />
        </Content>
    );
};

export default CancelledInvoices;
