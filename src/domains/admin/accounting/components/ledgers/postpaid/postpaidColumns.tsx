import { ReactNode } from 'react';

import { ColumnsType } from 'antd/es/table';

import { GenericColumn } from '@components/atomic/GenericTable';

import { manualJournalPath } from '../../../config/manualOperations';
import { SubscriberTransactionEntry } from '../../../types/subscriberLedger';
import { PostpaidBillEntry, PostpaidBillStatus } from '../../../types/subscriberPostpaid';
import { PillMeta } from '../../../utils/commission';
import { postingColumn } from '../../common/PostingCell';
import StatusPill from '../../common/StatusPill';
import { amountCell, formatDate, orderStatusPill } from '../vendorColumns';

export const POSTPAID_VIEWS = {
    transactions: 'transactions',
    bills: 'bills',
    statement: 'statement-of-accounts',
} as const;

export type PostpaidView = (typeof POSTPAID_VIEWS)[keyof typeof POSTPAID_VIEWS];

export const POSTPAID_VIEW_LABELS: Record<PostpaidView, string> = {
    transactions: 'Transactions',
    bills: 'Bills',
    'statement-of-accounts': 'Statement of Accounts',
};

export const POSTPAID_VIEW_COPY = {
    [POSTPAID_VIEWS.transactions]: {
        title: 'Postpaid Transactions',
        description: (name: string) =>
            `Every order ${name} paid from Peko Postpaid credit, with refunds and failures. The payment receipt can be downloaded from the row where one was issued.`,
    },
    [POSTPAID_VIEWS.bills]: {
        title: 'Postpaid Bills',
        description: (name: string) =>
            `Every bill Postpaid issued to ${name} for a period ending in the range: what it came to, what has been paid and what is still due. Open a bill to see its charges and payments, or download it as the subscriber received it.`,
    },
};

export const POSTPAID_STATEMENT_CONVENTION =
    'A debit is a purchase on Postpaid credit, a late fee or a reversed payment, and raises what the subscriber owes. A credit is a payment received, a refund or a waived fee, and lowers it. The balance is what the subscriber owes on Postpaid; a balance below zero is credit in the subscriber’s favour.';

export const POSTPAID_BILL_LABELS = {
    period: 'Billing Period',
    dueDate: 'Due Date',
    status: 'Status',
    newCharges: 'New Charges',
    lateFee: 'Late Fee',
    creditApplied: 'Credit Applied',
    total: 'Total',
    paid: 'Paid',
    balanceDue: 'Balance Due',
    date: 'Date',
    description: 'Description',
    type: 'Type',
    amount: 'Amount',
};

export const moneyOf = (value: string | number | null | undefined) =>
    value === null || value === undefined || value === '' ? null : Number(value);

const BILL_STATUS_PILLS: Record<PostpaidBillStatus, PillMeta> = {
    open: { label: 'Open', tone: 'neutral' },
    partiallyPaid: { label: 'Partly paid', tone: 'warning' },
    paid: { label: 'Paid', tone: 'success' },
    overdue: { label: 'Overdue', tone: 'danger' },
};

export const postpaidBillPill = (status: PostpaidBillStatus): PillMeta =>
    BILL_STATUS_PILLS[status] || { label: status, tone: 'neutral' };

const actionsColumn = <T,>(renderActions: (row: T) => ReactNode): GenericColumn<T> => ({
    title: 'Actions',
    key: 'actions',
    width: 200,
    neverFold: true,
    render: (_, row: T) => renderActions(row),
});

const transactionColumns: ColumnsType<SubscriberTransactionEntry> = [
    {
        title: 'Date',
        key: 'transactionDate',
        width: 130,
        render: (_, row) => formatDate(row.transactionDate),
    },
    { title: 'Reference', key: 'corporateTxnId', dataIndex: 'corporateTxnId', width: 160 },
    { title: 'Service', key: 'service', width: 190, render: (_, row) => row.service || '—' },
    {
        title: 'Order Amount',
        key: 'orderAmount',
        width: 140,
        render: (_, row) => amountCell(row.orderAmount),
    },
    {
        title: 'Discount',
        key: 'discount',
        width: 130,
        render: (_, row) => amountCell(row.discount),
    },
    {
        title: 'Paid via Postpaid',
        key: 'paidViaPostpaid',
        width: 160,
        render: (_, row) => amountCell(row.paidViaPostpaid),
    },
    {
        title: 'Status',
        key: 'status',
        width: 130,
        render: (_, row) => <StatusPill {...orderStatusPill(row.status)} />,
    },
    postingColumn<SubscriberTransactionEntry>({
        linkTo: row => manualJournalPath(row.corporateTxnId),
    }),
];

export const postpaidTransactionColumns = (
    renderActions?: (row: SubscriberTransactionEntry) => ReactNode
) => (renderActions ? [...transactionColumns, actionsColumn(renderActions)] : transactionColumns);

const billColumns: ColumnsType<PostpaidBillEntry> = [
    { title: 'Bill Month', key: 'billMonth', dataIndex: 'billMonth', width: 120 },
    {
        title: 'Period',
        key: 'period',
        width: 220,
        render: (_, row) => `${formatDate(row.periodStart)} – ${formatDate(row.periodEnd)}`,
    },
    { title: 'Due Date', key: 'dueDate', width: 130, render: (_, row) => formatDate(row.dueDate) },
    {
        title: 'Total',
        key: 'totalAmount',
        width: 130,
        render: (_, row) => amountCell(moneyOf(row.totalAmount)),
    },
    {
        title: 'Paid',
        key: 'paidAmount',
        width: 130,
        render: (_, row) => amountCell(moneyOf(row.paidAmount)),
    },
    {
        title: 'Balance Due',
        key: 'amountDue',
        width: 140,
        render: (_, row) => amountCell(moneyOf(row.amountDue)),
    },
    {
        title: 'Status',
        key: 'status',
        width: 130,
        render: (_, row) => <StatusPill {...postpaidBillPill(row.status)} />,
    },
    {
        title: 'Days Late',
        key: 'daysLate',
        width: 110,
        render: (_, row) => (row.daysLate === null ? '—' : row.daysLate),
    },
];

export const postpaidBillColumns = (renderActions: (row: PostpaidBillEntry) => ReactNode) => [
    ...billColumns,
    actionsColumn(renderActions),
];
