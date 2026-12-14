import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import AssessmentPanel from '../../../../component/postpaid/applications/AssessmentPanel';
import {
    ApplicationAssessment,
    PostpaidApplicationDetail,
} from '../../../../types/postpaid/applications';

vi.mock('@src/hooks/store', () => ({
    useAppSelector: (selector: any) =>
        selector({ reducer: { auth: { role: 'system_user', id: 1, username: 'postpaid1' } } }),
    useAppDispatch: () => vi.fn(),
}));

const detail = (over: Partial<PostpaidApplicationDetail> = {}): PostpaidApplicationDetail => ({
    id: '5',
    reference: 'PPA-5',
    corporateId: '42',
    corporate: null,
    status: 'inReview',
    stage: 'review',
    formVersion: 2,
    openRequests: 0,
    submittedAt: '2026-11-24T05:50:00.000Z',
    reviewedBy: 'postpaid',
    decidedAt: null,
    updatedAt: '2026-11-24T05:50:00.000Z',
    latestAssessment: null,
    pendingApprovalId: null,
    waitingSince: null,
    formId: '6',
    answers: {},
    documents: [],
    documentSummary: { required: 0, verified: 0, toCheck: 0, rejected: 0 },
    remarks: null,
    requests: [],
    submittedBy: '100001264',
    timeline: [],
    assessments: [],
    pendingApproval: null,
    offer: null,
    account: null,
    form: {
        id: '6',
        name: 'Form',
        version: 2,
        fields: [],
        requiredDocuments: [],
        layout: {
            sections: [],
            reviewGroups: [],
            uploadRules: { accept: ['.pdf'], maxSizeMb: 20 },
        },
    },
    ...over,
});

const assessment = (over: Partial<ApplicationAssessment> = {}): ApplicationAssessment => ({
    id: '21',
    assessmentType: 'onboarding',
    ruleEngineId: '7',
    ruleEngineVersion: 3,
    inputs: { legalEntityType: 'llp' },
    score: 60,
    tier: 'B',
    suggestedLimit: '250000.00',
    decision: 'needsApproval',
    breakdown: [
        {
            kind: 'score',
            key: 'entity',
            label: 'Legal entity type',
            fieldKey: 'legalEntityType',
            value: 'LLP',
            level: 'LLP',
            levelPoints: 8,
            maxPoints: 10,
            itemMax: 50,
            points: 40,
        },
        { kind: 'tier', tier: 'B', limit: 250000 },
    ],
    createdBy: null,
    createdAt: '2026-11-24T08:00:00.000Z',
    ...over,
});

const onAssess = vi.fn();

beforeEach(() => {
    vi.clearAllMocks();
    onAssess.mockResolvedValue({ assessment: assessment() });
});

describe('AssessmentPanel', () => {
    it('offers to run the assessment when none exists yet', () => {
        render(<AssessmentPanel detail={detail()} isBusy={false} onAssess={onAssess} />);

        expect(
            screen.getByText(
                'No score yet: the engine could not run when the application was submitted.'
            )
        ).toBeInTheDocument();
        fireEvent.click(screen.getByText('Run assessment'));

        expect(onAssess).toHaveBeenCalledTimes(1);
    });

    it('shows the score, the steps in plain words, the points and the automatic footer', () => {
        render(
            <AssessmentPanel
                detail={detail({ assessments: [assessment()] })}
                isBusy={false}
                onAssess={onAssess}
            />
        );

        expect(screen.getByText('60')).toBeInTheDocument();
        expect(screen.getByText(/B tier · limit to offer/)).toBeInTheDocument();
        expect(
            screen.getByText('₹ 2,50,000.00', { selector: 'span.font-semibold' })
        ).toBeInTheDocument();
        expect(screen.getByText('Needs second approval')).toBeInTheDocument();
        expect(screen.getByText('Score 60 reaches the B tier')).toBeInTheDocument();
        expect(screen.getByText('Rules: none applied')).toBeInTheDocument();
        expect(
            screen.getByText('Points by answer (each item is worth up to 50)')
        ).toBeInTheDocument();
        expect(screen.getByText('Legal entity type')).toBeInTheDocument();
        expect(screen.getByText('LLP')).toBeInTheDocument();
        expect(screen.getByText('40.00')).toBeInTheDocument();
        expect(screen.getByText(/Engine #7 v3 · scored automatically on/)).toBeInTheDocument();
        expect(screen.getByText('24 Nov 2026, 01:30 PM')).toBeInTheDocument();

        fireEvent.click(screen.getByText('Run again'));
        expect(onAssess).toHaveBeenCalledTimes(1);
    });

    it('names the admin who ran it and locks the re-run while an approval is pending', () => {
        render(
            <AssessmentPanel
                detail={detail({
                    pendingApprovalId: '31',
                    assessments: [assessment({ createdBy: 'postpaid' })],
                })}
                isBusy={false}
                onAssess={onAssess}
            />
        );

        expect(screen.getByText(/run by/)).toBeInTheDocument();
        expect(screen.getByText('postpaid')).toBeInTheDocument();
        expect(screen.queryByText('Run again')).not.toBeInTheDocument();
    });

    it('does not offer a re-run once the application is decided', () => {
        render(
            <AssessmentPanel
                detail={detail({
                    status: 'approved',
                    stage: 'agreement',
                    assessments: [assessment()],
                })}
                isBusy={false}
                onAssess={onAssess}
            />
        );

        expect(screen.queryByText('Run again')).not.toBeInTheDocument();
        expect(screen.queryByText('Run assessment')).not.toBeInTheDocument();
    });
});
