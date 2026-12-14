import { fireEvent, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { renderWithFormik } from './formikHarness';
import { locationLookup } from '../../../api';
import RegisteredOfficeAddress from '../../../components/steps/RegisteredOfficeAddress';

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
        taluk: ['Kanayannur'],
        latitude: '9.97',
        longitude: '76.28',
        area: ['MG Road', { name: 'Fort Kochi' }, { area: ' MG Road ' }, { label: '' }],
    },
};

const office = (overrides: Record<string, unknown> = {}) => ({
    line1: '',
    pincode: '',
    area: '',
    city: '',
    district: '',
    state: '',
    businessMobile: '',
    businessEmail: '',
    ...overrides,
});

const typePincode = (value: string) =>
    fireEvent.change(screen.getByPlaceholderText('6-digit pincode'), { target: { value } });

const areaSelect = () => document.getElementById('registeredOfficeAddress.area') as HTMLInputElement;

const areaOptionTexts = () =>
    Array.from(document.querySelectorAll('.ant-select-item-option-content')).map(e => e.textContent);

describe('RegisteredOfficeAddress', () => {
    beforeEach(() => lookupMock.mockReset());

    it('fills city/district/state and the coordinates from the pincode lookup', async () => {
        lookupMock.mockResolvedValue(LOOKUP);
        const { values } = renderWithFormik(<RegisteredOfficeAddress />, {
            registeredOfficeAddress: office(),
        });
        typePincode('682011');
        await waitFor(() => expect(values().registeredOfficeAddress.state).toBe('Kerala'));
        expect(lookupMock).toHaveBeenCalledWith({ userId: 1, userType: 'corporate', pincode: '682011' });
        expect(values().registeredOfficeAddress).toEqual(
            expect.objectContaining({
                city: 'Kanayannur',
                district: 'Ernakulam',
                latitude: '9.97',
                longitude: '76.28',
            })
        );
    });

    it('enables the area dropdown with de-duplicated, normalised localities', async () => {
        lookupMock.mockResolvedValue(LOOKUP);
        renderWithFormik(<RegisteredOfficeAddress />, { registeredOfficeAddress: office() });
        expect(areaSelect()).toBeDisabled();
        typePincode('682011');
        await waitFor(() => expect(areaSelect()).not.toBeDisabled());
        fireEvent.mouseDown(areaSelect());
        await waitFor(() => expect(areaOptionTexts()).toEqual(['MG Road', 'Fort Kochi']));
    });

    it('clears a saved area that is not a locality of the new pincode', async () => {
        lookupMock.mockResolvedValue(LOOKUP);
        const { values } = renderWithFormik(<RegisteredOfficeAddress />, {
            registeredOfficeAddress: office({ area: 'Old Area' }),
        });
        typePincode('682011');
        await waitFor(() => expect(values().registeredOfficeAddress.state).toBe('Kerala'));
        expect(values().registeredOfficeAddress.area).toBe('');
    });

    it('keeps a saved area that is still valid for the new pincode', async () => {
        lookupMock.mockResolvedValue(LOOKUP);
        const { values } = renderWithFormik(<RegisteredOfficeAddress />, {
            registeredOfficeAddress: office({ area: 'Fort Kochi' }),
        });
        typePincode('682011');
        await waitFor(() => expect(values().registeredOfficeAddress.state).toBe('Kerala'));
        expect(values().registeredOfficeAddress.area).toBe('Fort Kochi');
    });

    it('on resume, fetches only the area options once — no field writes', async () => {
        lookupMock.mockResolvedValue(LOOKUP);
        const { values } = renderWithFormik(<RegisteredOfficeAddress />, {
            registeredOfficeAddress: office({
                pincode: '682011',
                area: 'Saved Lane',
                city: 'Edited City',
                state: 'Edited State',
            }),
        });
        await waitFor(() => expect(lookupMock).toHaveBeenCalledTimes(1));
        fireEvent.mouseDown(areaSelect());
        await waitFor(() => expect(areaOptionTexts()).toEqual(['Saved Lane', 'MG Road', 'Fort Kochi']));
        expect(values().registeredOfficeAddress).toEqual(
            expect.objectContaining({ city: 'Edited City', state: 'Edited State', area: 'Saved Lane' })
        );
        expect(values().registeredOfficeAddress.latitude).toBeUndefined();
    });

    it('ignores incomplete pincodes', async () => {
        renderWithFormik(<RegisteredOfficeAddress />, { registeredOfficeAddress: office() });
        typePincode('6820');
        await new Promise(r => setTimeout(r, 20));
        expect(lookupMock).not.toHaveBeenCalled();
    });

    it('retries the same pincode after a failed lookup once it is re-entered', async () => {
        lookupMock.mockResolvedValueOnce(false).mockResolvedValueOnce(LOOKUP);
        const { values } = renderWithFormik(<RegisteredOfficeAddress />, {
            registeredOfficeAddress: office(),
        });
        typePincode('682011');
        await waitFor(() => expect(lookupMock).toHaveBeenCalledTimes(1));
        typePincode('68201');
        typePincode('682011');
        await waitFor(() => expect(values().registeredOfficeAddress.state).toBe('Kerala'));
        expect(lookupMock).toHaveBeenCalledTimes(2);
    });

    it('defaults business mobile/email from the primary contact when empty', async () => {
        const { values } = renderWithFormik(<RegisteredOfficeAddress />, {
            primaryContact: { mobile: '9876543210', email: 'a@b.com' },
            registeredOfficeAddress: office(),
        });
        await waitFor(() => expect(values().registeredOfficeAddress.businessMobile).toBe('9876543210'));
        expect(values().registeredOfficeAddress.businessEmail).toBe('a@b.com');
    });

    it('never overwrites business mobile/email already saved on the draft', async () => {
        const { values } = renderWithFormik(<RegisteredOfficeAddress />, {
            primaryContact: { mobile: '9876543210', email: 'a@b.com' },
            registeredOfficeAddress: office({ businessMobile: '9000000000', businessEmail: 'office@x.com' }),
        });
        await new Promise(r => setTimeout(r, 20));
        expect(values().registeredOfficeAddress.businessMobile).toBe('9000000000');
        expect(values().registeredOfficeAddress.businessEmail).toBe('office@x.com');
    });
});
