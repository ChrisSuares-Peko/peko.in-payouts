import '@testing-library/jest-dom/vitest';
import { StrictMode } from 'react';

import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { Mock, beforeEach, describe, expect, it, vi } from 'vitest';

import { useAppDispatch } from '@src/hooks/store';
import { showToast } from '@src/slices/apiSlice';

import { CtrlPayRequestError } from '../../api/errors';
import { completeCtrlPaySignIn } from '../../api/onboardingApi';
import CtrlPayCallback from '../../pages/CtrlPayCallback';

vi.mock('@src/hooks/store', () => ({ useAppDispatch: vi.fn(), useAppSelector: vi.fn() }));
vi.mock('../../api/onboardingApi', () => ({ completeCtrlPaySignIn: vi.fn() }));

const dispatch = vi.fn();

const renderCallback = (search: string) =>
    render(
        <StrictMode>
            <MemoryRouter initialEntries={[`/ctrlpay/callback${search}`]}>
                <Routes>
                    <Route path="/ctrlpay/callback" element={<CtrlPayCallback />} />
                    <Route path="/ctrlpay" element={<span>CTRLPay page</span>} />
                </Routes>
            </MemoryRouter>
        </StrictMode>
    );

beforeEach(() => {
    vi.clearAllMocks();
    (useAppDispatch as unknown as Mock).mockReturnValue(dispatch);
});

describe('CTRLPay sign-in callback', () => {
    it('redeems the code once, even under StrictMode, and returns to CTRLPay', async () => {
        vi.mocked(completeCtrlPaySignIn).mockResolvedValue({ connected: true });

        renderCallback('?code=auth-code&state=state-value-123456');

        expect(await screen.findByText('CTRLPay page')).toBeInTheDocument();
        expect(completeCtrlPaySignIn).toHaveBeenCalledTimes(1);
        expect(completeCtrlPaySignIn).toHaveBeenCalledWith('auth-code', 'state-value-123456');
        expect(dispatch).toHaveBeenCalledWith(
            showToast({ variant: 'success', description: 'Signed in to CTRLPay.' })
        );
    });

    it('returns without calling the server when the sign-in was cancelled', async () => {
        renderCallback('?error=access_denied&state=state-value-123456');

        expect(await screen.findByText('CTRLPay page')).toBeInTheDocument();
        expect(completeCtrlPaySignIn).not.toHaveBeenCalled();
        expect(dispatch).toHaveBeenCalledWith(
            showToast({
                variant: 'info',
                description: 'CTRLPay sign-in was not completed. You can try again any time.',
            })
        );
    });

    it('does not repeat an error the server already announced', async () => {
        vi.mocked(completeCtrlPaySignIn).mockRejectedValue(
            new CtrlPayRequestError('This sign-in has expired.', { notified: true, status: 400 })
        );

        renderCallback('?code=auth-code&state=state-value-123456');

        expect(await screen.findByText('CTRLPay page')).toBeInTheDocument();
        await waitFor(() => expect(completeCtrlPaySignIn).toHaveBeenCalled());
        expect(dispatch).not.toHaveBeenCalled();
    });
});
