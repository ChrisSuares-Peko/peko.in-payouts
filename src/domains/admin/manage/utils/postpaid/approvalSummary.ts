import { settingsChangesLine, settingsDiff, settingsValuesOf } from './approvalDiff';
import { formatMoney } from './money';
import { PostpaidApprovalRow } from '../../types/postpaid/approvals';
import { PostpaidSettings } from '../../types/postpaid/settings';

export { formatRetryDays, settingsValuesOf } from './approvalDiff';

export type SummaryContext = {
    settings?: PostpaidSettings | null;
    changes?: number | null;
};

const text = (value: unknown) => (value === undefined || value === null ? '–' : String(value));

export const versionLine = (payload: PostpaidApprovalRow['payload']) => {
    const name = typeof payload?.name === 'string' ? payload.name : null;
    const version = typeof payload?.version === 'number' ? payload.version : null;
    if (!name) return null;
    if (version === null) return name;
    return version > 1 ? `${name} v${version - 1} → v${version}` : `${name} v${version}`;
};

const settingsLine = (row: PostpaidApprovalRow, context: SummaryContext) => {
    const proposed = settingsValuesOf(row.payload);
    if (context.settings === undefined) {
        const rows = settingsDiff(null, proposed);
        return rows.map(item => `${item.label} ${item.afterShort}`).join(' · ');
    }
    if (context.settings === null)
        return `First settings · ${settingsChangesLine(settingsDiff(null, proposed)).replace(/– → /g, '')}`;
    return settingsChangesLine(settingsDiff(context.settings, proposed));
};

const applicationLine = (row: PostpaidApprovalRow, context: SummaryContext) => {
    const payload = row.payload ?? {};
    const limit = Number(payload.creditLimit);
    const parts = [
        `PPA-${text(payload.applicationId)}`,
        formatMoney(payload.creditLimit as number),
        `${text(payload.tier)}, score ${text(payload.score)}`,
    ];
    const approvalLimit = context.settings?.approvalLimit;
    if (approvalLimit !== undefined && approvalLimit !== null && Number.isFinite(limit)) {
        parts.push(
            limit > Number(approvalLimit)
                ? `above the ${formatMoney(approvalLimit)} approval limit`
                : 'flagged by a rule'
        );
    }
    return parts.join(' · ');
};

export const summarizeApproval = (
    row: PostpaidApprovalRow,
    context: SummaryContext = {}
): string => {
    if (row.type === 'settings') return settingsLine(row, context);
    if (row.type === 'application') return applicationLine(row, context);
    if (row.type === 'limitChange') {
        const payload = row.payload ?? {};
        return `Account #${text(payload.creditAccountId)} · ${formatMoney(payload.fromLimit as string)} → ${formatMoney(payload.toLimit as string)}`;
    }
    if (row.type === 'paymentVerification' || row.type === 'paymentReversal') {
        const payload = row.payload ?? {};
        const action = row.type === 'paymentVerification' ? 'received' : 'reverse';
        const parts = [
            `Payment #${text(payload.paymentId ?? row.referenceId)}`,
            `${action} ${formatMoney(payload.receivedAmount as string)}`,
        ];
        if (typeof payload.reference === 'string' && payload.reference)
            parts.push(payload.reference);
        return parts.join(' · ');
    }
    if (row.type === 'ruleEngine' || row.type === 'onboardingForm') {
        const line = versionLine(row.payload) ?? `Reference #${row.referenceId}`;
        return typeof context.changes === 'number'
            ? `${line} · ${context.changes} change${context.changes === 1 ? '' : 's'}`
            : line;
    }
    return `Reference #${row.referenceId}`;
};
