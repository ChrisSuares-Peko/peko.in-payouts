import { fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { renderWithFormik } from './formikHarness';
import { verifyPan } from '../../../api';
import PanField from '../../../components/steps/PanField';
import { EMPTY_PERSON } from '../../../utils/person';

const { dispatchMock, state } = vi.hoisted(() => ({
    dispatchMock: vi.fn(),
    state: { reducer: { auth: { id: 1, role: 'corporate' }, businessRegistration: {} } },
}));

vi.mock('@src/hooks/store', () => ({
    useAppSelector: (sel: (s: unknown) => unknown) => sel(state),
    useAppDispatch: () => dispatchMock,
}));

vi.mock('../../../api', () => ({ verifyPan: vi.fn() }));

const verifyPanMock = vi.mocked(verifyPan);

const HOLDER = {
    data: {
        first_name: 'Ravi',
        middle_name: 'Kiran',
        last_name: 'Kumar',
        full_name: 'Ravi Kiran Kumar',
        father_name: 'Mohan Kumar',
    },
};

const toast = (variant: string, description?: string) =>
    expect.objectContaining({
        payload: expect.objectContaining({
            variant,
            ...(description ? { description } : {}),
        }),
    });

const typePan = (value: string) =>
    fireEvent.change(screen.getByPlaceholderText('Enter PAN'), { target: { value } });

describe('PanField', () => {
    beforeEach(() => {
        verifyPanMock.mockReset();
        dispatchMock.mockClear();
    });
    afterEach(() => vi.clearAllMocks());

    it('does not verify until the PAN matches the 5-letter / 4-digit / 1-letter format', async () => {
        renderWithFormik(<PanField namePrefix="director" />, { director: { ...EMPTY_PERSON } });
        typePan('ABCDE1234');
        typePan('ABCD12345F');
        await new Promise(r => setTimeout(r, 20));
        expect(verifyPanMock).not.toHaveBeenCalled();
    });

    it('verifies a valid PAN and fills the name fields (middle name folded into first)', async () => {
        verifyPanMock.mockResolvedValue(HOLDER);
        const { values } = renderWithFormik(<PanField namePrefix="director" />, {
            director: { ...EMPTY_PERSON, middleName: 'Old' },
        });
        typePan('abcde1234f');

        await waitFor(() => expect(values().director.verifiedPan).toBe('ABCDE1234F'));
        expect(verifyPanMock).toHaveBeenCalledWith({ userId: 1, userType: 'corporate', pan: 'ABCDE1234F' });
        expect(values().director).toEqual(
            expect.objectContaining({
                pan: 'ABCDE1234F',
                fullName: 'Ravi Kiran Kumar',
                firstName: 'Ravi Kiran',
                middleName: '',
                lastName: 'Kumar',
                fathersName: 'Mohan Kumar',
            })
        );
        expect(dispatchMock).toHaveBeenCalledWith(toast('success', 'PAN verified — Ravi Kiran Kumar'));
        expect(screen.getByLabelText('check-circle')).toBeInTheDocument();
    });

    it('never verifies a PAN already used by another person in the directors list', async () => {
        renderWithFormik(<PanField namePrefix="directors.0" />, {
            directors: [{ ...EMPTY_PERSON }, { ...EMPTY_PERSON, pan: 'ABCDE1234F' }],
        });
        typePan('ABCDE1234F');
        await new Promise(r => setTimeout(r, 20));
        expect(verifyPanMock).not.toHaveBeenCalled();
    });

    it('never verifies the nominee PAN when it duplicates the director PAN', async () => {
        renderWithFormik(<PanField namePrefix="nominee" />, {
            director: { ...EMPTY_PERSON, pan: 'abcde1234f' },
            nominee: { ...EMPTY_PERSON },
        });
        typePan('ABCDE1234F');
        await new Promise(r => setTimeout(r, 20));
        expect(verifyPanMock).not.toHaveBeenCalled();
    });

    it('checks partners too, but does not treat the person’s own PAN as a duplicate', async () => {
        verifyPanMock.mockResolvedValue(HOLDER);
        renderWithFormik(<PanField namePrefix="partners.1" />, {
            partners: [{ ...EMPTY_PERSON, pan: 'ZZZZZ9999Z' }, { ...EMPTY_PERSON }],
        });
        typePan('ABCDE1234F');
        await waitFor(() => expect(verifyPanMock).toHaveBeenCalledTimes(1));
    });

    it('shows an error toast and leaves the PAN unverified when verification fails', async () => {
        verifyPanMock.mockResolvedValue(false);
        const { values } = renderWithFormik(<PanField namePrefix="director" />, {
            director: { ...EMPTY_PERSON },
        });
        typePan('ABCDE1234F');
        await waitFor(() =>
            expect(dispatchMock).toHaveBeenCalledWith(toast('error', 'Could not verify this PAN'))
        );
        expect(values().director.verifiedPan).toBe('');
        expect(values().director.firstName).toBe('');
    });

    it('retries after a failure once the PAN is re-entered', async () => {
        verifyPanMock.mockResolvedValueOnce(false).mockResolvedValueOnce(HOLDER);
        const { values } = renderWithFormik(<PanField namePrefix="director" />, {
            director: { ...EMPTY_PERSON },
        });
        typePan('ABCDE1234F');
        await waitFor(() => expect(dispatchMock).toHaveBeenCalledWith(toast('error')));
        typePan('ABCDE1234');
        typePan('ABCDE1234F');
        await waitFor(() => expect(values().director.verifiedPan).toBe('ABCDE1234F'));
        expect(verifyPanMock).toHaveBeenCalledTimes(2);
    });

    it('does not re-verify a resumed draft on mount', async () => {
        renderWithFormik(<PanField namePrefix="director" />, {
            director: { ...EMPTY_PERSON, pan: 'ABCDE1234F', verifiedPan: 'ABCDE1234F', firstName: 'Saved' },
        });
        await new Promise(r => setTimeout(r, 20));
        expect(verifyPanMock).not.toHaveBeenCalled();
        expect(screen.getByLabelText('check-circle')).toBeInTheDocument();
    });

    it('re-verifies when a verified PAN is edited to a different valid PAN', async () => {
        verifyPanMock.mockResolvedValue(HOLDER);
        renderWithFormik(<PanField namePrefix="director" />, {
            director: { ...EMPTY_PERSON, pan: 'ABCDE1234F', verifiedPan: 'ABCDE1234F' },
        });
        typePan('ABCDE1234G');
        await waitFor(() => expect(verifyPanMock).toHaveBeenCalledWith(expect.objectContaining({ pan: 'ABCDE1234G' })));
    });
});
