import { billsPath } from './billMeta';
import { dashboardPath } from './walletMeta';

const POSTPAID_PREFIX = 'POSTPAID_';

const BILL_CATEGORIES = new Set([
    'POSTPAID_BILL_ISSUED',
    'POSTPAID_DUE_SOON',
    'POSTPAID_DUE_TODAY',
    'POSTPAID_OVERDUE',
    'POSTPAID_FROZEN',
    'POSTPAID_FEE_CHARGED',
    'POSTPAID_PAYMENT_SUBMITTED',
    'POSTPAID_PAYMENT_RECEIVED',
    'POSTPAID_PAYMENT_REJECTED',
    'POSTPAID_VERIFICATION_DELAYED',
    'POSTPAID_PAYMENT_REVERSED',
]);

export const postpaidPathOf = (category: string | undefined) => {
    if (!category || !category.startsWith(POSTPAID_PREFIX)) return null;
    return BILL_CATEGORIES.has(category) ? billsPath() : dashboardPath();
};
