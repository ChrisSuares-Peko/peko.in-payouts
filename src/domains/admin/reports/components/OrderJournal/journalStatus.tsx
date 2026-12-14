import { Flex, Tag, Typography } from 'antd';

export type JournalRecordStatus = {
    transaction?: boolean;
    refund?: boolean;
    adminRefund?: boolean;
    cashback?: boolean;
    cashbackReversal?: boolean;
};

export const JOURNAL_STATUS_TYPES: {
    label: string;
    key: keyof JournalRecordStatus;
    skippedOnUndefined?: boolean;
}[] = [
    { label: 'Transaction', key: 'transaction', skippedOnUndefined: true },
    { label: 'Refund', key: 'refund' },
    { label: 'Admin Refund', key: 'adminRefund' },
    { label: 'Cashback', key: 'cashback' },
    { label: 'Cashback Reversal', key: 'cashbackReversal' },
];

export type JournalData =
    | Record<string, { skipped?: boolean; reason?: string; reverted?: unknown } | undefined>
    | null;

type JournalOutcome = 'recorded' | 'reverted' | 'skipped' | 'failed';

const OUTCOME_TAGS: Record<JournalOutcome, { color: string; label: string }> = {
    recorded: { color: 'green', label: 'Recorded' },
    reverted: { color: 'default', label: 'Reverted' },
    skipped: { color: 'default', label: 'Skipped' },
    failed: { color: 'red', label: 'Failed' },
};

const outcomeOf = (
    value: boolean | undefined,
    skipped: boolean,
    reverted = false
): JournalOutcome | null => {
    if (value === true) return 'recorded';
    if (reverted) return 'reverted';
    if (skipped) return 'skipped';
    if (value === false) return 'failed';
    return null;
};

export const renderJournalStatus = (
    value?: boolean,
    opts?: { skippedOnUndefined?: boolean; skipped?: boolean; reverted?: boolean }
) => {
    const outcome = outcomeOf(value, opts?.skipped === true, opts?.reverted === true);
    if (outcome)
        return <Tag color={OUTCOME_TAGS[outcome].color}>{OUTCOME_TAGS[outcome].label}</Tag>;
    return opts?.skippedOnUndefined ? (
        <Tag color="default">Not recorded</Tag>
    ) : (
        <Typography.Text type="secondary">—</Typography.Text>
    );
};

const REFUND_TAGS: Record<string, { color: string; label: string }> = {
    PENDING: { color: 'gold', label: 'Refund pending' },
    INITIATED: { color: 'gold', label: 'Refund pending' },
    IN_PROGRESS: { color: 'gold', label: 'Refund pending' },
    SUCCESS: { color: 'green', label: 'Refund success' },
    FAILED: { color: 'red', label: 'Refund failed' },
    'REFUND FAILED': { color: 'red', label: 'Refund failed' },
};

const refundStatusOf = (paymentModeResponse: unknown): string | null => {
    try {
        const parsed =
            typeof paymentModeResponse === 'string'
                ? JSON.parse(paymentModeResponse)
                : paymentModeResponse;
        const value = parsed?.refundStatus;
        return typeof value === 'string' && value ? value : null;
    } catch {
        return null;
    }
};

export const renderRefundStatusTag = (paymentModeResponse: unknown) => {
    const refundStatus = refundStatusOf(paymentModeResponse);
    if (!refundStatus) return null;
    const tag = REFUND_TAGS[refundStatus.toUpperCase()];
    return <Tag color={tag?.color}>{tag?.label ?? refundStatus}</Tag>;
};

export const renderJournalStatusSummary = (
    status?: JournalRecordStatus | null,
    journalData?: JournalData
) => {
    const outcomes = JOURNAL_STATUS_TYPES.map(({ key }) =>
        outcomeOf(
            status?.[key],
            journalData?.[key]?.skipped === true,
            Boolean(journalData?.[key]?.reverted)
        )
    );
    const countOf = (outcome: JournalOutcome) => outcomes.filter(value => value === outcome).length;
    const success = countOf('recorded');
    const failure = countOf('failed');
    const skipped = countOf('skipped');
    const reverted = countOf('reverted');
    if (!success && !failure && !skipped && !reverted) return <Tag color="default">Not recorded</Tag>;
    return (
        <Flex vertical>
            {success > 0 && <Tag color="green">Success: {success}</Tag>}
            {failure > 0 && <Tag color="red">Failed: {failure}</Tag>}
            {skipped > 0 && <Tag color="default">Skipped: {skipped}</Tag>}
            {reverted > 0 && <Tag color="default">Reverted: {reverted}</Tag>}
        </Flex>
    );
};
