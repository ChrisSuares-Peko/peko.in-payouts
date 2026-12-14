import dayjs from 'dayjs';

import type { StatusTone } from '@components/molecular/statusTag';

import {
    PaymentApprovalType,
    PaymentBillSummary,
    PaymentsTab,
    PostpaidPaymentMethod,
    PostpaidPaymentRow,
    PostpaidPaymentStatus,
} from '../../../types/postpaid/payments';
import { formatMoney } from '../../../utils/postpaid/money';

export const PAYMENT_METHOD_LABELS: Record<PostpaidPaymentMethod, string> = {
    autopay: 'Autopay',
    card: 'Card',
    bankTransfer: 'Bank transfer',
};

export const paymentStatusMeta = (payment: {
    method: PostpaidPaymentMethod;
    status: PostpaidPaymentStatus;
}): { tone: StatusTone; label: string } => {
    const bank = payment.method === 'bankTransfer';
    switch (payment.status) {
        case 'success':
            return { tone: 'success', label: bank ? 'Verified' : 'Charged' };
        case 'failed':
            return { tone: 'warning', label: bank ? 'Rejected' : 'Charge failed' };
        case 'refunded':
            return { tone: 'neutral', label: 'Refunded' };
        default:
            return { tone: 'info', label: bank ? 'To verify' : 'Charge in progress' };
    }
};

export const PAYMENT_TABS: {
    key: PaymentsTab;
    label: string;
    status: PostpaidPaymentStatus | '';
    method: PostpaidPaymentMethod | '';
    empty: string;
}[] = [
    {
        key: 'toVerify',
        label: 'To verify',
        status: 'initiated',
        method: 'bankTransfer',
        empty: 'No bank transfers are waiting to be verified.',
    },
    {
        key: 'verified',
        label: 'Verified',
        status: 'success',
        method: 'bankTransfer',
        empty: 'No bank transfers have been verified yet.',
    },
    {
        key: 'rejected',
        label: 'Rejected',
        status: 'failed',
        method: 'bankTransfer',
        empty: 'No bank transfers have been rejected.',
    },
    // Autopay is not offered for now; the tab comes back with it.
    // {
    //     key: 'autopay',
    //     label: 'Autopay charges',
    //     status: '',
    //     method: 'autopay',
    //     empty: 'No autopay charges have run yet.',
    // },
    { key: 'all', label: 'All', status: '', method: '', empty: 'No payments yet.' },
];

export const billMonthLabel = (billMonth: string | null | undefined, format = 'MMM YYYY') =>
    billMonth ? dayjs(`${billMonth}-01`).format(format) : null;

export const isFullPayment = (payment: { amount: string | number }, bill: PaymentBillSummary) =>
    Number(payment.amount) >= Number(bill.amountDue);

export const amountNote = (payment: Pick<PostpaidPaymentRow, 'amount' | 'bill'>) => {
    if (!payment.bill) return 'Paid early, before the bill was issued';
    if (isFullPayment(payment, payment.bill)) return 'Pays the bill in full';
    return `Part payment of ${formatMoney(payment.bill.amountDue)} due`;
};

export const billNote = (bill: PaymentBillSummary | null) => {
    if (!bill) return 'Unbilled';
    if (bill.status === 'paid') return `Paid ${formatMoney(bill.totalAmount)}`;
    return `Due ${formatMoney(bill.amountDue)}`;
};

export const daysOverdue = (bill: PaymentBillSummary, today = dayjs()) =>
    Math.max(0, today.startOf('day').diff(dayjs(bill.dueDate).startOf('day'), 'day'));

export const REMARKS_MAX = 255;

export const UTR_PATTERN = /^[A-Z0-9]{12,22}$/;

export const normalizeReference = (value: unknown) =>
    String(value ?? '')
        .replace(/[\s-]/g, '')
        .toUpperCase();

export const PAYMENT_APPROVAL_LABELS: Record<PaymentApprovalType, string> = {
    paymentVerification: 'Waiting for a second admin to verify',
    paymentReversal: 'Reversal waiting for a second admin',
};

export const receivedDifference = (submitted: string | number, received: string | number) => {
    const diff = Number(received) - Number(submitted);
    if (
        received === '' ||
        received === null ||
        received === undefined ||
        !Number.isFinite(diff) ||
        diff === 0
    )
        return null;
    return diff < 0
        ? `${formatMoney(-diff)} less than submitted`
        : `${formatMoney(diff)} more than submitted`;
};

export const needsSecondApproval = (
    approvalLimit: string | number | null | undefined,
    received: string | number
) =>
    approvalLimit !== null &&
    approvalLimit !== undefined &&
    received !== '' &&
    Number(received) > Number(approvalLimit);
