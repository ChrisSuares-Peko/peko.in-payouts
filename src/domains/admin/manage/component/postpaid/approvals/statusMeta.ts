import type { StatusTone } from '@components/molecular/statusTag';

import {
    ApprovalsListFilter,
    ApprovalsTab,
    PostpaidApprovalStatus,
    PostpaidApprovalType,
} from '../../../types/postpaid/approvals';

export const APPROVAL_STATUS_META: Record<
    PostpaidApprovalStatus,
    { tone: StatusTone; label: string }
> = {
    pending: { tone: 'warning', label: 'Waiting' },
    approved: { tone: 'success', label: 'Approved' },
    rejected: { tone: 'neutral', label: 'Rejected' },
    cancelled: { tone: 'neutral', label: 'Cancelled' },
};

export const APPROVAL_TYPE_META: Record<PostpaidApprovalType, { label: string }> = {
    settings: { label: 'Settings' },
    ruleEngine: { label: 'Rule engine' },
    onboardingForm: { label: 'Form' },
    application: { label: 'New account limit' },
    limitChange: { label: 'Limit change' },
    paymentVerification: { label: 'Payment verification' },
    paymentReversal: { label: 'Payment reversal' },
};

export const APPROVAL_TABS: {
    key: ApprovalsTab;
    label: string;
    status: ApprovalsListFilter | '';
    mine?: boolean;
    empty: string;
}[] = [
    {
        key: 'waitingForMe',
        label: 'Waiting for you',
        status: 'pending',
        mine: false,
        empty: 'Nothing is waiting for you.',
    },
    {
        key: 'mine',
        label: 'Your requests',
        status: 'pending',
        mine: true,
        empty: 'You have no open requests.',
    },
    { key: 'decided', label: 'Decided', status: 'decided', empty: 'Nothing has been decided yet.' },
    { key: 'all', label: 'All', status: '', empty: 'No Postpaid changes have been requested yet.' },
];

export const APPROVAL_TYPE_OPTIONS: { label: string; value: PostpaidApprovalType | '' }[] = [
    { value: '', label: 'All types' },
    ...(Object.keys(APPROVAL_TYPE_META) as PostpaidApprovalType[]).map(value => ({
        value,
        label: APPROVAL_TYPE_META[value].label,
    })),
];

export const APPROVAL_COMMENTS_MAX = 1000;
