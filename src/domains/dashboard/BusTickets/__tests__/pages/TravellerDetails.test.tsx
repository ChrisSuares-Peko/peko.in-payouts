import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { paths } from '@src/routes/paths';
import { showToast } from '@src/slices/apiSlice';

import TravellerDetails from '../../pages/TravellerDetails';
import {
    setBlockData,
    setContactDetails,
    setPassengers,
    setSelectedSeatData,
    setSelectedSeats,
    setTravellerForms,
} from '../../slices/busTicketSlice';

const { navigateMock, dispatchMock, blockMock, state, forms } = vi.hoisted(() => ({
    navigateMock: vi.fn(),
    dispatchMock: vi.fn(),
    blockMock: vi.fn(),
    state: { current: {} as any, blocking: false },
    forms: {
        travellers: [] as any[],
        contact: null as any,
        gst: null as any,
    },
}));

vi.mock('@src/hooks/store', () => ({
    useAppSelector: (sel: any) => sel(state.current),
    useAppDispatch: () => dispatchMock,
}));

vi.mock('react-router-dom', async () => ({
    ...(await vi.importActual<any>('react-router-dom')),
    useNavigate: () => navigateMock,
}));

vi.mock('../../hooks/useBlockTicketApi', () => ({
    default: () => ({ block: blockMock, isLoading: state.blocking }),
}));

vi.mock('../../components/reviewBooking/BusSummaryCard', () => ({
    default: (props: any) => (
        <div data-testid="bus-summary">
            {props.operator}|{props.busType}|{props.departStop}|{props.arrivalStop}|{props.departDate}
        </div>
    ),
}));

vi.mock('../../components/travellerDetails/TravellerCard', () => ({
    default: ({ seatNumber, passengerNumber, formRef, savedValues, onUseSameContact }: any) => {
         
        formRef.current = forms.travellers[passengerNumber - 1] ?? null;
        return (
            <div data-testid="traveller-card">
                <span>seat:{seatNumber}</span>
                <span>pax:{passengerNumber}</span>
                <span>saved:{savedValues?.firstName ?? 'none'}</span>
                {onUseSameContact && (
                    <button type="button" onClick={() => onUseSameContact('8888888888', 'same@x.com')}>
                        use-same-{passengerNumber}
                    </button>
                )}
            </div>
        );
    },
}));

vi.mock('../../components/travellerDetails/ContactDetails', () => ({
    default: ({ formRef }: any) => {
         
        formRef.current = forms.contact;
        return <div data-testid="contact-details" />;
    },
}));

vi.mock('../../components/travellerDetails/GSTDetails', () => ({
    default: ({ formRef }: any) => {
         
        formRef.current = forms.gst;
        return <div data-testid="gst-details" />;
    },
}));

vi.mock('../../components/travellerDetails/ProceedSidebar', () => ({
    default: ({ onProceed, loading }: any) => (
        <button type="button" data-loading={String(loading)} onClick={onProceed}>
            proceed
        </button>
    ),
}));

const makeForm = (values: Record<string, any>, errors: Record<string, any> = {}) => ({
    values,
    validateForm: vi.fn().mockResolvedValue(errors),
    submitForm: vi.fn().mockResolvedValue(undefined),
    setFieldValue: vi.fn(),
    setFieldTouched: vi.fn(),
});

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
    cancellationPolicy: '',
    rating: 4,
    ratingCount: 10,
};

const buildState = (overrides: Record<string, any> = {}) => ({
    reducer: {
        auth: { id: 1, role: 'corporate' },
        busTicket: {
            selectedSeats: ['L1', 'L2'],
            selectedSeatData: [
                { seatName: 'L1', fare: 500, ladiesSeat: false },
                { seatName: 'L2', fare: 600, ladiesSeat: true },
            ],
            selectedTripInfo: tripInfo,
            travellerForms: [],
            blockKey: '',
            blockTime: 480,
            blockInitiatedAt: null,
            ...overrides,
        },
    },
});

const alice = {
    firstName: 'Alice', lastName: 'Smith', dob: '1990-06-15', gender: 'female', countryCode: '+91',
    phone: '9000000001', email: 'alice@x.com', idType: 'PAN', idNumber: 'ABCDE1234F', address: 'Addr 1', employee: 'E1',
};
const bob = {
    firstName: 'Bob', lastName: 'Jones', dob: '2000-01-01', gender: 'male', countryCode: '+91',
    phone: '9000000002', email: 'bob@x.com', idType: 'Passport', idNumber: 'P1234567', address: 'Addr 2', employee: '',
};

const reviewUrl = `${paths.dashboard.corporateTravel}/${paths.bus.index}/${paths.bus.results}/${paths.bus.seatSelection}/${paths.bus.traveller}/${paths.bus.review}`;

const clickProceed = async () => {
    await act(async () => {
        fireEvent.click(screen.getByRole('button', { name: 'proceed' }));
    });
};

const dispatchedTypes = () => dispatchMock.mock.calls.map(c => c[0]?.type);

describe('TravellerDetails page', () => {
    beforeEach(() => {
        vi.useFakeTimers({ toFake: ['Date'] });
        vi.setSystemTime(new Date('2026-12-07T10:00:00Z'));
        navigateMock.mockReset();
        dispatchMock.mockReset();
        blockMock.mockReset();
        state.current = buildState();
        state.blocking = false;
        forms.travellers = [makeForm(alice), makeForm(bob)];
        forms.contact = makeForm({ phone: '7777777777', email: 'contact@x.com' });
        forms.gst = null;
    });

    afterEach(() => {
        vi.useRealTimers();
    });

    it('renders the trip summary and one traveller card per selected seat', () => {
        render(<TravellerDetails />);
        expect(screen.getByTestId('bus-summary')).toHaveTextContent('Orange Travels|AC Sleeper|Bangalore|Chennai|10 Dec 2026');
        const cards = screen.getAllByTestId('traveller-card');
        expect(cards).toHaveLength(2);
        expect(cards[0]).toHaveTextContent('seat:L1');
        expect(cards[0]).toHaveTextContent('pax:1');
        expect(cards[1]).toHaveTextContent('seat:L2');
        expect(cards[1]).toHaveTextContent('pax:2');
        expect(screen.getByText('Traveller Details')).toBeInTheDocument();
        expect(screen.getByText('Contact Details')).toBeInTheDocument();
    });

    it('passes previously saved form values to each traveller card', () => {
        state.current = buildState({ travellerForms: [alice, bob] });
        render(<TravellerDetails />);
        const cards = screen.getAllByTestId('traveller-card');
        expect(cards[0]).toHaveTextContent('saved:Alice');
        expect(cards[1]).toHaveTextContent('saved:Bob');
    });

    it('only offers "use same contact" on the first traveller and copies it into the contact form', () => {
        render(<TravellerDetails />);
        expect(screen.queryByRole('button', { name: 'use-same-2' })).not.toBeInTheDocument();
        fireEvent.click(screen.getByRole('button', { name: 'use-same-1' }));
        expect(forms.contact.setFieldValue).toHaveBeenCalledWith('phone', '8888888888');
        expect(forms.contact.setFieldValue).toHaveBeenCalledWith('email', 'same@x.com');
        expect(forms.contact.setFieldTouched).toHaveBeenCalledWith('phone', false);
        expect(forms.contact.setFieldTouched).toHaveBeenCalledWith('email', false);
    });

    it('reflects the blocking state on the proceed button', () => {
        state.blocking = true;
        render(<TravellerDetails />);
        expect(screen.getByRole('button', { name: 'proceed' })).toHaveAttribute('data-loading', 'true');
    });

    it('does not dispatch or block when any form has validation errors', async () => {
        forms.travellers = [makeForm(alice, { firstName: 'Required' }), makeForm(bob)];
        render(<TravellerDetails />);
        await clickProceed();
        expect(forms.travellers[0].validateForm).toHaveBeenCalled();
        expect(forms.travellers[0].submitForm).toHaveBeenCalled();
        expect(forms.contact.validateForm).toHaveBeenCalled();
        expect(blockMock).not.toHaveBeenCalled();
        expect(dispatchMock).not.toHaveBeenCalled();
        expect(navigateMock).not.toHaveBeenCalled();
    });

    it('validates the GST form too when present and stops on its errors', async () => {
        forms.gst = makeForm({ gstin: '' }, { gstin: 'Invalid' });
        render(<TravellerDetails />);
        await clickProceed();
        expect(forms.gst.validateForm).toHaveBeenCalled();
        expect(blockMock).not.toHaveBeenCalled();
    });

    it('shows an error toast when two passengers share the same ID type and number', async () => {
        forms.travellers = [makeForm(alice), makeForm({ ...bob, idType: 'pan', idNumber: 'abcde1234f' })];
        render(<TravellerDetails />);
        await clickProceed();
        expect(dispatchMock).toHaveBeenCalledWith(showToast({
            variant: 'error',
            description: 'Two or more passengers cannot have the same ID type and ID number.',
        } as any));
        expect(blockMock).not.toHaveBeenCalled();
        expect(navigateMock).not.toHaveBeenCalled();
    });

    it('saves forms, passengers and contact, blocks the seats and navigates to review', async () => {
        blockMock.mockResolvedValue({ data: { blockKey: 'BK1', blockTime: 10 } });
        render(<TravellerDetails />);
        await clickProceed();

        expect(dispatchMock).toHaveBeenCalledWith(setTravellerForms([alice, bob]));
        expect(dispatchMock).toHaveBeenCalledWith(setPassengers([
            { id: 1, name: 'Alice Smith', email: 'alice@x.com', idType: 'PAN', idNumber: 'ABCDE1234F', seat: 'L1', ticketNumber: '' },
            { id: 2, name: 'Bob Jones', email: 'bob@x.com', idType: 'Passport', idNumber: 'P1234567', seat: 'L2', ticketNumber: '' },
        ]));
        expect(dispatchMock).toHaveBeenCalledWith(setContactDetails({ contactPhone: '7777777777', contactEmail: 'contact@x.com' }));

        expect(blockMock).toHaveBeenCalledTimes(1);
        expect(blockMock).toHaveBeenCalledWith([
            {
                seatName: 'L1',
                fare: 500,
                ladiesSeat: 'false',
                passenger: {
                    name: 'Alice Smith', age: 36, mobile: 9000000001, title: 'Ms', email: 'alice@x.com', gender: 'FEMALE',
                    idType: 'PAN', idNumber: 'ABCDE1234F', address: 'Addr 1', primary: 'true',
                },
            },
            {
                seatName: 'L2',
                fare: 600,
                ladiesSeat: 'true',
                passenger: {
                    name: 'Bob Jones', age: 26, mobile: 9000000002, title: 'Mr', email: 'bob@x.com', gender: 'MALE',
                    idType: 'Passport', idNumber: 'P1234567', address: 'Addr 2', primary: 'false',
                },
            },
        ]);

        await waitFor(() => expect(navigateMock).toHaveBeenCalledWith(reviewUrl));
        const blockAction = dispatchMock.mock.calls.map(c => c[0]).find(a => a.type === setBlockData.type);
        expect(blockAction.payload).toEqual({ blockKey: 'BK1', blockTime: 600 });
    });

    it('defaults blockTime to 8 minutes when the block response has none', async () => {
        blockMock.mockResolvedValue({ data: { blockKey: 'BK2' } });
        render(<TravellerDetails />);
        await clickProceed();
        const blockAction = dispatchMock.mock.calls.map(c => c[0]).find(a => a.type === setBlockData.type);
        expect(blockAction.payload).toEqual({ blockKey: 'BK2', blockTime: 480 });
    });

    it('re-uses an unexpired block and skips the block call', async () => {
        state.current = buildState({
            blockKey: 'EXISTING',
            blockTime: 480,
            blockInitiatedAt: new Date('2026-12-07T09:58:00Z').toISOString(),
        });
        render(<TravellerDetails />);
        await clickProceed();
        expect(blockMock).not.toHaveBeenCalled();
        expect(navigateMock).toHaveBeenCalledWith(reviewUrl);
        expect(dispatchedTypes()).toContain(setPassengers.type);
        expect(dispatchedTypes()).not.toContain(setBlockData.type);
    });

    it('blocks again when the previous block has expired', async () => {
        state.current = buildState({
            blockKey: 'OLD',
            blockTime: 480,
            blockInitiatedAt: new Date('2026-12-07T09:00:00Z').toISOString(),
        });
        blockMock.mockResolvedValue({ data: { blockKey: 'NEW', blockTime: 8 } });
        render(<TravellerDetails />);
        await clickProceed();
        expect(blockMock).toHaveBeenCalledTimes(1);
        await waitFor(() => expect(navigateMock).toHaveBeenCalledWith(reviewUrl));
    });

    it('on seat-unavailable error (001) shows a toast, clears seats and goes back', async () => {
        blockMock.mockResolvedValue({ data: null, error: 'Seat already booked', responseCode: '001' });
        render(<TravellerDetails />);
        await clickProceed();
        expect(dispatchMock).toHaveBeenCalledWith(showToast({ variant: 'error', description: 'Seat already booked' } as any));
        expect(dispatchMock).toHaveBeenCalledWith(setSelectedSeats([]));
        expect(dispatchMock).toHaveBeenCalledWith(setSelectedSeatData([]));
        expect(navigateMock).toHaveBeenCalledWith(-1);
        expect(dispatchedTypes()).not.toContain(setBlockData.type);
    });

    it('on other block errors only shows a toast and stays on the page', async () => {
        blockMock.mockResolvedValue({ data: null, error: 'Something went wrong', responseCode: '500' });
        render(<TravellerDetails />);
        await clickProceed();
        expect(dispatchMock).toHaveBeenCalledWith(showToast({ variant: 'error', description: 'Something went wrong' } as any));
        expect(dispatchedTypes()).not.toContain(setSelectedSeats.type);
        expect(navigateMock).not.toHaveBeenCalled();
    });

    it('does nothing further when block returns no data and no error', async () => {
        blockMock.mockResolvedValue({ data: null });
        render(<TravellerDetails />);
        await clickProceed();
        expect(dispatchedTypes()).not.toContain(setBlockData.type);
        expect(navigateMock).not.toHaveBeenCalled();
    });

    it('does not render a fabricated placeholder seat when no seats are selected', () => {
        // With no seats in the store the page currently invents seat "U9" (fare 0) and lets the
        // user block it. It should not present a seat the user never selected.
        state.current = buildState({ selectedSeats: [], selectedSeatData: [] });
        render(<TravellerDetails />);
        expect(screen.queryByText('seat:U9')).not.toBeInTheDocument();
    });
});
