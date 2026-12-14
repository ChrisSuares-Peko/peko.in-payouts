import React, { ReactNode, useState } from 'react';

import { DownloadOutlined, PlusOutlined, SearchOutlined } from '@ant-design/icons';
import { Button, DatePicker, Dropdown, Flex, Grid, Input } from 'antd';
import { Content } from 'antd/es/layout/layout';
import type { ColumnsType } from 'antd/es/table';
import type { FilterValue, SorterResult } from 'antd/es/table/interface';
import dayjs, { Dayjs } from 'dayjs';

import GenericTable from '@components/atomic/GenericTable';
import TypographyText from '@components/atomic/typography/typographyText';
import ConfirmationModal from '@components/molecular/modals/ConfirmationModal';
import useDebounceSearch from '@src/hooks/useDebounceSearch';

import StatCard from './StatCard';
import StatCardsSkeleton from './StatCardsSkeleton';
import { TABLE_HEADER_STYLE } from '../../constants/style';
import useDocumentExport from '../../hooks/documents/useDocumentExport';
import useDocumentList from '../../hooks/documents/useDocumentList';
import { StatCardItem } from '../../types';
import { DocumentRow, DocumentType } from '../../types/documents';
import { getLastMonthDateRange } from '../../utils/helperFunctions';
import CancelDocumentModal from '../cancelledInvoices/CancelDocumentModal';
import MarkAsPaidModal from '../documentList/MarkAsPaidModal';

// Row actions that open a dialog owned by the list (the page handles navigation itself).
export interface DocumentListActions {
    // Quotations / sales orders. An invoice is cancelled instead (onCancel).
    onDelete: (row: DocumentRow) => void;
    onCancel: (row: DocumentRow) => void;
    onMarkAsPaid: (row: DocumentRow) => void;
}

interface DocumentListProps {
    documentType: DocumentType;
    pageTitle: string;
    createLabel: string;
    onCreateClick: () => void;
    stats: StatCardItem[];
    statsLoading?: boolean;
    listTitle: string;
    searchPlaceholder?: string;
    columns: (actions: DocumentListActions, statusFilter?: string[]) => ColumnsType<DocumentRow>;
    // Extra header buttons, left of Create (e.g. "Cancelled Invoices").
    headerActions?: ReactNode;
    // After a row changes (cancelled / marked as paid / deleted): refresh stats and counts.
    onDataChanged?: () => void;
    // Opens a document (used by the cancel dialog's "Go to invoice" when cancelling is blocked).
    onViewDocument?: (id: string) => void;
}

const defaultDateRange = getLastMonthDateRange();

const DocumentList = ({
    documentType,
    pageTitle,
    createLabel,
    onCreateClick,
    stats,
    statsLoading = false,
    listTitle,
    searchPlaceholder = 'Search...',
    columns,
    headerActions,
    onDataChanged,
    onViewDocument,
}: DocumentListProps) => {
    const screens = Grid.useBreakpoint();
    const isMobile = !screens.md;
    const isTablet = !!screens.md && !screens.xl;
    const isInvoice = documentType === 'INVOICE';
    const [filters, setFilters] = useState({
        searchText: '',
        page: 1,
        itemsPerPage: 10,
        sort: 'DESC' as 'ASC' | 'DESC',
        sortField: '',
        // Same as Invoicing: the invoice list opens on all dates; quotations and sales orders
        // open on the last month.
        startDate: isInvoice ? '' : defaultDateRange.startDate,
        endDate: isInvoice ? '' : defaultDateRange.endDate,
        status: '',
    });
    const { searchText, updateSearchText } = useDebounceSearch(setFilters);
    const [deletingDocument, setDeletingDocument] = useState<DocumentRow | null>(null);
    const [cancellingDocument, setCancellingDocument] = useState<DocumentRow | null>(null);
    const [payingDocument, setPayingDocument] = useState<DocumentRow | null>(null);

    const { list, isLoading, isDeleting, isMarkingPaid, refreshList, deleteDocument, markAsPaid } =
        useDocumentList(filters, documentType);
    const { exportDocuments, exportingFormat } = useDocumentExport(filters, documentType);

    const handleTableChange = (
        _: any,
        tableFilters: Record<string, FilterValue | null>,
        sorter: SorterResult<DocumentRow> | SorterResult<DocumentRow>[]
    ) => {
        const s = Array.isArray(sorter) ? sorter[0] : sorter;
        const statusValues = tableFilters?.status as string[] | null;
        setFilters(prev => ({
            ...prev,
            // The column key is the server's field name (it can differ from dataIndex, e.g.
            // documentDate → invoiceDate).
            sortField: s?.order ? (s?.columnKey as string) || (s?.field as string) || '' : '',
            sort: s?.order === 'ascend' ? 'ASC' : 'DESC',
            status: statusValues?.join(',') || '',
            page: 1,
        }));
    };

    const statusFilter = filters.status ? filters.status.split(',') : [];
    const resolvedColumns = columns(
        {
            onDelete: setDeletingDocument,
            onCancel: setCancellingDocument,
            onMarkAsPaid: setPayingDocument,
        },
        statusFilter.length ? statusFilter : undefined
    );
    const rangePickerValue =
        filters.startDate && filters.endDate
            ? ([dayjs(filters.startDate), dayjs(filters.endDate)] as [Dayjs, Dayjs])
            : null;

    return (
        <Content className="px-0">
            <Flex justify="space-between" align="center" gap={12} wrap="wrap" className="mt-4 mb-6">
                <TypographyText className="text-[#101828] text-xl font-semibold leading-7">
                    {pageTitle}
                </TypographyText>
                <Flex gap={8} wrap="wrap">
                    {headerActions}
                    <Button
                        type="primary"
                        icon={<PlusOutlined />}
                        className="h-9 w-full sm:w-auto px-4 bg-brandColor border-brandColor text-white font-medium text-sm rounded-lg hover:bg-brandColor"
                        onClick={onCreateClick}
                    >
                        {createLabel}
                    </Button>
                </Flex>
            </Flex>

            <Flex gap={16} wrap="wrap" className="mb-6">
                {statsLoading ? (
                    <StatCardsSkeleton count={stats.length} verticalOnMobile={isMobile} />
                ) : (
                    <Flex vertical={isMobile} gap={16} wrap="wrap" className="w-full">
                        {stats.map(({ id, ...card }) => (
                            <StatCard key={id} {...card} />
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
                        {listTitle}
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
                            onChange={(_, dateStrings) =>
                                setFilters(prev => ({
                                    ...prev,
                                    startDate: dateStrings[0] || '',
                                    endDate: dateStrings[1] || '',
                                    page: 1,
                                }))
                            }
                            format="YYYY-MM-DD"
                            value={rangePickerValue}
                        />
                        <Input
                            prefix={<SearchOutlined className="text-[#CBD5E1]" />}
                            placeholder={searchPlaceholder}
                            value={searchText}
                            onChange={updateSearchText}
                            className="w-full md:w-[260px] h-10 rounded-lg border-[#E4E4E7]"
                        />
                        <Dropdown
                            trigger={['click']}
                            disabled={!!exportingFormat}
                            menu={{
                                items: [
                                    { key: 'excel', label: 'Excel (.xlsx)' },
                                    { key: 'csv', label: 'CSV (.csv)' },
                                ],
                                onClick: ({ key }) => exportDocuments(key as 'csv' | 'excel'),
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
                        dataSource={list?.DocumentData ?? []}
                        columns={resolvedColumns}
                        rowKey="id"
                        pagination={{
                            current: filters.page,
                            pageSize: filters.itemsPerPage,
                            total: list?.recordsTotal ?? 0,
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

            <ConfirmationModal
                isOpen={!!deletingDocument}
                handleCancel={() => setDeletingDocument(null)}
                handleSubmit={async () => {
                    if (deletingDocument) {
                        await deleteDocument(deletingDocument.id);
                        onDataChanged?.();
                    }
                    setDeletingDocument(null);
                }}
                title={
                    deletingDocument
                        ? `Delete ${deletingDocument.prefix ?? ''}${deletingDocument.documentNumber}?`
                        : 'Delete this document?'
                }
                description="This action cannot be undone."
                isLoading={isDeleting}
            />

            {isInvoice && (
                <>
                    <MarkAsPaidModal
                        invoice={payingDocument}
                        saving={isMarkingPaid}
                        onClose={() => setPayingDocument(null)}
                        onConfirm={async values => {
                            if (!payingDocument) return false;
                            const ok = await markAsPaid(payingDocument.id, values);
                            if (ok) onDataChanged?.();
                            return ok;
                        }}
                    />

                    <CancelDocumentModal
                        open={!!cancellingDocument}
                        documentId={cancellingDocument?.id ?? null}
                        documentNumber={
                            cancellingDocument
                                ? `${cancellingDocument.prefix ?? ''}${cancellingDocument.documentNumber}`
                                : undefined
                        }
                        documentType="INVOICE"
                        onClose={() => setCancellingDocument(null)}
                        onCancelled={() => {
                            refreshList();
                            onDataChanged?.();
                        }}
                        onViewDocument={
                            onViewDocument && cancellingDocument
                                ? () => onViewDocument(cancellingDocument.id)
                                : undefined
                        }
                    />
                </>
            )}
        </Content>
    );
};

export default DocumentList;
