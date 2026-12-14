import { paths } from '@src/routes/paths';

import { OptionState, availableLine } from './postpaidCheckout';
import { PostpaidEligibility, ServiceLimitNotice } from '../../postpaid/types';
import {
    activatePath,
    applicationPath,
    applyStepPath,
    formatDate,
    formatMoney,
} from '../../postpaid/utils/applicationMeta';
import { billPath, currentBillPath } from '../../postpaid/utils/billMeta';
import { monthName, serviceLabelOf } from '../../postpaid/utils/walletMeta';

export type OptionAction = { label: string; path?: string; retry?: boolean };

export type OptionCopy = {
    subLabel: string;
    selectable: boolean;
    disabled: boolean;
    tag?: { label: string; tone: 'info' | 'warning' | 'neutral' };
    note?: {
        tone: 'info' | 'warning' | 'danger';
        title: string;
        text?: string;
        action?: OptionAction;
    };
    action?: OptionAction;
};

const INFO = { selectable: false, disabled: false } as const;
const DISABLED = { selectable: true, disabled: true } as const;

const payEarly = (): OptionAction => ({ label: 'Pay your bill early', path: currentBillPath() });

const limitedLine = (e: PostpaidEligibility) =>
    e.serviceLimit
        ? `${availableLine(e)} · Up to ${formatMoney(e.serviceLimit.allowed)} for this service`
        : availableLine(e);

const serviceLimitCopy = (e: PostpaidEligibility, limit: ServiceLimitNotice): OptionCopy => ({
    ...DISABLED,
    subLabel: availableLine(e),
    note: {
        tone: 'warning',
        title: limit.message,
        text: `${formatMoney(limit.allowed)} is left under this limit. Choose another payment method for this payment.`,
        action: limit.rule === 'newAccount' ? payEarly() : undefined,
    },
});

export const optionCopy = (
    state: OptionState,
    eligibility: PostpaidEligibility | null,
    payable: number,
    accessKey: string,
    serviceName?: string
): OptionCopy => {
    const e = eligibility ?? ({ state: 'notApplied' } as PostpaidEligibility);
    switch (state) {
        case 'available':
        case 'paymentFailed':
            return {
                selectable: true,
                disabled: false,
                subLabel: limitedLine(e),
                tag: e.dueDate
                    ? { label: `Pay by ${formatDate(e.dueDate)}`, tone: 'neutral' }
                    : undefined,
                note:
                    state === 'paymentFailed'
                        ? {
                              tone: 'danger',
                              title: 'Payment didn’t go through',
                              text: 'Your Postpaid limit wasn’t used. Try again, or choose another payment method.',
                          }
                        : undefined,
            };
        case 'notEnoughCredit':
            if (e.serviceLimit) return serviceLimitCopy(e, e.serviceLimit);
            return {
                ...DISABLED,
                subLabel: availableLine(e),
                note: {
                    tone: 'warning',
                    title: `This payment needs ${formatMoney(payable)}, which is more than your available credit.`,
                    text: 'Pay your bill early to free up credit.',
                    action: payEarly(),
                },
            };
        case 'notEligible':
            return {
                ...DISABLED,
                subLabel: `Available ${formatMoney(e.available)}`,
                note: {
                    tone: 'warning',
                    title: `Not available for ${serviceName || serviceLabelOf(e.serviceLabel || accessKey)}`,
                    text: 'Choose another payment method for this payment.',
                },
            };
        case 'billOverdue': {
            const bill = e.overdueBill;
            return {
                ...DISABLED,
                subLabel: 'Paused until the overdue bill is paid',
                note: {
                    tone: 'danger',
                    title: 'Postpaid is paused',
                    text: bill
                        ? `Your ${monthName(bill.billMonth)} bill of ${formatMoney(bill.totalAmount)} was due on ${formatDate(bill.dueDate)}. Pay it to use Postpaid again.`
                        : 'Pay the overdue bill to use Postpaid again.',
                    action: bill
                        ? { label: 'Pay bill', path: billPath(bill.billMonth) }
                        : undefined,
                },
            };
        }
        case 'notApplied':
            return {
                ...INFO,
                subLabel: 'Get a monthly credit limit and pay for business purchases once a month.',
                action: { label: 'Apply now', path: applyStepPath('business') },
            };
        case 'inReview':
            return {
                ...INFO,
                subLabel:
                    'We’re reviewing your application and will let you know when your limit is ready.',
                tag: { label: 'In review', tone: 'info' },
            };
        case 'infoNeeded':
            return {
                ...INFO,
                subLabel: `Upload ${e.requestedItem || 'the requested document'} to finish your application.`,
                tag: { label: 'Action needed', tone: 'warning' },
                action: { label: 'Upload document', path: applicationPath() },
            };
        case 'notActivated':
            return {
                ...INFO,
                subLabel: 'Your limit is ready. Activate Postpaid to start using it.',
                action: { label: 'Activate', path: activatePath() },
            };
        case 'notAvailable':
            return {
                ...INFO,
                subLabel: 'Peko Postpaid isn’t available on your account right now.',
                action: { label: 'Contact support', path: paths.dashboard.needHelp },
            };
        case 'loadError':
            return {
                ...INFO,
                subLabel: 'We couldn’t load your Postpaid balance.',
                action: { label: 'Retry', retry: true },
            };
        case 'unsupported':
            return {
                ...INFO,
                subLabel: 'Peko Postpaid isn’t available for this purchase.',
            };
        case 'notOnPlan':
            return {
                ...INFO,
                subLabel: 'Peko Postpaid isn’t included in your plan.',
                action: { label: 'View plans', path: paths.dashboard.plans },
            };
        default:
            return { ...INFO, subLabel: 'Loading Peko Postpaid' };
    }
};

export const POSTPAID_RENEWAL_NOTE =
    'Renews from your Peko Postpaid credit while credit is available. Cancel anytime.';
