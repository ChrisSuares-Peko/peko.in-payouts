import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { paths } from '@src/routes/paths';
import { showToast } from '@src/slices/apiSlice';

import BookingConfirmed from '../../pages/BookingConfirmed';

const {
    navigateMock, dispatchMock, detailHookMock, cancelBookingMock, downloadTicketMock, triggerPdfDownloadMock, state,
} = vi.hoisted(() => ({
    navigateMock: vi.fn(),
    dispatchMock: vi.fn(),
    detailHookMock: vi.fn(),
    cancelBookingMock: vi.fn(),
    downloadTicketMock: vi.fn(),
    triggerPdfDownloadMock: vi.fn(),
    state: { current: {} as any, location: { state: null as any } },
}));

vi.mock('@src/hooks/store', () => ({
    useAppSelector: (sel: any) => sel(state.current),
    useAppDispatch: () => dispatchMock,
}));

vi.mock('react-router-dom', async () => ({
    ...(await vi.importActual<any>('react-router-dom')),
    useNavigate: () => navigateMock,
    useLocation: () => state.location,
}));

vi.mock('../../hooks/useBookingDetailsApi', () => ({
    default: (id: string) => detailHookMock(id),
}));

vi.mock('../../api', () => ({
    cancelBooking: (...a: any[]) => cancelBookingMock(...a),
    downloadTicket: (...a: any[]) => downloadTicketMock(...a),
}));

vi.mock('../../utils/pdfDownload', () => ({
    triggerPdfDownload: (...a: any[]) => triggerPdfDownloadMock(...a),
}));

const detail = {
    tin: 'TIN123',
    corporateTxnId: 'CTX1',
    operator: 'Orange Travels',
    busType: 'AC Sleeper (2+1)',
    departureTime: '21:30',
    departureDate: 'Thu, 10 Dec',
    departureLocation: 'Majestic Bus Stand',
    departureLandmark: 'Near Metro',
    arrivalTime: '05:00',
    arrivalDate: 'Fri, 11 Dec',
    arrivalLocation: 'Koyambedu',
    arrivalLandmark: 'Opp CMBT',
    duration: '7h 30m',
    routeFrom: 'Bangalore',
    routeTo: 'Chennai',
    bookingDate: 'Mon, 07 Dec 2026, 10:00',
    amount: '1150',
    passengers: [
        { name: 'Alice Smith', age: '36', gender: 'Female', seat: 'L1' },
        { name: 'Bob Jones', age: '', gender: 'Male', seat: 'L2' },
    ],
    baseFare: '500',
    fare: '550',
    totalFare: '1100.00',
    serviceTax: '50.00',
    serviceTaxPercentage: '5',
    bookingFee: '25',
    couponCode: 'SAVE10',
    couponDiscount: '30',
    pgAmount: '1120',
    cancellationPolicy: '0:12:100;12:24:50;24:-1:10;bad:segment',
    contactEmail: 'detail@x.com',
};

const buildState = () => ({
    reducer: {
        auth: { id: 1, role: 'corporate' },
        busTicket: { contactEmail: 'redux@x.com' },
    },
});

const clickAsync = async (el: HTMLElement) => {
    await act(async () => {
        fireEvent.click(el);
    });
};

describe('BookingConfirmed page', () => {
    beforeEach(() => {
        navigateMock.mockReset();
        dispatchMock.mockReset();
        detailHookMock.mockReset();
        cancelBookingMock.mockReset();
        downloadTicketMock.mockReset();
        triggerPdfDownloadMock.mockReset();
        state.current = buildState();
        state.location = { state: { corporateTxnId: 'CTX1', canCancel: true } };
        detailHookMock.mockReturnValue({ detail, isLoading: false });
    });

    it('loads booking details for the transaction id from router state', () => {
        render(<BookingConfirmed />);
        expect(detailHookMock).toHaveBeenCalledWith('CTX1');
    });

    it('renders placeholders and no cancel action without router state or details', () => {
        state.location = { state: null };
        detailHookMock.mockReturnValue({ detail: null, isLoading: false });
        render(<BookingConfirmed />);
        expect(detailHookMock).toHaveBeenCalledWith('');
        expect(screen.getByText('Order ID: —')).toBeInTheDocument();
        expect(screen.getByText('Booked on —')).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: /cancel booking/i })).not.toBeInTheDocument();
        expect(screen.queryByText('FARE BREAKUP')).not.toBeInTheDocument();
        expect(screen.queryByText('TRAVELLERS')).not.toBeInTheDocument();
    });

    it('shows a spinner while loading', () => {
        detailHookMock.mockReturnValue({ detail: null, isLoading: true });
        render(<BookingConfirmed />);
        expect(document.querySelector('.ant-spin-spinning')).toBeInTheDocument();
    });

    it('renders ticket, route, points and travellers from booking details', () => {
        render(<BookingConfirmed />);
        expect(screen.getByText('Order ID: CTX1')).toBeInTheDocument();
        expect(screen.getByText('Booked on Mon, 07 Dec 2026, 10:00')).toBeInTheDocument();
        expect(screen.getByText('Orange Travels')).toBeInTheDocument();
        expect(screen.getByText('AC Sleeper (2+1)')).toBeInTheDocument();
        expect(screen.getByText('TIN123')).toBeInTheDocument();
        expect(screen.getByText('Bangalore')).toBeInTheDocument();
        expect(screen.getByText('Chennai')).toBeInTheDocument();
        expect(screen.getByText('21:30')).toBeInTheDocument();
        expect(screen.getByText('05:00')).toBeInTheDocument();
        expect(screen.getByText('7h 30m')).toBeInTheDocument();
        expect(screen.getByText('BOARDING & DROP POINTS')).toBeInTheDocument();
        expect(screen.getByText('Majestic Bus Stand')).toBeInTheDocument();
        expect(screen.getByText('Koyambedu')).toBeInTheDocument();
        expect(screen.getAllByText('Near Metro')).toHaveLength(2);
        expect(screen.getByText('Alice Smith')).toBeInTheDocument();
        expect(screen.getByText('Female · 36 yrs')).toBeInTheDocument();
        expect(screen.getByText('Male')).toBeInTheDocument();
        expect(screen.getByText('L1')).toBeInTheDocument();
        expect(screen.getByText('L2')).toBeInTheDocument();
    });

    it('falls back to boarding/drop locations when route cities are missing', () => {
        detailHookMock.mockReturnValue({ detail: { ...detail, routeFrom: '', routeTo: '' }, isLoading: false });
        render(<BookingConfirmed />);
        expect(screen.getAllByText('Majestic Bus Stand')).toHaveLength(2);
        expect(screen.getAllByText('Koyambedu')).toHaveLength(2);
    });

    it('renders the full fare breakup including platform fee, GST, coupon and amount paid', () => {
        render(<BookingConfirmed />);
        expect(screen.getByText('₹500.00')).toBeInTheDocument();
        expect(screen.getByText('x (2)')).toBeInTheDocument();
        expect(screen.getByText('Platform Fee:')).toBeInTheDocument();
        expect(screen.getByText('₹25.00')).toBeInTheDocument();
        expect(screen.getByText('GST (5%):')).toBeInTheDocument();
        expect(screen.getByText('₹50.00')).toBeInTheDocument();
        expect(screen.getByText('Total Fare (2 passengers):')).toBeInTheDocument();
        expect(screen.getByText('₹1150.00')).toBeInTheDocument();
        expect(screen.getByText('Coupon Discount (SAVE10):')).toBeInTheDocument();
        expect(screen.getByText('-₹30.00')).toBeInTheDocument();
        expect(screen.getByText('Amount Paid:')).toBeInTheDocument();
        expect(screen.getByText('₹1120.00')).toBeInTheDocument();
    });

    it('hides platform fee, coupon and amount paid when they are zero', () => {
        detailHookMock.mockReturnValue({
            detail: { ...detail, bookingFee: '0', couponDiscount: '0', passengers: [detail.passengers[0]], serviceTaxPercentage: '' },
            isLoading: false,
        });
        render(<BookingConfirmed />);
        expect(screen.queryByText('Platform Fee:')).not.toBeInTheDocument();
        expect(screen.queryByText(/Coupon Discount/)).not.toBeInTheDocument();
        expect(screen.queryByText('Amount Paid:')).not.toBeInTheDocument();
        expect(screen.queryByText('x (1)')).not.toBeInTheDocument();
        expect(screen.getByText('GST:')).toBeInTheDocument();
        expect(screen.getByText('Total Fare:')).toBeInTheDocument();
    });

    it('navigates to manage bookings and support', () => {
        render(<BookingConfirmed />);
        fireEvent.click(screen.getByRole('button', { name: 'View Booking' }));
        expect(navigateMock).toHaveBeenCalledWith(`${paths.dashboard.corporateTravel}/${paths.bus.index}/${paths.bus.manageBookings}`);
        fireEvent.click(screen.getByText('Support'));
        expect(navigateMock).toHaveBeenCalledWith(paths.dashboard.needHelp);
    });

    describe('download ticket', () => {
        it('downloads the ticket PDF on success', async () => {
            downloadTicketMock.mockResolvedValue({ pdfBase64: 'QUJD', pdfName: 'ticket-CTX1' });
            render(<BookingConfirmed />);
            await clickAsync(screen.getByRole('button', { name: /download ticket/i }));
            expect(downloadTicketMock).toHaveBeenCalledWith({ userId: 1, userType: 'corporate', corporateTxnId: 'CTX1' });
            expect(triggerPdfDownloadMock).toHaveBeenCalledWith('QUJD', 'ticket-CTX1');
            expect(dispatchMock).not.toHaveBeenCalled();
        });

        it('shows an error toast when the download fails', async () => {
            downloadTicketMock.mockResolvedValue(null);
            render(<BookingConfirmed />);
            await clickAsync(screen.getByRole('button', { name: /download ticket/i }));
            expect(triggerPdfDownloadMock).not.toHaveBeenCalled();
            expect(dispatchMock).toHaveBeenCalledWith(showToast({
                variant: 'error', description: 'Failed to download ticket. Please try again.',
            } as any));
        });
    });

    describe('cancellation policy drawer', () => {
        it('lists policy slabs with charges based on the booking amount, skipping invalid segments', async () => {
            render(<BookingConfirmed />);
            fireEvent.click(screen.getByText('Cancellation Policy'));
            const drawer = await screen.findByRole('dialog');
            expect(within(drawer).getByText('0–12 hrs')).toBeInTheDocument();
            expect(within(drawer).getByText('Non-refundable')).toBeInTheDocument();
            expect(within(drawer).getByText('12–24 hrs')).toBeInTheDocument();
            expect(within(drawer).getByText('₹575.00')).toBeInTheDocument();
            expect(within(drawer).getByText('24+ hrs')).toBeInTheDocument();
            expect(within(drawer).getByText('₹115.00')).toBeInTheDocument();
            expect(within(drawer).queryByText(/bad/)).not.toBeInTheDocument();
        });

        it('shows percentage charges when the amount is unknown', async () => {
            detailHookMock.mockReturnValue({ detail: { ...detail, amount: '' }, isLoading: false });
            render(<BookingConfirmed />);
            fireEvent.click(screen.getByText('Cancellation Policy'));
            const drawer = await screen.findByRole('dialog');
            expect(within(drawer).getByText('50% of fare')).toBeInTheDocument();
        });

        it('shows a fallback when there is no policy', async () => {
            detailHookMock.mockReturnValue({ detail: { ...detail, cancellationPolicy: '' }, isLoading: false });
            render(<BookingConfirmed />);
            fireEvent.click(screen.getByText('Cancellation Policy'));
            expect(await screen.findByText('Cancellation policy not available for this booking.')).toBeInTheDocument();
        });
    });

    describe('cancel booking', () => {
        it('hides the cancel action when the booking cannot be cancelled', () => {
            state.location = { state: { corporateTxnId: 'CTX1', canCancel: false } };
            render(<BookingConfirmed />);
            expect(screen.queryByRole('button', { name: /cancel booking/i })).not.toBeInTheDocument();
        });

        it('opens a confirmation modal with refund amounts per slab', async () => {
            render(<BookingConfirmed />);
            fireEvent.click(screen.getByRole('button', { name: /cancel booking/i }));
            const modal = await screen.findByRole('dialog');
            expect(within(modal).getByText(/Are you sure you want to cancel this ticket/)).toBeInTheDocument();
            expect(within(modal).getByText('0–12 hrs before departure')).toBeInTheDocument();
            expect(within(modal).getByText('100%')).toBeInTheDocument();
            expect(within(modal).getByText('Non-refundable')).toBeInTheDocument();
            expect(within(modal).getByText('12–24 hrs before departure')).toBeInTheDocument();
            expect(within(modal).getByText('50%')).toBeInTheDocument();
            expect(within(modal).getByText('₹550.00')).toBeInTheDocument();
            expect(within(modal).getByText('24+ hrs before departure')).toBeInTheDocument();
            expect(within(modal).getByText('₹990.00')).toBeInTheDocument();
        });

        it('closes the modal without cancelling on "Go back"', async () => {
            render(<BookingConfirmed />);
            fireEvent.click(screen.getByRole('button', { name: /cancel booking/i }));
            const modal = await screen.findByRole('dialog');
            fireEvent.click(within(modal).getByRole('button', { name: /go back/i }));
            await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
            expect(cancelBookingMock).not.toHaveBeenCalled();
        });

        it('cancels the booking, shows a success toast and marks it as cancelled', async () => {
            cancelBookingMock.mockResolvedValue({ status: true });
            render(<BookingConfirmed />);
            fireEvent.click(screen.getByRole('button', { name: /cancel booking/i }));
            const modal = await screen.findByRole('dialog');
            await clickAsync(within(modal).getByRole('button', { name: /yes, cancel/i }));

            expect(cancelBookingMock).toHaveBeenCalledWith({
                userId: 1,
                userType: 'corporate',
                tin: 'TIN123',
                corporateTxnId: 'CTX1',
                seatsToCancel: ['L1', 'L2'],
                email: 'detail@x.com',
            });
            expect(dispatchMock).toHaveBeenCalledWith(showToast({ variant: 'success', description: 'Booking cancelled successfully.' } as any));
            expect(screen.getByText('Cancelled')).toBeInTheDocument();
            expect(screen.queryByRole('button', { name: /cancel booking/i })).not.toBeInTheDocument();
        });

        it('falls back to the redux contact email when details have none', async () => {
            cancelBookingMock.mockResolvedValue({ status: true });
            detailHookMock.mockReturnValue({ detail: { ...detail, contactEmail: '' }, isLoading: false });
            render(<BookingConfirmed />);
            fireEvent.click(screen.getByRole('button', { name: /cancel booking/i }));
            const modal = await screen.findByRole('dialog');
            await clickAsync(within(modal).getByRole('button', { name: /yes, cancel/i }));
            expect(cancelBookingMock).toHaveBeenCalledWith(expect.objectContaining({ email: 'redux@x.com' }));
        });

        it('shows the API error message and keeps the booking cancellable on failure', async () => {
            cancelBookingMock.mockResolvedValue({ status: false, message: 'Cancellation window closed' });
            render(<BookingConfirmed />);
            fireEvent.click(screen.getByRole('button', { name: /cancel booking/i }));
            const modal = await screen.findByRole('dialog');
            await clickAsync(within(modal).getByRole('button', { name: /yes, cancel/i }));
            expect(dispatchMock).toHaveBeenCalledWith(showToast({ variant: 'error', description: 'Cancellation window closed' } as any));
            expect(screen.queryByText('Cancelled')).not.toBeInTheDocument();
            expect(screen.getByRole('button', { name: /cancel booking/i })).toBeInTheDocument();
        });

        it('does not toast when the cancel call fails without a message', async () => {
            cancelBookingMock.mockResolvedValue(null);
            render(<BookingConfirmed />);
            fireEvent.click(screen.getByRole('button', { name: /cancel booking/i }));
            const modal = await screen.findByRole('dialog');
            await clickAsync(within(modal).getByRole('button', { name: /yes, cancel/i }));
            expect(cancelBookingMock).toHaveBeenCalled();
            expect(dispatchMock).not.toHaveBeenCalled();
        });
    });
});
