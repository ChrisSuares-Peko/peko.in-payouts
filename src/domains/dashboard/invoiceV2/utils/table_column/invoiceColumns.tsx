import type { CSSProperties } from 'react';

import {
    BellOutlined,
    CopyOutlined,
    EditOutlined,
    CheckCircleOutlined,
    StopOutlined,
    EyeOutlined,
    SyncOutlined,
} from '@ant-design/icons';
import { Flex, Tag, Tooltip, Typography } from 'antd';
import type { ColumnsType } from 'antd/es/table';

import { STATUS_STYLE } from '../../constants/style';
import { InvoiceRow } from '../../types/invoice';
import { formatCurrencyAmount, formatDate, toTitleCase } from '../helperFunctions';
import { isOverdueWithPartialPayment, OVERDUE_PARTIAL_LABEL } from '../invoiceStatus';

// toTitleCase only capitalizes the first letter — fine for single-word statuses like PAID,
// but it would render REFUNDED as the literal "Refunded" only by luck of having no underscore.
// Kept explicit for clarity since it's a Credit Note status shown alongside invoice statuses.
const STATUS_LABELS: Record<string, string> = {
    REFUNDED: 'Refunded',
};

const ACTION_BUTTON_CLASS =
    'border-0 bg-transparent p-0 cursor-pointer flex items-center text-[#475569]';

const isCreditNoteRow = (row: InvoiceRow) => row.documentType === 'CREDIT_NOTE';

export const TABLE_HEADER_STYLE: CSSProperties = {
    backgroundColor: '#FAFBFB',
    color: '#42526D',
    fontWeight: 600,
    fontSize: '14px',
    borderBottom: '1.24px solid #EAECF0',
};

const getInvoiceColumns = (
    onEdit: (row: InvoiceRow) => void,
    onCancel: (row: InvoiceRow) => void,
    onView: (id: string) => void,
    statusFilter?: string[],
    onMakeRecurring?: (row: InvoiceRow) => void,
    onMarkPaid?: (row: InvoiceRow) => void,
    onDuplicate?: (row: InvoiceRow) => void,
    onSendReminder?: (row: InvoiceRow) => void,
    // Credit note rows (list with credit notes included) open the credit note instead.
    onViewCreditNote?: (id: string) => void
): ColumnsType<InvoiceRow> => [
    {
        title: 'Invoice ID',
        dataIndex: 'invoiceNumber',
        key: 'invoiceNumber',
        render: (invoiceNumber, record) => (
            <Flex align="center" gap={6} wrap="wrap">
                <Typography.Text className="text-[#42526D] text-sm">
                    {record.prefix ? `${record.prefix}${invoiceNumber}` : invoiceNumber}
                </Typography.Text>
                {isCreditNoteRow(record) && (
                    <Tag bordered={false} className="rounded-full text-xs m-0">
                        Credit Note
                    </Tag>
                )}
            </Flex>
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
                {/* A credit note reduces what the customer owes — shown as a negative amount. */}
                {isCreditNoteRow(record) ? '-' : ''}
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
            if (isCreditNoteRow(record)) {
                return <Typography.Text className="text-[#42526D] text-sm">—</Typography.Text>;
            }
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
        dataIndex: 'invoiceType',
        key: 'invoiceType',
        sorter: true,
        render: invoiceType => (
            <Typography.Text className="text-[#42526D] text-sm">
                {toTitleCase(invoiceType ?? '')}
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
        render: (status: InvoiceRow['status'], record) => {
            const key = status ? (STATUS_LABELS[status] ?? toTitleCase(status)) : '';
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
            // Credit notes are changed from the Credit Notes page; here they can only be opened.
            if (isCreditNoteRow(row)) {
                const creditNoteLabel = `${row.prefix ?? ''}${row.invoiceNumber ?? ''}`;
                return (
                    <Tooltip title="View">
                        <button
                            type="button"
                            aria-label={`View credit note ${creditNoteLabel}`}
                            className="border-0 bg-transparent p-0 cursor-pointer flex items-center"
                            onClick={() => onViewCreditNote?.(row.id)}
                        >
                            <EyeOutlined className="text-ctaColor" style={{ fontSize: 14 }} />
                        </button>
                    </Tooltip>
                );
            }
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

            const invoiceLabel = `${row.prefix ?? ''}${row.invoiceNumber ?? ''}`;
            const canMakeRecurring = !row.recurring?.id || row.recurring?.status === 'ENDED';

            return (
                <Flex align="center" gap={16}>
                    <Tooltip title="View">
                        <button
                            type="button"
                            aria-label={`View invoice ${invoiceLabel}`}
                            className="border-0 bg-transparent p-0 cursor-pointer flex items-center"
                            onClick={() => onView(row.id)}
                        >
                            <EyeOutlined className="text-ctaColor" style={{ fontSize: 14 }} />
                        </button>
                    </Tooltip>
                    <Tooltip
                        title={
                            canMakeRecurring ? 'Make recurring' : 'Already has an active recurring'
                        }
                    >
                        <button
                            type="button"
                            aria-label={
                                canMakeRecurring
                                    ? `Make invoice ${invoiceLabel} recurring`
                                    : `Invoice ${invoiceLabel} already has an active recurring schedule`
                            }
                            disabled={!canMakeRecurring}
                            className="border-0 bg-transparent p-0 flex items-center"
                            style={{
                                opacity: canMakeRecurring ? undefined : 0.35,
                                cursor: canMakeRecurring ? 'pointer' : 'not-allowed',
                            }}
                            onClick={() => canMakeRecurring && onMakeRecurring?.(row)}
                        >
                            <SyncOutlined className="text-ctaColor" style={{ fontSize: 14 }} />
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
                            onClick={() => !isPaid && onMarkPaid?.(row)}
                        >
                            <CheckCircleOutlined
                                className="text-ctaColor"
                                style={{ fontSize: 14 }}
                            />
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
                            onClick={() => onDuplicate?.(row)}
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
                                onClick={() => onSendReminder?.(row)}
                            >
                                <BellOutlined aria-hidden style={{ fontSize: 14 }} />
                            </button>
                        </Tooltip>
                    )}
                    {canCancel && (
                        <Tooltip title="Cancel invoice">
                            {/* A real button like the other actions: named for screen readers and
                                reachable with Tab/Enter. Still opens the same cancel dialog. */}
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
