import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { showToast } from '@src/slices/apiSlice';

import CalculateCost from '../../../components/home/CalculateCost';
import {
    updateDestinationAddress,
    updateOriginAddress,
    updateShipmentDetails,
} from '../../../slice/logisticsSlice';

const { state, dispatchMock, lookupPostcodeMock, lookupIntlMock, deleteAddressMock, savedSpy } =
    vi.hoisted(() => ({
        state: { current: {} as any },
        dispatchMock: vi.fn(),
        lookupPostcodeMock: vi.fn(),
        lookupIntlMock: vi.fn(),
        deleteAddressMock: vi.fn(),
        savedSpy: vi.fn(),
    }));

vi.mock('@src/hooks/store', () => ({
    useAppSelector: (sel: any) => sel(state.current),
    useAppDispatch: () => dispatchMock,
}));

vi.mock('@src/hooks/useScreenSize', () => ({ default: () => ({ xs: false, sm: true }) }));

vi.mock('../../../api', () => ({
    lookupPostcodeApi: (...a: any[]) => lookupPostcodeMock(...a),
    lookupInternationalPostcodeApi: (...a: any[]) => lookupIntlMock(...a),
}));

vi.mock('../../../api/address', () => ({
    deleteAddressApi: (...a: any[]) => deleteAddressMock(...a),
}));

const senderAddr = {
    id: 11,
    name: 'Acme Warehouse',
    country: 'India',
    countryCode: 'IN',
    state: 'Karnataka',
    city: 'Bangalore',
    address1: '12 MG Road, Ashok Nagar',
    address2: '',
    zipCode: '560001',
    phoneNumber: '9876543210',
    phoneCode: '+91',
    email: 'sender@acme.com',
};
const badSenderAddr = { ...senderAddr, id: 12, name: 'Short Addr', address1: 'MG Road' };
const receiverAddr = {
    id: 21,
    name: 'Bob Receiver',
    country: '',
    countryCode: '',
    state: 'Delhi',
    city: 'New Delhi',
    address1: '44 Janpath Lane',
    address2: '',
    zipCode: '110001',
    phoneNumber: '9123456780',
    phoneCode: '',
    email: '',
};
const noIdAddr = { ...receiverAddr, id: undefined, name: 'No Id' };

const senderOptions = [
    { label: senderAddr.name, value: JSON.stringify(senderAddr) },
    { label: badSenderAddr.name, value: JSON.stringify(badSenderAddr) },
];
const receiverOptions = [
    { label: receiverAddr.name, value: JSON.stringify(receiverAddr) },
    { label: noIdAddr.name, value: JSON.stringify(noIdAddr) },
];

vi.mock('../../../hooks/home/useSavedAddresses', () => ({
    useSavedAddresses: (isReceiver: boolean, refreshKey: number) => {
        savedSpy(isReceiver, refreshKey);
        return {
            options: isReceiver ? receiverOptions : senderOptions,
            parseAddress: (v: string) => {
                try {
                    return JSON.parse(v);
                } catch {
                    return null;
                }
            },
        };
    },
}));

// AddressSelect is a presentational antd Select; stub it so the component's callbacks can be driven directly.
vi.mock('../../../components/home/AddressSelect', () => ({
    default: (p: any) => (
        <div data-testid={`select-${p.label}`}>
            <span data-testid={`value-${p.label}`}>{p.value ?? ''}</span>
            {p.options.map((o: any) => (
                <span key={o.value}>
                    <button type="button" onClick={() => p.onChange(o.value)}>
                        pick-{p.label}-{o.label}
                    </button>
                    {p.onEdit && (
                        <button type="button" onClick={() => p.onEdit(o.value)}>
                            edit-{p.label}-{o.label}
                        </button>
                    )}
                    {p.onDelete && (
                        <button type="button" onClick={() => p.onDelete(o.value)}>
                            delete-{p.label}-{o.label}
                        </button>
                    )}
                </span>
            ))}
            <button type="button" onClick={() => p.onChange('not-json')}>
                pick-{p.label}-garbage
            </button>
            <button type="button" onClick={p.onClear}>
                clear-{p.label}
            </button>
            <button type="button" onClick={p.onAddNew}>
                add-{p.label}
            </button>
            {p.touched && p.error && <span>{p.error}</span>}
        </div>
    ),
}));

vi.mock('../../../components/home/AddAddressModal', () => ({
    default: (p: any) =>
        p.open ? (
            <div data-testid="address-modal">
                <span data-testid="modal-receiver">{String(p.isReceiver)}</span>
                <span data-testid="modal-edit">{p.editAddressData ? p.editAddressData.name : 'none'}</span>
                <button type="button" onClick={p.onSaved}>
                    modal-saved
                </button>
                <button type="button" onClick={p.onClose}>
                    modal-close
                </button>
            </div>
        ) : null,
}));

const buildState = (logistics: Record<string, any> = {}) => ({
    reducer: {
        auth: { id: 7, role: 'corporate' },
        logisticsV3: {
            shipmentType: 'domestic',
            shipmentDetails: {
                originPostCode: '',
                destinationPostCode: '',
                weight: 0,
                length: 0,
                width: 0,
                height: 0,
            },
            ...logistics,
        },
    },
});

const handleCalculateRate = vi.fn();
const handleCalculateInternationalRate = vi.fn();
const hideAndReset = vi.fn();

const renderIt = (isLoading = false) =>
    render(
        <CalculateCost
            handleCalculateRate={handleCalculateRate}
            handleCalculateInternationalRate={handleCalculateInternationalRate}
            isLoading={isLoading}
            hideAndResetWhileChange={hideAndReset}
        />
    );

const fillDims = (w = '1.5', l = '10', wd = '12', h = '8') => {
    fireEvent.change(document.getElementById('weight')!, { target: { value: w } });
    fireEvent.change(document.getElementById('length')!, { target: { value: l } });
    fireEvent.change(document.getElementById('width')!, { target: { value: wd } });
    fireEvent.change(document.getElementById('height')!, { target: { value: h } });
};

const pickBoth = async () => {
    fireEvent.click(screen.getByText(`pick-Origin-${senderAddr.name}`));
    await waitFor(() => expect(lookupPostcodeMock).toHaveBeenCalledTimes(1));
    fireEvent.click(screen.getByText(`pick-Destination-${receiverAddr.name}`));
    await waitFor(() => expect(lookupPostcodeMock).toHaveBeenCalledTimes(2));
};

const dispatched = () => dispatchMock.mock.calls.map(c => c[0]);

describe('home/CalculateCost', () => {
    beforeEach(() => {
        state.current = buildState();
        lookupPostcodeMock.mockImplementation(async ({ postcode }: any) =>
            postcode === '560001'
                ? { city: 'Bengaluru', state: 'Karnataka' }
                : { city: 'Delhi', state: 'Delhi' }
        );
        handleCalculateRate.mockResolvedValue([]);
    });

    afterEach(() => {
        vi.clearAllMocks();
    });

    it('renders the domestic form and fetches sender + receiver saved addresses', () => {
        renderIt();
        expect(screen.getByText('Calculate Shipping Cost')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: /Show Price/ })).toBeInTheDocument();
        expect(savedSpy).toHaveBeenCalledWith(false, 0);
        expect(savedSpy).toHaveBeenCalledWith(true, 0);
    });

    it('does not render any form for international shipments (feature is gated off)', () => {
        state.current = buildState({ shipmentType: 'international' });
        renderIt();
        expect(screen.queryByRole('button', { name: /Show Price/ })).not.toBeInTheDocument();
        expect(screen.queryByRole('button', { name: /Check Price/ })).not.toBeInTheDocument();
        expect(screen.queryByTestId('select-Origin')).not.toBeInTheDocument();
    });

    it('prefills package dimensions from the store', () => {
        state.current = buildState({
            shipmentDetails: {
                originPostCode: '560001',
                destinationPostCode: '110001',
                weight: 2,
                length: 30,
                width: 20,
                height: 10,
            },
        });
        renderIt();
        expect(document.getElementById('weight')).toHaveValue('2.00');
        expect(document.getElementById('length')).toHaveValue('30.00');
        expect(document.getElementById('width')).toHaveValue('20.00');
        expect(document.getElementById('height')).toHaveValue('10.00');
    });

    it('blocks submit and shows validation messages when nothing is selected', async () => {
        renderIt();
        fireEvent.click(screen.getByRole('button', { name: /Show Price/ }));
        expect(await screen.findByText('Please select origin address')).toBeInTheDocument();
        expect(screen.getByText('Please select destination address')).toBeInTheDocument();
        expect(screen.getByText('Minimum chargeable wt is 0.5 kg')).toBeInTheDocument();
        expect(screen.getAllByText('Value should be greater than 0.50 cm')).toHaveLength(3);
        expect(handleCalculateRate).not.toHaveBeenCalled();
    });

    it('blocks submit when weight is below the 0.5 kg minimum', async () => {
        renderIt();
        await pickBoth();
        fillDims('0.4');
        fireEvent.click(screen.getByRole('button', { name: /Show Price/ }));
        expect(await screen.findByText('Minimum chargeable wt is 0.5 kg')).toBeInTheDocument();
        expect(handleCalculateRate).not.toHaveBeenCalled();
    });

    it('selecting an origin address looks up the PIN and syncs origin + city into the store', async () => {
        renderIt();
        fireEvent.click(screen.getByText(`pick-Origin-${senderAddr.name}`));
        await waitFor(() =>
            expect(lookupPostcodeMock).toHaveBeenCalledWith({
                userType: 'corporate',
                userId: 7,
                postcode: '560001',
            })
        );
        await waitFor(() =>
            expect(dispatched()).toContainEqual(
                updateShipmentDetails({
                    originPostCode: '560001',
                    originCity: {
                        city: 'Bengaluru',
                        state: 'Karnataka',
                        countryCode: 'IN',
                        countryName: 'India',
                    },
                })
            )
        );
        expect(dispatched()).toContainEqual(
            updateOriginAddress({
                senderName: 'Acme Warehouse',
                senderPhone: '9876543210',
                senderEmail: 'sender@acme.com',
                senderAddressLine: '12 MG Road, Ashok Nagar',
                senderZipCode: '560001',
                senderAddressId: 11,
            })
        );
        expect(hideAndReset).toHaveBeenCalled();
        expect(screen.getByTestId('value-Origin')).toHaveTextContent('Acme Warehouse');
        expect(dispatched().some(a => a.type === showToast.type)).toBe(false);
    });

    it('selecting a destination applies +91 / IN / India fallbacks for missing fields', async () => {
        renderIt();
        fireEvent.click(screen.getByText(`pick-Destination-${receiverAddr.name}`));
        await waitFor(() =>
            expect(dispatched()).toContainEqual(
                updateShipmentDetails({
                    destinationPostCode: '110001',
                    destinationCity: {
                        city: 'Delhi',
                        state: 'Delhi',
                        countryCode: 'IN',
                        countryName: 'India',
                    },
                })
            )
        );
        expect(dispatched()).toContainEqual(
            updateDestinationAddress({
                receiverName: 'Bob Receiver',
                receiverPhone: '9123456780',
                receiverEmail: '',
                receiverAddressLine: '44 Janpath Lane',
                receiverZipCode: '110001',
                receiverPhoneCode: '+91',
                receiverAddressId: 21,
            })
        );
    });

    it('ignores an unparseable address value', async () => {
        renderIt();
        fireEvent.click(screen.getByText('pick-Origin-garbage'));
        await new Promise(r => setTimeout(r, 20));
        expect(lookupPostcodeMock).not.toHaveBeenCalled();
        expect(dispatchMock).not.toHaveBeenCalled();
        expect(hideAndReset).not.toHaveBeenCalled();
    });

    it('submits the rate calculation with the selected PIN codes and package dimensions', async () => {
        renderIt();
        await pickBoth();
        fillDims();
        fireEvent.click(screen.getByRole('button', { name: /Show Price/ }));
        await waitFor(() => expect(handleCalculateRate).toHaveBeenCalledTimes(1));
        expect(handleCalculateRate).toHaveBeenCalledWith({
            originPostCode: '560001',
            destinationPostCode: '110001',
            weight: 1.5,
            length: 10,
            width: 12,
            height: 8,
            isReturn: false,
        });
        expect(handleCalculateInternationalRate).not.toHaveBeenCalled();
    });

    it('changing a package dimension hides/resets previous courier results', () => {
        renderIt();
        fireEvent.change(document.getElementById('weight')!, { target: { value: '3' } });
        expect(hideAndReset).toHaveBeenCalled();
    });

    it('invalid origin PIN (lookup fails): toasts, falls back to saved city, and blocks submit', async () => {
        lookupPostcodeMock.mockImplementation(async ({ postcode }: any) =>
            postcode === '560001' ? false : { city: 'Delhi', state: 'Delhi' }
        );
        renderIt();
        await pickBoth();
        await waitFor(() =>
            expect(dispatched()).toContainEqual(
                showToast({ description: 'Invalid PIN code saved for this address', variant: 'error' })
            )
        );
        expect(dispatched()).toContainEqual(
            updateShipmentDetails({
                originPostCode: '560001',
                originCity: { city: 'Bangalore', state: '', countryCode: 'IN', countryName: 'India' },
            })
        );
        fillDims();
        dispatchMock.mockClear();
        fireEvent.click(screen.getByRole('button', { name: /Show Price/ }));
        await waitFor(() =>
            expect(dispatched()).toContainEqual(
                showToast({ description: 'Invalid PIN code saved for this address', variant: 'error' })
            )
        );
        expect(handleCalculateRate).not.toHaveBeenCalled();
    });

    it('invalid destination PIN also blocks submit', async () => {
        lookupPostcodeMock.mockImplementation(async ({ postcode }: any) =>
            postcode === '110001' ? false : { city: 'Bengaluru', state: 'Karnataka' }
        );
        renderIt();
        await pickBoth();
        fillDims();
        dispatchMock.mockClear();
        fireEvent.click(screen.getByRole('button', { name: /Show Price/ }));
        await waitFor(() =>
            expect(dispatched()).toContainEqual(
                showToast({ description: 'Invalid PIN code saved for this address', variant: 'error' })
            )
        );
        expect(handleCalculateRate).not.toHaveBeenCalled();
    });

    it('pickup address without a house number / under 10 chars toasts and blocks submit', async () => {
        const msg =
            'Pickup address line 1 must be at least 10 characters and include a house / flat / road number. Please edit the address.';
        renderIt();
        fireEvent.click(screen.getByText(`pick-Origin-${badSenderAddr.name}`));
        await waitFor(() => expect(lookupPostcodeMock).toHaveBeenCalledTimes(1));
        expect(dispatched()).toContainEqual(showToast({ description: msg, variant: 'error' }));
        fireEvent.click(screen.getByText(`pick-Destination-${receiverAddr.name}`));
        await waitFor(() => expect(lookupPostcodeMock).toHaveBeenCalledTimes(2));
        fillDims();
        dispatchMock.mockClear();
        fireEvent.click(screen.getByRole('button', { name: /Show Price/ }));
        await waitFor(() =>
            expect(dispatched()).toContainEqual(showToast({ description: msg, variant: 'error' }))
        );
        expect(handleCalculateRate).not.toHaveBeenCalled();
    });

    it('re-selecting a valid pickup address clears the invalid-address gate', async () => {
        renderIt();
        fireEvent.click(screen.getByText(`pick-Origin-${badSenderAddr.name}`));
        await waitFor(() => expect(lookupPostcodeMock).toHaveBeenCalledTimes(1));
        fireEvent.click(screen.getByText(`pick-Origin-${senderAddr.name}`));
        await waitFor(() => expect(lookupPostcodeMock).toHaveBeenCalledTimes(2));
        fireEvent.click(screen.getByText(`pick-Destination-${receiverAddr.name}`));
        await waitFor(() => expect(lookupPostcodeMock).toHaveBeenCalledTimes(3));
        fillDims();
        fireEvent.click(screen.getByRole('button', { name: /Show Price/ }));
        await waitFor(() => expect(handleCalculateRate).toHaveBeenCalledTimes(1));
    });

    it('clearing the origin resets origin fields in the store and re-requires the address', async () => {
        renderIt();
        await pickBoth();
        dispatchMock.mockClear();
        hideAndReset.mockClear();
        fireEvent.click(screen.getByText('clear-Origin'));
        expect(dispatched()).toContainEqual(
            updateShipmentDetails({ originPostCode: '', originCity: { city: '', state: '' } })
        );
        expect(dispatched()).toContainEqual(
            updateOriginAddress({
                senderName: '',
                senderPhone: '',
                senderEmail: '',
                senderAddressLine: '',
                senderZipCode: '',
                senderAddressId: null,
            })
        );
        expect(hideAndReset).toHaveBeenCalledTimes(1);
        fillDims();
        fireEvent.click(screen.getByRole('button', { name: /Show Price/ }));
        expect(await screen.findByText('Please select origin address')).toBeInTheDocument();
        expect(handleCalculateRate).not.toHaveBeenCalled();
    });

    it('clearing an origin with an invalid PIN lifts the PIN gate', async () => {
        lookupPostcodeMock.mockImplementationOnce(async () => false);
        renderIt();
        await pickBoth();
        fireEvent.click(screen.getByText('clear-Origin'));
        fireEvent.click(screen.getByText(`pick-Origin-${senderAddr.name}`));
        await waitFor(() => expect(lookupPostcodeMock).toHaveBeenCalledTimes(3));
        fillDims();
        fireEvent.click(screen.getByRole('button', { name: /Show Price/ }));
        await waitFor(() => expect(handleCalculateRate).toHaveBeenCalledTimes(1));
    });

    it('clearing the destination resets destination fields in the store', async () => {
        renderIt();
        await pickBoth();
        dispatchMock.mockClear();
        fireEvent.click(screen.getByText('clear-Destination'));
        expect(dispatched()).toContainEqual(
            updateShipmentDetails({
                destinationPostCode: '',
                destinationCity: { city: '', state: '' },
            })
        );
        expect(dispatched()).toContainEqual(
            updateDestinationAddress({
                receiverName: '',
                receiverPhone: '',
                receiverEmail: '',
                receiverAddressLine: '',
                receiverZipCode: '',
                receiverPhoneCode: '+91',
                receiverAddressId: null,
            })
        );
        expect(screen.getByTestId('value-Destination')).toHaveTextContent('');
    });

    it('Reset clears the form, the store and the invalid gates', async () => {
        lookupPostcodeMock.mockImplementationOnce(async () => false);
        renderIt();
        await pickBoth();
        dispatchMock.mockClear();
        hideAndReset.mockClear();
        fireEvent.click(screen.getByRole('button', { name: 'Reset' }));
        expect(dispatched()).toEqual([
            updateShipmentDetails({
                originPostCode: '',
                originCity: { city: '', state: '' },
                destinationPostCode: '',
                destinationCity: { city: '', state: '' },
            }),
            updateOriginAddress({
                senderName: '',
                senderPhone: '',
                senderEmail: '',
                senderAddressLine: '',
                senderZipCode: '',
                senderAddressId: null,
            }),
            updateDestinationAddress({
                receiverName: '',
                receiverPhone: '',
                receiverEmail: '',
                receiverAddressLine: '',
                receiverZipCode: '',
                receiverPhoneCode: '+91',
                receiverAddressId: null,
            }),
        ]);
        expect(hideAndReset).toHaveBeenCalledTimes(1);
        await waitFor(() => expect(screen.getByTestId('value-Origin')).toHaveTextContent(''));

        // after reset, a fresh valid selection submits (PIN gate lifted)
        lookupPostcodeMock.mockClear();
        await pickBoth();
        fillDims();
        fireEvent.click(screen.getByRole('button', { name: /Show Price/ }));
        await waitFor(() => expect(handleCalculateRate).toHaveBeenCalledTimes(1));
    });

    it('"Add new address" opens the modal for sender / receiver without edit data', () => {
        renderIt();
        expect(screen.queryByTestId('address-modal')).not.toBeInTheDocument();
        fireEvent.click(screen.getByText('add-Destination'));
        expect(screen.getByTestId('modal-receiver')).toHaveTextContent('true');
        expect(screen.getByTestId('modal-edit')).toHaveTextContent('none');
        fireEvent.click(screen.getByText('modal-close'));
        expect(screen.queryByTestId('address-modal')).not.toBeInTheDocument();
        fireEvent.click(screen.getByText('add-Origin'));
        expect(screen.getByTestId('modal-receiver')).toHaveTextContent('false');
    });

    it('Edit opens the modal prefilled with the parsed address', () => {
        renderIt();
        fireEvent.click(screen.getByText(`edit-Origin-${senderAddr.name}`));
        expect(screen.getByTestId('modal-receiver')).toHaveTextContent('false');
        expect(screen.getByTestId('modal-edit')).toHaveTextContent('Acme Warehouse');
    });

    it('saving from the modal refreshes the saved-address lists', () => {
        renderIt();
        fireEvent.click(screen.getByText('add-Origin'));
        savedSpy.mockClear();
        fireEvent.click(screen.getByText('modal-saved'));
        expect(savedSpy).toHaveBeenCalledWith(false, 1);
        expect(savedSpy).toHaveBeenCalledWith(true, 1);
    });

    it('deleting an address calls the API, toasts success and refreshes lists', async () => {
        deleteAddressMock.mockResolvedValue(true);
        renderIt();
        savedSpy.mockClear();
        fireEvent.click(screen.getByText(`delete-Destination-${receiverAddr.name}`));
        await waitFor(() =>
            expect(deleteAddressMock).toHaveBeenCalledWith({
                userType: 'corporate',
                userId: 7,
                addressId: 21,
            })
        );
        await waitFor(() =>
            expect(dispatched()).toContainEqual(
                showToast({ description: 'Address deleted', variant: 'success' })
            )
        );
        expect(savedSpy).toHaveBeenCalledWith(true, 1);
    });

    it('a failed delete toasts an error and does not refresh', async () => {
        deleteAddressMock.mockResolvedValue(false);
        renderIt();
        savedSpy.mockClear();
        fireEvent.click(screen.getByText(`delete-Origin-${senderAddr.name}`));
        await waitFor(() =>
            expect(dispatched()).toContainEqual(
                showToast({ description: 'Failed to delete address', variant: 'error' })
            )
        );
        expect(savedSpy).not.toHaveBeenCalledWith(expect.anything(), 1);
    });

    it('deleting an address without an id makes no API call', async () => {
        renderIt();
        fireEvent.click(screen.getByText(`delete-Destination-${noIdAddr.name}`));
        await new Promise(r => setTimeout(r, 20));
        expect(deleteAddressMock).not.toHaveBeenCalled();
        expect(dispatchMock).not.toHaveBeenCalled();
    });
});
