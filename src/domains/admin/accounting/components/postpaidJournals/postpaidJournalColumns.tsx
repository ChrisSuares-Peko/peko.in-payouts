import { ReactNode } from 'react';

import { Flex, Typography } from 'antd';
import { Link } from 'react-router-dom';

import { GenericColumn } from '@components/atomic/GenericTable';

import { accountingLedgerPath } from '../../config/ledgerPaths';
import {
    PostpaidJournalEntry,
    PostpaidJournalStatus,
    PostpaidPaymentStatus,
} from '../../types/postpaidJournals';
import { PillMeta } from '../../utils/commission';
import PostingCell from '../common/PostingCell';
import StatusPill from '../common/StatusPill';
import { amountCell, formatDate } from '../ledgers/vendorColumns';

export const POSTPAID_JOURNALS_SCREEN = 'Postpaid Bills Journals';

export const POSTPAID_JOURNALS_INTRO =
    'Every payment of a Postpaid bill received by bank transfer, and whether its entry reached the books: the bank account set in Postpaid Settings is debited and the Subscribers Advance Account credited. A reversed payment carries a second entry that undoes the first. Purchases paid from Postpaid credit are on Order Journals.';

export const POSTPAID_JOURNAL_LABELS = {
    valueDate: 'Value Date',
    reference: 'Payment Reference',
    subscriber: 'Subscriber',
    bankReference: 'Bank Reference',
    amount: 'Amount',
    status: 'Payment Status',
    receipt: 'Payment Entry',
    reversal: 'Reversal Entry',
};

export const POSTPAID_JOURNAL_STATUS_OPTIONS: { value: PostpaidJournalStatus; label: string }[] = [
    { value: 'posted', label: 'Posted' },
    { value: 'notPosted', label: 'Not posted' },
    { value: 'notRecorded', label: 'Not recorded' },
];

const PAYMENT_STATUS_PILLS: Record<PostpaidPaymentStatus, PillMeta> = {
    success: { label: 'Received', tone: 'success' },
    refunded: { label: 'Reversed', tone: 'danger' },
};

export const postpaidPaymentPill = (status: PostpaidPaymentStatus): PillMeta =>
    PAYMENT_STATUS_PILLS[status] || { label: status, tone: 'neutral' };

export const postpaidSubscriberCell = (row: PostpaidJournalEntry) => {
    if (!row.subscriber) return '—';
    const { credentialId, name, username } = row.subscriber;
    return (
        <Flex vertical>
            <Link to={accountingLedgerPath('subscribers', String(credentialId), 'postpaid')}>
                {name || username || '—'}
            </Link>
            {username && (
                <Typography.Text className="text-xs text-textBody">{username}</Typography.Text>
            )}
        </Flex>
    );
};

export const postpaidJournalColumns = (
    renderActions: (row: PostpaidJournalEntry) => ReactNode
): GenericColumn<PostpaidJournalEntry>[] => [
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
        width: 220,
        render: (_, row) => postpaidSubscriberCell(row),
    },
    {
        title: POSTPAID_JOURNAL_LABELS.bankReference,
        key: 'bankReference',
        width: 180,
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
    {
        title: 'Actions',
        key: 'actions',
        width: 120,
        neverFold: true,
        render: (_, row) => renderActions(row),
    },
];
