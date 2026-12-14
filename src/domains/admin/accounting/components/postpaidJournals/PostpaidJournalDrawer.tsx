import { Button, Descriptions, Drawer, Flex, Table, Tooltip, Typography } from 'antd';
import dayjs from 'dayjs';

import { Posting } from '../../types/posting';
import { PostpaidJournalEntry, PostpaidJournalEntryDetail } from '../../types/postpaidJournals';
import { formatInr } from '../../utils/commission';
import PostingCell from '../common/PostingCell';
import { formatDate } from '../ledgers/vendorColumns';

export const POSTPAID_JOURNAL_DRAWER_LABELS = {
    status: 'Status',
    journalDate: 'Journal Date',
    booksReference: 'Books Reference',
    lastAttempt: 'Last Attempt',
    account: 'Account',
    debit: 'Debit',
    credit: 'Credit',
};

export const POSTPAID_ADVANCE_ACCOUNT = 'Subscribers Advance Account';

const BANK_FALLBACK = 'Bank account set in Postpaid Settings';

const NO_PERMISSION = 'Sorry, you do not have permission to perform this action';

const LABELS = POSTPAID_JOURNAL_DRAWER_LABELS;

type EntryKind = 'receipt' | 'reversal';

type Line = { key: string; account: string; debit: number | null; credit: number | null };

const linesOf = (
    kind: EntryKind,
    detail: PostpaidJournalEntryDetail | null,
    amount: number | null
) => {
    const bank = detail?.ledgerAccountName || BANK_FALLBACK;
    const value = detail?.amount ?? amount;
    const [debited, credited] =
        kind === 'receipt' ? [bank, POSTPAID_ADVANCE_ACCOUNT] : [POSTPAID_ADVANCE_ACCOUNT, bank];
    return [
        { key: 'debit', account: debited, debit: value, credit: null },
        { key: 'credit', account: credited, debit: null, credit: value },
    ];
};

const moneyCell = (value: number | null) => (value === null ? '—' : formatInr(value));

const LINE_COLUMNS = [
    { title: LABELS.account, key: 'account', dataIndex: 'account' },
    {
        title: LABELS.debit,
        key: 'debit',
        render: (_: unknown, line: Line) => moneyCell(line.debit),
    },
    {
        title: LABELS.credit,
        key: 'credit',
        render: (_: unknown, line: Line) => moneyCell(line.credit),
    },
];

type EntrySectionProps = {
    title: string;
    kind: EntryKind;
    detail: PostpaidJournalEntryDetail | null;
    posting: Posting;
    amount: number | null;
};

const EntrySection = ({ title, kind, detail, posting, amount }: EntrySectionProps) => (
    <Flex vertical gap={8}>
        <Typography.Text strong>{title}</Typography.Text>
        <Descriptions bordered column={1} size="small">
            <Descriptions.Item label={LABELS.status}>
                <PostingCell posting={posting} />
            </Descriptions.Item>
            <Descriptions.Item label={LABELS.journalDate}>
                {formatDate(detail?.journalDate || '')}
            </Descriptions.Item>
            <Descriptions.Item label={LABELS.booksReference}>
                {detail?.providerJournalId || '—'}
            </Descriptions.Item>
            <Descriptions.Item label={LABELS.lastAttempt}>
                {detail?.attemptedAt
                    ? dayjs(detail.attemptedAt).format('DD MMM YYYY, hh:mm A')
                    : '—'}
            </Descriptions.Item>
        </Descriptions>
        <Table<Line>
            size="small"
            rowKey="key"
            pagination={false}
            columns={LINE_COLUMNS}
            dataSource={linesOf(kind, detail, amount)}
        />
    </Flex>
);

type Props = {
    record: PostpaidJournalEntry | null;
    canRetry: boolean;
    retrying: boolean;
    onRetry: (record: PostpaidJournalEntry) => void;
    onClose: () => void;
};

const PostpaidJournalDrawer = ({ record, canRetry, retrying, onRetry, onClose }: Props) => (
    <Drawer
        title={record ? `${record.reference} — Postpaid Bills Journal` : 'Postpaid Bills Journal'}
        open={Boolean(record)}
        onClose={onClose}
        width={620}
        destroyOnClose
    >
        {record && (
            <Flex vertical gap={24}>
                <Typography.Text className="text-textBody">
                    {record.subscriber?.name || record.subscriber?.username || 'Unknown subscriber'}{' '}
                    paid {moneyCell(record.amount)} by bank transfer
                    {record.valueDate ? ` on ${formatDate(record.valueDate)}` : ''}
                    {record.bankReference ? ` (bank reference ${record.bankReference})` : ''}.
                </Typography.Text>
                <EntrySection
                    title="Payment Entry"
                    kind="receipt"
                    detail={record.receipt}
                    posting={record.receiptPosting}
                    amount={record.amount}
                />
                {record.reversalPosting && (
                    <EntrySection
                        title="Reversal Entry"
                        kind="reversal"
                        detail={record.reversal}
                        posting={record.reversalPosting}
                        amount={record.amount}
                    />
                )}
                {!record.inBooks && (
                    <Tooltip title={canRetry ? '' : NO_PERMISSION}>
                        <Button
                            type="primary"
                            loading={retrying}
                            disabled={!canRetry}
                            onClick={() => onRetry(record)}
                        >
                            Retry Journal
                        </Button>
                    </Tooltip>
                )}
            </Flex>
        )}
    </Drawer>
);

export default PostpaidJournalDrawer;
