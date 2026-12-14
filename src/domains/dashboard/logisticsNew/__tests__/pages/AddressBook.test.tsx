import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { showToast } from '@src/slices/apiSlice';

import AddressBook from '../../pages/AddressBook';

const { dispatchMock, getSavedMock, deleteMock, modalProps } = vi.hoisted(() => ({
    dispatchMock: vi.fn(),
    getSavedMock: vi.fn(),
    deleteMock: vi.fn(),
    modalProps: { current: null as any },
}));

vi.mock('@src/hooks/store', () => ({
    useAppSelector: (sel: any) =>
        sel({ reducer: { auth: { id: 7, role: 'corporate' }, logisticsV3: { shipmentType: 'domestic' } } }),
    useAppDispatch: () => dispatchMock,
}));

vi.mock('../../api/address', () => ({
    getSavedAddressApi: (...a: any[]) => getSavedMock(...a),
    deleteAddressApi: (...a: any[]) => deleteMock(...a),
}));

vi.mock('../../components/home/AddAddressModal', () => ({
    default: (p: any) => {
        modalProps.current = p;
        return p.open ? (
            <div data-testid="address-modal">
                <span data-testid="modal-receiver">{String(p.isReceiver)}</span>
                <button type="button" onClick={p.onSaved}>
                    modal-saved
                </button>
                <button type="button" onClick={p.onClose}>
                    modal-close
                </button>
            </div>
        ) : null;
    },
}));

const senders = [
    {
        id: 1,
        name: 'Acme Warehouse',
        city: 'Bengaluru',
        state: 'Karnataka',
        country: 'India',
        countryCode: 'IN',
        addressLine1: '12 MG Road',
        addressLine2: 'Near Metro',
        phoneNumber: '9876543210',
        zipCode: '560001',
        isReceiver: 0,
        default: 1,
        email: 'a@acme.com',
        phoneCode: '+91',
    },
    {
        id: 2,
        name: 'Second Store',
        city: 'Mumbai',
        state: null,
        country: null,
        countryCode: null,
        addressLine1: '7 Marine Drive',
        phoneNumber: '9000000000',
        isReceiver: 0,
        default: 0,
    },
];
const receivers = [
    {
        id: 3,
        name: 'Bob Receiver',
        city: 'Delhi',
        state: 'Delhi',
        country: 'India',
        countryCode: 'IN',
        addressLine1: '44 Janpath',
        phoneNumber: '9123456780',
        zipCode: '110001',
        isReceiver: 1,
        default: 0,
    },
];

const dispatched = () => dispatchMock.mock.calls.map(c => c[0]);

const renderLoaded = async () => {
    render(<AddressBook />);
    await screen.findByText('Acme Warehouse');
};

describe('pages/AddressBook', () => {
    beforeEach(() => {
        getSavedMock.mockImplementation(async ({ isReceiver }: any) => ({
            addresses: isReceiver ? receivers : senders,
        }));
        deleteMock.mockResolvedValue(true);
    });
    afterEach(() => vi.clearAllMocks());

    it('fetches sender and receiver addresses and shows counts per tab', async () => {
        await renderLoaded();
        expect(getSavedMock).toHaveBeenCalledWith({ userId: 7, userType: 'corporate', isReceiver: false });
        expect(getSavedMock).toHaveBeenCalledWith({ userId: 7, userType: 'corporate', isReceiver: true });
        expect(screen.getByText('Sender (2)')).toBeInTheDocument();
        expect(screen.getByText('Receiver (1)')).toBeInTheDocument();
    });

    it('renders address cards with default tag, optional line 2, joined locality and zip', async () => {
        await renderLoaded();
        expect(screen.getAllByText('DEFAULT')).toHaveLength(1);
        expect(screen.getByText('Near Metro')).toBeInTheDocument();
        expect(screen.getByText('Bengaluru, Karnataka, India')).toBeInTheDocument();
        // null state/country are skipped, not rendered as "null"
        expect(screen.getByText('Mumbai')).toBeInTheDocument();
        expect(screen.getByText('560001')).toBeInTheDocument();
    });

    it('shows an empty state when there are no saved addresses or the API fails', async () => {
        getSavedMock.mockResolvedValue(false);
        render(<AddressBook />);
        await waitFor(() => expect(getSavedMock).toHaveBeenCalledTimes(2));
        expect(await screen.findByText('No addresses saved yet')).toBeInTheDocument();
        expect(screen.getByText('Sender (0)')).toBeInTheDocument();
    });

    it('search filters by name, city and country (case-insensitive)', async () => {
        await renderLoaded();
        const search = screen.getByPlaceholderText('Search addresses');
        fireEvent.change(search, { target: { value: 'mumbai' } });
        expect(screen.queryByText('Acme Warehouse')).not.toBeInTheDocument();
        expect(screen.getByText('Second Store')).toBeInTheDocument();

        fireEvent.change(search, { target: { value: 'ACME' } });
        expect(screen.getByText('Acme Warehouse')).toBeInTheDocument();
        expect(screen.queryByText('Second Store')).not.toBeInTheDocument();

        fireEvent.change(search, { target: { value: 'india' } });
        expect(screen.getByText('Acme Warehouse')).toBeInTheDocument();
        expect(screen.queryByText('Second Store')).not.toBeInTheDocument();
    });

    it('whitespace-only search shows everything; no match shows a search empty state', async () => {
        await renderLoaded();
        const search = screen.getByPlaceholderText('Search addresses');
        fireEvent.change(search, { target: { value: '   ' } });
        expect(screen.getByText('Acme Warehouse')).toBeInTheDocument();
        expect(screen.getByText('Second Store')).toBeInTheDocument();
        fireEvent.change(search, { target: { value: 'zzz' } });
        expect(screen.getByText('No addresses match your search')).toBeInTheDocument();
    });

    it('Add New Address opens a sender modal on the sender tab and a receiver modal on the receiver tab', async () => {
        await renderLoaded();
        fireEvent.click(screen.getByRole('button', { name: 'Add New Address' }));
        expect(screen.getByTestId('modal-receiver')).toHaveTextContent('false');
        expect(modalProps.current.editAddressData).toBeUndefined();
        fireEvent.click(screen.getByText('modal-close'));
        expect(screen.queryByTestId('address-modal')).not.toBeInTheDocument();

        fireEvent.click(screen.getByText('Receiver (1)'));
        await screen.findByText('Bob Receiver');
        fireEvent.click(screen.getByRole('button', { name: 'Add New Address' }));
        expect(screen.getByTestId('modal-receiver')).toHaveTextContent('true');
    });

    it('Edit maps the address into form data with India / IN / +91 defaults', async () => {
        await renderLoaded();
        fireEvent.click(screen.getAllByRole('button', { name: 'edit' })[1]);
        expect(screen.getByTestId('modal-receiver')).toHaveTextContent('false');
        expect(modalProps.current.editAddressData).toEqual({
            id: 2,
            name: 'Second Store',
            phoneNumber: '9000000000',
            email: '',
            zipCode: '',
            address1: '7 Marine Drive',
            address2: '',
            state: '',
            city: 'Mumbai',
            country: 'India',
            countryCode: 'IN',
            phoneCode: '+91',
        });
    });

    it('saving from the modal refetches both address lists', async () => {
        await renderLoaded();
        fireEvent.click(screen.getByRole('button', { name: 'Add New Address' }));
        getSavedMock.mockClear();
        fireEvent.click(screen.getByText('modal-saved'));
        await waitFor(() => expect(getSavedMock).toHaveBeenCalledTimes(2));
    });

    it('delete asks for confirmation, deletes, toasts and refetches', async () => {
        await renderLoaded();
        fireEvent.click(screen.getAllByRole('button', { name: 'delete' })[0]);
        const pop = await screen.findByText('Delete this address?');
        const popover = pop.closest('.ant-popover') as HTMLElement;
        getSavedMock.mockClear();
        fireEvent.click(within(popover).getByRole('button', { name: 'Delete' }));
        await waitFor(() =>
            expect(deleteMock).toHaveBeenCalledWith({ userId: 7, userType: 'corporate', addressId: 1 })
        );
        await waitFor(() =>
            expect(dispatched()).toContainEqual(
                showToast({ description: 'Address deleted successfully', variant: 'success' })
            )
        );
        await waitFor(() => expect(getSavedMock).toHaveBeenCalledTimes(2));
    });

    it('a failed delete toasts an error and does not refetch', async () => {
        deleteMock.mockResolvedValue(false);
        await renderLoaded();
        fireEvent.click(screen.getAllByRole('button', { name: 'delete' })[0]);
        const popover = (await screen.findByText('Delete this address?')).closest(
            '.ant-popover'
        ) as HTMLElement;
        getSavedMock.mockClear();
        fireEvent.click(within(popover).getByRole('button', { name: 'Delete' }));
        await waitFor(() =>
            expect(dispatched()).toContainEqual(
                showToast({ description: 'Failed to delete address', variant: 'error' })
            )
        );
        expect(getSavedMock).not.toHaveBeenCalled();
    });

    it('cancelling the delete confirmation does not delete', async () => {
        await renderLoaded();
        fireEvent.click(screen.getAllByRole('button', { name: 'delete' })[0]);
        const popover = (await screen.findByText('Delete this address?')).closest(
            '.ant-popover'
        ) as HTMLElement;
        fireEvent.click(within(popover).getByRole('button', { name: 'Cancel' }));
        expect(deleteMock).not.toHaveBeenCalled();
    });
});
