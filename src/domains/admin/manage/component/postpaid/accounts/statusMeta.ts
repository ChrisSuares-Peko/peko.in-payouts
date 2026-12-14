import dayjs, { Dayjs } from 'dayjs';

import type { StatusTone } from '@components/molecular/statusTag';
import { paths } from '@routes/paths';

import {
    AccountBill,
    AccountCorporate,
    AccountCurrentBill,
    AccountMandate,
    AccountPaymentMethod,
    AccountsTab,
    PostpaidAccountRow,
    PostpaidAccountStatus,
} from '../../../types/postpaid/accounts';
import { corporateAccountNumber } from '../../../utils/postpaid/corporate';
import { formatMoney } from '../../../utils/postpaid/money';

export type StatusMeta = { tone: StatusTone; label: string };

export const ACCOUNT_STATUS_META: Record<PostpaidAccountStatus, StatusMeta> = {
    active: { tone: 'success', label: 'Active' },
    frozen: { tone: 'warning', label: 'Paused' },
    suspended: { tone: 'neutral', label: 'Not available' },
    closed: { tone: 'neutral', label: 'Closed' },
};

export const FROZEN_REASON_LABELS: Record<string, string> = {
    overdue: 'Overdue bill',
    manual: 'Paused by an admin',
};

export const ACCOUNT_TABS: {
    key: AccountsTab;
    label: string;
    status: PostpaidAccountStatus | '';
    empty: string;
}[] = [
    { key: 'all', label: 'All', status: '', empty: 'No Postpaid accounts yet.' },
    { key: 'active', label: 'Active', status: 'active', empty: 'No active accounts.' },
    { key: 'frozen', label: 'Paused', status: 'frozen', empty: 'No paused accounts.' },
    { key: 'closed', label: 'Closed', status: 'closed', empty: 'No closed accounts.' },
];

export const PAYMENT_METHOD_FILTER_OPTIONS: { label: string; value: AccountPaymentMethod | '' }[] =
    [
        { value: '', label: 'All payment methods' },
        { value: 'autopay', label: 'Autopay' },
        { value: 'bankTransfer', label: 'Bank transfer' },
    ];

export type BillStatusInput = {
    status: 'open' | 'partiallyPaid' | 'paid' | 'overdue';
    dueDate: string;
    daysLate?: number | null;
};

export const NOT_ISSUED_META: StatusMeta = { tone: 'neutral', label: 'Not issued yet' };

export const billStatusMeta = (
    bill: BillStatusInput | null | undefined,
    today: Dayjs = dayjs()
) => {
    if (!bill) return NOT_ISSUED_META;
    switch (bill.status) {
        case 'paid':
            return bill.daysLate && bill.daysLate > 0
                ? { tone: 'warning' as StatusTone, label: 'Paid late' }
                : { tone: 'success' as StatusTone, label: 'Paid' };
        case 'partiallyPaid':
            return { tone: 'warning' as StatusTone, label: 'Partly paid' };
        case 'overdue':
            return { tone: 'warning' as StatusTone, label: 'Overdue' };
        default: {
            const days = dayjs(bill.dueDate).startOf('day').diff(today.startOf('day'), 'day');
            if (days > 0) {
                return {
                    tone: 'warning' as StatusTone,
                    label: `Due in ${days} ${days === 1 ? 'day' : 'days'}`,
                };
            }
            return { tone: 'warning' as StatusTone, label: days === 0 ? 'Due today' : 'Past due' };
        }
    }
};

export const currentBillMeta = (bill: AccountCurrentBill | null, today: Dayjs = dayjs()) => {
    if (!bill) return NOT_ISSUED_META;
    if (!bill.issued || !bill.status || !bill.dueDate) return NOT_ISSUED_META;
    return billStatusMeta(
        { status: bill.status, dueDate: bill.dueDate, daysLate: bill.daysLate },
        today
    );
};

export const billMonthLabel = (billMonth: string | null | undefined, format = 'MMM YYYY') =>
    billMonth ? dayjs(`${billMonth}-01`).format(format) : null;

export const billPeriodLabel = (bill: Pick<AccountBill, 'periodStart' | 'periodEnd'>) =>
    `${dayjs(bill.periodStart).format('DD MMM')} – ${dayjs(bill.periodEnd).format('DD MMM YYYY')}`;

export const usagePercent = (row: Pick<PostpaidAccountRow, 'creditLimit' | 'usedAmount'>) => {
    const limit = Number(row.creditLimit);
    if (!limit) return 0;
    return Math.min(100, Math.round((Number(row.usedAmount) / limit) * 100));
};

export const USAGE_WARNING_PERCENT = 85;

export const paysByLabel = (
    row: Pick<PostpaidAccountRow, 'paymentMethod'> & { mandate: AccountMandate | null }
) => {
    if (row.paymentMethod !== 'autopay') return 'Bank transfer';
    if (!row.mandate) return 'Autopay';
    const card = [row.mandate.cardBrand, row.mandate.last4 ? `•• ${row.mandate.last4}` : null]
        .filter(Boolean)
        .join(' ');
    return card ? `Autopay · ${card}` : 'Autopay';
};

export const accountStatusNote = (
    row: Pick<PostpaidAccountRow, 'status' | 'frozenReason' | 'pendingApprovalId'>
) => {
    if (row.status === 'frozen' && row.frozenReason) {
        return FROZEN_REASON_LABELS[row.frozenReason] ?? row.frozenReason;
    }
    if (row.pendingApprovalId) return 'Limit change waiting';
    return null;
};

export const tierLine = (row: Pick<PostpaidAccountRow, 'tier' | 'score'>) =>
    [row.tier, row.score !== null && row.score !== undefined ? `score ${row.score}` : null]
        .filter(Boolean)
        .join(' · ');

export const corporateSubLine = (
    corporate: AccountCorporate | null,
    row: Pick<PostpaidAccountRow, 'tier' | 'score'>
) =>
    [corporateAccountNumber(corporate), tierLine(row) || corporate?.email]
        .filter(Boolean)
        .join(' · ');

export type RepaymentRow = {
    key: string;
    month: string;
    amount: string;
    label: string;
    ok: boolean;
};

export const repaymentRecord = (bills: AccountBill[]) => {
    const rows: RepaymentRow[] = bills.map(bill => {
        const paid = bill.status === 'paid';
        const late = paid && bill.daysLate && bill.daysLate > 0;
        let label = 'Open';
        if (paid) {
            label = late
                ? `Paid ${bill.daysLate} ${bill.daysLate === 1 ? 'day' : 'days'} late`
                : 'Paid on time';
        } else if (bill.status === 'overdue') {
            label = 'Overdue';
        }
        return {
            key: bill.id,
            month: billMonthLabel(bill.billMonth) ?? bill.billMonth,
            amount: formatMoney(bill.totalAmount),
            label,
            ok: paid && !late,
        };
    });
    return { rows, onTime: rows.filter(row => row.ok).length, total: rows.length };
};

export const TRANSACTION_TYPE_LABELS: Record<string, string> = {
    hold: 'Hold',
    purchase: 'Purchase',
    refund: 'Refund',
    repayment: 'Payment',
    fee: 'Fee',
    adjustment: 'Adjustment',
};

export const TRANSACTION_STATUS_LABELS: Record<string, string> = {
    onHold: 'Processing',
    completed: 'Completed',
    captured: 'Captured',
    released: 'Released',
};

export const CREDIT_TRANSACTION_TYPES = ['refund', 'repayment'];

export const LATE_FEE_PREFIX = 'fee:late:';

export const WAIVER_PREFIX = 'waiver:';

export const waivedFeeIds = (rows: { referenceId: string }[]) =>
    new Set(
        rows
            .filter(row => row.referenceId.startsWith(WAIVER_PREFIX))
            .map(row => row.referenceId.slice(WAIVER_PREFIX.length))
    );

export const isWaivableFee = (row: { type: string; referenceId: string }) =>
    row.type === 'fee' && row.referenceId.startsWith(LATE_FEE_PREFIX);

export const HISTORY_PAGE_SIZE = 10;

export const SERVER_HISTORY_CAP = 20;

export const REMARKS_MAX = 255;

export const accountsListPath = () =>
    `${paths.systemUser.postpaid}/${paths.postpaidAdmin.accounts}`;

export const accountDetailPath = (id: string) => `${accountsListPath()}/${id}`;

export const paymentsListPath = () =>
    `${paths.systemUser.postpaid}/${paths.postpaidAdmin.payments}`;
