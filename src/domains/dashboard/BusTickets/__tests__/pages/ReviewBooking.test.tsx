import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { setPaymentData } from '@src/domains/dashboard/payments/slices/payment';
import { paths } from '@src/routes/paths';
import { accessKeys } from '@utils/accessKeys';
import { formatNumberWithLocalString } from '@utils/priceFormat';

import ReviewBooking from '../../pages/ReviewBooking';

const { navigateMock, dispatchMock, timerMock, getSurchargeMock, state } = vi.hoisted(() => ({
    navigateMock: vi.fn(),
    dispatchMock: vi.fn(),
    timerMock: vi.fn(),
    getSurchargeMock: vi.fn(),
    state: { current: {} as any },
}));

vi.mock('@src/hooks/store', () => ({
    useAppSelector: (sel: any) => sel(state.current),
    useAppDispatch: () => dispatchMock,
}));

vi.mock('react-router-dom', async () => ({
    ...(await vi.importActual<any>('react-router-dom')),
    useNavigate: () => navigateMock,
}));

vi.mock('@src/services/surcharge', () => ({
    getSurcharge: (...args: any[]) => getSurchargeMock(...args),
}));

vi.mock('../../hooks/useBusPaymentTimer', () => ({
    default: (enabled: boolean) => timerMock(enabled),
}));

vi.mock('../../components/BusSessionExpiredModal', () => ({
    default: ({ open, onGoBack }: any) => (
        <div data-testid="expired-modal" data-open={String(open)}>
            <button type="button" onClick={onGoBack}>expired-go-back</button>
        </div>
    ),
}));

vi.mock('../../components/reviewBooking/BusSummaryCard', () => ({
    default: (props: any) => (
        <div data-testid="bus-summary">
            {props.operator}|{props.busType}|{props.departStop}|{props.arrivalStop}|{props.departDate}
        </div>
    ),
}));

vi.mock('../../components/reviewBooking/PassengerDetailsSection', () => ({
    default: ({ passengers }: any) => (
        <div data-testid="passengers">{passengers.map((p: any) => p.name).join(',')}</div>
    ),
}));

const tripInfo = {
    operator: 'Orange Travels',
    busType: 'AC Sleeper',
    from: 'Bangalore',
    to: 'Chennai',
    departTime: '21:00',
    arrivalTime: '05:00',
    departDate: '10 Dec 2026',
    arrivalDate: '11 Dec 2026',
    duration: '8h',
    departStop: 'Majestic',
    arrivalStop: 'Koyambedu',
    busId: 'B1',
    boardingPointId: 'bp1',
    droppingPointId: 'dp1',
    cancellationPolicy: '0:12:100;12:24:50;24:-1:10',
    rating: 4.2,
    ratingCount: 120,
};

const buildState = (overrides: Record<string, any> = {}) => ({
    reducer: {
        auth: { id: 1, role: 'corporate' },
        busTicket: {
            selectedTripInfo: tripInfo,
            passengers: [
                { id: 1, name: 'Alice', email: 'a@x.com', idType: 'PAN', idNumber: 'P1', seat: 'L1', ticketNumber: '' },
                { id: 2, name: 'Bob', email: 'b@x.com', idType: 'PAN', idNumber: 'P2', seat: 'L2', ticketNumber: '' },
            ],
            selectedSeatData: [
                { seatName: 'L1', fare: 500, ladiesSeat: false },
                { seatName: 'L2', fare: 750.5, ladiesSeat: false },
            ],
            blockKey: 'BLOCK123',
            contactEmail: 'contact@x.com',
            contactPhone: '9999999999',
            ...overrides,
        },
    },
});

const handleGoBack = vi.fn();

describe('ReviewBooking page', () => {
    beforeEach(() => {
        navigateMock.mockReset();
        dispatchMock.mockReset();
        getSurchargeMock.mockReset();
        handleGoBack.mockReset();
        timerMock.mockReset();
        timerMock.mockReturnValue({
            timeRemaining: 300,
            isExpired: false,
            showExpiredModal: false,
            formatTime: (s: number) => `T-${s}`,
            handleGoBack,
        });
        state.current = buildState();
    });

    afterEach(() => {
        vi.clearAllMocks();
    });

    it('renders trip summary, passengers, timer and the total fare from seat data', () => {
        render(<ReviewBooking />);
        expect(screen.getByText('Review Booking')).toBeInTheDocument();
        expect(screen.getByTestId('bus-summary')).toHaveTextContent('Orange Travels|AC Sleeper|Bangalore|Chennai|10 Dec 2026');
        expect(screen.getByTestId('passengers')).toHaveTextContent('Alice,Bob');
        expect(screen.getByText('T-300')).toBeInTheDocument();
        expect(timerMock).toHaveBeenCalledWith(true);
        const total = `₹ ${formatNumberWithLocalString(1250.5)}`;
        expect(screen.getAllByText(total)).toHaveLength(2);
    });

    it('does not navigate back when seat data is present', () => {
        render(<ReviewBooking />);
        expect(navigateMock).not.toHaveBeenCalled();
    });

    it('navigates back when there is no selected seat data', () => {
        state.current = buildState({ selectedSeatData: [] });
        render(<ReviewBooking />);
        expect(navigateMock).toHaveBeenCalledWith(-1);
    });

    it('wires the session expired modal to the timer hook', () => {
        timerMock.mockReturnValue({
            timeRemaining: 0,
            isExpired: true,
            showExpiredModal: true,
            formatTime: () => '00:00',
            handleGoBack,
        });
        render(<ReviewBooking />);
        expect(screen.getByTestId('expired-modal')).toHaveAttribute('data-open', 'true');
        fireEvent.click(screen.getByRole('button', { name: 'expired-go-back' }));
        expect(handleGoBack).toHaveBeenCalled();
    });

    it('fetches the surcharge, stores payment data and navigates to payments on Continue', async () => {
        getSurchargeMock.mockResolvedValue({ surcharge: '25.5' });
        render(<ReviewBooking />);
        fireEvent.click(screen.getByRole('button', { name: /continue/i }));

        await waitFor(() => expect(navigateMock).toHaveBeenCalledWith(paths.dashboard.payments));

        expect(getSurchargeMock).toHaveBeenCalledWith({
            userId: 1,
            userType: 'corporate',
            amount: 1250.5,
            accessKey: accessKeys.busTickets,
        });

        expect(dispatchMock).toHaveBeenCalledWith(setPaymentData({
            title: 'Bill Summary',
            billSummary: [
                { key: 'Service', value: 'Bus Ticket' },
                { key: 'Operator', value: 'Orange Travels' },
                { key: 'Route', value: 'Bangalore → Chennai' },
                { key: 'Date', value: '10 Dec 2026' },
            ],
            paymentSummary: [
                { key: 'Base amount', value: `₹ ${formatNumberWithLocalString(1250.5)}` },
                { key: 'Platform fee (inclusive of GST)', value: `₹ ${formatNumberWithLocalString(25.5)}` },
            ],
            totalAmount: 1276,
            url: 'travel/bus/book',
            payload: {
                blockKey: 'BLOCK123',
                amount: 1250.5,
                accessKey: accessKeys.busTickets,
                couponCode: '',
                couponAmount: 0,
                pgAmount: 1276,
                contactEmail: 'contact@x.com',
                contactPhone: '9999999999',
            },
        } as any));
    });

    it('falls back to a zero platform fee when the surcharge call returns nothing', async () => {
        getSurchargeMock.mockResolvedValue(false);
        render(<ReviewBooking />);
        fireEvent.click(screen.getByRole('button', { name: /continue/i }));
        await waitFor(() => expect(navigateMock).toHaveBeenCalledWith(paths.dashboard.payments));
        const action = dispatchMock.mock.calls.map(c => c[0]).find(a => a.type === setPaymentData.type);
        expect(action.payload.totalAmount).toBe(1250.5);
        expect(action.payload.payload.pgAmount).toBe(1250.5);
    });

    it('opens the cancellation policy drawer with computed charges per slab', async () => {
        render(<ReviewBooking />);
        fireEvent.click(screen.getByRole('button', { name: /view cancellation & refund policy/i }));
        const drawer = await screen.findByRole('dialog');
        expect(within(drawer).getByText('Cancellation Policy')).toBeInTheDocument();
        expect(within(drawer).getByText('0–12 hrs')).toBeInTheDocument();
        expect(within(drawer).getByText('Non-refundable')).toBeInTheDocument();
        expect(within(drawer).getByText('12–24 hrs')).toBeInTheDocument();
        expect(within(drawer).getByText('₹625.25')).toBeInTheDocument();
        expect(within(drawer).getByText('24+ hrs')).toBeInTheDocument();
        expect(within(drawer).getByText('₹125.05')).toBeInTheDocument();
    });

    it('shows a fallback message when the trip has no cancellation policy', async () => {
        state.current = buildState({ selectedTripInfo: { ...tripInfo, cancellationPolicy: '' } });
        render(<ReviewBooking />);
        fireEvent.click(screen.getByRole('button', { name: /view cancellation & refund policy/i }));
        expect(await screen.findByText('Cancellation policy not available for this booking.')).toBeInTheDocument();
    });
});
