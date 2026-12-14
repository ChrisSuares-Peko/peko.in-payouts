import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import TrackShipment from '../../pages/TrackShipment';
import { updateSearchDetails, updateShipmentDetails } from '../../slice/logisticsSlice';

const {
    dispatchMock,
    navigateMock,
    screenSize,
    trackState,
    trackHookSpy,
    cancelOrderMock,
    downloadLabelMock,
    downloadInvoiceMock,
    mobileProps,
} = vi.hoisted(() => ({
    dispatchMock: vi.fn(),
    navigateMock: vi.fn(),
    screenSize: { xs: false },
    trackState: { current: {} as any },
    trackHookSpy: vi.fn(),
    cancelOrderMock: vi.fn(),
    downloadLabelMock: vi.fn(),
    downloadInvoiceMock: vi.fn(),
    mobileProps: { current: null as any },
}));

vi.mock('@src/hooks/store', () => ({
    useAppSelector: (sel: any) => sel({ reducer: { auth: { id: 7, role: 'corporate' } } }),
    useAppDispatch: () => dispatchMock,
}));

vi.mock('@src/hooks/useScreenSize', () => ({ default: () => ({ xs: screenSize.xs, sm: !screenSize.xs }) }));

vi.mock('react-router-dom', async () => ({
    ...(await vi.importActual<any>('react-router-dom')),
    useNavigate: () => navigateMock,
}));

vi.mock('../../hooks/track/useTrackShipmentApi', () => ({
    useTrackShipmentApi: (trackingNo: string) => {
        trackHookSpy(trackingNo);
        return {
            cancelOrder: cancelOrderMock,
            isCancelLoading: false,
            isLoading: trackState.current.isLoading,
            shipmentDetails: trackState.current.shipmentDetails,
            mobileNumberFormatter: (m?: string) => m ?? null,
        };
    },
}));

vi.mock('../../hooks/track/useDownloadInvoice', () => ({
    useDownloadInvoice: () => ({ isLoading: false, handleDownloadInvoice: downloadInvoiceMock }),
}));

vi.mock('../../hooks/track/useDownloadLabel', () => ({
    useDownloadLabel: () => ({ isLoading: false, handleDownloadLabel: downloadLabelMock }),
}));

vi.mock('../../components/track/TrackOrderDetails', () => ({
    default: ({ shipmentDetails }: any) => (
        <div data-testid="order-details">{shipmentDetails.corporateTxnId}</div>
    ),
}));

vi.mock('../../components/track/TrackingMobile', () => ({
    default: (props: any) => {
        mobileProps.current = props;
        return (
            <div data-testid="tracking-mobile">
                <button type="button" onClick={props.handleReturnShipment}>
                    mobile-return
                </button>
            </div>
        );
    },
}));

const shipment = {
    corporateTxnId: 'TXN-1',
    trackingNo: 'AWB1',
    shipmentId: 'S1',
    vendorOrderId: null,
    trackingUrl: 'https://track/AWB1',
    isReturnAllowed: true,
    isCancelAllowed: true,
    senderAddress: {
        city: 'Bengaluru',
        countryName: 'India',
        countryCode: 'IN',
        postCode: '560001',
    },
    receiverAddress: {
        city: 'Delhi',
        countryName: 'India',
        countryCode: 'IN',
        postCode: '110001',
    },
    shipmentDetails: {
        boxDimensions: { weight: 1.5, length: 10, width: 12, height: 8 },
    },
};

const renderIt = (search = '?trackingNo=AWB1') =>
    render(
        <MemoryRouter initialEntries={[`/logistics/track-order-details${search}`]}>
            <TrackShipment />
        </MemoryRouter>
    );

const dispatched = () => dispatchMock.mock.calls.map(c => c[0]);

describe('pages/TrackShipment', () => {
    beforeEach(() => {
        screenSize.xs = false;
        trackState.current = { isLoading: false, shipmentDetails: { ...shipment } };
        cancelOrderMock.mockResolvedValue(undefined);
    });
    afterEach(() => {
        vi.clearAllMocks();
        vi.restoreAllMocks();
    });

    it('passes the trackingNo query param to the tracking hook', () => {
        renderIt();
        expect(trackHookSpy).toHaveBeenCalledWith('AWB1');
    });

    it('defaults to an empty tracking number when the query param is missing', () => {
        renderIt('');
        expect(trackHookSpy).toHaveBeenCalledWith('');
    });

    it('shows a skeleton while loading', () => {
        trackState.current = { isLoading: true, shipmentDetails: { ...shipment } };
        renderIt();
        expect(screen.queryByText('Order Details')).not.toBeInTheDocument();
        expect(document.querySelector('.ant-skeleton')).toBeInTheDocument();
    });

    it('shows a skeleton when no shipment was returned', () => {
        trackState.current = { isLoading: false, shipmentDetails: undefined };
        renderIt();
        expect(document.querySelector('.ant-skeleton')).toBeInTheDocument();
        expect(screen.queryByTestId('order-details')).not.toBeInTheDocument();
    });

    it('renders all actions when the shipment allows them', () => {
        renderIt();
        expect(screen.getByTestId('order-details')).toHaveTextContent('TXN-1');
        expect(screen.getByRole('button', { name: 'Return Shipment' })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Cancel This Order' })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Track' })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Download Label' })).toBeInTheDocument();
    });

    it('hides actions that the shipment does not allow', () => {
        trackState.current.shipmentDetails = {
            ...shipment,
            isReturnAllowed: false,
            isCancelAllowed: false,
            trackingUrl: '',
            shipmentId: null,
            vendorOrderId: null,
        };
        renderIt();
        expect(screen.queryByRole('button', { name: 'Return Shipment' })).not.toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Cancel This Order' })).not.toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Track' })).not.toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Download Label' })).not.toBeInTheDocument();
    });

    it('shows Download Label when only a vendor order id exists', () => {
        trackState.current.shipmentDetails = { ...shipment, shipmentId: null, vendorOrderId: 'V9' };
        renderIt();
        expect(screen.getByRole('button', { name: 'Download Label' })).toBeInTheDocument();
    });

    it('Track opens the courier tracking url in a new tab', () => {
        const openSpy = vi.spyOn(window, 'open').mockImplementation(() => null);
        renderIt();
        fireEvent.click(screen.getByRole('button', { name: 'Track' }));
        expect(openSpy).toHaveBeenCalledWith('https://track/AWB1', '_blank');
    });

    it('Download Label requests the label for the order id', () => {
        renderIt();
        fireEvent.click(screen.getByRole('button', { name: 'Download Label' }));
        expect(downloadLabelMock).toHaveBeenCalledWith('TXN-1');
    });

    it('cancelling asks for confirmation and cancels the order on Yes', async () => {
        renderIt();
        fireEvent.click(screen.getByRole('button', { name: 'Cancel This Order' }));
        const dialog = await screen.findByRole('dialog');
        expect(within(dialog).getByText('Are you sure you want to cancel your order?')).toBeInTheDocument();
        fireEvent.click(within(dialog).getByRole('button', { name: 'Yes' }));
        await waitFor(() => expect(cancelOrderMock).toHaveBeenCalledWith('TXN-1'));
    });

    it('answering No to cancel does not cancel', async () => {
        renderIt();
        fireEvent.click(screen.getByRole('button', { name: 'Cancel This Order' }));
        const dialog = await screen.findByRole('dialog');
        fireEvent.click(within(dialog).getByRole('button', { name: 'No' }));
        expect(cancelOrderMock).not.toHaveBeenCalled();
    });

    it('confirming a return swaps origin/destination, marks it as return and navigates', async () => {
        renderIt();
        fireEvent.click(screen.getByRole('button', { name: 'Return Shipment' }));
        const dialog = await screen.findByRole('dialog');
        expect(within(dialog).getByText('Are you sure you want to return the shipment?')).toBeInTheDocument();
        fireEvent.click(within(dialog).getByRole('button', { name: 'Yes' }));

        const shipmentAction = dispatched().find(a => a.type === updateShipmentDetails.type);
        expect(shipmentAction.payload).toMatchObject({
            originCity: { city: 'Delhi', countryName: 'India', countryCode: 'IN' },
            destinationCity: { city: 'Bengaluru', countryName: 'India', countryCode: 'IN' },
            weight: 1.5,
            length: 10,
            width: 12,
            height: 8,
            isReturn: true,
            deliveredTxnId: 'TXN-1',
        });
        expect(dispatched()).toContainEqual(
            updateSearchDetails({
                originCity: { searchtext: 'Delhi' },
                destinationCity: { searchtext: 'Bengaluru' },
            })
        );
        await waitFor(() =>
            expect(navigateMock).toHaveBeenCalledWith('/logistics/order-history/return-shipment')
        );
    });

    it('return flow also swaps the PIN codes used by the return rate calculation', () => {
        renderIt();
        fireEvent.click(screen.getByRole('button', { name: 'Return Shipment' }));
        fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Yes' }));
        const shipmentAction = dispatched().find(a => a.type === updateShipmentDetails.type);
        // return/CalculateCost reads shipmentDetails.originPostCode / destinationPostCode
        expect(shipmentAction.payload.originPostCode).toBe('110001');
        expect(shipmentAction.payload.destinationPostCode).toBe('560001');
    });

    describe('mobile (xs)', () => {
        beforeEach(() => {
            screenSize.xs = true;
        });

        it('renders TrackingMobile with the shipment and handlers', () => {
            renderIt();
            expect(screen.getByTestId('tracking-mobile')).toBeInTheDocument();
            expect(screen.queryByText('Order Details')).not.toBeInTheDocument();
            expect(mobileProps.current.shipmentDetails.corporateTxnId).toBe('TXN-1');
            expect(mobileProps.current.handleDownloadLabel).toBe(downloadLabelMock);
            expect(mobileProps.current.handleDownloadInvoice).toBe(downloadInvoiceMock);
            expect(mobileProps.current.cancelOrder).toBe(cancelOrderMock);
            expect(mobileProps.current.isConfirmationModalOpen).toBe(false);
        });

        it('mobile return handler dispatches the return payload and navigates', async () => {
            renderIt();
            fireEvent.click(screen.getByText('mobile-return'));
            expect(dispatched().some(a => a.type === updateShipmentDetails.type)).toBe(true);
            await waitFor(() =>
                expect(navigateMock).toHaveBeenCalledWith('/logistics/order-history/return-shipment')
            );
        });
    });
});
