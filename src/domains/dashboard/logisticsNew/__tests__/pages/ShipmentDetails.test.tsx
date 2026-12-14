import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import ShipmentDetails from '../../pages/ShipmentDetails';

const { state, screenSize, checkPanMock, submitMock, paymentState } = vi.hoisted(() => ({
    state: { current: {} as any },
    screenSize: { xs: false },
    checkPanMock: vi.fn(),
    submitMock: vi.fn(),
    paymentState: { isLoading: false },
}));

vi.mock('@src/hooks/store', () => ({
    useAppSelector: (sel: any) => sel(state.current),
    useAppDispatch: () => vi.fn(),
}));

vi.mock('@src/hooks/useScreenSize', () => ({ default: () => ({ xs: screenSize.xs, sm: !screenSize.xs }) }));

vi.mock('../../api', () => ({
    checkBusinessPanApi: (...a: any[]) => checkPanMock(...a),
}));

vi.mock('../../hooks/usePayment', () => ({
    default: () => ({ isLoading: paymentState.isLoading, handleLogisticsSubmission: submitMock }),
}));

vi.mock('../../components/details/DeliveryCard', () => ({
    default: ({ company }: any) => <div data-testid="delivery-card">{company.courierName}</div>,
}));
vi.mock('../../components/details/DeliveryCardSm', () => ({
    default: ({ company }: any) => <div data-testid="delivery-card-sm">{company.courierName}</div>,
}));
vi.mock('../../components/details/ShipmentFormContentSm', () => ({
    default: () => <div data-testid="form-sm" />,
}));
vi.mock('../../components/details/UploadBusinessPanModal', () => ({
    default: ({ open, onCancel, onContinue }: any) =>
        open ? (
            <div data-testid="pan-modal">
                <button type="button" onClick={() => onContinue('https://cdn/pan.pdf')}>
                    pan-continue
                </button>
                <button type="button" onClick={() => onContinue(null)}>
                    pan-skip
                </button>
                <button type="button" onClick={onCancel}>
                    pan-cancel
                </button>
            </div>
        ) : null,
}));

const company = { courierName: 'Delhivery', price: 120, deliveryCompanyId: 3 };

const buildState = (logistics: Record<string, any> = {}) => ({
    reducer: {
        auth: { id: 7, role: 'corporate' },
        logisticsV3: {
            selectedDeliveryCompany: company,
            shipmentType: 'domestic',
            originAddress: {
                senderAddressId: 11,
                senderName: 'Acme Warehouse',
                senderPhone: '9876543210',
                senderEmail: 'sender@acme.com',
                senderAddressLine: '12 MG Road',
                senderZipCode: '560001',
            },
            destinationAddress: {
                receiverAddressId: 21,
                receiverName: 'Bob',
                receiverPhone: '9123456780',
                receiverEmail: 'bob@example.com',
                receiverAddressLine: '44 Janpath',
                receiverZipCode: '110001',
                receiverPhoneCode: '',
            },
            shipmentDetails: {
                weight: 1.5,
                length: 10,
                width: 12,
                height: 8,
                originCity: { city: 'Bengaluru', state: 'Karnataka' },
                destinationCity: { city: 'Delhi', state: 'Delhi' },
            },
            ...logistics,
        },
    },
});

const fillItem = () => {
    fireEvent.change(screen.getByPlaceholderText('Enter Item Content'), {
        target: { value: 'Books' },
    });
    fireEvent.change(screen.getByPlaceholderText('Enter Package Value'), {
        target: { value: '500' },
    });
    fireEvent.change(screen.getByPlaceholderText('Enter Item Quantity'), {
        target: { value: '2' },
    });
};

const expectedValues = {
    senderAddressId: 11,
    senderName: 'Acme Warehouse',
    senderPhone: '9876543210',
    senderEmail: 'sender@acme.com',
    senderAddressLine: '12 MG Road',
    senderAddressLine2: '',
    senderZipCode: '560001',
    receiverAddressId: 21,
    receiverName: 'Bob',
    receiverPhone: '9123456780',
    receiverEmail: 'bob@example.com',
    receiverAddressLine: '44 Janpath',
    receiverAddressLine2: '',
    receiverZipCode: '110001',
    receiverPhoneCode: '+91',
    items: [{ name: 'Books', price: '500', quantity: '2', hsn: '' }],
    senderSaveAddress: false,
    recieverSaveAddress: false,
    consentAgreed: true,
};

describe('pages/ShipmentDetails', () => {
    beforeEach(() => {
        state.current = buildState();
        screenSize.xs = false;
        paymentState.isLoading = false;
        checkPanMock.mockResolvedValue(true);
        sessionStorage.clear();
    });
    afterEach(() => vi.clearAllMocks());

    it('renders the desktop delivery card and form for the selected courier', () => {
        render(<ShipmentDetails />);
        expect(screen.getByText('Create Shipment')).toBeInTheDocument();
        expect(screen.getByTestId('delivery-card')).toHaveTextContent('Delhivery');
        expect(screen.queryByTestId('form-sm')).not.toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Pay Now' })).toBeInTheDocument();
    });

    it('uses the mobile card and form on xs screens', () => {
        screenSize.xs = true;
        render(<ShipmentDetails />);
        expect(screen.getByTestId('delivery-card-sm')).toBeInTheDocument();
        expect(screen.getByTestId('form-sm')).toBeInTheDocument();
        expect(screen.queryByTestId('delivery-card')).not.toBeInTheDocument();
    });

    it('renders no delivery card when no courier is selected', () => {
        state.current = buildState({ selectedDeliveryCompany: null });
        render(<ShipmentDetails />);
        expect(screen.queryByTestId('delivery-card')).not.toBeInTheDocument();
        expect(screen.queryByTestId('delivery-card-sm')).not.toBeInTheDocument();
    });

    it('blocks payment until consent and item details are provided', async () => {
        render(<ShipmentDetails />);
        fireEvent.click(screen.getByRole('button', { name: 'Pay Now' }));
        expect(
            await screen.findByText('You must agree to the terms before proceeding')
        ).toBeInTheDocument();
        expect(screen.getByText('Please enter the package value')).toBeInTheDocument();
        expect(checkPanMock).not.toHaveBeenCalled();
        expect(submitMock).not.toHaveBeenCalled();
    });

    it('requires an HSN code for international shipments', async () => {
        state.current = buildState({ shipmentType: 'international' });
        render(<ShipmentDetails />);
        fillItem();
        fireEvent.click(screen.getByRole('checkbox'));
        fireEvent.click(screen.getByRole('button', { name: 'Pay Now' }));
        expect(await screen.findByText('Please enter the HSN code')).toBeInTheDocument();
        expect(checkPanMock).not.toHaveBeenCalled();
    });

    it('blocks payment when the stored receiver email is invalid', async () => {
        state.current = buildState({
            destinationAddress: { ...buildState().reducer.logisticsV3.destinationAddress, receiverEmail: 'bad' },
        });
        render(<ShipmentDetails />);
        fillItem();
        fireEvent.click(screen.getByRole('checkbox'));
        fireEvent.click(screen.getByRole('button', { name: 'Pay Now' }));
        await new Promise(r => setTimeout(r, 100));
        expect(checkPanMock).not.toHaveBeenCalled();
        expect(submitMock).not.toHaveBeenCalled();
    });

    it('with PAN already uploaded: stores service details and submits directly', async () => {
        render(<ShipmentDetails />);
        fillItem();
        fireEvent.click(screen.getByRole('checkbox'));
        fireEvent.click(screen.getByRole('button', { name: 'Pay Now' }));
        await waitFor(() => expect(submitMock).toHaveBeenCalledTimes(1));
        expect(checkPanMock).toHaveBeenCalledWith({ userType: 'corporate', userId: 7 });
        expect(submitMock).toHaveBeenCalledWith(expectedValues);
        expect(JSON.parse(sessionStorage.getItem('service_details')!)).toEqual({
            serviceDetails: {
                vendor_name: 'Delhivery',
                origin_city: 'Bengaluru',
                destination_city: 'Delhi',
                width: 12,
                weight: 1.5,
                length: 10,
                height: 8,
                price: 120,
            },
        });
        expect(screen.queryByTestId('pan-modal')).not.toBeInTheDocument();
    });

    it('without a PAN: opens the upload modal and submits with the uploaded PAN url', async () => {
        checkPanMock.mockResolvedValue(false);
        render(<ShipmentDetails />);
        fillItem();
        fireEvent.click(screen.getByRole('checkbox'));
        fireEvent.click(screen.getByRole('button', { name: 'Pay Now' }));
        expect(await screen.findByTestId('pan-modal')).toBeInTheDocument();
        expect(submitMock).not.toHaveBeenCalled();
        fireEvent.click(screen.getByText('pan-continue'));
        expect(submitMock).toHaveBeenCalledWith({
            ...expectedValues,
            businessPanUrl: 'https://cdn/pan.pdf',
        });
        expect(screen.queryByTestId('pan-modal')).not.toBeInTheDocument();
    });

    it('cancelling the PAN modal closes it without submitting', async () => {
        checkPanMock.mockResolvedValue(false);
        render(<ShipmentDetails />);
        fillItem();
        fireEvent.click(screen.getByRole('checkbox'));
        fireEvent.click(screen.getByRole('button', { name: 'Pay Now' }));
        fireEvent.click(await screen.findByText('pan-cancel'));
        expect(screen.queryByTestId('pan-modal')).not.toBeInTheDocument();
        expect(submitMock).not.toHaveBeenCalled();
    });

    it('pending values are consumed once (no duplicate submission)', async () => {
        checkPanMock.mockResolvedValue(false);
        render(<ShipmentDetails />);
        fillItem();
        fireEvent.click(screen.getByRole('checkbox'));
        fireEvent.click(screen.getByRole('button', { name: 'Pay Now' }));
        fireEvent.click(await screen.findByText('pan-skip'));
        expect(submitMock).toHaveBeenCalledWith({ ...expectedValues, businessPanUrl: null });
        expect(submitMock).toHaveBeenCalledTimes(1);
    });

    describe('ShipmentFormContent (rendered by the page)', () => {
        it('shows store-backed origin/destination address rows with city/state', () => {
            render(<ShipmentDetails />);
            expect(screen.getByText('Origin Address')).toBeInTheDocument();
            expect(screen.getByText('Destination Address')).toBeInTheDocument();
            expect(screen.getByText('Acme Warehouse')).toBeInTheDocument();
            expect(screen.getByText('sender@acme.com')).toBeInTheDocument();
            expect(screen.getByText('Bengaluru')).toBeInTheDocument();
            expect(screen.getByText('Karnataka')).toBeInTheDocument();
            expect(screen.getAllByText('Delhi')).toHaveLength(2);
        });

        it('falls back to an em dash for missing values and hides empty Address Line 2', () => {
            state.current = buildState({
                originAddress: { ...buildState().reducer.logisticsV3.originAddress, senderPhone: '' },
            });
            render(<ShipmentDetails />);
            expect(screen.getAllByText('—').length).toBeGreaterThanOrEqual(1);
            expect(screen.queryByText('Address Line 2')).not.toBeInTheDocument();
        });

        it('shows Address Line 2 when present', () => {
            state.current = buildState({
                originAddress: {
                    ...buildState().reducer.logisticsV3.originAddress,
                    senderAddressLine2: 'Near Metro',
                },
            });
            render(<ShipmentDetails />);
            expect(screen.getByText('Address Line 2')).toBeInTheDocument();
            expect(screen.getByText('Near Metro')).toBeInTheDocument();
        });

        it('Pay Now shows loading while payment is in progress', () => {
            paymentState.isLoading = true;
            render(<ShipmentDetails />);
            expect(screen.getByRole('button', { name: /Pay Now/ })).toHaveClass('ant-btn-loading');
        });
    });
});
