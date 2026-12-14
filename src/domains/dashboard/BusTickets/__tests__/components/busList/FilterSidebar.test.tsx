import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import FilterSidebar from '../../../components/busList/FilterSidebar';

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

type Props = Parameters<typeof FilterSidebar>[0];

const makeProps = (overrides: Partial<Props> = {}): Props => ({
    busTypeFilters: ['AC', 'Non AC', 'Sleeper'],
    activeFilters: [],
    onToggleFilter: vi.fn(),
    priceRange: [500, 2500],
    onPriceChange: vi.fn(),
    minPrice: 500,
    maxPrice: 2500,
    bestOption: null,
    onBestOption: vi.fn(),
    bestOptionDetails: { cheapest: '₹500 onwards', fastest: '6 hr 10 min' },
    selectedDeparture: [],
    onToggleDeparture: vi.fn(),
    departureCounts: { Morning: 3, Night: 7 },
    availableAmenities: ['WiFi', 'Blankets'],
    selectedAmenities: ['Blankets'],
    onToggleAmenity: vi.fn(),
    onReset: vi.fn(),
    ...overrides,
});

const originalMatchMedia = window.matchMedia;

describe('FilterSidebar', () => {
    afterEach(() => {
        window.matchMedia = originalMatchMedia;
    });

    describe('desktop', () => {
        beforeEach(() => setMatchMedia(true));

        it('renders the header with a Reset link that calls onReset', () => {
            const props = makeProps();
            render(<FilterSidebar {...props} />);

            expect(screen.getByText('Filter')).toBeInTheDocument();
            fireEvent.click(screen.getByText('Reset'));
            expect(props.onReset).toHaveBeenCalledTimes(1);
        });

        it('renders a pill per bus type and toggles it on click', () => {
            const props = makeProps({ activeFilters: ['AC'] });
            render(<FilterSidebar {...props} />);

            expect(screen.getByRole('button', { name: 'AC' })).toHaveStyle({ background: 'rgba(255,79,79,0.08)' });
            expect(screen.getByRole('button', { name: 'Sleeper' })).toHaveStyle({ background: 'white' });

            fireEvent.click(screen.getByRole('button', { name: 'Sleeper' }));
            expect(props.onToggleFilter).toHaveBeenCalledWith('Sleeper');
        });

        it('shows the current price range formatted in INR', () => {
            render(<FilterSidebar {...makeProps({ priceRange: [750, 12500] })} />);

            expect(screen.getByText('₹ 750.00')).toBeInTheDocument();
            expect(screen.getByText('₹ 12,500.00')).toBeInTheDocument();
        });

        it('reports price slider changes via onPriceChange', () => {
            const props = makeProps();
            render(<FilterSidebar {...props} />);

            const [minHandle] = screen.getAllByRole('slider');
            fireEvent.keyDown(minHandle, { key: 'ArrowRight', keyCode: 39, which: 39 });

            expect(props.onPriceChange).toHaveBeenCalledWith([501, 2500]);
        });

        it('shows best options with their detail text', () => {
            render(<FilterSidebar {...makeProps()} />);

            expect(screen.getByText('Cheapest')).toBeInTheDocument();
            expect(screen.getByText('₹500 onwards')).toBeInTheDocument();
            expect(screen.getByText('Earliest')).toBeInTheDocument();
            expect(screen.getByText('Fastest')).toBeInTheDocument();
            expect(screen.getByText('6 hr 10 min')).toBeInTheDocument();
        });

        it('selects a best option when inactive', () => {
            const props = makeProps();
            render(<FilterSidebar {...props} />);

            fireEvent.click(screen.getByText('Earliest'));

            expect(props.onBestOption).toHaveBeenCalledWith('earliest');
        });

        it('clears the best option when the active one is clicked again', () => {
            const props = makeProps({ bestOption: 'cheapest' });
            render(<FilterSidebar {...props} />);

            fireEvent.click(screen.getByText('Cheapest'));

            expect(props.onBestOption).toHaveBeenCalledWith(null);
        });

        it('renders departure slots with counts and toggles a slot', () => {
            const props = makeProps({ selectedDeparture: ['Night'] });
            render(<FilterSidebar {...props} />);

            expect(screen.getByText('00:00 - 11:59')).toBeInTheDocument();
            expect(screen.getByText('3 buses')).toBeInTheDocument();
            expect(screen.getByText('7 buses')).toBeInTheDocument();
            // no count supplied for Noon / Afternoon
            expect(screen.getAllByText(/buses$/)).toHaveLength(2);

            fireEvent.click(screen.getByText('Afternoon'));
            expect(props.onToggleDeparture).toHaveBeenCalledWith('Afternoon');
        });

        it('renders amenity checkboxes reflecting selection and toggles them', () => {
            const props = makeProps();
            render(<FilterSidebar {...props} />);

            expect(screen.getByText('Amenities')).toBeInTheDocument();
            const boxes = screen.getAllByRole('checkbox');
            expect(boxes).toHaveLength(2);
            expect(boxes[0]).not.toBeChecked();
            expect(boxes[1]).toBeChecked();

            fireEvent.click(boxes[0]);
            expect(props.onToggleAmenity).toHaveBeenCalledWith('WiFi');
        });

        it('hides the amenities section when none are available', () => {
            render(<FilterSidebar {...makeProps({ availableAmenities: [] })} />);

            expect(screen.queryByText('Amenities')).not.toBeInTheDocument();
            expect(screen.queryAllByRole('checkbox')).toHaveLength(0);
        });
    });

    describe('mobile', () => {
        beforeEach(() => setMatchMedia(false));

        it('renders a collapsed "Filters" panel without Reset when nothing is active', () => {
            render(<FilterSidebar {...makeProps()} />);

            expect(screen.getByText('Filters')).toBeInTheDocument();
            expect(screen.queryByText('Reset')).not.toBeInTheDocument();
            expect(screen.queryByText('Best option')).not.toBeInTheDocument();
        });

        it('shows the active count (bus types + departure slots) and a Reset link', () => {
            const props = makeProps({ activeFilters: ['AC', 'Sleeper'], selectedDeparture: ['Morning'] });
            render(<FilterSidebar {...props} />);

            expect(screen.getByText('Filters (3 active)')).toBeInTheDocument();
            fireEvent.click(screen.getByText('Reset'));
            expect(props.onReset).toHaveBeenCalledTimes(1);
            // Reset must not toggle the collapse open
            expect(screen.queryByText('Best option')).not.toBeInTheDocument();
        });

        it('expands to show the filter body when the header is clicked', () => {
            const props = makeProps();
            render(<FilterSidebar {...props} />);

            fireEvent.click(screen.getByText('Filters'));

            expect(screen.getByText('Best option')).toBeInTheDocument();
            fireEvent.click(screen.getByRole('button', { name: 'Non AC' }));
            expect(props.onToggleFilter).toHaveBeenCalledWith('Non AC');
        });
    });
});
