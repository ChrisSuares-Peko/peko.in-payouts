import { Flex, Typography } from 'antd';
import { ColumnsType } from 'antd/es/table';

import { amountCell, formatDate, orderStatusPill } from './vendorColumns';
import { manualJournalPath } from '../../config/manualOperations';
import { BankTransferTransactionEntry, BanksLedgerRow } from '../../types/paymentGatewayLedger';
import { PillMeta } from '../../utils/commission';
import { postingColumn } from '../common/PostingCell';
import StatusPill from '../common/StatusPill';

export const BANK_TRANSFER_TAB_COPY = {
    title: 'Bank Transfers',
    description:
        'Every order paid straight into one of Peko’s bank accounts from the go-live date: the account the entry debited, the full order value and the part that came in by transfer. An order still waiting for its entry is listed with the amount it was recorded for.',
};

export const AWAITING_ENTRY_TEXT = 'awaiting entry';

// The line reads as settled the moment a transfer is recorded, unless an order is still waiting
// for the entry that books it.
export const banksStatusPill = (bank: Pick<BanksLedgerRow, 'awaitingJournalCount'>): PillMeta =>
    bank.awaitingJournalCount > 0
        ? { label: 'Awaiting journal', tone: 'warning' }
        : { label: 'Direct to bank', tone: 'neutral' };

export const bankAccountCell = (row: BankTransferTransactionEntry) => (
    <Flex vertical>
        <Typography.Text>{row.bankName || row.bankAccountId || '—'}</Typography.Text>
        {row.awaitingJournal ? (
            <Typography.Text className="text-xs text-navTextColor">
                {AWAITING_ENTRY_TEXT}
            </Typography.Text>
        ) : null}
    </Flex>
);

export const bankTransactionColumns: ColumnsType<BankTransferTransactionEntry> = [
    {
        title: 'Date',
        key: 'transactionDate',
        width: 140,
        render: (_, row) => formatDate(row.transactionDate),
    },
    { title: 'Txn ID', key: 'corporateTxnId', dataIndex: 'corporateTxnId', width: 170 },
    {
        title: 'Subscriber',
        key: 'subscriberName',
        width: 180,
        render: (_, row) => row.subscriberName || '—',
    },
    { title: 'Service', key: 'service', width: 160, render: (_, row) => row.service || '—' },
    {
        title: 'Bank Account',
        key: 'bankAccount',
        width: 200,
        render: (_, row) => bankAccountCell(row),
    },
    {
        title: 'Full Amount',
        key: 'totalAmount',
        width: 150,
        render: (_, row) => amountCell(row.totalAmount),
    },
    {
        title: 'Through Bank',
        key: 'bankAmount',
        width: 150,
        render: (_, row) => amountCell(row.bankAmount),
    },
    {
        title: 'Status',
        key: 'status',
        width: 130,
        render: (_, row) => <StatusPill {...orderStatusPill(row.status)} />,
    },
    postingColumn<BankTransferTransactionEntry>({
        linkTo: row => manualJournalPath(row.corporateTxnId),
    }),
];
