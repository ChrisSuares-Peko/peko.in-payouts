import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { showToast } from '@src/slices/apiSlice';

import AddressFormContent from '../../../components/home/AddressFormContent';

const { state, dispatchMock, saveMock, updateMock, pinLookupMock, countriesState } = vi.hoisted(
    () => ({
        state: { current: { reducer: { auth: { id: 7, role: 'corporate' } } } as any },
        dispatchMock: vi.fn(),
        saveMock: vi.fn(),
        updateMock: vi.fn(),
        pinLookupMock: vi.fn(),
        countriesState: { calledWith: [] as boolean[] },
    })
);

vi.mock('@src/hooks/store', () => ({
    useAppSelector: (sel: any) => sel(state.current),
    useAppDispatch: () => dispatchMock,
}));

vi.mock('@src/hooks/useScreenSize', () => ({ default: () => ({ xs: false, sm: true }) }));

vi.mock('../../../api/address', () => ({
    saveAddressApi: (...a: any[]) => saveMock(...a),
    updateAddressApi: (...a: any[]) => updateMock(...a),
}));

vi.mock('../../../hooks/home/useAddressCountries', () => ({
    useAddressCountries: (isIntl: boolean) => {
        countriesState.calledWith.push(isIntl);
        return {
            countryOptions: [
                { label: 'India', value: 'IN' },
                { label: 'United States', value: 'US' },
            ],
            isLoadingCountries: false,
        };
    },
}));

vi.mock('../../../hooks/home/usePinLookup', () => ({
    usePinLookup: () => ({
        isLookingUp: false,
        handlePinLookup: (...args: any[]) => {
            pinLookupMock(args[0], args[2]);
            const setFieldValue = args[1];
            setFieldValue('city', 'Bengaluru');
            setFieldValue('state', 'Karnataka');
        },
    }),
}));

const type = (placeholder: string, value: string, index = 0) =>
    fireEvent.change(screen.getAllByPlaceholderText(placeholder)[index], { target: { value } });

const fillValid = (phone = '9876543210') => {
    type('Enter Full Name', 'John Doe');
    type('Enter Mobile Number', phone);
    type('Enter Email ID', 'john@example.com');
    type('Enter PIN Code', '560001');
    type('Enter Address', '12 MG Road, Ashok Nagar', 0);
};

const dispatched = () => dispatchMock.mock.calls.map(c => c[0]);

describe('AddressFormContent', () => {
    const onClose = vi.fn();
    const onSaved = vi.fn();

    beforeEach(() => {
        saveMock.mockResolvedValue({ id: 1 });
        updateMock.mockResolvedValue({});
        countriesState.calledWith = [];
    });
    afterEach(() => vi.clearAllMocks());

    const renderIt = (props: Partial<React.ComponentProps<typeof AddressFormContent>> = {}) =>
        render(
            <AddressFormContent
                isReceiver={false}
                isInternationalReceiver={false}
                onClose={onClose}
                onSaved={onSaved}
                {...props}
            />
        );

    it('renders add mode with India fixed as country for domestic', () => {
        renderIt();
        expect(screen.getByText('Add New Address')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Add Address' })).toBeInTheDocument();
        expect(screen.getByDisplayValue('India')).toBeDisabled();
        expect(countriesState.calledWith).toContain(false);
    });

    it('shows validation errors and does not save an empty form', async () => {
        renderIt();
        fireEvent.click(screen.getByRole('button', { name: 'Add Address' }));
        expect(await screen.findByText('Please enter the full name')).toBeInTheDocument();
        expect(screen.getByText('Please enter the mobile number')).toBeInTheDocument();
        expect(screen.getByText('Please enter email address')).toBeInTheDocument();
        expect(screen.getByText('Please enter the PIN code')).toBeInTheDocument();
        expect(screen.getByText('Please enter the address line 1')).toBeInTheDocument();
        expect(screen.getByText('Please select the state')).toBeInTheDocument();
        expect(saveMock).not.toHaveBeenCalled();
    });

    it('rejects a pickup address line without a house number', async () => {
        renderIt();
        fillValid();
        type('Enter Address', 'Main Road Ashok Nagar', 0);
        fireEvent.click(screen.getByRole('button', { name: 'Add Address' }));
        expect(
            await screen.findByText('Address line 1 must include a house / flat / road number')
        ).toBeInTheDocument();
        expect(saveMock).not.toHaveBeenCalled();
    });

    it('domestic PIN entry triggers lookup without a country and fills city/state', async () => {
        renderIt();
        type('Enter PIN Code', '560001');
        expect(pinLookupMock).toHaveBeenCalledWith('560001', undefined);
        await waitFor(() => expect(screen.getByDisplayValue('Bengaluru')).toBeInTheDocument());
        expect(screen.getByDisplayValue('Karnataka')).toBeInTheDocument();
    });

    it('domestic PIN input strips non-digits', () => {
        renderIt();
        type('Enter PIN Code', '56a0b01');
        expect(screen.getByPlaceholderText('Enter PIN Code')).toHaveValue('56001');
    });

    it('saves a new sender address as India / IN with isReceiver=0 and closes', async () => {
        renderIt();
        fillValid();
        fireEvent.click(screen.getByRole('button', { name: 'Add Address' }));
        await waitFor(() => expect(saveMock).toHaveBeenCalledTimes(1));
        expect(saveMock).toHaveBeenCalledWith({
            userId: 7,
            userType: 'corporate',
            name: 'John Doe',
            email: 'john@example.com',
            phoneNumber: '9876543210',
            addressLine1: '12 MG Road, Ashok Nagar',
            addressLine2: '',
            state: 'Karnataka',
            city: 'Bengaluru',
            country: 'India',
            countryCode: 'IN',
            zipCode: '560001',
            isReceiver: 0,
            default: 0,
        });
        await waitFor(() =>
            expect(dispatched()).toContainEqual(
                showToast({ description: 'Address added successfully', variant: 'success' })
            )
        );
        expect(onSaved).toHaveBeenCalledTimes(1);
        expect(onClose).toHaveBeenCalledTimes(1);
        expect(updateMock).not.toHaveBeenCalled();
    });

    it('marks receiver addresses with isReceiver=1', async () => {
        renderIt({ isReceiver: true });
        fillValid();
        fireEvent.click(screen.getByRole('button', { name: 'Add Address' }));
        await waitFor(() => expect(saveMock).toHaveBeenCalledTimes(1));
        expect(saveMock.mock.calls[0][0].isReceiver).toBe(1);
    });

    it('keeps the modal open and toasts when saving fails', async () => {
        saveMock.mockResolvedValue(false);
        renderIt();
        fillValid();
        fireEvent.click(screen.getByRole('button', { name: 'Add Address' }));
        await waitFor(() =>
            expect(dispatched()).toContainEqual(
                showToast({ description: 'Failed to save address', variant: 'error' })
            )
        );
        expect(onClose).not.toHaveBeenCalled();
        expect(onSaved).not.toHaveBeenCalled();
    });

    const editData = {
        id: 44,
        name: 'Jane Roe',
        phoneNumber: '9123456780',
        email: 'jane@example.com',
        zipCode: '110001',
        address1: '44 Janpath Lane',
        address2: 'Near Gate 2',
        state: 'Delhi',
        city: 'New Delhi',
        country: 'India',
        countryCode: 'IN',
        phoneCode: '+91',
    };

    it('edit mode prefills values and updates via the update API', async () => {
        renderIt({ editAddressData: editData });
        expect(screen.getByText('Edit Address')).toBeInTheDocument();
        expect(screen.getByDisplayValue('Jane Roe')).toBeInTheDocument();
        expect(screen.getByDisplayValue('Near Gate 2')).toBeInTheDocument();
        type('Enter Full Name', 'Jane Updated');
        fireEvent.click(screen.getByRole('button', { name: 'Save Changes' }));
        await waitFor(() => expect(updateMock).toHaveBeenCalledTimes(1));
        expect(updateMock).toHaveBeenCalledWith({
            userId: 7,
            userType: 'corporate',
            addressId: 44,
            name: 'Jane Updated',
            email: 'jane@example.com',
            phoneNumber: '9123456780',
            addressLine1: '44 Janpath Lane',
            addressLine2: 'Near Gate 2',
            state: 'Delhi',
            city: 'New Delhi',
            country: 'India',
            countryCode: 'IN',
            zipCode: '110001',
        });
        expect(saveMock).not.toHaveBeenCalled();
        await waitFor(() =>
            expect(dispatched()).toContainEqual(
                showToast({ description: 'Address updated successfully', variant: 'success' })
            )
        );
        expect(onSaved).toHaveBeenCalled();
        expect(onClose).toHaveBeenCalled();
    });

    it('edit mode toasts and stays open when the update fails', async () => {
        updateMock.mockResolvedValue(false);
        renderIt({ editAddressData: editData });
        fireEvent.click(screen.getByRole('button', { name: 'Save Changes' }));
        await waitFor(() =>
            expect(dispatched()).toContainEqual(
                showToast({ description: 'Failed to update address', variant: 'error' })
            )
        );
        expect(onClose).not.toHaveBeenCalled();
    });

    it('editData without an id is treated as a new address', () => {
        renderIt({ editAddressData: { ...editData, id: undefined } });
        expect(screen.getByText('Add New Address')).toBeInTheDocument();
        expect(screen.getByDisplayValue('Jane Roe')).toBeInTheDocument();
    });

    it('Cancel closes without saving', () => {
        renderIt();
        fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
        expect(onClose).toHaveBeenCalled();
        expect(saveMock).not.toHaveBeenCalled();
    });

    describe('international receiver', () => {
        it('shows a country picker and skips PIN lookup until a country is chosen', () => {
            renderIt({ isReceiver: true, isInternationalReceiver: true });
            expect(countriesState.calledWith).toContain(true);
            expect(screen.queryByDisplayValue('India')).not.toBeInTheDocument();
            expect(screen.getByRole('combobox')).toBeInTheDocument();
            type('Enter PIN Code', 'SW1A1AA');
            expect(pinLookupMock).not.toHaveBeenCalled();
            // alphanumeric PIN allowed for international
            expect(screen.getByPlaceholderText('Enter PIN Code')).toHaveValue('SW1A1AA');
        });

        it('looks up the PIN with the selected country and saves with that country', async () => {
            renderIt({ isReceiver: true, isInternationalReceiver: true });
            fireEvent.mouseDown(screen.getByRole('combobox'));
            fireEvent.click(screen.getAllByText('United States').at(-1)!);
            type('Enter Full Name', 'John Doe');
            type('Enter Mobile Number', '2025550123');
            type('Enter Email ID', 'john@example.com');
            type('Enter PIN Code', '10001');
            expect(pinLookupMock).toHaveBeenCalledWith('10001', 'US');
            type('Enter Address', '350 Fifth Avenue', 0);
            fireEvent.click(screen.getByRole('button', { name: 'Add Address' }));
            await waitFor(() => expect(saveMock).toHaveBeenCalledTimes(1));
            expect(saveMock.mock.calls[0][0]).toMatchObject({
                country: 'United States',
                countryCode: 'US',
                zipCode: '10001',
                phoneNumber: '2025550123',
                isReceiver: 1,
            });
        });

        it('prefills the country when editing an international receiver', () => {
            renderIt({
                isReceiver: true,
                isInternationalReceiver: true,
                editAddressData: { ...editData, country: 'United States', countryCode: 'US' },
            });
            expect(screen.getByText('United States')).toBeInTheDocument();
        });
    });
});
