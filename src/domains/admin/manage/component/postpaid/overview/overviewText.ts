import { formatWaiting } from '@utils/dateFormat';

import { PostpaidApprovalType } from '../../../types/postpaid/approvals';
import { NextUpEntry, OverviewCounts } from '../../../types/postpaid/overview';
import { formatMoney } from '../../../utils/postpaid/money';
import { joinNatural } from '../../../utils/postpaid/settingsText';

const plural = (count: number, one: string, many: string) => (count === 1 ? one : many);

export const applicationsLine = (counts: OverviewCounts, nextUp: NextUpEntry[]) => {
    const { submitted, inReview } = counts.applications;
    if (submitted + inReview === 0) return 'Nothing to review right now.';
    const oldest = nextUp.find(entry => entry.kind === 'application' && entry.since);
    const parts = [`${submitted} new, ${inReview} in review.`];
    if (oldest?.since) parts.push(`The oldest has waited ${formatWaiting(oldest.since)}.`);
    return parts.join(' ');
};

const APPROVAL_PHRASES: Record<PostpaidApprovalType, [string, string]> = {
    application: ['a new account limit', 'new account limits'],
    limitChange: ['a limit change', 'limit changes'],
    settings: ['a settings change', 'settings changes'],
    ruleEngine: ['a rule engine publish', 'rule engine publishes'],
    onboardingForm: ['a form publish', 'form publishes'],
    paymentVerification: ['a payment to verify', 'payments to verify'],
    paymentReversal: ['a payment reversal', 'payment reversals'],
};

export const approvalsLine = (counts: OverviewCounts) => {
    const phrases = (Object.keys(APPROVAL_PHRASES) as PostpaidApprovalType[])
        .filter(type => (counts.approvalsByType?.[type] ?? 0) > 0)
        .map(type => {
            const n = counts.approvalsByType[type];
            const [one, many] = APPROVAL_PHRASES[type];
            return n === 1 ? one : `${n} ${many}`;
        });
    if (!phrases.length) return 'Nothing is waiting for you.';
    const line = joinNatural(phrases);
    return `${line.charAt(0).toUpperCase()}${line.slice(1)}.`;
};

export const paymentsLine = (counts: OverviewCounts) => {
    if (counts.paymentsToVerify <= 0) return 'No transfers to check.';
    const line = `${formatMoney(counts.paymentsToVerifyAmount)} submitted against bills.`;
    const overSla = counts.verification?.overSla ?? 0;
    if (!overSla) return line;
    return `${line} ${overSla} over the SLA, the oldest for ${counts.verification.oldestHours} h.`;
};

export const pausedLine = (counts: OverviewCounts) => {
    const { frozen, frozenOverdue, frozenManual } = counts.accounts;
    if (!frozen) return 'No account is paused.';
    return `${frozenOverdue} for an overdue ${plural(frozenOverdue, 'bill', 'bills')}, ${frozenManual} by an admin.`;
};

export const itemsLabel = (count: number) => `${count} ${plural(count, 'item', 'items')}`;

export const accountsLabel = (count: number) => `${count} ${plural(count, 'account', 'accounts')}`;

export const changesLabel = (count: number) =>
    `${count} ${plural(count, 'change', 'changes')} waiting for approval`;
