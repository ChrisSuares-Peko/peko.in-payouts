import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import TrackingMobile from '../../../components/track/TrackingMobile';

vi.mock('../../../components/track/TrackerStatus', () => ({
    default: ({ trackerData }: any) => <div data-testid="timeline">{trackerData.length}</div>,
}));

const base: any = {
    corporateTxnId: 'TXN-1',
    trackingNo: 'AWB1',
    weight: 1.5,
    amount: 250,
    items: [
        { name: 'Books', price: '500', quantity: '3' },
        { name: 'Gift', price: '', quantity: '' },
    ],
    returnDetails: null,
    trackingDetails: [{ status: 'PICKED' }],
    trackingUrl: 'https://track/AWB1',
    shipmentId: 'S1',
    vendorOrderId: null,
    isReturnAllowed: true,
    isCancelAllowed: true,
    senderAddress: {
        name: 'ACME WAREHOUSE',
        addressLine: '12 MG Road',
        city: 'Bengaluru',
        countryName: 'India',
        postCode: '560001',
        mobile: '9876543210',
    },
    receiverAddress: {
        name: 'bob receiver',
        addressLine: '44 Janpath',
        city: 'Delhi',
        countryName: 'India',
        postCode: '',
        mobile: '9123456780',
    },
    shipmentDetails: {
        deliveryPartnerData: {
            logo: 'logo.png',
            courierName: 'Delhivery',
            serviceType: 'Surface',
            avgDeliveryTime: '3 days',
        },
    },
};

const makeProps = (overrides: Record<string, any> = {}, propOverrides: Record<string, any> = {}) => ({
    shipmentDetails: { ...base, ...overrides },
    handleDownloadInvoice: vi.fn(),
    isDownloading: false,
    handleDownloadLabel: vi.fn(),
    isDownloadingLabel: false,
    handleReturnShipment: vi.fn(),
    isCancelLoading: false,
    isReturnConfirmationModalOpen: false,
    setIsReturnConfirmationModalOpen: vi.fn(),
    isConfirmationModalOpen: false,
    cancelOrder: vi.fn().mockResolvedValue(undefined),
    setIsConfirmationModalOpen: vi.fn(),
    ...propOverrides,
});

describe('TrackingMobile', () => {
    afterEach(() => {
        vi.restoreAllMocks();
    });

    it('derives order details: id, weight, item count, amount', () => {
        render(<TrackingMobile {...makeProps()} />);
        expect(screen.getByText('TXN-1')).toBeInTheDocument();
        expect(screen.getByText('1.5 Kg')).toBeInTheDocument();
        expect(screen.getByText('2')).toBeInTheDocument();
        expect(screen.getByText('₹250.00')).toBeInTheDocument();
    });

    it('renders amounts of 1,000 and above as a single value', () => {
        render(<TrackingMobile {...makeProps({ amount: 1234.5 })} />);
        expect(screen.getByText('₹1,234.50')).toBeInTheDocument();
    });

    it('shows return details from the return record only when present', () => {
        const { unmount } = render(<TrackingMobile {...makeProps()} />);
        expect(screen.queryByText('Return Details')).not.toBeInTheDocument();
        unmount();
        render(
            <TrackingMobile
                {...makeProps({ returnDetails: { corporateTxnId: 'RTN-9', amount: 120 } })}
            />
        );
        expect(screen.getByText('Return Details')).toBeInTheDocument();
        expect(screen.getByText('RTN-9')).toBeInTheDocument();
        expect(screen.getByText('₹120.00')).toBeInTheDocument();
    });

    it('renders items with price/quantity only when provided', () => {
        render(<TrackingMobile {...makeProps()} />);
        expect(screen.getByText('Books')).toBeInTheDocument();
        expect(screen.getByText('Gift')).toBeInTheDocument();
        expect(screen.getAllByText('Declared Item Value')).toHaveLength(1);
        expect(screen.getAllByText('Item Quantity')).toHaveLength(1);
        expect(screen.getByText('₹500.00')).toBeInTheDocument();
    });

    it('delivery partner tag combines service type and avg time; hidden without partner', () => {
        const { unmount } = render(<TrackingMobile {...makeProps()} />);
        expect(screen.getByText('Delhivery')).toBeInTheDocument();
        expect(document.querySelector('.ant-tag')).toHaveTextContent('Surface - 3 days');
        unmount();
        render(<TrackingMobile {...makeProps({ shipmentDetails: { deliveryPartnerData: null } })} />);
        expect(screen.queryByText('Shipment Details')).not.toBeInTheDocument();
    });

    it('shows addresses with capitalized names and conditional PIN code', () => {
        render(<TrackingMobile {...makeProps()} />);
        expect(screen.getByText('Acme warehouse')).toBeInTheDocument();
        expect(screen.getByText('Bob receiver')).toBeInTheDocument();
        expect(screen.getByText('Mobile: +919876543210')).toBeInTheDocument();
        expect(screen.getByText('Bengaluru, India')).toBeInTheDocument();
        expect(screen.getByText('Delhi, India')).toBeInTheDocument();
        expect(screen.getByText('P.O. Box or ZIP / PIN Code: 560001')).toBeInTheDocument();
        expect(screen.getAllByText(/P\.O\. Box/)).toHaveLength(1);
    });

    it('renders action buttons according to shipment permissions', () => {
        const { unmount } = render(<TrackingMobile {...makeProps()} />);
        expect(screen.getByRole('button', { name: 'Return Shipment' })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Cancel order' })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Track' })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Download Label' })).toBeInTheDocument();
        unmount();
        render(
            <TrackingMobile
                {...makeProps({
                    isReturnAllowed: false,
                    isCancelAllowed: false,
                    trackingUrl: '',
                    shipmentId: null,
                    vendorOrderId: null,
                })}
            />
        );
        expect(screen.queryByRole('button', { name: 'Return Shipment' })).not.toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Cancel order' })).not.toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Track' })).not.toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Download Label' })).not.toBeInTheDocument();
    });

    it('action buttons call the right handlers', () => {
        const openSpy = vi.spyOn(window, 'open').mockImplementation(() => null);
        const props = makeProps();
        render(<TrackingMobile {...props} />);
        fireEvent.click(screen.getByRole('button', { name: 'Return Shipment' }));
        expect(props.setIsReturnConfirmationModalOpen).toHaveBeenCalledWith(true);
        fireEvent.click(screen.getByRole('button', { name: 'Cancel order' }));
        expect(props.setIsConfirmationModalOpen).toHaveBeenCalledWith(true);
        fireEvent.click(screen.getByRole('button', { name: 'Track' }));
        expect(openSpy).toHaveBeenCalledWith('https://track/AWB1', '_blank');
        fireEvent.click(screen.getByRole('button', { name: 'Download Label' }));
        expect(props.handleDownloadLabel).toHaveBeenCalledWith('TXN-1');
    });

    it('confirming cancellation cancels the order then closes the modal', async () => {
        const props = makeProps({}, { isConfirmationModalOpen: true });
        render(<TrackingMobile {...props} />);
        const dialog = await screen.findByRole('dialog');
        fireEvent.click(within(dialog).getByRole('button', { name: 'Yes' }));
        await waitFor(() => expect(props.cancelOrder).toHaveBeenCalledWith('TXN-1'));
        await waitFor(() => expect(props.setIsConfirmationModalOpen).toHaveBeenCalledWith(false));
    });

    it('confirming a return triggers the return flow and closes the modal', async () => {
        const props = makeProps({}, { isReturnConfirmationModalOpen: true });
        render(<TrackingMobile {...props} />);
        const dialog = await screen.findByRole('dialog');
        fireEvent.click(within(dialog).getByRole('button', { name: 'Yes' }));
        expect(props.handleReturnShipment).toHaveBeenCalledTimes(1);
        await waitFor(() => expect(props.setIsReturnConfirmationModalOpen).toHaveBeenCalledWith(false));
        expect(props.cancelOrder).not.toHaveBeenCalled();
    });

    it('tracking timeline is collapsed until expanded, and toggles back', () => {
        render(<TrackingMobile {...makeProps()} />);
        expect(screen.getByText('AWB1')).toBeInTheDocument();
        expect(screen.queryByTestId('timeline')).not.toBeInTheDocument();
        fireEvent.click(screen.getByRole('img', { name: 'down' }));
        expect(screen.getByTestId('timeline')).toHaveTextContent('1');
        fireEvent.click(screen.getByRole('img', { name: 'up' }));
        expect(screen.queryByTestId('timeline')).not.toBeInTheDocument();
    });

    it('expanded timeline shows "No updates" when there are none', () => {
        render(<TrackingMobile {...makeProps({ trackingDetails: null, trackingNo: '' })} />);
        expect(screen.getByText('N/A')).toBeInTheDocument();
        fireEvent.click(screen.getByRole('img', { name: 'down' }));
        expect(screen.getByText('No updates')).toBeInTheDocument();
    });

    it('shows a full-screen loader while the invoice downloads', () => {
        const { unmount } = render(<TrackingMobile {...makeProps()} />);
        expect(screen.queryByRole('img', { name: 'loading' })).not.toBeInTheDocument();
        unmount();
        render(<TrackingMobile {...makeProps({}, { isDownloading: true })} />);
        expect(screen.getByRole('img', { name: 'loading' })).toBeInTheDocument();
    });
});
