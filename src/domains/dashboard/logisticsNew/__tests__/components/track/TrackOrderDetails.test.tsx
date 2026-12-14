import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import TrackOrderDetails from '../../../components/track/TrackOrderDetails';

vi.mock('../../../components/track/TrackingTable', () => ({
    default: ({ data }: any) => <div data-testid="tracking-table">{data.corporateTxnId}</div>,
}));
vi.mock('../../../components/track/ItemsTable', () => ({
    default: ({ data }: any) => <div data-testid="items-table">{data.length}</div>,
}));
vi.mock('../../../components/track/ReturnTable', () => ({
    default: ({ Returndata }: any) => <div data-testid="return-table">{Returndata.corporateTxnId}</div>,
}));
vi.mock('../../../components/track/TrackerStatus', () => ({
    default: ({ trackerData }: any) => <div data-testid="timeline">{trackerData.length}</div>,
}));

const base: any = {
    corporateTxnId: 'TXN-1',
    trackingNo: 'AWB1',
    items: [{ name: 'Books', price: '500', quantity: '2' }],
    returnDetails: null,
    trackingDetails: [{ status: 'PICKED' }, { status: 'IN_TRANSIT' }],
    senderAddress: {
        name: 'ACME WAREHOUSE',
        addressLine: '12 MG Road',
        city: 'Bengaluru',
        countryName: 'India',
        postCode: '560001',
        mobile: '919876543210',
    },
    receiverAddress: {
        name: 'bob receiver',
        addressLine: '44 Janpath',
        city: 'Delhi',
        countryName: 'India',
        postCode: '110001',
        mobile: '919123456780',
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

const formatter = vi.fn((m?: string) => (m ? `+${m.slice(0, 2)} ${m.slice(2)}` : null));

const renderIt = (overrides: Record<string, any> = {}) =>
    render(<TrackOrderDetails shipmentDetails={{ ...base, ...overrides }} mobileNumberFormatter={formatter} />);

describe('TrackOrderDetails', () => {
    it('renders tracking table, items and the tracking number', () => {
        renderIt();
        expect(screen.getByTestId('tracking-table')).toHaveTextContent('TXN-1');
        expect(screen.getByTestId('items-table')).toHaveTextContent('1');
        expect(screen.getByText('AWB1')).toBeInTheDocument();
    });

    it('falls back to N/A when there is no tracking number', () => {
        renderIt({ trackingNo: '' });
        expect(screen.getByText('N/A')).toBeInTheDocument();
    });

    it('renders the timeline when tracking updates exist', () => {
        renderIt();
        expect(screen.getByTestId('timeline')).toHaveTextContent('2');
        expect(screen.queryByText('No updates')).not.toBeInTheDocument();
    });

    it.each([[null], [[]]])('shows "No updates" when trackingDetails is %j', td => {
        renderIt({ trackingDetails: td });
        expect(screen.getByText('No updates')).toBeInTheDocument();
        expect(screen.queryByTestId('timeline')).not.toBeInTheDocument();
    });

    it('renders the return table only when return details exist', () => {
        const { unmount } = renderIt();
        expect(screen.queryByTestId('return-table')).not.toBeInTheDocument();
        unmount();
        renderIt({ returnDetails: { corporateTxnId: 99, amount: 10 } });
        expect(screen.getByTestId('return-table')).toHaveTextContent('99');
    });

    describe('delivery partner tag', () => {
        const withPartner = (p: Record<string, any>) => ({
            shipmentDetails: {
                deliveryPartnerData: { ...base.shipmentDetails.deliveryPartnerData, ...p },
            },
        });

        it('shows "service - avg time" when both exist', () => {
            renderIt();
            expect(screen.getByText('Delhivery')).toBeInTheDocument();
            expect(document.querySelector('.ant-tag')).toHaveTextContent('Surface - 3 days');
        });

        it('shows only the avg time when service type is missing', () => {
            renderIt(withPartner({ serviceType: '' }));
            expect(document.querySelector('.ant-tag')?.textContent).toBe('3 days');
        });

        it('shows only the service type when avg time is missing', () => {
            renderIt(withPartner({ avgDeliveryTime: null }));
            expect(document.querySelector('.ant-tag')?.textContent).toBe('Surface');
        });

        it('hides the shipment details card when there is no delivery partner', () => {
            renderIt({ shipmentDetails: { deliveryPartnerData: null } });
            expect(screen.queryByText('Shipment Details')).not.toBeInTheDocument();
            expect(screen.queryByText('Delhivery')).not.toBeInTheDocument();
        });
    });

    describe('addresses', () => {
        it('capitalizes names and formats mobiles via the provided formatter', () => {
            renderIt();
            expect(screen.getByText('Acme warehouse')).toBeInTheDocument();
            expect(screen.getByText('Bob receiver')).toBeInTheDocument();
            expect(formatter).toHaveBeenCalledWith('919876543210');
            expect(screen.getByText('Mobile: +91 9876543210')).toBeInTheDocument();
            expect(screen.getByText('Mobile: +91 9123456780')).toBeInTheDocument();
        });

        it('shows PIN code lines only when present and hides missing mobiles', () => {
            renderIt({
                senderAddress: { ...base.senderAddress, postCode: '', mobile: '' },
            });
            expect(screen.queryByText('P.O. Box or ZIP / PIN Code: 560001')).not.toBeInTheDocument();
            expect(screen.getByText('P.O. Box or ZIP / PIN Code: 110001')).toBeInTheDocument();
            expect(screen.getAllByText(/^Mobile:/)).toHaveLength(1);
        });

        it('renders "city, country" for sender and receiver', () => {
            renderIt();
            expect(screen.getByText('Bengaluru, India')).toBeInTheDocument();
            expect(screen.getByText('Delhi, India')).toBeInTheDocument();
        });

        it('receiver city separator depends on the receiver city, not the sender city', () => {
            renderIt({ senderAddress: { ...base.senderAddress, city: '' } });
            // receiver has a city, so its line must still read "Delhi, India"
            expect(screen.getByText('Delhi, India')).toBeInTheDocument();
        });
    });
});
