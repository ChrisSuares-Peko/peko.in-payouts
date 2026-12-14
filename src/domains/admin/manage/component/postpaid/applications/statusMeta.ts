import type { StatusTone } from '@components/molecular/statusTag';
import { paths } from '@routes/paths';

import {
    ApplicationDocumentStatus,
    ApplicationsListFilter,
    ApplicationsSort,
    PostpaidApplicationStage,
    PostpaidApplicationStatus,
} from '../../../types/postpaid/applications';

export type StatusMeta = { tone: StatusTone; label: string };

export const APPLICATION_STATUS_META: Record<PostpaidApplicationStatus, StatusMeta> = {
    draft: { tone: 'neutral', label: 'Draft' },
    submitted: { tone: 'info', label: 'New' },
    inReview: { tone: 'info', label: 'In review' },
    infoRequested: { tone: 'warning', label: 'Waiting on corporate' },
    approved: { tone: 'success', label: 'Approved' },
    rejected: { tone: 'neutral', label: 'Not approved' },
};

export const WAITING_FOR_APPROVAL_META: StatusMeta = {
    tone: 'info',
    label: 'Waiting for approval',
};

export const applicationStatusMeta = (
    status: PostpaidApplicationStatus,
    pendingApprovalId?: string | null
): StatusMeta => {
    if (status === 'inReview' && pendingApprovalId) return WAITING_FOR_APPROVAL_META;
    return APPLICATION_STATUS_META[status] ?? APPLICATION_STATUS_META.draft;
};

export type ApplicationsTab = 'open' | 'approved' | 'rejected' | 'draft' | 'all';

export const APPLICATION_TABS: { key: ApplicationsTab; label: string }[] = [
    { key: 'open', label: 'Open' },
    { key: 'approved', label: 'Approved' },
    { key: 'rejected', label: 'Not approved' },
    { key: 'draft', label: 'Drafts' },
    { key: 'all', label: 'All' },
];

export type OpenStatusFilter = Extract<
    ApplicationsListFilter,
    'open' | 'submitted' | 'inReview' | 'infoRequested' | 'waitingForApproval'
>;

export const OPEN_STATUS_OPTIONS: { value: OpenStatusFilter; label: string }[] = [
    { value: 'open', label: 'All open statuses' },
    { value: 'submitted', label: APPLICATION_STATUS_META.submitted.label },
    { value: 'inReview', label: APPLICATION_STATUS_META.inReview.label },
    { value: 'infoRequested', label: APPLICATION_STATUS_META.infoRequested.label },
    { value: 'waitingForApproval', label: WAITING_FOR_APPROVAL_META.label },
];

export const SORT_OPTIONS: { value: ApplicationsSort; label: string }[] = [
    { value: 'oldest', label: 'Oldest first' },
    { value: 'newest', label: 'Newest first' },
];

export const DOCUMENT_STATUS_META: Record<ApplicationDocumentStatus | 'missing', StatusMeta> = {
    uploaded: { tone: 'warning', label: 'To check' },
    verified: { tone: 'success', label: 'Verified' },
    rejected: { tone: 'warning', label: 'Needs a new file' },
    missing: { tone: 'neutral', label: 'Not uploaded' },
};

export const STAGE_STEPS: { key: PostpaidApplicationStage; title: string }[] = [
    { key: 'submitted', title: 'Submitted' },
    { key: 'review', title: 'In review' },
    { key: 'approval', title: 'Approval' },
    { key: 'agreement', title: 'Agreement' },
    { key: 'active', title: 'Active' },
];

export const REMARKS_MAX = 2000;
export const REQUEST_TITLE_MAX = 200;
export const REQUEST_DESCRIPTION_MAX = 1000;
export const REQUESTS_MAX = 10;

export const applicationsListPath = () =>
    `${paths.systemUser.postpaid}/${paths.postpaidAdmin.applications}`;

export const applicationDetailPath = (id: string) => `${applicationsListPath()}/${id}`;
