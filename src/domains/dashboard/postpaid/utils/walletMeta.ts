import dayjs from 'dayjs';

import { paths } from '@routes/paths';
import { accessKeys } from '@utils/accessKeys';

import { StatusTone, formatMoney } from './applicationMeta';
import {
    CreditTransaction,
    PostpaidWallet,
    TransactionStatus,
    TransactionType,
    WalletStatus,
} from '../types';

export const WALLET_STATUS_META: Record<WalletStatus, { tone: StatusTone; label: string }> = {
    active: { tone: 'success', label: 'Active' },
    frozen: { tone: 'warning', label: 'Paused' },
    suspended: { tone: 'neutral', label: 'Not available' },
    closed: { tone: 'neutral', label: 'Closed' },
};

export const TRANSACTION_STATUS_META: Record<
    TransactionStatus,
    { tone: StatusTone; label: string }
> = {
    completed: { tone: 'success', label: 'Completed' },
    onHold: { tone: 'info', label: 'Processing' },
    captured: { tone: 'neutral', label: 'Captured' },
    released: { tone: 'neutral', label: 'Released' },
};

export const TRANSACTION_TYPE_LABELS: Record<TransactionType, string> = {
    hold: 'Hold',
    purchase: 'Purchase',
    refund: 'Refund',
    repayment: 'Payment',
    fee: 'Fee',
    adjustment: 'Adjustment',
};

export const dashboardPath = () => `${paths.dashboard.postpaid}/${paths.postpaid.dashboard}`;

export const monthLabel = (billMonth: string) => dayjs(`${billMonth}-01`).format('MMMM YYYY');

export const monthName = (billMonth: string) => dayjs(`${billMonth}-01`).format('MMMM');

export const shortMonthLabel = (billMonth: string) => dayjs(`${billMonth}-01`).format('MMM YYYY');

const humanize = (name: string) =>
    name
        .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
        .replace(/[_-]+/g, ' ')
        .trim()
        .replace(/\b\w/g, char => char.toUpperCase());

const NAME_BY_KEY = Object.entries(accessKeys).reduce<Record<string, string>>(
    (acc, [name, value]) => {
        if (typeof value === 'string' && !acc[value]) acc[value] = humanize(name);
        return acc;
    },
    {}
);

export const serviceLabelOf = (key: string | null | undefined) =>
    key ? (NAME_BY_KEY[key] ?? key) : '-';

export const toPaise = (value: string | number) => Math.round(Number(value) * 100);

export const fromPaise = (paise: number) => (paise / 100).toFixed(2);

export const usedOf = (wallet: PostpaidWallet) =>
    fromPaise(toPaise(wallet.creditLimit) - toPaise(wallet.available));

export const percentUsed = (wallet: PostpaidWallet) => {
    const limit = toPaise(wallet.creditLimit);
    if (limit <= 0) return 0;
    const used = limit - toPaise(wallet.available);
    return Math.max(0, Math.min(100, Math.round((used / limit) * 1000) / 10));
};

export const isCredit = (transaction: CreditTransaction) =>
    transaction.type === 'refund' || transaction.type === 'repayment';

export const signedMoney = (transaction: CreditTransaction) =>
    `${isCredit(transaction) ? '-' : ''}${formatMoney(transaction.amount)}`;

export const PAYMENT_METHOD_SHORT = { autopay: 'Autopay', bankTransfer: 'Bank transfer' } as const;
