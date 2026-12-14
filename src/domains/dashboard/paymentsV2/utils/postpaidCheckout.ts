import { v4 as uuidv4 } from 'uuid';

import { ServicesListResponse } from '@src/types/general';

import { EligibilityState, PostpaidEligibility } from '../../postpaid/types';
import { formatDate, formatMoney } from '../../postpaid/utils/applicationMeta';
import { monthName } from '../../postpaid/utils/walletMeta';

export const POSTPAID_SERVICE_LABEL = 'Postpaid';

export const POSTPAID_PAYMENT_URL = 'payment-gateway/postpaid-payments/payment';

export type OptionState =
    | EligibilityState
    | 'loading'
    | 'loadError'
    | 'paymentFailed'
    | 'unsupported';

export const SELECTABLE_STATES: OptionState[] = ['available', 'paymentFailed'];

export const isSelectableState = (state: OptionState) => SELECTABLE_STATES.includes(state);

export const hasPostpaidService = (data?: ServicesListResponse['data'] | null) =>
    Boolean(
        data?.some(
            item =>
                (item.label || '').trim().toLowerCase() === POSTPAID_SERVICE_LABEL.toLowerCase() &&
                item.hasAccess
        )
    );

export const resolveOptionState = (query: {
    isLoading: boolean;
    isError: boolean;
    data?: PostpaidEligibility | null;
    lastAttemptFailed: boolean;
}): OptionState => {
    if (query.isLoading) return 'loading';
    if (query.isError || !query.data) return 'loadError';
    if (query.data.state === 'available' && query.lastAttemptFailed) return 'paymentFailed';
    return query.data.state;
};

export const stateFromReason = (reason?: string | null): OptionState => {
    switch (reason) {
        case 'INSUFFICIENT_CREDIT':
        case 'LIMIT_RULE':
            return 'notEnoughCredit';
        case 'ACCOUNT_FROZEN':
            return 'billOverdue';
        case 'SERVICE_NOT_ELIGIBLE':
            return 'notEligible';
        case 'NOT_ON_PLAN':
            return 'notOnPlan';
        default:
            return 'paymentFailed';
    }
};

export const newIdempotencyKey = () => uuidv4();

export const toNumber = (value?: string | number | null) => Number(value ?? 0) || 0;

export const billMonthName = (eligibility: PostpaidEligibility) =>
    eligibility.billMonth ? monthName(eligibility.billMonth) : 'current';

export const billAfterPayment = (eligibility: PostpaidEligibility, payable: number) =>
    toNumber(eligibility.billSoFar) + payable;

export const availableAfterPayment = (eligibility: PostpaidEligibility, payable: number) =>
    Math.max(toNumber(eligibility.available) - payable, 0);

export const settlementLine = (eligibility: PostpaidEligibility) => {
    const due = eligibility.dueDate ? formatDate(eligibility.dueDate) : 'the due date';
    // Autopay is not offered for now; the autopay lines stay here for when it returns.
    // const card = eligibility.autopayCard;
    // if (eligibility.paymentMethod === 'autopay' && card) {
    //     return `Autopay on ${due} from ${card.cardBrand || 'your card'} •• ${card.last4 || '••••'}.`;
    // }
    // if (eligibility.paymentMethod === 'autopay')
    //     return `Autopay charges your card mandate on ${due}.`;
    return `Pay by ${due} by bank transfer.`;
};

export const availableLine = (eligibility: PostpaidEligibility) =>
    `Available ${formatMoney(eligibility.available)} of ${formatMoney(eligibility.creditLimit)}`;

export const nothingChargedNote = (eligibility: PostpaidEligibility) =>
    `Nothing is charged today. It’s added to your ${billMonthName(eligibility)} bill${
        eligibility.dueDate ? `, due ${formatDate(eligibility.dueDate)}` : ''
    }.`;
