import { formatMoney } from './money';
import { daysText } from './settingsText';
import {
    NewAccountRamp,
    ServiceLimitFormRow,
    ServiceLimitRule,
    ServiceLimits,
} from '../../types/postpaid/settings';

export const EMPTY_SERVICE_LIMIT: ServiceLimitFormRow = {
    service: '',
    perTransaction: '',
    perDay: '',
    shareOfLimit: '',
};

export const NO_SERVICE_LIMITS: ServiceLimits = { services: {}, newAccount: null };

const toInput = (value?: string | number | null) =>
    value === null || value === undefined || value === '' ? '' : String(Number(value));

const toNumberOrNull = (value: string) => (value.trim() === '' ? null : Number(value));

export const toServiceLimitRows = (limits?: ServiceLimits | null): ServiceLimitFormRow[] =>
    Object.entries(limits?.services ?? {}).map(([service, rule]) => ({
        service,
        perTransaction: toInput(rule.perTransaction),
        perDay: toInput(rule.perDay),
        shareOfLimit: toInput(rule.shareOfLimit),
    }));

export const newAccountInputsOf = (limits?: ServiceLimits | null) => ({
    newAccountDays: toInput(limits?.newAccount?.days),
    newAccountShare: toInput(limits?.newAccount?.shareOfLimit),
});

export const serviceLimitsOf = (values: {
    serviceLimits: ServiceLimitFormRow[];
    newAccountDays: string;
    newAccountShare: string;
}): ServiceLimits => ({
    services: Object.fromEntries(
        values.serviceLimits
            .filter(row => row.service !== '')
            .map(row => [
                row.service,
                {
                    perTransaction: toNumberOrNull(row.perTransaction),
                    perDay: toNumberOrNull(row.perDay),
                    shareOfLimit: toNumberOrNull(row.shareOfLimit),
                },
            ])
    ),
    newAccount:
        values.newAccountDays.trim() !== '' && values.newAccountShare.trim() !== ''
            ? { days: Number(values.newAccountDays), shareOfLimit: Number(values.newAccountShare) }
            : null,
});

const isSet = (value?: string | number | null) =>
    value !== null && value !== undefined && value !== '';

const ruleText = (rule: ServiceLimitRule) =>
    [
        isSet(rule.perTransaction) ? `${formatMoney(rule.perTransaction)} a purchase` : null,
        isSet(rule.perDay) ? `${formatMoney(rule.perDay)} a day` : null,
        isSet(rule.shareOfLimit) ? `${rule.shareOfLimit}% of the limit a month` : null,
    ]
        .filter(Boolean)
        .join(', ');

export const rampText = (ramp?: NewAccountRamp | null) =>
    ramp ? `new accounts ${ramp.shareOfLimit}% for ${daysText(ramp.days)}` : null;

const cappedCount = (limits?: ServiceLimits | null) => Object.keys(limits?.services ?? {}).length;

export const serviceLimitsShort = (limits?: ServiceLimits | null) => {
    const count = cappedCount(limits);
    const parts = [
        count ? `${count} service${count === 1 ? '' : 's'} capped` : null,
        rampText(limits?.newAccount),
    ].filter(Boolean);
    return parts.length ? parts.join(', ') : 'none';
};

export const serviceLimitsText = (
    limits: ServiceLimits | null | undefined,
    labelOf: (key: string) => string
) => {
    const lines = Object.entries(limits?.services ?? {}).map(
        ([service, rule]) => `${labelOf(service)}: ${ruleText(rule)}`
    );
    const ramp = limits?.newAccount
        ? `New accounts: ${limits.newAccount.shareOfLimit}% of the limit for the first ${daysText(limits.newAccount.days)}`
        : null;
    const all = ramp ? [...lines, ramp] : lines;
    return all.length ? all.join('; ') : 'None';
};
