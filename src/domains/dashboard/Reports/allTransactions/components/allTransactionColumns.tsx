import { Button, Flex, Typography } from 'antd';
import { ColumnsType } from 'antd/es/table';

import { formattedDateTime } from '@utils/dateFormat';
import { formatNumberWithLocalString } from '@utils/priceFormat';

import StatusPill, { PillTone } from '../../accountingExport/components/common/StatusPill';
import { AllTransactionDocument, AllTransactionDownloading, AllTransactionEntry } from '../types';

const { Text } = Typography;

export const SORT_FIELDS: Record<string, string> = {
    transactionDate: 'transactionDate',
    corporateTxnId: 'corporateTxnId',
    category: 'category',
    service: 'service',
    amount: 'amountInINR',
    paymentMode: 'paymentMode',
    status: 'status',
};

export const STATUS_FILTERS = [
    { text: 'Success', value: 'SUCCESS' },
    { text: 'Failed', value: 'FAILED' },
    { text: 'In Progress', value: 'PENDING' },
    { text: 'Refunded', value: 'REFUNDED' },
];

const STATUS_TONES: Record<string, PillTone> = {
    SUCCESS: 'success',
    PENDING: 'warning',
    REFUNDED: 'info',
    FAILED: 'danger',
};

const DOCUMENT_LABELS: Record<AllTransactionDocument, string> = {
    invoice: 'Invoice',
    receipt: 'Receipt',
};

interface ColumnArgs {
    statusFilter: string;
    downloading: AllTransactionDownloading | null;
    onDownload: (entry: AllTransactionEntry, document: AllTransactionDocument) => void;
}

const documentButton = (
    entry: AllTransactionEntry,
    document: AllTransactionDocument,
    { downloading, onDownload }: Pick<ColumnArgs, 'downloading' | 'onDownload'>
) => (
    <Button
        type="link"
        size="small"
        loading={
            downloading?.corporateTxnId === entry.corporateTxnId &&
            downloading.document === document
        }
        aria-label={`Download ${DOCUMENT_LABELS[document].toLowerCase()} for ${entry.corporateTxnId}`}
        className="!text-brandColor hover:!text-brandColor !px-0"
        onClick={() => onDownload(entry, document)}
    >
        Download {DOCUMENT_LABELS[document]}
    </Button>
);

export const allTransactionColumns = ({
    statusFilter,
    downloading,
    onDownload,
}: ColumnArgs): ColumnsType<AllTransactionEntry> => [
    {
        title: 'Date',
        key: 'transactionDate',
        dataIndex: 'transactionDate',
        sorter: true,
        width: 170,
        render: (value: string) => formattedDateTime(new Date(value)),
    },
    {
        title: 'Order ID',
        key: 'corporateTxnId',
        dataIndex: 'corporateTxnId',
        sorter: true,
        width: 160,
    },
    {
        title: 'User',
        key: 'userName',
        dataIndex: 'userName',
        width: 150,
        render: (value: string | null) => value || 'Not available',
    },
    { title: 'Category', key: 'category', dataIndex: 'category', sorter: true, width: 170 },
    {
        title: 'Service',
        key: 'service',
        dataIndex: 'service',
        sorter: true,
        width: 210,
        render: (value: string, row) => (
            <Flex vertical>
                <span>{value}</span>
                {row.billingType && (
                    <Text type="secondary" className="text-xs">
                        {row.billingType}
                    </Text>
                )}
                {row.accountNo && (
                    <Text type="secondary" className="text-xs">
                        {row.accountNo}
                    </Text>
                )}
            </Flex>
        ),
    },
    {
        title: 'Amount',
        key: 'amount',
        dataIndex: 'amount',
        sorter: true,
        width: 140,
        render: (value: number) => `₹ ${formatNumberWithLocalString(value)}`,
    },
    {
        title: 'Payment Mode',
        key: 'paymentMode',
        dataIndex: 'paymentMode',
        sorter: true,
        width: 160,
    },
    {
        title: 'Status',
        key: 'status',
        dataIndex: 'status',
        sorter: true,
        width: 140,
        filters: STATUS_FILTERS,
        filterMultiple: false,
        filteredValue: statusFilter ? [statusFilter] : null,
        onFilter: () => true,
        render: (value: string, row) => (
            <StatusPill label={row.statusLabel} tone={STATUS_TONES[value] || 'neutral'} />
        ),
    },
    {
        title: 'Details',
        key: 'details',
        width: 170,
        fixed: 'right',
        render: (_, row) =>
            row.hasReceipt ? (
                <Flex vertical align="start">
                    {row.hasInvoice && documentButton(row, 'invoice', { downloading, onDownload })}
                    {documentButton(row, 'receipt', { downloading, onDownload })}
                </Flex>
            ) : null,
    },
];
