import { UndoOutlined } from '@ant-design/icons';
import { Flex, Tooltip, Typography } from 'antd';
import type { ColumnsType } from 'antd/es/table';

import viewIcon from '../../assets/icons/invoiceList/view.svg';
import { CANCEL_REASON_LABELS } from '../../constants/cancelInvoice';
import { DocumentRowResponse } from '../../types/documents';
import { formatCurrency, formatDate } from '../helperFunctions';

const getCancelledInvoiceColumns = (
    onView: (id: string) => void,
    onRestore: (row: DocumentRowResponse) => void
): ColumnsType<DocumentRowResponse> => [
    {
        title: 'Invoice ID',
        dataIndex: 'invoiceNumber',
        key: 'invoiceNumber',
        render: (invoiceNumber, record) => (
            <Typography.Text className="text-sm">
                {record.prefix ? `${record.prefix}${invoiceNumber}` : invoiceNumber}
            </Typography.Text>
        ),
    },
    {
        title: 'Customer',
        dataIndex: 'name',
        key: 'name',
        render: (name, record) => (
            <Typography.Text className="text-sm">
                {name || (record.cashSale ? 'Cash Sale' : 'N/A')}
            </Typography.Text>
        ),
    },
    {
        title: 'Invoice Date',
        dataIndex: 'invoiceDate',
        key: 'invoiceDate',
        render: invoiceDate => (
            <Typography.Text className="text-sm">{formatDate(invoiceDate)}</Typography.Text>
        ),
    },
    {
        title: 'Amount',
        dataIndex: 'totalAmount',
        key: 'totalAmount',
        render: (totalAmount, record) => (
            <Typography.Text className="text-sm">
                {formatCurrency(
                    Number(record.originalTotalAmount ?? totalAmount) || 0,
                    record.currency
                )}
            </Typography.Text>
        ),
    },
    {
        title: 'Cancelled On',
        dataIndex: 'cancelledAt',
        key: 'cancelledAt',
        // Invoices cancelled before the cancel date was recorded fall back to their last update.
        render: (cancelledAt, record) => (
            <Typography.Text className="text-sm">
                {formatDate(cancelledAt || record.updatedAt)}
            </Typography.Text>
        ),
    },
    {
        title: 'Reason',
        dataIndex: 'cancelReason',
        key: 'cancelReason',
        render: (cancelReason, record) => {
            const label = cancelReason ? (CANCEL_REASON_LABELS[cancelReason] ?? cancelReason) : '—';
            return record.cancelRemark ? (
                <Tooltip title={record.cancelRemark}>
                    <Typography.Text className="text-sm underline decoration-dotted">
                        {label}
                    </Typography.Text>
                </Tooltip>
            ) : (
                <Typography.Text className="text-sm">{label}</Typography.Text>
            );
        },
    },
    {
        title: 'Actions',
        key: 'actions',
        render: (_, row) => (
            <Flex align="center" gap={16}>
                <Tooltip title="View">
                    <button
                        type="button"
                        className="border-0 bg-transparent p-0 cursor-pointer flex items-center"
                        onClick={() => onView(row.id)}
                    >
                        <img src={viewIcon} alt="View" width={14} height={14} />
                    </button>
                </Tooltip>
                <Tooltip title="Restore">
                    <UndoOutlined
                        className="cursor-pointer text-textGray hover:text-brandColor"
                        style={{ fontSize: 14 }}
                        onClick={() => onRestore(row)}
                    />
                </Tooltip>
            </Flex>
        ),
    },
];

export default getCancelledInvoiceColumns;
