import { fireEvent, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { renderWithFormik } from './formikHarness';
import { verifyDin } from '../../../api';
import DinField from '../../../components/steps/DinField';

const { dispatchMock, state } = vi.hoisted(() => ({
    dispatchMock: vi.fn(),
    state: { reducer: { auth: { id: 7, role: 'corporate' }, businessRegistration: {} } },
}));

vi.mock('@src/hooks/store', () => ({
    useAppSelector: (sel: (s: unknown) => unknown) => sel(state),
    useAppDispatch: () => dispatchMock,
}));

vi.mock('../../../api', () => ({ verifyDin: vi.fn() }));

const verifyDinMock = vi.mocked(verifyDin);

const toast = (variant: string, description: string) =>
    expect.objectContaining({ payload: expect.objectContaining({ variant, description }) });

const renderDin = (din: string) => {
    renderWithFormik(<DinField namePrefix="directors.0" />, { directors: [{ din }] });
    fireEvent.click(screen.getByRole('button', { name: /Verify/ }));
};

describe('DinField', () => {
    beforeEach(() => {
        verifyDinMock.mockReset();
        dispatchMock.mockClear();
    });

    it('rejects a DIN that is not exactly 8 digits without calling the API', async () => {
        renderDin('1234567');
        await waitFor(() =>
            expect(dispatchMock).toHaveBeenCalledWith(toast('error', 'Enter a valid 8-digit DIN'))
        );
        expect(verifyDinMock).not.toHaveBeenCalled();
    });

    it('verifies a valid DIN and toasts the director name and status', async () => {
        verifyDinMock.mockResolvedValue({ director_info: { name: 'ASHA NAIR', status: 'Approved' } });
        renderDin(' 01234567 ');
        await waitFor(() =>
            expect(dispatchMock).toHaveBeenCalledWith(toast('success', 'ASHA NAIR (Approved)'))
        );
        expect(verifyDinMock).toHaveBeenCalledWith({ userId: 7, userType: 'corporate', din: '01234567' });
        expect(screen.getByLabelText('check-circle')).toBeInTheDocument();
    });

    it('falls back to "DIN verified" when MCA returns no name or status', async () => {
        verifyDinMock.mockResolvedValue({ director_info: {} });
        renderDin('01234567');
        await waitFor(() => expect(dispatchMock).toHaveBeenCalledWith(toast('success', 'DIN verified')));
    });

    it('toasts an error and shows no tick when the DIN cannot be verified', async () => {
        verifyDinMock.mockResolvedValue(false);
        renderDin('01234567');
        await waitFor(() =>
            expect(dispatchMock).toHaveBeenCalledWith(toast('error', 'Could not verify this DIN'))
        );
        expect(screen.queryByLabelText('check-circle')).not.toBeInTheDocument();
    });

    it('treats a response without director_info as a failure', async () => {
        verifyDinMock.mockResolvedValue({ message: 'not found' });
        renderDin('01234567');
        await waitFor(() =>
            expect(dispatchMock).toHaveBeenCalledWith(toast('error', 'Could not verify this DIN'))
        );
    });
});
