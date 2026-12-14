import dayjs, { Dayjs } from 'dayjs';

import { APPLY_STEPS, formatDate, formatMoney } from './applicationMeta';
import { monthName, toPaise } from './walletMeta';
import { ApplyStep, BillPaymentMethod, PostpaidSummary, PostpaidSummaryAccount } from '../types';

export const SUMMARY_COLORS = {
    near: '#D46B08',
    amber: '#D48806',
    green: '#389E0D',
    stepDone: '#26A411',
    track: '#F0F0F0',
    warningPanel: '#FFF7E6',
    warningBorder: '#FFE7BA',
    errorPanel: '#FFF2F0',
    errorBorder: '#FFCCC7',
    triggerOpen: '#F5F5F5',
    promoGradient: 'linear-gradient(160deg, #FFF4F3 0%, #FFFFFF 60%)',
} as const;

export const draftStepsOf = (nextStep?: ApplyStep | null) => {
    const done = APPLY_STEPS.findIndex(step => step.key === nextStep);
    if (done < 0) return null;
    const total = APPLY_STEPS.length;
    return {
        done,
        total,
        label: `${done} of ${total} steps done · Next: ${APPLY_STEPS[done].title}`,
    };
};

export type ActiveVariant = 'ready' | 'noBill' | 'pending' | 'dueAutopay' | 'dueManual';

const NEAR_LIMIT_PCT = 85;
const SOON_DAYS = 3;

const pctLabelOf = (used: number, pct: number) => {
    if (used <= 0) return '0%';
    if (pct < 1) return '<1%';
    return `${Math.round(pct)}%`;
};

export const usage = (account: Pick<PostpaidSummaryAccount, 'creditLimit' | 'used'>) => {
    const limit = toPaise(account.creditLimit);
    const used = toPaise(account.used);
    const pct = limit > 0 ? (used / limit) * 100 : 0;
    return {
        pct,
        pctLabel: pctLabelOf(used, pct),
        barWidth: used > 0 ? Math.min(100, Math.max(pct, 1)) : 0,
        near: pct >= NEAR_LIMIT_PCT,
    };
};

export const daysUntilDue = (dueDate: string, today: Dayjs = dayjs()) =>
    dayjs(dueDate).startOf('day').diff(today.startOf('day'), 'day');

export const mandateActive = (account: PostpaidSummaryAccount) =>
    account.paymentMethod === 'autopay' && account.mandate !== null;

export const activeVariant = (
    account: PostpaidSummaryAccount,
    today: Dayjs = dayjs()
): ActiveVariant => {
    const bill = account.dueBill;
    if (!account.hasBills && toPaise(account.used) === 0 && !bill) return 'ready';
    if (!bill) return 'noBill';
    if (account.pendingPayment) return 'pending';
    if (
        mandateActive(account) &&
        daysUntilDue(bill.dueDate, today) >= 0 &&
        bill.status !== 'overdue'
    ) {
        return 'dueAutopay';
    }
    return 'dueManual';
};

export const manualLine = (account: PostpaidSummaryAccount, today: Dayjs = dayjs()) => {
    const bill = account.dueBill;
    if (!bill) return '';
    const date = formatDate(bill.dueDate);
    if (bill.status === 'overdue') return 'This bill is overdue. Pay it now to avoid a pause.';
    if (daysUntilDue(bill.dueDate, today) < 0) {
        return `This bill was due on ${date}. Pay it now to avoid a pause.`;
    }
    if (account.paymentMethod === 'bankTransfer') return `Pay by bank transfer by ${date}.`;
    return `Autopay has no card mandate yet. Pay by bank transfer by ${date}.`;
};

export const isPastDue = (account: PostpaidSummaryAccount, today: Dayjs = dayjs()) =>
    Boolean(
        account.dueBill &&
        (account.dueBill.status === 'overdue' || daysUntilDue(account.dueBill.dueDate, today) < 0)
    );

export const needsAttention = (summary: PostpaidSummary, today: Dayjs = dayjs()) => {
    if (summary.state === 'infoNeeded' || summary.state === 'paused') return true;
    const { account } = summary;
    if (summary.state !== 'active' || !account) return false;
    if (usage(account).near) return true;
    const bill = account.dueBill;
    if (!bill || account.pendingPayment) return false;
    if (bill.status === 'overdue') return true;
    return (
        activeVariant(account, today) === 'dueManual' &&
        daysUntilDue(bill.dueDate, today) <= SOON_DAYS
    );
};

export const promoMethodsText = (methods: BillPaymentMethod[]) => {
    const autopay = methods.includes('autopay');
    const bank = methods.includes('bankTransfer');
    if (autopay && bank) return 'by autopay or bank transfer';
    return autopay ? 'by autopay' : 'by bank transfer';
};

const activeAriaLabel = (account: PostpaidSummaryAccount) => {
    const parts = [`Peko Postpaid: ${formatMoney(account.available)} available.`];
    const bill = account.dueBill;
    if (bill) {
        parts.push(
            `${monthName(bill.billMonth)} bill of ${formatMoney(bill.amountDue)} due on ${formatDate(bill.dueDate)}.`
        );
    }
    if (account.pendingPayment) parts.push('Bank transfer awaiting verification.');
    const { near, pctLabel } = usage(account);
    if (near) parts.push(`${pctLabel} of your limit used.`);
    return parts.join(' ');
};

export const headerAriaLabel = (summary: PostpaidSummary) => {
    switch (summary.state) {
        case 'notApplied':
            return 'Peko Postpaid: get a monthly credit limit';
        case 'draft':
            return 'Peko Postpaid: finish your application';
        case 'inReview':
            return 'Peko Postpaid: application in review';
        case 'infoNeeded': {
            const count = summary.application?.openRequests ?? 1;
            return count === 1
                ? 'Peko Postpaid: 1 document needed'
                : `Peko Postpaid: ${count} documents needed`;
        }
        case 'approved':
            return `Peko Postpaid: ${formatMoney(summary.offer?.creditLimit ?? '0')} limit ready to activate`;
        case 'active':
            return summary.account ? activeAriaLabel(summary.account) : 'Peko Postpaid';
        case 'paused':
            return 'Peko Postpaid is paused';
        default:
            return '';
    }
};
