import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { paths } from '@src/routes/paths';

import ManageBookings from '../../pages/ManageBookings';

const { navigateMock, hookMock } = vi.hoisted(() => ({
    navigateMock: vi.fn(),
    hookMock: vi.fn(),
}));

vi.mock('react-router-dom', async () => ({
    ...(await vi.importActual<any>('react-router-dom')),
    useNavigate: () => navigateMock,
}));

vi.mock('../../hooks/useManageBookingsApi', () => ({
    default: (type?: string) => hookMock(type),
}));

vi.mock('../../components/BusBookingCard', () => ({
    default: ({ booking, onViewTicket, onCancelSuccess, showCancel }: any) => (
        <div data-testid="booking-card" data-show-cancel={String(showCancel)}>
            <span>{booking.operator}</span>
            <button type="button" onClick={() => onViewTicket(booking)}>view-{booking.id}</button>
            <button type="button" onClick={() => onCancelSuccess()}>cancelled-{booking.id}</button>
        </div>
    ),
}));

const makeBooking = (id: string, operator: string) => ({
    id,
    pnrNumber: `PNR${id}`,
    confirmationNumber: `CTX${id}`,
    operator,
    busType: 'AC Sleeper',
    departureTime: '10:00',
    departureDate: '01 Jan',
    departureLocation: 'A',
    arrivalTime: '18:00',
    arrivalDate: '01 Jan',
    arrivalLocation: 'B',
    duration: '8h',
    stops: '0',
});

const bookingUrl = `${paths.dashboard.corporateTravel}/${paths.bus.index}/${paths.bus.bookingConfirmed}`;

describe('ManageBookings page', () => {
    beforeEach(() => {
        navigateMock.mockReset();
        hookMock.mockReset();
        hookMock.mockReturnValue({ bookings: [], isLoading: false, refetch: vi.fn() });
    });

    it('renders the title and both tabs, fetching upcoming bookings by default', () => {
        render(<ManageBookings />);
        expect(screen.getByText('Manage Your Bookings')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Upcoming Ticket' })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Past and Cancelled' })).toBeInTheDocument();
        expect(hookMock).toHaveBeenLastCalledWith('upcoming');
    });

    it('shows the empty state when there are no bookings and not loading', () => {
        render(<ManageBookings />);
        expect(screen.getByText('No bookings found.')).toBeInTheDocument();
    });

    it('hides the empty state while loading', () => {
        hookMock.mockReturnValue({ bookings: [], isLoading: true, refetch: vi.fn() });
        render(<ManageBookings />);
        expect(screen.queryByText('No bookings found.')).not.toBeInTheDocument();
    });

    it('renders a card per booking with cancel enabled on the upcoming tab', () => {
        hookMock.mockReturnValue({ bookings: [makeBooking('1', 'Op One'), makeBooking('2', 'Op Two')], isLoading: false });
        render(<ManageBookings />);
        const cards = screen.getAllByTestId('booking-card');
        expect(cards).toHaveLength(2);
        expect(screen.getByText('Op One')).toBeInTheDocument();
        expect(screen.getByText('Op Two')).toBeInTheDocument();
        cards.forEach(c => expect(c).toHaveAttribute('data-show-cancel', 'true'));
        expect(screen.queryByText('No bookings found.')).not.toBeInTheDocument();
    });

    it('switches to past bookings and disables cancel when the past tab is clicked', () => {
        hookMock.mockReturnValue({ bookings: [makeBooking('1', 'Op One')], isLoading: false });
        render(<ManageBookings />);
        fireEvent.click(screen.getByRole('button', { name: 'Past and Cancelled' }));
        expect(hookMock).toHaveBeenLastCalledWith('past');
        expect(screen.getByTestId('booking-card')).toHaveAttribute('data-show-cancel', 'false');
    });

    it('navigates to booking confirmed with canCancel=true from the upcoming tab', () => {
        hookMock.mockReturnValue({ bookings: [makeBooking('7', 'Op')], isLoading: false });
        render(<ManageBookings />);
        fireEvent.click(screen.getByRole('button', { name: 'view-7' }));
        expect(navigateMock).toHaveBeenCalledWith(bookingUrl, {
            state: { corporateTxnId: 'CTX7', canCancel: true },
        });
    });

    it('navigates to booking confirmed with canCancel=false from the past tab', () => {
        hookMock.mockReturnValue({ bookings: [makeBooking('7', 'Op')], isLoading: false });
        render(<ManageBookings />);
        fireEvent.click(screen.getByRole('button', { name: 'Past and Cancelled' }));
        fireEvent.click(screen.getByRole('button', { name: 'view-7' }));
        expect(navigateMock).toHaveBeenCalledWith(bookingUrl, {
            state: { corporateTxnId: 'CTX7', canCancel: false },
        });
    });

    it('moves to the past tab after a booking is cancelled', () => {
        hookMock.mockReturnValue({ bookings: [makeBooking('3', 'Op')], isLoading: false });
        render(<ManageBookings />);
        fireEvent.click(screen.getByRole('button', { name: 'cancelled-3' }));
        expect(hookMock).toHaveBeenLastCalledWith('past');
        expect(screen.getByTestId('booking-card')).toHaveAttribute('data-show-cancel', 'false');
    });
});
