import dayjs from 'dayjs';

import { formatMoney } from './money';
import { AccountBehaviour, AccountReview } from '../../types/postpaid/accounts';

const REASON_PREFIX = /^Monthly review:\s*/;

const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? '' : 's'}`;

export const behaviourLine = (behaviour: AccountBehaviour) => {
    if (behaviour.avgDaysLate === null) return 'No settled bills to review yet.';
    return `Last ${plural(behaviour.bills.length, 'bill')}: ${behaviour.avgDaysLate} days late on average, ${behaviour.overdueCount} overdue, ${plural(behaviour.onTimeStreak, 'bill')} on time in a row.`;
};

export const reviewLine = (review: AccountReview, pendingApprovalId: string | null) => {
    const date = dayjs(review.reviewedAt).format('DD MMM YYYY');
    const stripped = (review.reason ?? '').replace(REASON_PREFIX, '');
    const reason = stripped.charAt(0).toUpperCase() + stripped.slice(1);
    if (!review.toLimit) return `Reviewed ${date}: limit kept. ${reason}`.trim();
    const waiting = review.approvalId && review.approvalId === pendingApprovalId;
    return `Reviewed ${date}: proposed ${formatMoney(review.fromLimit)} → ${formatMoney(review.toLimit)}${waiting ? `, waiting for approval #${review.approvalId}` : ''}. ${reason}`.trim();
};
