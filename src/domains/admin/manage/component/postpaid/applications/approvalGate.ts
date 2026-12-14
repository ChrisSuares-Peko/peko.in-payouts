import { PostpaidApplicationDetail } from '../../../types/postpaid/applications';
import { decliningRuleOf, plural, reviewRuleOf } from '../../../utils/postpaid/applicationReview';
import { formatMoney } from '../../../utils/postpaid/money';

export type DecisionKind =
    | 'start'
    | 'approve'
    | 'sendForApproval'
    | 'declined'
    | 'noAssessment'
    | 'pending'
    | 'infoRequested'
    | 'decided';

export type DecisionAction = 'startReview' | 'approve';

export interface DecisionPrimary {
    label: string;
    action: DecisionAction;
    enabled: boolean;
    hint: string;
}

export interface ChecklistItem {
    key: string;
    ok: boolean;
    text: string;
}

export interface DecisionState {
    kind: DecisionKind;
    sentence: string | null;
    primary: DecisionPrimary | null;
    confirm: string;
    checklist: ChecklistItem[];
}

export type ApprovalGate = DecisionState;

const REVIEWABLE = ['submitted', 'inReview', 'infoRequested'];

const checklistOf = (detail: PostpaidApplicationDetail): ChecklistItem[] => {
    const [latest] = detail.assessments;
    const { toCheck } = detail.documentSummary;
    return [
        {
            key: 'assessment',
            ok: Boolean(latest),
            text: latest
                ? 'Assessment is up to date with the answers'
                : 'No assessment has been run yet',
        },
        {
            key: 'documents',
            ok: toCheck === 0,
            text:
                toCheck === 0
                    ? 'All documents are checked'
                    : `${plural(toCheck, 'document')} ${toCheck === 1 ? 'is' : 'are'} still to check`,
        },
        {
            key: 'requests',
            ok: detail.openRequests === 0,
            text:
                detail.openRequests === 0
                    ? 'No document requests are open'
                    : `${plural(detail.openRequests, 'document request')} ${
                          detail.openRequests === 1 ? 'is' : 'are'
                      } open`,
        },
    ];
};

const disabledApprove = (hint: string): DecisionPrimary => ({
    label: 'Approve',
    action: 'approve',
    enabled: false,
    hint,
});

const inReviewState = (
    detail: PostpaidApplicationDetail,
    approvalLimit: number | string | null | undefined
): Omit<DecisionState, 'checklist'> => {
    const [latest] = detail.assessments;
    if (!latest) {
        return {
            kind: 'noAssessment',
            sentence: 'Run the assessment to get a score and a limit to offer.',
            primary: disabledApprove('Run the assessment first.'),
            confirm: '',
        };
    }
    const limit = formatMoney(latest.suggestedLimit);
    if (latest.decision === 'declined') {
        const rule = decliningRuleOf(latest);
        return {
            kind: 'declined',
            sentence: `Declined by ${rule?.label ?? 'a rule'}. Reject it, or ask for documents if an answer looks wrong.`,
            primary: disabledApprove(
                'The rule engine declined this application. Reject it instead.'
            ),
            confirm: '',
        };
    }
    const send = {
        kind: 'sendForApproval' as const,
        primary: {
            label: `Send ${limit} for approval`,
            action: 'approve' as const,
            enabled: true,
            hint: '',
        },
        confirm: `Send a limit of ${limit} to a second admin for approval?`,
    };
    const reviewRule = reviewRuleOf(latest);
    if (reviewRule) return { ...send, sentence: `${reviewRule.label} asks for a second approval.` };
    const hasLimit = approvalLimit !== null && approvalLimit !== undefined && approvalLimit !== '';
    const aboveLimit = hasLimit && Number(latest.suggestedLimit) > Number(approvalLimit);
    if (latest.decision === 'needsApproval' || aboveLimit) {
        return {
            ...send,
            sentence: hasLimit
                ? `${limit} is above the ${formatMoney(approvalLimit)} approval limit, so a second admin decides.`
                : `${limit} is above the approval limit, so a second admin decides.`,
        };
    }
    return {
        kind: 'approve',
        sentence: hasLimit
            ? `${limit} is within the ${formatMoney(approvalLimit)} approval limit, so you can approve it yourself.`
            : `${limit} is within the approval limit, so you can approve it yourself.`,
        primary: { label: `Approve ${limit}`, action: 'approve', enabled: true, hint: '' },
        confirm: `Approve with a limit of ${limit}?`,
    };
};

export const approvalGateOf = (
    detail: PostpaidApplicationDetail,
    approvalLimit?: number | string | null
): DecisionState => {
    const checklist = REVIEWABLE.includes(detail.status) ? checklistOf(detail) : [];
    if (!REVIEWABLE.includes(detail.status)) {
        return { kind: 'decided', sentence: null, primary: null, confirm: '', checklist };
    }
    if (detail.pendingApprovalId) {
        return { kind: 'pending', sentence: null, primary: null, confirm: '', checklist };
    }
    if (detail.status === 'submitted') {
        return {
            kind: 'start',
            sentence: 'Start the review to verify documents and decide.',
            primary: { label: 'Start review', action: 'startReview', enabled: true, hint: '' },
            confirm: '',
            checklist,
        };
    }
    if (detail.status === 'infoRequested') {
        return {
            kind: 'infoRequested',
            sentence: `Waiting on the corporate for ${plural(detail.openRequests, 'document')}.`,
            primary: null,
            confirm: '',
            checklist,
        };
    }
    return { ...inReviewState(detail, approvalLimit), checklist };
};
