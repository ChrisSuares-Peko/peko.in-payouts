import dayjs, { Dayjs } from 'dayjs';

import { accessKeys } from '@utils/accessKeys';

import { formatMoney } from './money';
import { newAccountInputsOf, serviceLimitsOf, toServiceLimitRows } from './serviceLimits';
import { daysText, formatRetryDays, methodsText } from './settingsText';
import {
    BankAccount,
    BillPaymentMethod,
    LedgerAccountChoice,
    PostpaidSettings,
    PostpaidSettingsFormValues,
    PostpaidSettingsUpdatePayload,
} from '../../types/postpaid/settings';

export const RETRY_DAY_MAX_OPTION = 28;

export const BILL_PAYMENT_METHODS: BillPaymentMethod[] = ['autopay', 'bankTransfer'];

export const PAYMENT_METHOD_LABELS: Record<BillPaymentMethod, string> = {
    autopay: 'Autopay (card mandate)',
    bankTransfer: 'Bank transfer',
};

export const BILL_PAYMENT_METHOD_OPTIONS = BILL_PAYMENT_METHODS.map(value => ({
    value,
    label: PAYMENT_METHOD_LABELS[value],
}));

// Autopay is not offered for now: every save keeps bills on bank transfer, with no retry days.
export const SAVED_BILL_METHODS: BillPaymentMethod[] = ['bankTransfer'];

export const BANK_FIELDS = [
    'bankAccountName',
    'bankAccountNumber',
    'bankIfsc',
    'bankName',
    'bankBranch',
] as const;

export type BankField = (typeof BANK_FIELDS)[number];

export const EMPTY_SETTINGS_FORM: PostpaidSettingsFormValues = {
    paymentDays: '',
    graceDays: '',
    retryDays: [],
    eligibleServices: [],
    approvalLimit: '',
    lateFee: '',
    paymentMethods: [...SAVED_BILL_METHODS],
    bankAccountName: '',
    bankAccountNumber: '',
    bankIfsc: '',
    bankName: '',
    bankBranch: '',
    bankLedgerAccount: null,
    serviceLimits: [],
    newAccountDays: '',
    newAccountShare: '',
};

const toInputNumber = (value: string | number | null | undefined) =>
    value === null || value === undefined || value === '' ? '' : String(Number(value));

export const toSettingsFormValues = (
    settings: PostpaidSettings | null
): PostpaidSettingsFormValues =>
    settings
        ? {
              paymentDays: String(settings.paymentDays),
              graceDays: String(settings.graceDays),
              retryDays: settings.retryDays.map(String),
              eligibleServices: [...settings.eligibleServices],
              approvalLimit: toInputNumber(settings.approvalLimit),
              lateFee: toInputNumber(settings.lateFee),
              paymentMethods: [...(settings.paymentMethods ?? SAVED_BILL_METHODS)],
              bankAccountName: settings.bankAccount?.accountName ?? '',
              bankAccountNumber: settings.bankAccount?.accountNumber ?? '',
              bankIfsc: settings.bankAccount?.ifsc ?? '',
              bankName: settings.bankAccount?.bankName ?? '',
              bankBranch: settings.bankAccount?.branch ?? '',
              bankLedgerAccount: settings.bankAccount?.ledgerAccountId
                  ? {
                        id: settings.bankAccount.ledgerAccountId,
                        name: settings.bankAccount.ledgerAccountName ?? '',
                    }
                  : null,
              serviceLimits: toServiceLimitRows(settings.serviceLimits),
              ...newAccountInputsOf(settings.serviceLimits),
          }
        : EMPTY_SETTINGS_FORM;

export const bankAccountOf = (values: PostpaidSettingsFormValues): BankAccount | null => {
    if (BANK_FIELDS.every(field => values[field].trim() === '')) return null;
    return {
        accountName: values.bankAccountName.trim(),
        accountNumber: values.bankAccountNumber.trim(),
        ifsc: values.bankIfsc.trim().toUpperCase(),
        bankName: values.bankName.trim(),
        branch: values.bankBranch.trim(),
        ...(values.bankLedgerAccount && {
            ledgerAccountId: values.bankLedgerAccount.id,
            ledgerAccountName: values.bankLedgerAccount.name,
        }),
    };
};

export const toSettingsPayload = (
    values: PostpaidSettingsFormValues
): PostpaidSettingsUpdatePayload => ({
    paymentDays: Number(values.paymentDays),
    graceDays: Number(values.graceDays),
    // retryDays: values.retryDays.map(Number).sort((a, b) => a - b),
    retryDays: [],
    eligibleServices: values.eligibleServices,
    approvalLimit: Number(values.approvalLimit),
    lateFee: values.lateFee === '' ? null : Number(values.lateFee),
    // paymentMethods: values.paymentMethods as BillPaymentMethod[],
    paymentMethods: [...SAVED_BILL_METHODS],
    bankAccount: bankAccountOf(values),
    serviceLimits: serviceLimitsOf(values),
});

export const RETRY_DAY_OPTIONS = Array.from({ length: RETRY_DAY_MAX_OPTION }, (_, index) => {
    const day = index + 1;
    return { label: `${day} day${day === 1 ? '' : 's'} later`, value: String(day) };
});

const uniqueByValue = (entries: [string, string][]) => {
    const seen = new Set<string>();
    return entries.filter(([, value]) => {
        if (seen.has(value)) return false;
        seen.add(value);
        return true;
    });
};

export const ELIGIBLE_SERVICE_OPTIONS = uniqueByValue(
    Object.entries(accessKeys).filter(
        (entry): entry is [string, string] =>
            typeof entry[1] === 'string' && entry[1] !== accessKeys.pekoPostpaid
    )
)
    .map(([name, value]) => ({ label: `${name} (${value})`, value }))
    .sort((a, b) => a.label.localeCompare(b.label));

export const AUTOPAY_LEAD_DAYS = 2;

export const SETTINGS_FIELD_LABELS: Record<keyof PostpaidSettingsFormValues, string> = {
    paymentDays: 'Days to pay',
    retryDays: 'Retry days',
    paymentMethods: 'Bill payment methods',
    graceDays: 'Grace days',
    lateFee: 'Late fee',
    approvalLimit: 'Approval limit',
    eligibleServices: 'Eligible services',
    bankAccountName: 'Account name',
    bankAccountNumber: 'Account number',
    bankIfsc: 'IFSC',
    bankName: 'Bank',
    bankBranch: 'Branch',
    bankLedgerAccount: 'Ledger account',
    serviceLimits: 'Capped services',
    newAccountDays: 'New-account period',
    newAccountShare: 'New-account share',
};

type SettingsFormValue = PostpaidSettingsFormValues[keyof PostpaidSettingsFormValues];

export const displaySettingValue = (
    key: keyof PostpaidSettingsFormValues,
    value: SettingsFormValue
): string => {
    if (key === 'serviceLimits') {
        const count = (value as unknown[]).length;
        return count ? `${count} service${count === 1 ? '' : 's'}` : 'None';
    }
    if (key === 'newAccountDays') return value === '' ? 'Off' : daysText(value as string);
    if (key === 'newAccountShare') return value === '' ? 'Off' : `${value}% of the limit`;
    if (key === 'paymentDays') return daysText(value as string);
    if (key === 'retryDays') return formatRetryDays(value as string[]);
    if (key === 'paymentMethods') return methodsText(value as string[]);
    if (key === 'graceDays') return daysText(value as string);
    if (key === 'lateFee') return value === '' ? 'None' : formatMoney(value as string);
    if (key === 'approvalLimit') return value === '' ? '–' : formatMoney(value as string);
    if (key === 'bankLedgerAccount')
        return (value as LedgerAccountChoice | null)?.name || 'Not set';
    if (key === 'bankIfsc') return value === '' ? 'Not set' : String(value).toUpperCase();
    if ((BANK_FIELDS as readonly string[]).includes(key))
        return value === '' ? 'Not set' : String(value);
    const count = (value as string[]).length;
    return `${count} service${count === 1 ? '' : 's'}`;
};

const comparable = (value: SettingsFormValue) =>
    Array.isArray(value) && value.every(item => typeof item === 'string')
        ? JSON.stringify([...(value as string[])].sort())
        : JSON.stringify(value);

const sameValue = (a: SettingsFormValue, b: SettingsFormValue) => comparable(a) === comparable(b);

export interface SettingsChange {
    key: keyof PostpaidSettingsFormValues;
    label: string;
    from: string;
    to: string;
}

export const settingsChanges = (
    values: PostpaidSettingsFormValues,
    initial: PostpaidSettingsFormValues
): SettingsChange[] =>
    (Object.keys(SETTINGS_FIELD_LABELS) as (keyof PostpaidSettingsFormValues)[])
        .filter(key => !sameValue(values[key], initial[key]))
        .map(key => ({
            key,
            label: SETTINGS_FIELD_LABELS[key],
            from: displaySettingValue(key, initial[key]),
            to: displaySettingValue(key, values[key]),
        }));

export const lastRetryDay = (retryDays: (string | number)[]) =>
    retryDays.length ? Math.max(...retryDays.map(Number)) : null;

export interface BillRunStep {
    key: string;
    date: string;
    title: string;
    note: string;
}

export interface BillRunPreview {
    runLabel: string;
    steps: BillRunStep[];
}

export const nextWorkingDay = (day: Dayjs) => {
    if (day.day() === 6) return day.add(2, 'day');
    if (day.day() === 0) return day.add(1, 'day');
    return day;
};

export const billRunPreview = (
    values: Pick<PostpaidSettingsFormValues, 'paymentDays' | 'retryDays' | 'graceDays'>,
    today: Dayjs = dayjs()
): BillRunPreview | null => {
    const paymentDays = Number(values.paymentDays);
    if (!paymentDays) return null;
    const issue = today.startOf('day');
    const day = issue.add(paymentDays, 'day');
    const due = nextWorkingDay(day);
    // Autopay is not offered for now; the charge and retry steps stay here for when it returns.
    // const retries = values.retryDays
    //     .map(Number)
    //     .filter(day => day > 0)
    //     .sort((a, b) => a - b);
    const grace = Number(values.graceDays) || 0;
    const steps: BillRunStep[] = [
        {
            key: 'issue',
            date: issue.format('DD MMM'),
            title: 'Bill issued',
            note: 'On the account’s own day of the month',
        },
        // {
        //     key: 'request',
        //     date: due.subtract(AUTOPAY_LEAD_DAYS, 'day').format('DD MMM'),
        //     title: 'Autopay charge requested',
        //     note: 'Two days ahead, scheduled for the due date',
        // },
        {
            key: 'due',
            date: due.format('DD MMM'),
            title: 'Due date',
            note: due.isSame(day, 'day')
                ? `Bank transfers are due, ${paymentDays} days later`
                : `Bank transfers are due; ${day.format('DD MMM')} is a weekend`,
        },
        // ...retries.map((day, index) => ({
        //     key: `retry-${day}`,
        //     date: due.add(day, 'day').format('DD MMM'),
        //     title: `Retry ${index + 1}`,
        //     note:
        //         index === retries.length - 1 && retries.length > 1
        //             ? 'Last retry'
        //             : 'Only if the charge failed',
        // })),
        {
            key: 'grace',
            date: due.add(grace, 'day').format('DD MMM'),
            title: 'Grace ends',
            note: 'Still unpaid: the bill is overdue and Postpaid pauses',
        },
    ];
    return { runLabel: issue.format('DD MMM YYYY'), steps };
};
