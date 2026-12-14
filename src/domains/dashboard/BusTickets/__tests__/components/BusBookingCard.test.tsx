import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { paths } from '@src/routes/paths';
import { showToast } from '@src/slices/apiSlice';

import { cancelBooking, downloadTicket } from '../../api';
import BusBookingCard from '../../components/BusBookingCard';
import type { BusBooking } from '../../types/buslist';
import { triggerPdfDownload } from '../../utils/pdfDownload';

const dispatchMock = vi.hoisted(() => vi.fn());
const navigateMock = vi.hoisted(() => vi.fn());
const storeState = vi.hoisted(() => ({
    current: {
        reducer: {
            auth: { id: 1, role: 'corporate' },
            busTicket: { contactEmail: 'contact@peko.one' },
        },
    } as any,
}));

vi.mock('@src/hooks/store', () => ({
    useAppSelector: (sel: (s: any) => unknown) => sel(storeState.current),
    useAppDispatch: () => dispatchMock,
}));

vi.mock('react-router-dom', async () => {
    const actual = await vi.importActual<typeof import('react-router-dom')>('react-router-dom');
    return { ...actual, useNavigate: () => navigateMock };
});

vi.mock('../../api', () => ({
    cancelBooking: vi.fn(),
    downloadTicket: vi.fn(),
}));

vi.mock('../../utils/pdfDownload', () => ({
    triggerPdfDownload: vi.fn(),
}));

const setMatchMedia = (matches: boolean) => {
    window.matchMedia = vi.fn().mockImplementation((query: string) => ({
        matches,
        media: query,
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
    })) as any;
};

const POLICY = '0:12:100;12:24:50;24:-1:10;bad;1:2';

const makeBooking = (overrides: Partial<BusBooking> = {}): BusBooking => ({
    id: 'b1',
    pnrNumber: 'PNR123',
    confirmationNumber: 'TXN789',
    bookingDate: '10 Mar 2027',
    operator: 'SRS Travels',
    busType: 'AC Sleeper (2+1)',
    departureTime: '09:00 PM',
    departureDate: '15 Mar 2027',
    departureLocation: 'Majestic',
    arrivalTime: '05:30 AM',
    arrivalDate: '16 Mar 2027',
    arrivalLocation: 'Koyambedu',
    duration: '08:30',
    stops: 'Non-stop',
    seats: ['L1', 'L2'],
    amount: '1000',
    cancellationPolicy: POLICY,
    status: 'CONFIRMED',
    orderStatus: 'SUCCESS',
    ...overrides,
});

const originalMatchMedia = window.matchMedia;

describe('BusBookingCard', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        storeState.current.reducer.busTicket.contactEmail = 'contact@peko.one';
        setMatchMedia(true);
    });

    afterEach(() => {
        window.matchMedia = originalMatchMedia;
    });

    it('renders operator, journey details, formatted duration and footer info', () => {
        render(<BusBookingCard booking={makeBooking()} />);

        expect(screen.getByText('SRS Travels')).toBeInTheDocument();
        expect(screen.getByText('AC Sleeper (2+1)')).toBeInTheDocument();
        expect(screen.getByText('09:00 PM')).toBeInTheDocument();
        expect(screen.getByText('15 Mar 2027')).toBeInTheDocument();
        expect(screen.getByText('Majestic')).toBeInTheDocument();
        expect(screen.getByText('05:30 AM')).toBeInTheDocument();
        expect(screen.getByText('Koyambedu')).toBeInTheDocument();
        expect(screen.getByText('8 hr 30 min')).toBeInTheDocument();
        expect(screen.getByText('Non-stop')).toBeInTheDocument();
        expect(screen.getByText('PNR123')).toBeInTheDocument();
        expect(screen.getByText('10 Mar 2027')).toBeInTheDocument();
    });

    it('omits the booking date when not provided', () => {
        render(<BusBookingCard booking={makeBooking({ bookingDate: undefined })} />);

        expect(screen.queryByText('Booking Date:')).not.toBeInTheDocument();
    });

    it('shows a Cancelled tag when orderStatus is CANCELLED', () => {
        render(<BusBookingCard booking={makeBooking({ orderStatus: 'CANCELLED' })} />);

        expect(screen.getByText('Cancelled')).toBeInTheDocument();
    });

    it('shows a Cancelled tag when status is CANCELLED', () => {
        render(<BusBookingCard booking={makeBooking({ status: 'CANCELLED' })} />);

        expect(screen.getByText('Cancelled')).toBeInTheDocument();
    });

    it('does not show a Cancelled tag for active bookings', () => {
        render(<BusBookingCard booking={makeBooking()} />);

        expect(screen.queryByText('Cancelled')).not.toBeInTheDocument();
    });

    it('calls onViewTicket with the booking when View Booking is clicked', () => {
        const onViewTicket = vi.fn();
        const booking = makeBooking();
        render(<BusBookingCard booking={booking} onViewTicket={onViewTicket} />);

        fireEvent.click(screen.getByRole('button', { name: 'View Booking' }));

        expect(onViewTicket).toHaveBeenCalledWith(booking);
    });

    it('downloads the ticket PDF on success', async () => {
        vi.mocked(downloadTicket).mockResolvedValue({ pdfBase64: 'QUJD', pdfName: 'ticket.pdf' });
        render(<BusBookingCard booking={makeBooking()} />);

        fireEvent.click(screen.getByRole('button', { name: 'Download Ticket' }));

        await waitFor(() => expect(triggerPdfDownload).toHaveBeenCalledWith('QUJD', 'ticket.pdf'));
        expect(downloadTicket).toHaveBeenCalledWith({ userId: 1, userType: 'corporate', corporateTxnId: 'TXN789' });
        expect(dispatchMock).not.toHaveBeenCalled();
    });

    it('shows an error toast when the ticket download fails', async () => {
        vi.mocked(downloadTicket).mockResolvedValue(null);
        render(<BusBookingCard booking={makeBooking()} />);

        fireEvent.click(screen.getByRole('button', { name: 'Download Ticket' }));

        await waitFor(() =>
            expect(dispatchMock).toHaveBeenCalledWith(
                showToast({ variant: 'error', description: 'Failed to download ticket. Please try again.' }),
            ),
        );
        expect(triggerPdfDownload).not.toHaveBeenCalled();
    });

    it('hides Cancel Booking unless showCancel is set', () => {
        render(<BusBookingCard booking={makeBooking()} />);

        expect(screen.queryByRole('button', { name: 'Cancel Booking' })).not.toBeInTheDocument();
    });

    it('opens the cancel modal with charge and refund rows computed from the fare', () => {
        render(<BusBookingCard booking={makeBooking()} showCancel />);

        fireEvent.click(screen.getByRole('button', { name: 'Cancel Booking' }));

        expect(screen.getByText('Cancel Ticket')).toBeInTheDocument();
        expect(screen.getByText('0–12 hrs before departure')).toBeInTheDocument();
        expect(screen.getByText('100%')).toBeInTheDocument();
        expect(screen.getByText('Non-refundable')).toBeInTheDocument();
        expect(screen.getByText('12–24 hrs before departure')).toBeInTheDocument();
        expect(screen.getByText('50%')).toBeInTheDocument();
        expect(screen.getByText('₹500.00')).toBeInTheDocument();
        expect(screen.getByText('24+ hrs before departure')).toBeInTheDocument();
        expect(screen.getByText('10%')).toBeInTheDocument();
        expect(screen.getByText('₹900.00')).toBeInTheDocument();
    });

    it('shows refund as a percentage of fare when the amount is unknown', () => {
        render(<BusBookingCard booking={makeBooking({ amount: undefined })} showCancel />);

        fireEvent.click(screen.getByRole('button', { name: 'Cancel Booking' }));

        expect(screen.getByText('50% of fare')).toBeInTheDocument();
        expect(screen.getByText('90% of fare')).toBeInTheDocument();
    });

    it('omits the refund table when the policy has no valid rows', () => {
        render(<BusBookingCard booking={makeBooking({ cancellationPolicy: 'garbage' })} showCancel />);

        fireEvent.click(screen.getByRole('button', { name: 'Cancel Booking' }));

        expect(screen.getByText('Cancel Ticket')).toBeInTheDocument();
        expect(screen.queryByText('You Get Back')).not.toBeInTheDocument();
    });

    it('cancels the booking, toasts success and calls onCancelSuccess', async () => {
        vi.mocked(cancelBooking).mockResolvedValue({ status: true, message: 'ok', responseCode: '200', data: {} });
        const onCancelSuccess = vi.fn();
        render(<BusBookingCard booking={makeBooking()} showCancel onCancelSuccess={onCancelSuccess} />);

        fireEvent.click(screen.getByRole('button', { name: 'Cancel Booking' }));
        fireEvent.click(screen.getByRole('button', { name: 'Yes, Cancel' }));

        await waitFor(() => expect(onCancelSuccess).toHaveBeenCalledTimes(1));
        expect(cancelBooking).toHaveBeenCalledWith({
            userId: 1,
            userType: 'corporate',
            tin: 'PNR123',
            corporateTxnId: 'TXN789',
            seatsToCancel: ['L1', 'L2'],
            email: 'contact@peko.one',
        });
        expect(dispatchMock).toHaveBeenCalledWith(showToast({ variant: 'success', description: 'Booking cancelled successfully.' }));
    });

    it('sends an undefined email and empty seats when none are known', async () => {
        storeState.current.reducer.busTicket.contactEmail = '';
        vi.mocked(cancelBooking).mockResolvedValue({ status: true, message: 'ok', responseCode: '200', data: {} });
        render(<BusBookingCard booking={makeBooking({ seats: undefined })} showCancel />);

        fireEvent.click(screen.getByRole('button', { name: 'Cancel Booking' }));
        fireEvent.click(screen.getByRole('button', { name: 'Yes, Cancel' }));

        await waitFor(() => expect(cancelBooking).toHaveBeenCalled());
        expect(cancelBooking).toHaveBeenCalledWith(expect.objectContaining({ seatsToCancel: [], email: undefined }));
    });

    it('toasts the API error message when cancellation fails', async () => {
        vi.mocked(cancelBooking).mockResolvedValue({ status: false, message: 'Too late to cancel', responseCode: '400', data: {} });
        const onCancelSuccess = vi.fn();
        render(<BusBookingCard booking={makeBooking()} showCancel onCancelSuccess={onCancelSuccess} />);

        fireEvent.click(screen.getByRole('button', { name: 'Cancel Booking' }));
        fireEvent.click(screen.getByRole('button', { name: 'Yes, Cancel' }));

        await waitFor(() =>
            expect(dispatchMock).toHaveBeenCalledWith(showToast({ variant: 'error', description: 'Too late to cancel' })),
        );
        expect(onCancelSuccess).not.toHaveBeenCalled();
    });

    it('does not toast when cancellation fails without a message', async () => {
        vi.mocked(cancelBooking).mockResolvedValue(null);
        const onCancelSuccess = vi.fn();
        render(<BusBookingCard booking={makeBooking()} showCancel onCancelSuccess={onCancelSuccess} />);

        fireEvent.click(screen.getByRole('button', { name: 'Cancel Booking' }));
        await act(async () => {
            fireEvent.click(screen.getByRole('button', { name: 'Yes, Cancel' }));
        });

        await waitFor(() => expect(cancelBooking).toHaveBeenCalled());
        expect(dispatchMock).not.toHaveBeenCalled();
        expect(onCancelSuccess).not.toHaveBeenCalled();
    });

    it('does not call the API when the user goes back from the cancel modal', () => {
        render(<BusBookingCard booking={makeBooking()} showCancel />);

        fireEvent.click(screen.getByRole('button', { name: 'Cancel Booking' }));
        fireEvent.click(screen.getByRole('button', { name: 'Go back' }));

        expect(cancelBooking).not.toHaveBeenCalled();
    });

    it('opens the policy drawer with absolute charges computed from the fare', () => {
        render(<BusBookingCard booking={makeBooking()} />);

        fireEvent.click(screen.getByText('Cancellation Policy'));

        expect(screen.getByText('Charges are calculated based on time remaining before departure.')).toBeInTheDocument();
        expect(screen.getByText('0–12 hrs')).toBeInTheDocument();
        expect(screen.getByText('Non-refundable')).toBeInTheDocument();
        expect(screen.getByText('12–24 hrs')).toBeInTheDocument();
        expect(screen.getByText('₹500.00')).toBeInTheDocument();
        expect(screen.getByText('24+ hrs')).toBeInTheDocument();
        expect(screen.getByText('₹100.00')).toBeInTheDocument();
    });

    it('shows percentage charges in the policy drawer when the fare is unknown', () => {
        render(<BusBookingCard booking={makeBooking({ amount: '0' })} />);

        fireEvent.click(screen.getByText('Cancellation Policy'));

        expect(screen.getByText('50% of fare')).toBeInTheDocument();
        expect(screen.getByText('10% of fare')).toBeInTheDocument();
    });

    it('shows a fallback message in the drawer when there is no policy', () => {
        render(<BusBookingCard booking={makeBooking({ cancellationPolicy: undefined })} />);

        fireEvent.click(screen.getByText('Cancellation Policy'));

        expect(screen.getByText('Cancellation policy not available for this booking.')).toBeInTheDocument();
    });

    it('navigates to the help page when Support is clicked', () => {
        render(<BusBookingCard booking={makeBooking()} />);

        fireEvent.click(screen.getByText('Support'));

        expect(navigateMock).toHaveBeenCalledWith(paths.dashboard.needHelp);
    });

    it('hides the footer link labels on mobile', () => {
        setMatchMedia(false);
        render(<BusBookingCard booking={makeBooking()} />);

        expect(screen.queryByText('Cancellation Policy')).not.toBeInTheDocument();
        expect(screen.queryByText('Support')).not.toBeInTheDocument();
        expect(screen.getByText('SRS Travels')).toBeInTheDocument();
    });
});
