import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, Mock, vi } from 'vitest';

import PostpaidApplicationDetail from '../../../../component/postpaid/applications/PostpaidApplicationDetail';
import useApplicationReview from '../../../../hooks/postpaid/useApplicationReview';
import usePostpaidApplication from '../../../../hooks/postpaid/usePostpaidApplication';
import usePostpaidSettings from '../../../../hooks/postpaid/usePostpaidSettings';
import {
    ApplicationAssessment,
    PostpaidApplicationDetail as Detail,
} from '../../../../types/postpaid/applications';

const mockNavigate = vi.fn();

vi.mock('react-router-dom', async () => ({
    ...(await vi.importActual<typeof import('react-router-dom')>('react-router-dom')),
    useNavigate: () => mockNavigate,
}));

vi.mock('@src/hooks/store', () => ({
    useAppSelector: (selector: any) =>
        selector({ reducer: { auth: { role: 'system_user', id: 1, username: 'postpaid1' } } }),
    useAppDispatch: () => vi.fn(),
}));

vi.mock('../../../../hooks/postpaid/usePostpaidApplication', () => ({ default: vi.fn() }));
vi.mock('../../../../hooks/postpaid/useApplicationReview', () => ({ default: vi.fn() }));
vi.mock('../../../../hooks/postpaid/usePostpaidSettings', () => ({ default: vi.fn() }));

const assessment = (over: Partial<ApplicationAssessment> = {}): ApplicationAssessment => ({
    id: '21',
    assessmentType: 'onboarding',
    ruleEngineId: '7',
    ruleEngineVersion: 3,
    inputs: {},
    score: 60,
    tier: 'B',
    suggestedLimit: '50000.00',
    decision: 'autoApproved',
    breakdown: [
        {
            kind: 'score',
            key: 'name',
            label: 'Company name',
            fieldKey: 'companyName',
            value: 'Acme',
            level: 'Any',
            levelPoints: 1,
            maxPoints: 1,
            itemMax: 100,
            points: 60,
        },
        { kind: 'tier', tier: 'B', limit: 50000 },
    ],
    createdBy: null,
    createdAt: '2026-11-24T08:00:00.000Z',
    ...over,
});

const detail = (over: Partial<Detail> = {}): Detail => ({
    id: '5',
    reference: 'PPA-5',
    corporateId: '42',
    corporate: {
        id: '42',
        name: 'Acme Pvt Ltd',
        contactPersonName: 'Ananya Rao',
        email: 'a@acme.in',
        mobileNo: '9876543210',
    },
    status: 'submitted',
    stage: 'submitted',
    formVersion: 2,
    openRequests: 0,
    submittedAt: '2026-11-24T05:50:00.000Z',
    reviewedBy: null,
    decidedAt: null,
    updatedAt: '2026-11-24T05:50:00.000Z',
    latestAssessment: null,
    pendingApprovalId: null,
    waitingSince: '2026-11-24T05:50:00.000Z',
    formId: '6',
    answers: { companyName: 'Acme' },
    documents: [
        {
            id: '9',
            documentType: 'pan',
            originalName: 'pan.pdf',
            status: 'uploaded',
            remarks: null,
            reviewedBy: null,
            uploadedAt: '2026-11-24T05:40:00.000Z',
            updatedAt: '2026-11-24T05:40:00.000Z',
        },
    ],
    documentSummary: { required: 1, verified: 0, toCheck: 1, rejected: 0 },
    remarks: null,
    requests: [],
    submittedBy: '100001264',
    timeline: [
        {
            label: 'Application submitted',
            at: '2026-11-24T05:50:00.000Z',
            username: '100001264',
            userType: 'corporate',
        },
    ],
    assessments: [],
    pendingApproval: null,
    offer: null,
    account: null,
    form: {
        id: '6',
        name: 'Form',
        version: 2,
        fields: [
            {
                key: 'companyName',
                section: 'company',
                type: 'text',
                label: 'Company name',
                required: true,
            },
        ],
        requiredDocuments: [
            { documentType: 'pan', step: 'documents', label: 'Company PAN', required: true },
        ],
        layout: {
            sections: [{ key: 'company', step: 'business', title: 'Company' }],
            reviewGroups: [],
            uploadRules: { accept: ['.pdf'], maxSizeMb: 20 },
        },
    },
    ...over,
});

const review = {
    startReview: vi.fn(),
    reject: vi.fn(),
    requestInfo: vi.fn(),
    reviewDocument: vi.fn(),
    openDocument: vi.fn(),
    assess: vi.fn(),
    approve: vi.fn(),
    isBusy: false,
    openingId: null,
};

const givenDetail = (value: Detail | null) =>
    (usePostpaidApplication as unknown as Mock).mockReturnValue({
        detail: value,
        isLoading: false,
        loadFailed: value === null,
        refetch: vi.fn(),
    });

const renderPage = () =>
    render(
        <MemoryRouter initialEntries={['/system-user/postpaid/applications/5']}>
            <Routes>
                <Route
                    path="/system-user/postpaid/applications/:id"
                    element={<PostpaidApplicationDetail />}
                />
            </Routes>
        </MemoryRouter>
    );

const confirmPopconfirm = () =>
    fireEvent.click(document.querySelector('.ant-popconfirm-buttons .ant-btn-primary') as Element);

beforeEach(() => {
    vi.clearAllMocks();
    Object.values(review).forEach(fn => typeof fn === 'function' && fn.mockResolvedValue(true));
    (useApplicationReview as unknown as Mock).mockReturnValue(review);
    (usePostpaidSettings as unknown as Mock).mockReturnValue({
        settings: { approvalLimit: '100000.00' },
        pendingApprovalId: null,
        isLoading: false,
        loadFailed: false,
        refetch: vi.fn(),
    });
    givenDetail(detail());
});

describe('PostpaidApplicationDetail', () => {
    it('shows the header, the documents, the answers and the activity on one screen', () => {
        renderPage();

        expect(usePostpaidApplication).toHaveBeenCalledWith('5');
        expect(screen.getByText('Acme Pvt Ltd')).toBeInTheDocument();
        expect(
            screen.getByText(/PPA-5 · Form Form v2 · Submitted 24 Nov 2026/)
        ).toBeInTheDocument();
        expect(screen.getByText('Ananya Rao · a@acme.in · 9876543210')).toBeInTheDocument();
        expect(screen.getByText('0 of 1 required documents verified')).toBeInTheDocument();
        expect(screen.getByText('1 to check')).toBeInTheDocument();
        expect(screen.getByText('Company PAN')).toBeInTheDocument();
        expect(screen.getByText('pan.pdf')).toBeInTheDocument();
        expect(screen.getByText('To check')).toBeInTheDocument();
        expect(screen.getByText('Company name')).toBeInTheDocument();
        expect(screen.getByText('Acme')).toBeInTheDocument();
        expect(screen.getByText('1 answer')).toBeInTheDocument();
        expect(screen.getByText('Application submitted')).toBeInTheDocument();
        expect(screen.getByText('· Corporate')).toBeInTheDocument();
        expect(
            screen.getByText('Start the review to verify documents and decide.')
        ).toBeInTheDocument();
        expect(screen.getByText('1 document is still to check')).toBeInTheDocument();
    });

    it('starts the review from the header or the decision card', () => {
        renderPage();

        fireEvent.click(screen.getAllByText('Start review')[0]);

        expect(review.startReview).toHaveBeenCalledWith('5');
    });

    it('verifies and rejects documents from their slot row', async () => {
        renderPage();

        fireEvent.click(screen.getByText('Verify'));
        expect(review.reviewDocument).toHaveBeenCalledWith('5', '9', 'verified', '');

        fireEvent.click(screen.getAllByText('Reject')[0]);
        expect(await screen.findByText('Reject pan.pdf')).toBeInTheDocument();
        fireEvent.change(screen.getByPlaceholderText('What is wrong with this file'), {
            target: { value: 'Blurry scan' },
        });
        fireEvent.click(screen.getByText('Reject document'));

        await waitFor(() =>
            expect(review.reviewDocument).toHaveBeenCalledWith('5', '9', 'rejected', 'Blurry scan')
        );
    });

    it('opens a document in a new tab', () => {
        renderPage();

        fireEvent.click(screen.getByText('View'));

        expect(review.openDocument).toHaveBeenCalledWith(
            '5',
            expect.objectContaining({ id: '9', originalName: 'pan.pdf' })
        );
    });

    it('marks the scored answers and approves within the approval limit', async () => {
        givenDetail(
            detail({
                status: 'inReview',
                stage: 'review',
                reviewedBy: 'postpaid',
                assessments: [assessment()],
            })
        );
        renderPage();

        expect(screen.getByText('Scored')).toBeInTheDocument();
        expect(
            screen.getByText(
                '₹ 50,000.00 is within the ₹ 1,00,000.00 approval limit, so you can approve it yourself.'
            )
        ).toBeInTheDocument();
        expect(screen.getByText(/Approving sends the offer to the corporate/)).toBeInTheDocument();

        fireEvent.click(screen.getAllByText('Approve ₹ 50,000.00')[0]);
        expect(await screen.findByText('Approve with a limit of ₹ 50,000.00?')).toBeInTheDocument();
        confirmPopconfirm();

        await waitFor(() => expect(review.approve).toHaveBeenCalledWith('5'));
    });

    it('sends a limit above the approval limit to a second admin', async () => {
        givenDetail(
            detail({
                status: 'inReview',
                stage: 'review',
                reviewedBy: 'postpaid',
                assessments: [
                    assessment({ suggestedLimit: '250000.00', decision: 'needsApproval' }),
                ],
            })
        );
        renderPage();

        expect(
            screen.getByText(
                '₹ 2,50,000.00 is above the ₹ 1,00,000.00 approval limit, so a second admin decides.'
            )
        ).toBeInTheDocument();
        fireEvent.click(screen.getAllByText('Send ₹ 2,50,000.00 for approval')[0]);
        expect(
            await screen.findByText('Send a limit of ₹ 2,50,000.00 to a second admin for approval?')
        ).toBeInTheDocument();
    });

    it('keeps the approve button off until an assessment exists', () => {
        givenDetail(detail({ status: 'inReview', stage: 'review', reviewedBy: 'postpaid' }));
        renderPage();

        expect(
            screen.getByText('Run the assessment to get a score and a limit to offer.')
        ).toBeInTheDocument();
        screen
            .getAllByText('Approve')
            .forEach(label => expect(label.closest('button')).toBeDisabled());
        expect(screen.getAllByText('Request documents').length).toBe(2);
        expect(screen.getAllByText('Reject').length).toBe(3);
    });

    it('shows the pending banner instead of the decision while a second admin decides', () => {
        givenDetail(
            detail({
                status: 'inReview',
                stage: 'review',
                reviewedBy: 'postpaid1',
                pendingApprovalId: '31',
                pendingApproval: {
                    id: '31',
                    type: 'application',
                    payload: { applicationId: 5, creditLimit: 250000 },
                    requestedBy: 'postpaid1',
                    requestedByName: null,
                    createdAt: '2026-11-30T03:50:00.000Z',
                },
                assessments: [
                    assessment({ suggestedLimit: '250000.00', decision: 'needsApproval' }),
                ],
            })
        );
        renderPage();

        expect(screen.getByText('Waiting for approval')).toBeInTheDocument();
        expect(
            screen.getByText('New account limit #31 is waiting for approval')
        ).toBeInTheDocument();
        expect(
            screen.getByText(
                '₹ 2,50,000.00 for Acme Pvt Ltd, sent by you on 30 Nov 2026, 09:20 AM. The decision is with another admin.'
            )
        ).toBeInTheDocument();
        expect(screen.queryByText(/^Send ₹/)).not.toBeInTheDocument();
        expect(screen.queryByText('Run again')).not.toBeInTheDocument();
    });

    it('shows the reason once the application is not approved', () => {
        givenDetail(
            detail({
                status: 'rejected',
                stage: 'approval',
                reviewedBy: 'postpaid',
                remarks: 'Turnover too low',
                decidedAt: '2026-11-25T05:50:00.000Z',
            })
        );
        renderPage();

        expect(screen.getAllByText('Not approved').length).toBeGreaterThan(0);
        expect(screen.getByText('Turnover too low')).toBeInTheDocument();
        expect(screen.queryByText('Request documents')).not.toBeInTheDocument();
    });

    it('offers to go back or retry when the application cannot be loaded', () => {
        givenDetail(null);
        renderPage();

        expect(screen.getByText('This application could not be loaded')).toBeInTheDocument();
        fireEvent.click(screen.getByText('Back to list'));

        expect(mockNavigate).toHaveBeenCalledWith('/system-user/postpaid/applications');
    });
});
