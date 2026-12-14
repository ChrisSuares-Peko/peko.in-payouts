import { fireEvent, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { jurisdictionLookup } from '../../../../../api';
import AddressDetails from '../../../../../components/steps/proprietorship/gst/AddressDetails';
import { renderWithFormik } from '../../formikHarness';

const { state } = vi.hoisted(() => ({
    state: { reducer: { auth: { id: 1, role: 'corporate' }, businessRegistration: {} } },
}));

vi.mock('@src/hooks/store', () => ({
    useAppSelector: (sel: (s: unknown) => unknown) => sel(state),
    useAppDispatch: () => vi.fn(),
}));

vi.mock('../../../../../api', () => ({ jurisdictionLookup: vi.fn() }));

const lookupMock = vi.mocked(jurisdictionLookup);

const LOOKUP = {
    data: {
        state: 'KERALA',
        district: 'Ernakulam',
        taluk: ['Kanayannur'],
        gst_jurisdiction: {
            circle: [
                { id: 'c1', name: 'Circle A' },
                { id: 'c2', name: 'Circle B' },
            ],
            commissionerate: [{ id: 'k1', name: 'Kochi' }],
            division: [{ id: 'd1', name: 'Division I' }, { id: 'dx', name: '' }],
            range: [{ id: 'r1', name: 'Range 3' }],
        },
    },
};

const typePincode = (value: string) =>
    fireEvent.change(screen.getByPlaceholderText('6-digit pincode'), { target: { value } });

const gstBase = { pincode: '', state: '', district: '', city: '' };

describe('GST AddressDetails', () => {
    beforeEach(() => lookupMock.mockReset());

    it('looks up a valid pincode and fills state, district, city and the first jurisdiction of each kind', async () => {
        lookupMock.mockResolvedValue(LOOKUP);
        const { values } = renderWithFormik(<AddressDetails />, { gst: { ...gstBase } });
        typePincode('682001');

        await waitFor(() => expect(values().gst.rangeId).toBe('r1'));
        expect(lookupMock).toHaveBeenCalledWith({ userId: 1, userType: 'corporate', pincode: '682001' });
        expect(values().gst).toEqual(
            expect.objectContaining({
                state: 'Kerala', // vendor ALL CAPS mapped onto the dropdown value
                district: 'Ernakulam',
                city: 'Kanayannur', // taluk, not the postal region
                circle: 'Circle A',
                circleId: 'c1',
                commissionerate: 'Kochi',
                commissionerateId: 'k1',
                division: 'Division I',
                divisionId: 'd1',
                range: 'Range 3',
            })
        );
    });

    it('stores the matching jurisdiction id when the user picks another option', async () => {
        lookupMock.mockResolvedValue(LOOKUP);
        const { values } = renderWithFormik(<AddressDetails />, { gst: { ...gstBase } });
        typePincode('682001');
        await waitFor(() => expect(values().gst.circleId).toBe('c1'));

        fireEvent.mouseDown(document.getElementById('gst.circle') as HTMLElement);
        fireEvent.click(screen.getAllByText('Circle B').at(-1) as HTMLElement);

        await waitFor(() => expect(values().gst.circle).toBe('Circle B'));
        expect(values().gst.circleId).toBe('c2');
    });

    it('ignores pincodes that are not 6 digits or start with 0', async () => {
        renderWithFormik(<AddressDetails />, { gst: { ...gstBase } });
        typePincode('68200');
        typePincode('012345');
        await new Promise(r => setTimeout(r, 20));
        expect(lookupMock).not.toHaveBeenCalled();
    });

    it('does not re-run the lookup for a resumed draft and keeps its saved jurisdiction selectable', async () => {
        renderWithFormik(<AddressDetails />, {
            gst: { ...gstBase, pincode: '682001', circle: 'Saved Circle', circleId: 'c9' },
        });
        await new Promise(r => setTimeout(r, 20));
        expect(lookupMock).not.toHaveBeenCalled();
        expect(screen.getByText('Saved Circle')).toBeInTheDocument();
    });

    it('leaves fields untouched on a failed lookup and retries when the pincode is re-entered', async () => {
        lookupMock.mockResolvedValueOnce(false).mockResolvedValueOnce(LOOKUP);
        const { values } = renderWithFormik(<AddressDetails />, { gst: { ...gstBase } });
        typePincode('682001');
        await waitFor(() => expect(lookupMock).toHaveBeenCalledTimes(1));
        expect(values().gst.state).toBe('');
        expect(values().gst.circle).toBeUndefined();

        typePincode('68200');
        typePincode('682001');
        await waitFor(() => expect(values().gst.state).toBe('Kerala'));
        expect(lookupMock).toHaveBeenCalledTimes(2);
    });

    it('asks for the electricity board and CA number only for Maharashtra', () => {
        const { unmount } = renderWithFormik(<AddressDetails />, { gst: { ...gstBase, state: 'Kerala' } });
        expect(screen.queryByText('Electricity Board')).not.toBeInTheDocument();
        unmount();
        renderWithFormik(<AddressDetails />, { gst: { ...gstBase, state: 'Maharashtra' } });
        expect(screen.getByText('Electricity Board')).toBeInTheDocument();
        expect(screen.getByText('CA Number / Electricity Consumer Number')).toBeInTheDocument();
    });
});
