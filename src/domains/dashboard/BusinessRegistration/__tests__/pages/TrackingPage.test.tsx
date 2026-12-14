import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { paths } from '@routes/paths';

import TrackingPage from '../../pages/TrackingPage';
import { buildRegisterPath } from '../../utils/data';

const { navigateMock, getApplicationStatusMock, locationRef, useExitFeedbackMock } = vi.hoisted(() => ({
    navigateMock: vi.fn(),
    getApplicationStatusMock: vi.fn(),
    locationRef: { current: { state: { applicationId: 'APP1' } as unknown } },
    useExitFeedbackMock: vi.fn(() => ({ open: false })),
}));

vi.mock('@src/hooks/store', () => ({
    useAppSelector: (sel: (s: unknown) => unknown) => sel({ reducer: { auth: { id: 2, role: 'corporate' } } }),
    useAppDispatch: () => vi.fn(),
}));

vi.mock('react-router-dom', async () => ({
    ...(await vi.importActual<typeof import('react-router-dom')>('react-router-dom')),
    useNavigate: () => navigateMock,
    useLocation: () => locationRef.current,
}));

vi.mock('../../api', () => ({ getApplicationStatus: getApplicationStatusMock }));

vi.mock('../../components/feedback/useExitFeedback', () => ({ useExitFeedback: useExitFeedbackMock }));
vi.mock('../../components/feedback/FeedbackModal', () => ({ default: () => null }));
vi.mock('../../components/PeopleDocuments', () => ({ default: () => null }));
vi.mock('../../components/EngagementDocuments', () => ({
    default: ({ applicationId, documents }: { applicationId: string; documents?: unknown[] }) => (
        <div data-testid="engagement-docs">
            {applicationId}:{documents?.length ?? 0}
        </div>
    ),
}));
vi.mock('../../components/TrackingStep', () => ({
    default: ({ step }: { step: { title: string; status: string } }) => (
        <div data-testid="tracking-step">
            {step.title}|{step.status}
        </div>
    ),
}));

const baseStatus = {
    applicationId: 'APP1',
    entityType: 'private_limited',
    status: 'SUBMITTED',
    paymentStatus: 'COMPLETED',
    vendorStatus: 'SENT',
    vendorApplicationId: null,
    vendorStages: null,
    vendorError: null,
    srn: null,
    createdAt: '2026-05-01T10:00:00Z',
    submittedAt: '2026-05-02T10:00:00Z',
    engagement: null,
};

describe('TrackingPage', () => {
    beforeEach(() => {
        navigateMock.mockReset();
        getApplicationStatusMock.mockReset();
        useExitFeedbackMock.mockClear();
        locationRef.current = { state: { applicationId: 'APP1' } };
    });

    afterEach(() => {
        vi.useRealTimers();
    });

    it('redirects to My Applications (replace) when there is no applicationId', () => {
        locationRef.current = { state: null };
        const { container } = render(<TrackingPage />);
        expect(navigateMock).toHaveBeenCalledWith(
            `${paths.businessRegistration.index}/${paths.businessRegistration.applications}`,
            { replace: true }
        );
        expect(getApplicationStatusMock).not.toHaveBeenCalled();
        expect(container).toBeEmptyDOMElement();
    });

    it('fetches the status and renders the submitted header, IDs and timeline', async () => {
        getApplicationStatusMock.mockResolvedValue({
            ...baseStatus,
            vendorApplicationId: 'IF-99',
            engagement: { eid: 4321, documents: ['d1', 'd2'] },
        });
        render(<TrackingPage />);

        expect(await screen.findByText('Application submitted')).toBeInTheDocument();
        expect(getApplicationStatusMock).toHaveBeenCalledWith({
            userId: 2,
            userType: 'corporate',
            applicationId: 'APP1',
        });
        expect(screen.getByText('Application ID: APP1')).toBeInTheDocument();
        expect(screen.getByText('Reference ID: IF-99 • Engagement E4321')).toBeInTheDocument();
        expect(screen.getAllByTestId('tracking-step').map(s => s.textContent)).toEqual(
            expect.arrayContaining(['Application Submitted|completed', 'Filed with our filing partner|completed'])
        );
        expect(screen.getByTestId('engagement-docs')).toHaveTextContent('APP1:2');
        expect(useExitFeedbackMock).toHaveBeenLastCalledWith(
            expect.objectContaining({ applicationId: 'APP1', engagement: { eid: 4321, documents: ['d1', 'd2'] } })
        );
    });

    it('shows the SRN header once filed with MCA', async () => {
        getApplicationStatusMock.mockResolvedValue({ ...baseStatus, srn: 'SRN123' });
        render(<TrackingPage />);
        expect(await screen.findByText('Smart form filed with MCA')).toBeInTheDocument();
        expect(screen.getByText('SRN123')).toBeInTheDocument();
    });

    it('polls every 10s while SENDING and stops once the status settles', async () => {
        vi.useFakeTimers();
        getApplicationStatusMock
            .mockResolvedValueOnce({ ...baseStatus, vendorStatus: 'SENDING' })
            .mockResolvedValueOnce({ ...baseStatus, vendorStatus: 'SENDING' })
            .mockResolvedValue({ ...baseStatus, vendorStatus: 'SENT' });
        render(<TrackingPage />);
        await act(async () => {
            await Promise.resolve();
        });
        expect(getApplicationStatusMock).toHaveBeenCalledTimes(1);
        expect(screen.getByText('Filed with our filing partner|processing')).toBeInTheDocument();

        await act(async () => {
            vi.advanceTimersByTime(10_000);
        });
        expect(getApplicationStatusMock).toHaveBeenCalledTimes(2);

        await act(async () => {
            vi.advanceTimersByTime(10_000);
        });
        expect(getApplicationStatusMock).toHaveBeenCalledTimes(3);
        expect(screen.getByText('Filed with our filing partner|completed')).toBeInTheDocument();

        await act(async () => {
            vi.advanceTimersByTime(60_000);
        });
        expect(getApplicationStatusMock).toHaveBeenCalledTimes(3);
    });

    it('stops polling after MAX_POLLS (18) even if still SENDING', async () => {
        vi.useFakeTimers();
        getApplicationStatusMock.mockResolvedValue({ ...baseStatus, vendorStatus: 'SENDING' });
        render(<TrackingPage />);
        for (let i = 0; i < 25; i += 1) {
            // eslint-disable-next-line no-await-in-loop
            await act(async () => {
                vi.advanceTimersByTime(10_000);
            });
        }
        expect(getApplicationStatusMock).toHaveBeenCalledTimes(18);
    });

    it('stops polling on unmount', async () => {
        vi.useFakeTimers();
        getApplicationStatusMock.mockResolvedValue({ ...baseStatus, vendorStatus: 'SENDING' });
        const { unmount } = render(<TrackingPage />);
        await act(async () => {
            await Promise.resolve();
        });
        unmount();
        await act(async () => {
            vi.advanceTimersByTime(60_000);
        });
        expect(getApplicationStatusMock).toHaveBeenCalledTimes(1);
    });

    it('keeps the spinner (no header) while the status call fails', async () => {
        getApplicationStatusMock.mockResolvedValue(false);
        const { container } = render(<TrackingPage />);
        await waitFor(() => expect(getApplicationStatusMock).toHaveBeenCalled());
        expect(container.querySelector('.ant-spin')).toBeInTheDocument();
        expect(screen.queryByText('Application submitted')).not.toBeInTheDocument();
    });

    it('document-stage failure shows the re-upload prompt with failed docs and routes to the Documents step', async () => {
        getApplicationStatusMock.mockResolvedValue({
            ...baseStatus,
            vendorStatus: 'FAILED',
            vendorStages: {
                documents: {
                    status: 'failed',
                    meta: {
                        results: [
                            { docType: 'directors_0_panCard', status: 'failed', reason: 'Blurry' },
                            { docType: 'service_noc', status: 'ok' },
                        ],
                    },
                },
            },
        });
        render(<TrackingPage />);

        expect(await screen.findByText('Action needed to complete your filing')).toBeInTheDocument();
        expect(screen.getByText('Re-upload required')).toBeInTheDocument();
        expect(screen.getByText('Directors 0 Pan Card')).toBeInTheDocument();
        expect(screen.getByText(/— Blurry/)).toBeInTheDocument();
        expect(screen.queryByText(/Service Noc/)).not.toBeInTheDocument();

        fireEvent.click(screen.getByRole('button', { name: /re-upload documents/i }));
        expect(navigateMock).toHaveBeenCalledWith(
            buildRegisterPath('private_limited', { applicationId: 'APP1', step: 3 })
        );
    });

    it('non-document vendor failure shows the filing-failed header without a re-upload prompt', async () => {
        getApplicationStatusMock.mockResolvedValue({
            ...baseStatus,
            vendorStatus: 'FAILED',
            vendorStages: { people: { status: 'failed', error: 'PAN mismatch' } },
        });
        render(<TrackingPage />);
        expect(await screen.findByText('We couldn’t complete your filing')).toBeInTheDocument();
        expect(screen.queryByText('Re-upload required')).not.toBeInTheDocument();
        expect(screen.queryByText('Application submitted')).not.toBeInTheDocument();
    });

    it('Back to dashboard navigates home', async () => {
        getApplicationStatusMock.mockResolvedValue(baseStatus);
        render(<TrackingPage />);
        fireEvent.click(await screen.findByRole('button', { name: /back to dashboard/i }));
        expect(navigateMock).toHaveBeenCalledWith(paths.dashboard.home);
    });
});
