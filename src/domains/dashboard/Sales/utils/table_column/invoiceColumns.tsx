import { BellOutlined, CopyOutlined, EditOutlined, StopOutlined } from '@ant-design/icons';
import { Flex, Tag, Tooltip, Typography } from 'antd';
import type { ColumnsType } from 'antd/es/table';

import markAsPaidIcon from '../../assets/icons/invoiceList/mark-as-paid.svg';
import viewIcon from '../../assets/icons/invoiceList/view.svg';
import { DocumentRow, InvoiceStatus } from '../../types/documents';
import { isOverdueWithPartialPayment, OVERDUE_PARTIAL_LABEL } from '../documentStatus';
import { formatCurrencyAmount, formatDate, toTitleCase } from '../helperFunctions';

const STATUS_STYLE: Record<string, string> = {
    Paid: 'bg-[#ECFDF5] text-[#43B75D]',
    Pending: 'bg-[#FFF7ED] text-[#F97316]',
    Overdue: 'bg-[#FEF2F2] text-[#EF4444]',
    Partial: 'bg-[#EFF6FF] text-[#3B82F6]',
    Refunded: 'bg-[#ECFDF5] text-[#0D9488]',
};

const ACTION_BUTTON_CLASS =
    'border-0 bg-transparent p-0 cursor-pointer flex items-center text-[#475569]';

export interface InvoiceColumnHandlers {
    onView: (id: string) => void;
    onEdit: (row: DocumentRow) => void;
    onCancel: (row: DocumentRow) => void;
    onMarkAsPaid: (row: DocumentRow) => void;
    onDuplicate: (row: DocumentRow) => void;
    onSendReminder: (row: DocumentRow) => void;
}

const getInvoiceColumns = (
    { onView, onEdit, onCancel, onMarkAsPaid, onDuplicate, onSendReminder }: InvoiceColumnHandlers,
    statusFilter?: string[]
): ColumnsType<DocumentRow> => [
    {
        title: 'Invoice ID',
        dataIndex: 'documentNumber',
        key: 'documentNumber',
        render: (documentNumber, record) => (
            <Typography.Text className="text-[#42526D] text-sm">
                {record.prefix ? `${record.prefix}${documentNumber}` : documentNumber}
            </Typography.Text>
        ),
    },
    {
        title: 'Customer',
        dataIndex: 'name',
        key: 'name',
        sorter: true,
        render: (name, record) => (
            <Typography.Text className="text-[#42526D] text-sm">
                {name || (record.cashSale ? 'Cash Sale' : 'N/A')}
            </Typography.Text>
        ),
    },
    {
        title: 'Date',
        dataIndex: 'createdAt',
        key: 'createdAt',
        sorter: true,
        render: createdAt => (
            <Typography.Text className="text-[#42526D] text-sm">
                {formatDate(createdAt)}
            </Typography.Text>
        ),
    },
    {
        title: 'Total Amount',
        dataIndex: 'totalAmount',
        key: 'totalAmount',
        width: 180,
        sorter: true,
        render: (totalAmount, record) => (
            <Typography.Text className="text-[#42526D] text-sm">
                {formatCurrencyAmount(record.originalTotalAmount ?? totalAmount, record.currency)}
            </Typography.Text>
        ),
    },
    {
        title: 'Amount Due',
        dataIndex: 'amountDue',
        key: 'amountDue',
        width: 180,
        sorter: true,
        render: (amountDue, record) => {
            const due = record.originalAmountDue ?? amountDue;
            // Red only flags money still owed; a settled invoice (0 due) stays neutral.
            const isOwed = Number(due) > 0;
            return (
                <Typography.Text
                    className="text-sm"
                    style={{ color: isOwed ? '#ef4444' : '#42526D' }}
                >
                    {formatCurrencyAmount(due, record.currency)}
                </Typography.Text>
            );
        },
    },
    {
        title: 'Type',
        dataIndex: 'transactionType',
        key: 'invoiceType',
        sorter: true,
        render: transactionType => (
            <Typography.Text className="text-[#42526D] text-sm">
                {toTitleCase(transactionType ?? '')}
            </Typography.Text>
        ),
    },
    {
        title: 'Status',
        dataIndex: 'status',
        key: 'status',
        filteredValue: statusFilter ?? null,
        filters: [
            { text: 'Paid', value: 'Paid' },
            { text: 'Pending', value: 'Pending' },
            { text: 'Overdue', value: 'Overdue' },
            { text: 'Partial', value: 'Partial' },
            { text: 'Refunded', value: 'Refunded' },
        ],
        render: (status: InvoiceStatus, record) => {
            const key = status ? toTitleCase(status) : '';
            const label = isOverdueWithPartialPayment(status, record?.amountPaid)
                ? OVERDUE_PARTIAL_LABEL
                : key;
            return (
                <Tag
                    className={`rounded-full text-xs font-medium border-0 px-3 py-1 ${STATUS_STYLE[key] ?? 'bg-[#F4F4F5] text-[#71717A]'}`}
                >
                    {label}
                </Tag>
            );
        },
    },
    {
        title: 'Actions',
        key: 'actions',
        render: (_, row) => {
            const isPaid = ['PAID', 'REFUNDED'].includes(row.status as string);
            const hasPayments = Number(row.amountPaid) > 0;
            // Mirrors the backend cancel guards — payments, credit notes or a live recurring
            // schedule block cancelling, so don't offer it.
            const canCancel =
                !isPaid &&
                !hasPayments &&
                !row.isCreditNoteCreated &&
                !(row.recurring?.id && row.recurring?.status !== 'ENDED');
            // Mirrors the backend edit guards: no edit once money, a credit note or an IRN exists.
            const canEdit = !isPaid && !hasPayments && !row.isCreditNoteCreated && !row.eInvoiceId;
            const canRemind = !isPaid;
            const invoiceLabel = `${row.prefix ?? ''}${row.documentNumber ?? ''}`;

            return (
                <Flex align="center" gap={16}>
                    <Tooltip title="View">
                        <button
                            type="button"
                            aria-label={`View invoice ${invoiceLabel}`}
                            className="border-0 bg-transparent p-0 cursor-pointer flex items-center"
                            onClick={() => onView(row.id)}
                        >
                            <img src={viewIcon} alt="" width={14} height={14} />
                        </button>
                    </Tooltip>
                    <Tooltip title={isPaid ? 'Already marked as paid' : 'Mark as paid'}>
                        <button
                            type="button"
                            aria-label={
                                isPaid
                                    ? `Invoice ${invoiceLabel} is already marked as paid`
                                    : `Mark invoice ${invoiceLabel} as paid`
                            }
                            disabled={isPaid}
                            className="border-0 bg-transparent p-0 flex items-center"
                            style={{
                                opacity: isPaid ? 0.35 : 1,
                                cursor: isPaid ? 'not-allowed' : 'pointer',
                            }}
                            onClick={() => !isPaid && onMarkAsPaid(row)}
                        >
                            <img src={markAsPaidIcon} alt="" width={14} height={14} />
                        </button>
                    </Tooltip>
                    {canEdit && (
                        <Tooltip title="Edit">
                            <button
                                type="button"
                                aria-label={`Edit invoice ${invoiceLabel}`}
                                className={ACTION_BUTTON_CLASS}
                                onClick={() => onEdit(row)}
                            >
                                <EditOutlined aria-hidden style={{ fontSize: 14 }} />
                            </button>
                        </Tooltip>
                    )}
                    <Tooltip title="Duplicate">
                        <button
                            type="button"
                            aria-label={`Duplicate invoice ${invoiceLabel}`}
                            className={ACTION_BUTTON_CLASS}
                            onClick={() => onDuplicate(row)}
                        >
                            <CopyOutlined aria-hidden style={{ fontSize: 14 }} />
                        </button>
                    </Tooltip>
                    {canRemind && (
                        <Tooltip title="Send reminder">
                            <button
                                type="button"
                                aria-label={`Send reminder for invoice ${invoiceLabel}`}
                                className={ACTION_BUTTON_CLASS}
                                onClick={() => onSendReminder(row)}
                            >
                                <BellOutlined aria-hidden style={{ fontSize: 14 }} />
                            </button>
                        </Tooltip>
                    )}
                    {canCancel && (
                        <Tooltip title="Cancel invoice">
                            <button
                                type="button"
                                aria-label={`Cancel invoice ${invoiceLabel}`}
                                className={`${ACTION_BUTTON_CLASS} hover:text-danger`}
                                onClick={() => onCancel(row)}
                            >
                                <StopOutlined aria-hidden style={{ fontSize: 14 }} />
                            </button>
                        </Tooltip>
                    )}
                </Flex>
            );
        },
    },
];

export default getInvoiceColumns;
