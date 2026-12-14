import { paths } from '@routes/paths';

import { NextUpEntry } from '../../../types/postpaid/overview';
import { postpaidPagePath } from '../common/postpaidPaths';

const withTab = (slug: string, tab: string, open?: string) =>
    `${postpaidPagePath(slug)}?tab=${tab}${open ? `&open=${open}` : ''}`;

export const applicationsLink = () => withTab(paths.postpaidAdmin.applications, 'open');

export const approvalsLink = (tab: 'waitingForMe' | 'mine' = 'waitingForMe', open?: string) =>
    withTab(paths.postpaidAdmin.approvals, tab, open);

export const paymentsLink = (open?: string) =>
    withTab(paths.postpaidAdmin.payments, 'toVerify', open);

export const pausedAccountsLink = () => withTab(paths.postpaidAdmin.accounts, 'frozen');

export const settingsLink = () => postpaidPagePath(paths.postpaidAdmin.settings);

export const formLink = (id?: string | null) =>
    id
        ? `${postpaidPagePath(paths.postpaidAdmin.forms)}/${id}`
        : postpaidPagePath(paths.postpaidAdmin.forms);

export const ruleEngineLink = (id?: string | null) =>
    id
        ? `${postpaidPagePath(paths.postpaidAdmin.ruleEngines)}/${id}`
        : postpaidPagePath(paths.postpaidAdmin.ruleEngines);

export const applicationLink = (id: string) =>
    `${postpaidPagePath(paths.postpaidAdmin.applications)}/${id}`;

export const nextUpLink = (entry: NextUpEntry, sessionUsername: string | null) => {
    if (entry.kind === 'application') return applicationLink(entry.id);
    if (entry.kind === 'payment') return paymentsLink(entry.id);
    const mine =
        sessionUsername !== null &&
        entry.requestedBy !== undefined &&
        String(entry.requestedBy) === String(sessionUsername);
    return approvalsLink(mine ? 'mine' : 'waitingForMe', entry.id);
};

export const NEXT_UP_ACTION: Record<string, string> = {
    submitted: 'Start review',
    inReview: 'Continue',
    approval: 'Review',
    payment: 'Verify',
};

export const nextUpAction = (entry: NextUpEntry) => {
    if (entry.kind === 'application') return NEXT_UP_ACTION[entry.status ?? ''] ?? 'Open';
    return NEXT_UP_ACTION[entry.kind];
};
