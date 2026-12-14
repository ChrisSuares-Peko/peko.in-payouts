import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import BusCard from '../../../components/busList/BusCard';
import type { BusData } from '../../../types/buslist';

const navigateMock = vi.hoisted(() => vi.fn());

vi.mock('react-router-dom', async () => {
    const actual = await vi.importActual<typeof import('react-router-dom')>('react-router-dom');
    return { ...actual, useNavigate: () => navigateMock };
});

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

const makeBus = (overrides: Partial<BusData> = {}): BusData => ({
    id: 'trip-1',
    operator: 'SRS Travels',
    type: 'AC Sleeper',
    rating: 4.2,
    ratings: 1234,
    liveTracking: true,
    departCity: 'Bangalore, Karnataka',
    departTime: '21:00',
    departDate: '15 Mar',
    arrivalCity: 'Chennai, Tamil Nadu',
    arrivalTime: '05:30',
    arrivalDate: '16 Mar',
    duration: '08:30',
    seats: 30,
    single: 5,
    price: 1200,
    originalPrice: 1500,
    isAC: true,
    isSleeper: true,
    isSeater: false,
    hasFreeCancellation: false,
    bpDpSeatLayout: true,
    amenities: ['WiFi', 'Charging Point', 'Blankets', 'Water Bottle', 'Snacks'],
    cancellationPolicy: '0:12:100;12:-1:25',
    ...overrides,
});

const originalMatchMedia = window.matchMedia;
const originalFetch = globalThis.fetch;

describe('BusCard', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        setMatchMedia(true);
    });

    afterEach(() => {
        window.matchMedia = originalMatchMedia;
        globalThis.fetch = originalFetch;
    });

    describe('desktop layout', () => {
        it('renders operator, type, route, times and prices', () => {
            render(<BusCard bus={makeBus()} />);

            expect(screen.getByText('SRS Travels')).toBeInTheDocument();
            expect(screen.getByText('- AC Sleeper')).toBeInTheDocument();
            expect(screen.getByText('Bangalore')).toBeInTheDocument();
            expect(screen.getByText('Chennai')).toBeInTheDocument();
            expect(screen.getByText('21:00')).toBeInTheDocument();
            expect(screen.getByText('05:30')).toBeInTheDocument();
            expect(screen.getByText('₹1,200.00')).toBeInTheDocument();
            expect(screen.getByText('₹1,500.00')).toBeInTheDocument();
            expect(screen.getByText('(1,234 reviews)')).toBeInTheDocument();
            expect(screen.queryByText('Onwards')).not.toBeInTheDocument();
        });

        it('renders the duration split into value and unit parts', () => {
            render(<BusCard bus={makeBus()} />);

            const eight = screen.getByText(/^8\s?$/);
            expect(eight).toHaveStyle({ fontWeight: '600' });
            expect(eight.parentElement).toHaveTextContent('8 hr 30 min');
        });

        it('hides the strike-through price when there is no discount', () => {
            render(<BusCard bus={makeBus({ originalPrice: 1200 })} />);

            expect(screen.getAllByText('₹1,200.00')).toHaveLength(1);
            expect(screen.queryByText('₹1,500.00')).not.toBeInTheDocument();
        });

        it('hides the rating block when the bus has no rating', () => {
            render(<BusCard bus={makeBus({ rating: 0 })} />);

            expect(screen.queryByText(/reviews\)/)).not.toBeInTheDocument();
        });

        it('omits the type suffix when the bus type is empty', () => {
            render(<BusCard bus={makeBus({ type: '' })} />);

            expect(screen.queryByText(/^- /)).not.toBeInTheDocument();
        });

        it('lists live tracking and every amenity in the bottom strip', () => {
            render(<BusCard bus={makeBus()} />);

            expect(screen.getByText('Live tracking')).toBeInTheDocument();
            ['WiFi', 'Charging Point', 'Blankets', 'Water Bottle', 'Snacks'].forEach(a =>
                expect(screen.getByText(a)).toBeInTheDocument(),
            );
            // one separator after live tracking and one between each pair of amenities
            expect(screen.getAllByText('|')).toHaveLength(5);
        });

        it('navigates to seat selection with the trip details as query params', () => {
            render(<BusCard bus={makeBus()} />);

            fireEvent.click(screen.getByRole('button', { name: 'Book Now' }));

            expect(navigateMock).toHaveBeenCalledTimes(1);
            const url = navigateMock.mock.calls[0][0] as string;
            const [path, query] = url.split('?');
            expect(path).toBe('/corporate-travel/bus/search-results/seat-selection-and-bus-details');
            const params = new URLSearchParams(query);
            expect(Object.fromEntries(params)).toEqual({
                busId: 'trip-1',
                operator: 'SRS Travels',
                type: 'AC Sleeper',
                from: 'Bangalore, Karnataka',
                to: 'Chennai, Tamil Nadu',
                departTime: '21:00',
                arrivalTime: '05:30',
                duration: '08:30',
                date: '15 Mar',
                price: '1200',
                bpDpSeatLayout: 'true',
            });
        });

        it('opens the cancellation policy drawer with parsed rows', () => {
            render(<BusCard bus={makeBus()} />);

            fireEvent.click(screen.getByText('Cancellation Policy'));

            expect(screen.getByText('0–12 hrs')).toBeInTheDocument();
            expect(screen.getByText('Non-refundable')).toBeInTheDocument();
            expect(screen.getByText('12+ hrs')).toBeInTheDocument();
            expect(screen.getByText('25% of fare')).toBeInTheDocument();
        });

        it('shows a fallback in the drawer when the policy cannot be parsed', () => {
            render(<BusCard bus={makeBus({ cancellationPolicy: undefined })} />);

            fireEvent.click(screen.getByText('Cancellation Policy'));

            expect(screen.getByText('Cancellation policy not available for this bus.')).toBeInTheDocument();
        });

        it('moves the policy link next to the price when there are no amenities or live tracking', () => {
            render(<BusCard bus={makeBus({ amenities: [], liveTracking: false })} />);

            expect(screen.queryByText('Live tracking')).not.toBeInTheDocument();
            expect(screen.queryByText('|')).not.toBeInTheDocument();
            const link = screen.getByText('Cancellation Policy');
            expect(link.parentElement).toContainElement(screen.getByRole('button', { name: 'Book Now' }));

            fireEvent.click(link);
            expect(screen.getByText('Non-refundable')).toBeInTheDocument();
        });

        it('shows the bottom strip without separators when only live tracking is available', () => {
            render(<BusCard bus={makeBus({ amenities: [] })} />);

            expect(screen.getByText('Live tracking')).toBeInTheDocument();
            expect(screen.queryByText('|')).not.toBeInTheDocument();
            expect(screen.getAllByText('Cancellation Policy')).toHaveLength(1);
        });
    });

    describe('thumbnail', () => {
        it('loads the first bus image from the metadata url', async () => {
            const fetchMock = vi.fn().mockResolvedValue({
                json: () => Promise.resolve({ bus_image_metadatas: [{ image_url: 'https://img/bus1.jpg' }, { url: 'https://img/bus2.jpg' }] }),
            });
            globalThis.fetch = fetchMock as any;
            render(<BusCard bus={makeBus({ imagesMetadataUrl: 'https://meta', busImageCount: '2' })} />);

            await waitFor(() => expect(screen.getByAltText('bus')).toHaveAttribute('src', 'https://img/bus1.jpg'));
            expect(fetchMock).toHaveBeenCalledWith('https://meta');
        });

        it('supports array and images[] metadata shapes', async () => {
            globalThis.fetch = vi.fn().mockResolvedValue({
                json: () => Promise.resolve(['https://img/a.jpg']),
            }) as any;
            const { unmount } = render(<BusCard bus={makeBus({ imagesMetadataUrl: 'https://meta', busImageCount: '1' })} />);
            await waitFor(() => expect(screen.getByAltText('bus')).toHaveAttribute('src', 'https://img/a.jpg'));
            unmount();

            globalThis.fetch = vi.fn().mockResolvedValue({
                json: () => Promise.resolve({ images: [{ url: 'https://img/b.jpg' }] }),
            }) as any;
            render(<BusCard bus={makeBus({ imagesMetadataUrl: 'https://meta', busImageCount: '1' })} />);
            await waitFor(() => expect(screen.getByAltText('bus')).toHaveAttribute('src', 'https://img/b.jpg'));
        });

        it('does not fetch when the image count is zero', () => {
            const fetchMock = vi.fn();
            globalThis.fetch = fetchMock as any;
            render(<BusCard bus={makeBus({ imagesMetadataUrl: 'https://meta', busImageCount: '0' })} />);

            expect(fetchMock).not.toHaveBeenCalled();
            expect(screen.getByAltText('bus')).not.toHaveAttribute('src', expect.stringContaining('https://'));
        });

        it('falls back to the icon when the image fails to load', async () => {
            globalThis.fetch = vi.fn().mockResolvedValue({
                json: () => Promise.resolve(['https://img/broken.jpg']),
            }) as any;
            render(<BusCard bus={makeBus({ imagesMetadataUrl: 'https://meta', busImageCount: '1' })} />);
            await waitFor(() => expect(screen.getByAltText('bus')).toHaveAttribute('src', 'https://img/broken.jpg'));

            fireEvent.error(screen.getByAltText('bus'));

            expect(screen.getByAltText('bus')).not.toHaveAttribute('src', 'https://img/broken.jpg');
        });

        it('keeps the icon when the metadata request fails', async () => {
            const fetchMock = vi.fn().mockRejectedValue(new Error('network'));
            globalThis.fetch = fetchMock as any;
            render(<BusCard bus={makeBus({ imagesMetadataUrl: 'https://meta', busImageCount: '1' })} />);

            await waitFor(() => expect(fetchMock).toHaveBeenCalled());
            expect(screen.getByAltText('bus')).not.toHaveAttribute('src', expect.stringContaining('https://'));
        });
    });

    describe('mobile layout', () => {
        beforeEach(() => setMatchMedia(false));

        it('renders the compact card with price, onwards label and rating count', () => {
            render(<BusCard bus={makeBus()} />);

            expect(screen.getByText('SRS Travels')).toBeInTheDocument();
            expect(screen.getByText('AC Sleeper')).toBeInTheDocument();
            expect(screen.getByText('₹1,200.00')).toBeInTheDocument();
            expect(screen.getByText('₹1,500.00')).toBeInTheDocument();
            expect(screen.getByText('Onwards')).toBeInTheDocument();
            expect(screen.getByText('4.2')).toBeInTheDocument();
            expect(screen.getByText('1,234 ratings')).toBeInTheDocument();
            expect(screen.queryByText('Cancellation Policy')).not.toBeInTheDocument();
        });

        it('shows seat counts, live tracking and the first three amenities with a "+N more" chip', () => {
            render(<BusCard bus={makeBus()} />);

            expect(screen.getByText('30 seats')).toBeInTheDocument();
            expect(screen.getByText('5 single')).toBeInTheDocument();
            expect(screen.getByText('Live tracking')).toBeInTheDocument();
            expect(screen.getByText('WiFi')).toBeInTheDocument();
            expect(screen.getByText('Blankets')).toBeInTheDocument();
            expect(screen.queryByText('Water Bottle')).not.toBeInTheDocument();
            expect(screen.getByText('+2 more')).toBeInTheDocument();
        });

        it('hides rating, seats, tracking and amenities when absent', () => {
            render(
                <BusCard bus={makeBus({ rating: 0, seats: 0, single: 0, liveTracking: false, amenities: ['WiFi'], originalPrice: 0 })} />,
            );

            expect(screen.queryByText(/ratings$/)).not.toBeInTheDocument();
            expect(screen.queryByText(/seats$/)).not.toBeInTheDocument();
            expect(screen.queryByText(/single$/)).not.toBeInTheDocument();
            expect(screen.queryByText('Live tracking')).not.toBeInTheDocument();
            expect(screen.queryByText(/more$/)).not.toBeInTheDocument();
            expect(screen.queryByText('₹0.00')).not.toBeInTheDocument();
        });

        it('shows only the single-seat count when no regular seats remain', () => {
            render(<BusCard bus={makeBus({ seats: 0, single: 2 })} />);

            expect(screen.queryByText('0 seats')).not.toBeInTheDocument();
            expect(screen.getByText('2 single')).toBeInTheDocument();
        });

        it('navigates to seat selection from Book Now', () => {
            render(<BusCard bus={makeBus()} />);

            fireEvent.click(screen.getByRole('button', { name: 'Book Now' }));

            expect(navigateMock).toHaveBeenCalledWith(
                expect.stringMatching(/^\/corporate-travel\/bus\/search-results\/seat-selection-and-bus-details\?busId=trip-1&/),
            );
        });
    });
});
