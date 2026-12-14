import { Alert } from 'antd';

import { PostpaidApprovalRow } from '../../../types/postpaid/approvals';
import { PostpaidSettings } from '../../../types/postpaid/settings';
import { settingsValuesOf } from '../../../utils/postpaid/approvalDiff';
import { formatMoney } from '../../../utils/postpaid/money';

type WhatThisChangesProps = {
    row: PostpaidApprovalRow;
    settings?: PostpaidSettings | null;
};

export const whatThisChanges = (row: PostpaidApprovalRow, settings?: PostpaidSettings | null) => {
    const payload = row.payload ?? {};
    if (row.type === 'settings') {
        const proposed = settingsValuesOf(row.payload);
        const base = 'Applies to every Postpaid account from the next run.';
        if (
            settings &&
            proposed.graceDays !== undefined &&
            proposed.graceDays !== settings.graceDays
        ) {
            return `${base} A bill becomes overdue, and Postpaid pauses, ${proposed.graceDays} days after its due date instead of ${settings.graceDays}.`;
        }
        return base;
    }
    if (row.type === 'limitChange') {
        return `The account can spend up to ${formatMoney(payload.toLimit as string)} as soon as you approve.`;
    }
    if (row.type === 'application') {
        return 'The corporate gets the offer and can activate Postpaid.';
    }
    if (row.type === 'paymentVerification') {
        return `${formatMoney(payload.receivedAmount as string)} settles the account’s oldest unpaid bills first and unpauses Postpaid when nothing stays overdue.`;
    }
    if (row.type === 'paymentReversal') {
        return `${formatMoney(payload.receivedAmount as string)} is taken back: the bills it settled reopen, the balance returns to the account, and Postpaid pauses if a bill is overdue again.`;
    }
    const version = typeof payload.version === 'number' ? payload.version : null;
    if (row.type === 'ruleEngine') {
        return `New applications are scored with v${version ?? '–'}. Existing accounts keep their limits.`;
    }
    return `Corporates who start an application from now see v${version ?? '–'}. Drafts keep their version.`;
};

const WhatThisChanges = ({ row, settings }: WhatThisChangesProps) => (
    <Alert
        type="info"
        showIcon
        className="rounded-xl"
        message="What this changes"
        description={whatThisChanges(row, settings)}
    />
);

export default WhatThisChanges;
