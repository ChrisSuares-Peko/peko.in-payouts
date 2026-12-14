import { fireEvent, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { renderWithFormik } from './formikHarness';
import { locationLookup } from '../../../api';
import PersonAddressFields from '../../../components/steps/PersonAddressFields';
import { EMPTY_PERSON } from '../../../utils/person';

const { state } = vi.hoisted(() => ({
    state: { reducer: { auth: { id: 1, role: 'corporate' }, businessRegistration: {} } },
}));

vi.mock('@src/hooks/store', () => ({
    useAppSelector: (sel: (s: unknown) => unknown) => sel(state),
    useAppDispatch: () => vi.fn(),
}));

vi.mock('../../../api', () => ({ locationLookup: vi.fn() }));

const lookupMock = vi.mocked(locationLookup);

const LOOKUP = {
    data: {
        state: 'Kerala',
        district: 'Ernakulam',
        city: 'Kochi',
        taluk: ['Kanayannur'],
        area: ['MG Road', 'Fort Kochi'],
    },
};

const person = (overrides: Record<string, unknown> = {}, address: Record<string, unknown> = {}) => ({
    ...EMPTY_PERSON,
    ...overrides,
    address: { ...EMPTY_PERSON.address, ...address },
});

const pincodeInput = () =>
    (screen.queryByPlaceholderText('6-digit pincode') ??
        screen.getByPlaceholderText('Postal / ZIP code')) as HTMLInputElement;
const typePincode = (value: string) => fireEvent.change(pincodeInput(), { target: { value } });

describe('PersonAddressFields', () => {
    beforeEach(() => lookupMock.mockReset());

    it('looks up an Indian pincode and fills city (taluk), district, state and the first area', async () => {
        lookupMock.mockResolvedValue(LOOKUP);
        const { values } = renderWithFormik(<PersonAddressFields namePrefix="directors.0" />, {
            directors: [person()],
        });
        typePincode('682011');
        await waitFor(() => expect(values().directors[0].address.state).toBe('Kerala'));
        expect(lookupMock).toHaveBeenCalledWith({ userId: 1, userType: 'corporate', pincode: '682011' });
        expect(values().directors[0].address).toEqual(
            expect.objectContaining({
                city: 'Kanayannur',
                district: 'Ernakulam',
                state: 'Kerala',
                area: 'MG Road',
            })
        );
    });

    it('falls back to the district for the city when the lookup has no taluk', async () => {
        lookupMock.mockResolvedValue({ state: 'Goa', district: 'North Goa' });
        const { values } = renderWithFormik(<PersonAddressFields namePrefix="nominee" />, {
            nominee: person(),
        });
        typePincode('403001');
        await waitFor(() => expect(values().nominee.address.city).toBe('North Goa'));
        // No area list → the area is left alone.
        expect(values().nominee.address.area).toBe('');
    });

    it('treats an empty residency (legacy draft) as India', async () => {
        lookupMock.mockResolvedValue(LOOKUP);
        renderWithFormik(<PersonAddressFields namePrefix="director" />, {
            director: person({ residency: '' }),
        });
        typePincode('682011');
        await waitFor(() => expect(lookupMock).toHaveBeenCalledTimes(1));
    });

    it('skips the lookup for a person residing abroad', async () => {
        const { values } = renderWithFormik(<PersonAddressFields namePrefix="director" />, {
            director: person({ residency: 'UNITED STATES' }),
        });
        expect(screen.getByPlaceholderText('Postal / ZIP code')).toBeInTheDocument();
        typePincode('100001');
        await new Promise(r => setTimeout(r, 20));
        expect(lookupMock).not.toHaveBeenCalled();
        expect(values().director.address.pincode).toBe('100001');
    });

    it('does not refetch on mount for a resumed draft (saved edits survive)', async () => {
        const { values } = renderWithFormik(<PersonAddressFields namePrefix="director" />, {
            director: person({}, { pincode: '682011', city: 'My Edited City' }),
        });
        await new Promise(r => setTimeout(r, 20));
        expect(lookupMock).not.toHaveBeenCalled();
        expect(values().director.address.city).toBe('My Edited City');
    });

    it('ignores incomplete or zero-leading pincodes', async () => {
        renderWithFormik(<PersonAddressFields namePrefix="director" />, { director: person() });
        typePincode('68201');
        typePincode('012345');
        await new Promise(r => setTimeout(r, 20));
        expect(lookupMock).not.toHaveBeenCalled();
    });

    it('retries the same pincode after a failed lookup once it is re-entered', async () => {
        lookupMock.mockResolvedValueOnce(false).mockResolvedValueOnce(LOOKUP);
        const { values } = renderWithFormik(<PersonAddressFields namePrefix="director" />, {
            director: person(),
        });
        typePincode('682011');
        await waitFor(() => expect(lookupMock).toHaveBeenCalledTimes(1));
        expect(values().director.address.state).toBe('');
        typePincode('68201');
        typePincode('682011');
        await waitFor(() => expect(values().director.address.state).toBe('Kerala'));
        expect(lookupMock).toHaveBeenCalledTimes(2);
    });
});
