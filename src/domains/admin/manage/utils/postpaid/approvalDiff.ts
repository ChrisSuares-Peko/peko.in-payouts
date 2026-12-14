import { FormDefinition } from '@components/molecular/postpaidForm/types';

import { formatMoney } from './money';
import { serviceLimitsShort, serviceLimitsText } from './serviceLimits';
import { ELIGIBLE_SERVICE_OPTIONS } from './settingsForm';
import { daysText } from './settingsText';
import { PostpaidApprovalRow } from '../../types/postpaid/approvals';
import { RuleEngineConfig } from '../../types/postpaid/ruleEngines';
import {
    BankAccount,
    BillPaymentMethod,
    PostpaidSettings,
    ServiceLimits,
} from '../../types/postpaid/settings';

export type SettingsValues = {
    paymentDays?: number;
    graceDays?: number;
    retryDays?: number[];
    eligibleServices?: string[];
    approvalLimit?: number | string;
    lateFee?: number | string | null;
    paymentMethods?: BillPaymentMethod[] | null;
    bankAccount?: BankAccount | null;
    serviceLimits?: ServiceLimits | null;
};

const bankAccountText = (account?: BankAccount | null) =>
    account
        ? [
              account.bankName,
              account.accountNumber,
              account.ifsc,
              account.ledgerAccountName && `books to ${account.ledgerAccountName}`,
          ]
              .filter(Boolean)
              .join(' · ')
        : 'Not set';

export const settingsValuesOf = (payload: PostpaidApprovalRow['payload']): SettingsValues =>
    (payload && typeof payload.values === 'object' && payload.values
        ? payload.values
        : {}) as SettingsValues;

export { formatRetryDays, ordinal } from './settingsText';

const serviceLabel = (key: string) =>
    ELIGIBLE_SERVICE_OPTIONS.find(option => option.value === key)?.label ?? key;

const servicesText = (keys?: string[]) =>
    keys && keys.length ? keys.map(serviceLabel).join(', ') : 'None';

const servicesCount = (keys?: string[]) =>
    `${keys?.length ?? 0} eligible service${keys?.length === 1 ? '' : 's'}`;

const feeText = (value?: number | string | null) =>
    value === null || value === undefined || value === '' ? 'None' : formatMoney(value);

export interface SettingDiffRow {
    key: keyof SettingsValues;
    label: string;
    now: string;
    after: string;
    nowShort: string;
    afterShort: string;
    phrase: string;
    changed: boolean;
    note?: string;
}

const LATE_FEE_NOTE = 'Charged once on each bill that turns overdue after the grace days.';

type RowSpec = {
    key: keyof SettingsValues;
    label: string;
    long: (values: SettingsValues) => string;
    short?: (values: SettingsValues) => string;
    phrase: (values: SettingsValues) => string;
    note?: string;
};

const ROWS: RowSpec[] = [
    {
        key: 'paymentDays',
        label: 'Days to pay',
        long: v => daysText(v.paymentDays),
        phrase: v => `${daysText(v.paymentDays)} to pay`,
    },
    // Autopay is not offered for now; the retry and method rows come back with it.
    // {
    //     key: 'retryDays',
    //     label: 'Retry days',
    //     long: v => formatRetryDays(v.retryDays),
    //     phrase: v => `retries ${formatRetryDays(v.retryDays).toLowerCase()}`,
    // },
    {
        key: 'graceDays',
        label: 'Grace days',
        long: v => daysText(v.graceDays),
        short: v => (v.graceDays === undefined ? '–' : String(v.graceDays)),
        phrase: v => `grace ${daysText(v.graceDays)}`,
    },
    {
        key: 'lateFee',
        label: 'Late fee',
        long: v => feeText(v.lateFee),
        short: v => feeText(v.lateFee).toLowerCase(),
        phrase: v => `late fee ${feeText(v.lateFee).toLowerCase()}`,
        note: LATE_FEE_NOTE,
    },
    {
        key: 'eligibleServices',
        label: 'Eligible services',
        long: v => servicesText(v.eligibleServices),
        short: v => servicesCount(v.eligibleServices),
        phrase: v => servicesCount(v.eligibleServices),
    },
    {
        key: 'approvalLimit',
        label: 'Approval limit',
        long: v => formatMoney(v.approvalLimit),
        phrase: v => `approval limit ${formatMoney(v.approvalLimit)}`,
    },
    // {
    //     key: 'paymentMethods',
    //     label: 'Bill payment methods',
    //     long: v => methodsText(v.paymentMethods ?? DEFAULT_BILL_METHODS),
    //     phrase: v => methodsText(v.paymentMethods ?? DEFAULT_BILL_METHODS).toLowerCase(),
    // },
    {
        key: 'bankAccount',
        label: 'Bank transfer account',
        long: v => bankAccountText(v.bankAccount),
        short: v => (v.bankAccount ? v.bankAccount.accountNumber : 'not set'),
        phrase: v =>
            v.bankAccount ? `bank account ${v.bankAccount.accountNumber}` : 'no bank account',
    },
    {
        key: 'serviceLimits',
        label: 'Service limits',
        long: v => serviceLimitsText(v.serviceLimits, serviceLabel),
        short: v => serviceLimitsShort(v.serviceLimits),
        phrase: v => `service limits ${serviceLimitsShort(v.serviceLimits)}`,
    },
];

const currentValuesOf = (settings: PostpaidSettings): SettingsValues => ({
    paymentDays: settings.paymentDays,
    graceDays: settings.graceDays,
    retryDays: settings.retryDays,
    eligibleServices: settings.eligibleServices,
    approvalLimit: settings.approvalLimit,
    lateFee: settings.lateFee,
    paymentMethods: settings.paymentMethods ?? ['autopay', 'bankTransfer'],
    bankAccount: settings.bankAccount ?? null,
    serviceLimits: settings.serviceLimits ?? null,
});

export const settingsDiff = (
    current: PostpaidSettings | null,
    proposed: SettingsValues
): SettingDiffRow[] => {
    const now = current ? currentValuesOf(current) : null;
    return ROWS.map(spec => {
        const after = spec.long(proposed);
        const nowText = now ? spec.long(now) : '–';
        const changed = !now || nowText !== after;
        return {
            key: spec.key,
            label: spec.label,
            now: nowText,
            after,
            nowShort: now ? (spec.short ?? spec.long)(now) : '–',
            afterShort: (spec.short ?? spec.long)(proposed),
            phrase: spec.phrase(proposed),
            changed,
            ...(spec.note && changed ? { note: spec.note } : {}),
        };
    });
};

export const settingsChangesLine = (rows: SettingDiffRow[]) => {
    const changed = rows.filter(row => row.changed);
    if (!changed.length) return 'No changes';
    return changed.map(row => `${row.label} ${row.nowShort} → ${row.afterShort}`).join(' · ');
};

export const settingsUnchangedLine = (rows: SettingDiffRow[]) => {
    const same = rows.filter(row => !row.changed);
    if (!same.length) return null;
    return `${same.length} setting${same.length === 1 ? ' stays' : 's stay'} the same: ${same
        .map(row => row.phrase)
        .join(', ')}`;
};

export interface ChangeList {
    lines: string[];
    count: number;
}

type KeyedDiff = { added: string[]; removed: string[]; changed: string[] };

const diffByKey = <T>(
    current: T[],
    proposed: T[],
    keyOf: (item: T) => string,
    labelOf: (item: T) => string
): KeyedDiff => {
    const before = new Map(current.map(item => [keyOf(item), item]));
    const after = new Map(proposed.map(item => [keyOf(item), item]));
    const result: KeyedDiff = { added: [], removed: [], changed: [] };
    after.forEach((item, key) => {
        const previous = before.get(key);
        if (!previous) result.added.push(labelOf(item));
        else if (JSON.stringify(previous) !== JSON.stringify(item))
            result.changed.push(labelOf(item));
    });
    before.forEach((item, key) => {
        if (!after.has(key)) result.removed.push(labelOf(item));
    });
    return result;
};

const describeDiff = (name: string, diff: KeyedDiff): { line: string; count: number } | null => {
    const parts = (['added', 'removed', 'changed'] as const)
        .filter(kind => diff[kind].length)
        .map(kind => `${diff[kind].length} ${kind} (${diff[kind].join(', ')})`);
    if (!parts.length) return null;
    return {
        line: `${name}: ${parts.join(', ')}`,
        count: diff.added.length + diff.removed.length + diff.changed.length,
    };
};

const collect = (lines: string[], entry: { line: string; count: number } | null) => {
    if (!entry) return 0;
    lines.push(entry.line);
    return entry.count;
};

export const engineDiff = (
    current: RuleEngineConfig | null,
    proposed: RuleEngineConfig
): ChangeList => {
    if (!current) return { lines: ['First published version.'], count: 0 };
    const lines: string[] = [];
    let count = 0;
    count += collect(
        lines,
        describeDiff(
            'Scorecard',
            diffByKey(
                current.scorecard,
                proposed.scorecard,
                item => item.key,
                item => item.label
            )
        )
    );
    count += collect(
        lines,
        describeDiff(
            'Tiers',
            diffByKey(
                current.tiers,
                proposed.tiers,
                tier => tier.name,
                tier => tier.name
            )
        )
    );
    count += collect(
        lines,
        describeDiff(
            'Rules',
            diffByKey(
                current.rules,
                proposed.rules,
                rule => rule.key,
                rule => rule.label
            )
        )
    );
    const guardrails: {
        key: keyof RuleEngineConfig['guardrails'];
        label: string;
        money: boolean;
    }[] = [
        { key: 'maxLimit', label: 'maximum limit', money: true },
        { key: 'minLimit', label: 'minimum limit', money: true },
        { key: 'maxPctOfMonthlyVolume', label: 'share of monthly spend', money: false },
        { key: 'volumeFieldKey', label: 'volume field', money: false },
    ];
    guardrails.forEach(({ key, label, money }) => {
        const before = current.guardrails[key];
        const after = proposed.guardrails[key];
        if (before === after) return;
        const show = (value: unknown) => {
            if (money) return formatMoney(value as number);
            if (key === 'maxPctOfMonthlyVolume') return `${value}%`;
            return String(value ?? 'none');
        };
        lines.push(`Guardrail: ${label} ${show(before)} → ${show(after)}`);
        count += 1;
    });
    const beforeServices = current.eligibleServices ?? null;
    const afterServices = proposed.eligibleServices ?? null;
    if (JSON.stringify(beforeServices) !== JSON.stringify(afterServices)) {
        if (!afterServices) lines.push('Eligible services: now inherited from settings');
        else if (!beforeServices)
            lines.push(`Eligible services: now ${servicesText(afterServices)}`);
        else {
            const diff = diffByKey(beforeServices, afterServices, key => key, serviceLabel);
            lines.push(
                describeDiff('Eligible services', diff)?.line ?? 'Eligible services changed'
            );
        }
        count += 1;
    }
    return lines.length
        ? { lines, count }
        : { lines: ['No changes from the live version.'], count: 0 };
};

export const formDiff = (current: FormDefinition | null, proposed: FormDefinition): ChangeList => {
    if (!current) return { lines: ['First published version.'], count: 0 };
    const lines: string[] = [];
    let count = 0;
    count += collect(
        lines,
        describeDiff(
            'Questions',
            diffByKey(
                current.fields,
                proposed.fields,
                field => field.key,
                field => field.label
            )
        )
    );
    count += collect(
        lines,
        describeDiff(
            'Documents',
            diffByKey(
                current.requiredDocuments,
                proposed.requiredDocuments,
                document => document.documentType,
                document => document.label
            )
        )
    );
    count += collect(
        lines,
        describeDiff(
            'Sections',
            diffByKey(
                current.layout.sections,
                proposed.layout.sections,
                section => section.key,
                section => section.title
            )
        )
    );
    count += collect(
        lines,
        describeDiff(
            'Review groups',
            diffByKey(
                current.layout.reviewGroups,
                proposed.layout.reviewGroups,
                group => group.key,
                group => group.label
            )
        )
    );
    if (
        JSON.stringify(current.layout.uploadRules) !== JSON.stringify(proposed.layout.uploadRules)
    ) {
        lines.push(
            `Upload rules: ${proposed.layout.uploadRules.accept.join(', ')}, up to ${proposed.layout.uploadRules.maxSizeMb} MB`
        );
        count += 1;
    }
    return lines.length
        ? { lines, count }
        : { lines: ['No changes from the live version.'], count: 0 };
};
