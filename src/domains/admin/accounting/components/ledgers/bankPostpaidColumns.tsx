import { Flex, Typography } from 'antd';

import { GenericColumn } from '@components/atomic/GenericTable';

import { AWAITING_ENTRY_TEXT } from './bankTransferColumns';
import { amountCell, formatDate } from './vendorColumns';
import { PostpaidJournalEntry } from '../../types/postpaidJournals';
import PostingCell from '../common/PostingCell';
import StatusPill from '../common/StatusPill';
import {
    POSTPAID_JOURNAL_LABELS,
    postpaidPaymentPill,
    postpaidSubscriberCell,
} from '../postpaidJournals/postpaidJournalColumns';

export const BANK_POSTPAID_TAB_COPY = {
    title: 'Postpaid Bill Payments',
    description:
        'Every Postpaid bill a subscriber paid by bank transfer into one of Peko’s bank accounts, by the day the money reached the bank: the bills it paid, the account its payment entry debited and whether that entry is in the books. A reversed payment carries a second entry that undoes the first.',
};

export const BANK_POSTPAID_LABELS = {
    billsPaid: 'Bills Paid',
    bankAccount: 'Bank Account',
};

const billsPaidCell = (row: PostpaidJournalEntry) =>
    row.billMonths && row.billMonths.length ? row.billMonths.join(', ') : '—';

const bankAccountCell = (row: PostpaidJournalEntry) => (
    <Flex vertical>
        <Typography.Text>{row.receipt?.ledgerAccountName || '—'}</Typography.Text>
        {row.receipt?.recorded ? null : (
            <Typography.Text className="text-xs text-navTextColor">
                {AWAITING_ENTRY_TEXT}
            </Typography.Text>
        )}
    </Flex>
);

export const bankPostpaidColumns: GenericColumn<PostpaidJournalEntry>[] = [
    {
        title: POSTPAID_JOURNAL_LABELS.valueDate,
        key: 'valueDate',
        width: 130,
        render: (_, row) => formatDate(row.valueDate || ''),
    },
    {
        title: POSTPAID_JOURNAL_LABELS.reference,
        key: 'reference',
        dataIndex: 'reference',
        width: 150,
    },
    {
        title: POSTPAID_JOURNAL_LABELS.subscriber,
        key: 'subscriber',
        width: 200,
        render: (_, row) => postpaidSubscriberCell(row),
    },
    {
        title: BANK_POSTPAID_LABELS.billsPaid,
        key: 'billMonths',
        width: 140,
        render: (_, row) => billsPaidCell(row),
    },
    {
        title: BANK_POSTPAID_LABELS.bankAccount,
        key: 'bankAccount',
        width: 200,
        render: (_, row) => bankAccountCell(row),
    },
    {
        title: POSTPAID_JOURNAL_LABELS.bankReference,
        key: 'bankReference',
        width: 170,
        render: (_, row) => row.bankReference || '—',
    },
    {
        title: POSTPAID_JOURNAL_LABELS.amount,
        key: 'amount',
        width: 130,
        render: (_, row) => amountCell(row.amount),
    },
    {
        title: POSTPAID_JOURNAL_LABELS.status,
        key: 'status',
        width: 140,
        render: (_, row) => <StatusPill {...postpaidPaymentPill(row.status)} />,
    },
    {
        title: POSTPAID_JOURNAL_LABELS.receipt,
        key: 'receiptPosting',
        width: 180,
        render: (_, row) => <PostingCell posting={row.receiptPosting} />,
    },
    {
        title: POSTPAID_JOURNAL_LABELS.reversal,
        key: 'reversalPosting',
        width: 180,
        render: (_, row) =>
            row.reversalPosting ? <PostingCell posting={row.reversalPosting} /> : '—',
    },
];
