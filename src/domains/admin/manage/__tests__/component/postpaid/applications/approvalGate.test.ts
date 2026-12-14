import { describe, expect, it } from 'vitest';

import { approvalGateOf } from '../../../../component/postpaid/applications/approvalGate';
import {
    ApplicationAssessment,
    PostpaidApplicationDetail,
} from '../../../../types/postpaid/applications';

const assessment = (over: Partial<ApplicationAssessment> = {}): ApplicationAssessment => ({
    id: '21',
    assessmentType: 'onboarding',
    ruleEngineId: '7',
    ruleEngineVersion: 3,
    inputs: {},
    score: 78,
    tier: 'Growth',
    suggestedLimit: '90000.00',
    decision: 'autoApproved',
    breakdown: [{ kind: 'tier', tier: 'Growth', limit: 90000 }],
    createdBy: null,
    createdAt: '2026-11-28T04:42:00.000Z',
    ...over,
});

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
    reviewedBy: 'postpaid1',
    decidedAt: null,
    updatedAt: '2026-11-24T05:50:00.000Z',
    latestAssessment: null,
    pendingApprovalId: null,
    waitingSince: '2026-11-24T05:50:00.000Z',
    formId: '6',
    answers: {},
    documents: [],
    documentSummary: { required: 7, verified: 5, toCheck: 0, rejected: 0 },
    remarks: null,
    requests: [],
    submittedBy: '100001264',
    timeline: [],
    assessments: [assessment()],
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

describe('approvalGateOf', () => {
    it('asks to start the review of a new application', () => {
        const state = approvalGateOf(detail({ status: 'submitted', stage: 'submitted' }), 100000);

        expect(state.kind).toBe('start');
        expect(state.sentence).toBe('Start the review to verify documents and decide.');
        expect(state.primary).toEqual({
            label: 'Start review',
            action: 'startReview',
            enabled: true,
            hint: '',
        });
    });

    it('lets the admin approve a limit within the approval limit', () => {
        const state = approvalGateOf(detail(), 100000);

        expect(state.kind).toBe('approve');
        expect(state.sentence).toBe(
            '₹ 90,000.00 is within the ₹ 1,00,000.00 approval limit, so you can approve it yourself.'
        );
        expect(state.primary).toMatchObject({
            label: 'Approve ₹ 90,000.00',
            action: 'approve',
            enabled: true,
        });
        expect(state.confirm).toBe('Approve with a limit of ₹ 90,000.00?');
    });

    it('sends a limit above the approval limit to a second admin', () => {
        const state = approvalGateOf(
            detail({
                assessments: [
                    assessment({ suggestedLimit: '250000.00', decision: 'needsApproval' }),
                ],
            }),
            '100000.00'
        );

        expect(state.kind).toBe('sendForApproval');
        expect(state.sentence).toBe(
            '₹ 2,50,000.00 is above the ₹ 1,00,000.00 approval limit, so a second admin decides.'
        );
        expect(state.primary).toMatchObject({
            label: 'Send ₹ 2,50,000.00 for approval',
            enabled: true,
        });
        expect(state.confirm).toBe('Send a limit of ₹ 2,50,000.00 to a second admin for approval?');
    });

    it('also sends for approval when the approval limit dropped below an older assessment', () => {
        const state = approvalGateOf(detail(), 50000);

        expect(state.kind).toBe('sendForApproval');
        expect(state.sentence).toBe(
            '₹ 90,000.00 is above the ₹ 50,000.00 approval limit, so a second admin decides.'
        );
    });

    it('names the rule that asks for a second approval', () => {
        const state = approvalGateOf(
            detail({
                assessments: [
                    assessment({
                        decision: 'needsApproval',
                        breakdown: [
                            { kind: 'tier', tier: 'Growth', limit: 90000 },
                            {
                                kind: 'rule',
                                key: 'r1',
                                label: 'Young company',
                                effect: 'review',
                                review: true,
                                limit: 90000,
                            },
                        ],
                    }),
                ],
            }),
            100000
        );

        expect(state.kind).toBe('sendForApproval');
        expect(state.sentence).toBe('Young company asks for a second approval.');
    });

    it('blocks approval when a rule declined the application', () => {
        const state = approvalGateOf(
            detail({
                assessments: [
                    assessment({
                        decision: 'declined',
                        suggestedLimit: '0.00',
                        breakdown: [
                            {
                                kind: 'rule',
                                key: 'r2',
                                label: 'Blocked sector',
                                effect: 'decline',
                                limit: 0,
                            },
                        ],
                    }),
                ],
            }),
            100000
        );

        expect(state.kind).toBe('declined');
        expect(state.sentence).toBe(
            'Declined by Blocked sector. Reject it, or ask for documents if an answer looks wrong.'
        );
        expect(state.primary).toMatchObject({ label: 'Approve', enabled: false });
    });

    it('shows the banner instead of a sentence while an approval is pending', () => {
        const state = approvalGateOf(detail({ pendingApprovalId: '31' }), 100000);

        expect(state.kind).toBe('pending');
        expect(state.sentence).toBeNull();
        expect(state.primary).toBeNull();
    });

    it('waits on the corporate while documents are requested', () => {
        const state = approvalGateOf(detail({ status: 'infoRequested', openRequests: 2 }), 100000);

        expect(state.kind).toBe('infoRequested');
        expect(state.sentence).toBe('Waiting on the corporate for 2 documents.');
        expect(state.primary).toBeNull();
    });

    it('asks for an assessment before approving', () => {
        const state = approvalGateOf(detail({ assessments: [] }), 100000);

        expect(state.kind).toBe('noAssessment');
        expect(state.primary).toMatchObject({ enabled: false, hint: 'Run the assessment first.' });
    });

    it('falls back to a sentence without the amount when the settings are unknown', () => {
        expect(approvalGateOf(detail()).sentence).toBe(
            '₹ 90,000.00 is within the approval limit, so you can approve it yourself.'
        );
        expect(
            approvalGateOf(
                detail({ assessments: [assessment({ decision: 'needsApproval' })] }),
                null
            ).sentence
        ).toBe('₹ 90,000.00 is above the approval limit, so a second admin decides.');
    });

    it('has nothing to decide once the application is decided', () => {
        const state = approvalGateOf(detail({ status: 'approved', stage: 'agreement' }), 100000);

        expect(state).toEqual({
            kind: 'decided',
            sentence: null,
            primary: null,
            confirm: '',
            checklist: [],
        });
    });

    it('builds the checklist from the assessment, the documents and the requests', () => {
        expect(approvalGateOf(detail(), 100000).checklist).toEqual([
            { key: 'assessment', ok: true, text: 'Assessment is up to date with the answers' },
            { key: 'documents', ok: true, text: 'All documents are checked' },
            { key: 'requests', ok: true, text: 'No document requests are open' },
        ]);
        expect(
            approvalGateOf(
                detail({
                    assessments: [],
                    documentSummary: { required: 7, verified: 4, toCheck: 2, rejected: 1 },
                    openRequests: 1,
                }),
                100000
            ).checklist
        ).toEqual([
            { key: 'assessment', ok: false, text: 'No assessment has been run yet' },
            { key: 'documents', ok: false, text: '2 documents are still to check' },
            { key: 'requests', ok: false, text: '1 document request is open' },
        ]);
        expect(
            approvalGateOf(
                detail({ documentSummary: { required: 7, verified: 6, toCheck: 1, rejected: 0 } }),
                100000
            ).checklist[1].text
        ).toBe('1 document is still to check');
    });
});
