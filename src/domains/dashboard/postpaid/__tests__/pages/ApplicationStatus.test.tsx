import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, Mock, vi } from 'vitest';

import { useAppSelector } from '@src/hooks/store';

import { getPostpaidApplication, resubmitPostpaidApplication } from '../../api/postpaidApi';
import ApplicationStatus from '../../pages/ApplicationStatus';
import { PostpaidApplication } from '../../types';
import { installMatchMedia, submittedApplication } from '../fixtures/application';

vi.mock('@src/hooks/store', () => ({
    useAppSelector: vi.fn(),
    useAppDispatch: () => vi.fn(),
}));

vi.mock('../../api/postpaidApi', () => ({
    getPostpaidApplication: vi.fn(),
    uploadPostpaidDocument: vi.fn(),
    deletePostpaidDocument: vi.fn(),
    resubmitPostpaidApplication: vi.fn(),
}));

const renderPage = () =>
    render(
        <MemoryRouter initialEntries={['/postpaid/application']}>
            <Routes>
                <Route path="/postpaid/application" element={<ApplicationStatus />} />
                <Route path="/postpaid/apply" element={<p>landing page</p>} />
                <Route path="/postpaid/dashboard" element={<p>home page</p>} />
            </Routes>
        </MemoryRouter>
    );

const givenApplication = (value: PostpaidApplication | null) =>
    (getPostpaidApplication as unknown as Mock).mockResolvedValue({ application: value });

beforeEach(() => {
    vi.clearAllMocks();
    installMatchMedia();
    (useAppSelector as unknown as Mock).mockImplementation((selector: any) =>
        selector({ reducer: { auth: { role: 'corporate', id: 11 } } })
    );
});

describe('ApplicationStatus', () => {
    it('shows the review state with the timeline and summary', async () => {
        givenApplication(submittedApplication());
        renderPage();

        await waitFor(() =>
            expect(screen.getByText('Peko Postpaid application')).toBeInTheDocument()
        );
        expect(screen.getAllByText('In review').length).toBeGreaterThan(0);
        expect(screen.getByText('Application ID PPA-5')).toBeInTheDocument();
        expect(screen.getByText('We’re reviewing your application')).toBeInTheDocument();
        expect(screen.getByText('Application submitted')).toBeInTheDocument();
        expect(screen.getByText('Acme')).toBeInTheDocument();
        expect(screen.getByText('2 files')).toBeInTheDocument();
        expect(screen.getByText('Ananya Rao')).toBeInTheDocument();
        expect(screen.getByText('Go to dashboard')).toBeInTheDocument();
    });

    it('shows the not-approved state with the reapply date', async () => {
        givenApplication(
            submittedApplication({
                status: 'rejected',
                stage: 'approval',
                reapplyFrom: '2026-10-18',
                timeline: [
                    { label: 'Application submitted', at: '2026-07-14T05:50:00.000Z' },
                    { label: 'Application not approved', at: '2026-07-18T07:00:00.000Z' },
                ],
            })
        );
        renderPage();

        await waitFor(() =>
            expect(screen.getByText('We can’t offer Peko Postpaid right now')).toBeInTheDocument()
        );
        expect(screen.getByText('Not approved')).toBeInTheDocument();
        expect(screen.getByText(/You can apply again from 18 Oct 2026/)).toBeInTheDocument();
        expect(screen.getByText('Application not approved')).toBeInTheDocument();
    });

    it('shows an uploader per open request and keeps sending disabled until every file is in', async () => {
        givenApplication(
            submittedApplication({
                status: 'infoRequested',
                stage: 'review',
                requests: [
                    {
                        id: 'r1',
                        documentType: 'boardResolution',
                        title: 'A signed board resolution',
                        description: 'The uploaded copy is not signed.',
                        status: 'requested',
                    },
                ],
            })
        );
        renderPage();

        await waitFor(() =>
            expect(screen.getByText('We need one more document')).toBeInTheDocument()
        );
        expect(screen.getByText('A signed board resolution')).toBeInTheDocument();
        expect(screen.getByText('The uploaded copy is not signed.')).toBeInTheDocument();
        expect(screen.getByText('Requested')).toBeInTheDocument();
        expect(screen.getByText('Action needed')).toBeInTheDocument();
        expect(screen.getByText('board-resolution.pdf')).toBeInTheDocument();
        expect(screen.getByText('Replace')).toBeInTheDocument();
        expect(screen.getByText('Send documents').closest('button')).toBeDisabled();
        expect(resubmitPostpaidApplication).not.toHaveBeenCalled();
    });

    it('sends the documents back once every request was received', async () => {
        const received = submittedApplication({
            status: 'infoRequested',
            stage: 'review',
            requests: [
                {
                    id: 'r1',
                    documentType: 'boardResolution',
                    title: 'A signed board resolution',
                    description: '',
                    status: 'received',
                    receivedAt: '2026-07-15T05:00:00.000Z',
                },
            ],
        });
        givenApplication(received);
        (resubmitPostpaidApplication as unknown as Mock).mockResolvedValue({
            ...received,
            status: 'inReview',
        });
        renderPage();

        await waitFor(() => expect(screen.getByText('Received')).toBeInTheDocument());
        expect(screen.getByText('Send documents').closest('button')).toBeEnabled();

        fireEvent.click(screen.getByText('Send documents'));

        await waitFor(() =>
            expect(resubmitPostpaidApplication).toHaveBeenCalledWith(
                { userType: 'corporate', userId: 11 },
                '5'
            )
        );
        await waitFor(() => expect(getPostpaidApplication).toHaveBeenCalledTimes(2));
    });

    it('sends a corporate without an application to the landing', async () => {
        givenApplication(null);
        renderPage();

        await waitFor(() => expect(screen.getByText('landing page')).toBeInTheDocument());
    });

    it('offers the limit to an approved corporate and reports an active account', async () => {
        const approved = submittedApplication({
            status: 'approved',
            stage: 'agreement',
            offer: { creditLimit: '50000.00', paymentMethod: null, acceptedAt: null },
        });
        givenApplication(approved);
        const { unmount } = renderPage();

        await waitFor(() =>
            expect(screen.getByText('Your Postpaid limit is ready')).toBeInTheDocument()
        );
        expect(screen.getByText('₹ 50,000.00')).toBeInTheDocument();
        expect(screen.getByText('Review offer and sign')).toBeInTheDocument();
        unmount();

        givenApplication({
            ...approved,
            stage: 'active',
            offer: { creditLimit: '50000.00', paymentMethod: 'bankTransfer', acceptedAt: 'x' },
            account: { id: '77', status: 'active', creditLimit: '50000.00', autopayEnabled: false },
        });
        renderPage();

        await waitFor(() => expect(screen.getByText('home page')).toBeInTheDocument());
        expect(screen.queryByText('Review offer and sign')).not.toBeInTheDocument();
    });
});
