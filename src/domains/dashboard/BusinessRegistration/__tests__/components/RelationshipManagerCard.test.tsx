import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { showToast } from '@src/slices/apiSlice';

import RelationshipManagerCard from '../../components/RelationshipManagerCard';

const { dispatchMock, callRmMock, getApplicationStatusMock, state } = vi.hoisted(() => ({
    dispatchMock: vi.fn(),
    callRmMock: vi.fn(),
    getApplicationStatusMock: vi.fn(),
    state: {
        reducer: {
            auth: { id: 1, role: 'corporate' },
            businessRegistration: { currentApplication: {} as Record<string, unknown> },
        },
    },
}));

vi.mock('@src/hooks/store', () => ({
    useAppSelector: (sel: (s: unknown) => unknown) => sel(state),
    useAppDispatch: () => dispatchMock,
}));

vi.mock('../../api', () => ({
    callRm: callRmMock,
    getApplicationStatus: getApplicationStatusMock,
}));

const callButton = () => screen.getByRole('button', { name: /call us/i });

describe('RelationshipManagerCard', () => {
    beforeEach(() => {
        dispatchMock.mockReset();
        callRmMock.mockReset();
        getApplicationStatusMock.mockReset().mockResolvedValue({ engagement: null });
        state.reducer.businessRegistration.currentApplication = { applicationId: 'APP1' };
    });

    afterEach(() => {
        vi.useRealTimers();
    });

    describe('engagement data', () => {
        it('maps an assigned RM engagement into the card, hiding "Not Updated" notes', async () => {
            getApplicationStatusMock.mockResolvedValue({
                engagement: {
                    rm: 'Priya Sharma',
                    rm_role: 'Senior RM',
                    rmemail: 'priya@vendor.com',
                    engagement_status: 'In Progress',
                    micro_status: 'Not Updated',
                    last_notes: 'Name approved',
                },
            });
            render(<RelationshipManagerCard />);

            expect(await screen.findByText('Priya Sharma')).toBeInTheDocument();
            expect(getApplicationStatusMock).toHaveBeenCalledWith({
                userId: 1,
                userType: 'corporate',
                applicationId: 'APP1',
            });
            expect(screen.getByText('Senior RM')).toBeInTheDocument();
            expect(screen.getByText('priya@vendor.com')).toBeInTheDocument();
            expect(screen.getByText('In Progress')).toBeInTheDocument();
            expect(screen.getByText('Latest update: Name approved')).toBeInTheDocument();
            expect(screen.queryByText('Not Updated')).not.toBeInTheDocument();
        });

        it('shows the pending-assignment state for an Unassigned RM', async () => {
            getApplicationStatusMock.mockResolvedValue({ engagement: { rm: 'Unassigned' } });
            render(<RelationshipManagerCard />);
            expect(await screen.findByText('Being assigned…')).toBeInTheDocument();
            expect(screen.getByText('Relationship Manager')).toBeInTheDocument();
        });

        it('skips the status fetch when there is no applicationId', async () => {
            state.reducer.businessRegistration.currentApplication = {};
            render(<RelationshipManagerCard />);
            expect(await screen.findByText('Being assigned…')).toBeInTheDocument();
            expect(getApplicationStatusMock).not.toHaveBeenCalled();
        });

        it('retries once after 12s when the engagement is not created yet', async () => {
            vi.useFakeTimers();
            getApplicationStatusMock
                .mockResolvedValueOnce({ engagement: null })
                .mockResolvedValueOnce({ engagement: { rm: 'Late RM' } })
                .mockResolvedValue({ engagement: null });
            render(<RelationshipManagerCard />);
            await act(async () => {
                await Promise.resolve();
            });
            expect(getApplicationStatusMock).toHaveBeenCalledTimes(1);

            await act(async () => {
                vi.advanceTimersByTime(12_000);
            });
            expect(getApplicationStatusMock).toHaveBeenCalledTimes(2);
            expect(screen.getByText('Late RM')).toBeInTheDocument();

            await act(async () => {
                vi.advanceTimersByTime(60_000);
            });
            expect(getApplicationStatusMock).toHaveBeenCalledTimes(2);
        });
    });

    describe('callRm', () => {
        const renderLoaded = async () => {
            render(<RelationshipManagerCard />);
            await screen.findByText('Being assigned…');
        };

        it('calls the RM bridge and shows the success toast', async () => {
            callRmMock.mockResolvedValue({ status: 'queued' });
            await renderLoaded();
            fireEvent.click(callButton());

            await waitFor(() =>
                expect(dispatchMock).toHaveBeenCalledWith(
                    showToast({
                        description: 'Connecting your call — your phone will ring shortly.',
                        variant: 'success',
                    })
                )
            );
            expect(callRmMock).toHaveBeenCalledWith({
                userId: 1,
                userType: 'corporate',
                applicationId: 'APP1',
            });
        });

        it('surfaces the server error message from an {error} response', async () => {
            callRmMock.mockResolvedValue({ error: 'RM is not available right now' });
            await renderLoaded();
            fireEvent.click(callButton());
            await waitFor(() =>
                expect(dispatchMock).toHaveBeenCalledWith(
                    showToast({ description: 'RM is not available right now', variant: 'error' })
                )
            );
        });

        it('shows the generic failure toast when the call returns false', async () => {
            callRmMock.mockResolvedValue(false);
            await renderLoaded();
            fireEvent.click(callButton());
            await waitFor(() =>
                expect(dispatchMock).toHaveBeenCalledWith(
                    showToast({
                        description: 'Could not connect the call. Please try again.',
                        variant: 'error',
                    })
                )
            );
        });

        it('does not call when there is no applicationId (button disabled)', async () => {
            state.reducer.businessRegistration.currentApplication = {};
            await renderLoaded();
            expect(callButton()).toBeDisabled();
            fireEvent.click(callButton());
            await act(async () => {
                await Promise.resolve();
            });
            expect(callRmMock).not.toHaveBeenCalled();
        });

        it('ignores repeat clicks while a call is in flight', async () => {
            let resolveCall: (v: unknown) => void = () => undefined;
            callRmMock.mockImplementation(
                () =>
                    new Promise(r => {
                        resolveCall = r;
                    })
            );
            await renderLoaded();
            fireEvent.click(callButton());
            expect(await screen.findByText('Connecting…')).toBeInTheDocument();
            fireEvent.click(screen.getByRole('button', { name: /connecting/i }));
            expect(callRmMock).toHaveBeenCalledTimes(1);

            await act(async () => {
                resolveCall({ status: 'ok' });
            });
            expect(screen.getByText('Call Us')).toBeInTheDocument();
        });
    });
});
