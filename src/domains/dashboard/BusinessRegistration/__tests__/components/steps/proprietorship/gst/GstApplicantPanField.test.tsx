import { fireEvent, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { verifyPan } from '../../../../../api';
import GstApplicantPanField from '../../../../../components/steps/proprietorship/gst/GstApplicantPanField';
import { renderWithFormik } from '../../formikHarness';

const { dispatchMock, state } = vi.hoisted(() => ({
    dispatchMock: vi.fn(),
    state: { reducer: { auth: { id: 1, role: 'corporate' }, businessRegistration: {} } },
}));

vi.mock('@src/hooks/store', () => ({
    useAppSelector: (sel: (s: unknown) => unknown) => sel(state),
    useAppDispatch: () => dispatchMock,
}));

vi.mock('../../../../../api', () => ({ verifyPan: vi.fn() }));

const verifyPanMock = vi.mocked(verifyPan);

const toast = (variant: string, description: string) =>
    expect.objectContaining({ payload: expect.objectContaining({ variant, description }) });

const typePan = (value: string) =>
    fireEvent.change(screen.getByPlaceholderText('ABCDE1234F'), { target: { value } });

describe('GstApplicantPanField', () => {
    beforeEach(() => {
        verifyPanMock.mockReset();
        dispatchMock.mockClear();
    });

    it('verifies a valid PAN and takes the authorised person name from the PAN record', async () => {
        verifyPanMock.mockResolvedValue({ data: { nameoncard: 'RAVI KUMAR' } });
        const { values } = renderWithFormik(<GstApplicantPanField />, {
            gst: { pan: '', verifiedPan: '', authorizedPerson: 'typed name' },
        });
        typePan('abcde1234f');
        await waitFor(() => expect(values().gst.verifiedPan).toBe('ABCDE1234F'));
        expect(verifyPanMock).toHaveBeenCalledWith({ userId: 1, userType: 'corporate', pan: 'ABCDE1234F' });
        expect(values().gst.authorizedPerson).toBe('RAVI KUMAR');
        expect(dispatchMock).toHaveBeenCalledWith(toast('success', 'PAN verified — RAVI KUMAR'));
    });

    it('clears a stale verifiedPan and toasts an error when verification fails', async () => {
        verifyPanMock.mockResolvedValue(false);
        const { values } = renderWithFormik(<GstApplicantPanField />, {
            gst: { pan: '', verifiedPan: 'ZZZZZ9999Z', authorizedPerson: 'Old Name' },
        });
        typePan('ABCDE1234F');
        await waitFor(() =>
            expect(dispatchMock).toHaveBeenCalledWith(toast('error', 'Could not verify this PAN'))
        );
        expect(values().gst.verifiedPan).toBe('');
        expect(values().gst.authorizedPerson).toBe('Old Name');
    });

    it('treats a PAN record without a full name as a failure', async () => {
        verifyPanMock.mockResolvedValue({ data: { father_name: 'Only Father' } });
        const { values } = renderWithFormik(<GstApplicantPanField />, {
            gst: { pan: '', verifiedPan: 'ZZZZZ9999Z' },
        });
        typePan('ABCDE1234F');
        await waitFor(() => expect(dispatchMock).toHaveBeenCalledWith(toast('error', 'Could not verify this PAN')));
        expect(values().gst.verifiedPan).toBe('');
    });

    it('does not call the API for an incomplete PAN', async () => {
        renderWithFormik(<GstApplicantPanField />, { gst: { pan: '' } });
        typePan('ABCDE123');
        await new Promise(r => setTimeout(r, 20));
        expect(verifyPanMock).not.toHaveBeenCalled();
    });

    it('does not re-verify an already-verified PAN on resume', async () => {
        renderWithFormik(<GstApplicantPanField />, {
            gst: { pan: 'ABCDE1234F', verifiedPan: 'ABCDE1234F', authorizedPerson: 'RAVI KUMAR' },
        });
        await new Promise(r => setTimeout(r, 20));
        expect(verifyPanMock).not.toHaveBeenCalled();
        expect(screen.getByLabelText('check-circle')).toBeInTheDocument();
    });
});
