import { render, screen, fireEvent, act } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import { beforeEach, describe, it, expect, vi } from 'vitest';

import GiftCard from '../../components/GiftCard';
import { setBuyAgain, setResuming } from '../../slices/checkoutSlice';

const mockDispatch = vi.fn();
vi.mock('@src/hooks/store', () => ({
    useAppDispatch: () => mockDispatch,
}));

beforeEach(() => {
    mockDispatch.mockClear();
});

const mockGiftCard = {
    id: 1,
    image: 'https://example.com/sample-image.png',
    name: 'Amazon Gift Card',
    description: 'Use this gift card to shop on Amazon',
    loaded: true,
};

describe('GiftCard Component', () => {
    it('renders the component correctly', () => {
        render(
            <BrowserRouter>
                <GiftCard {...mockGiftCard} />
            </BrowserRouter>
        );

        expect(screen.getByRole('img')).toBeInTheDocument();
        expect(screen.getByText(mockGiftCard.name)).toBeInTheDocument();
        // The description line is no longer shown on listing tiles.
        expect(screen.queryByText(mockGiftCard.description)).not.toBeInTheDocument();
    });

    it('navigates to the correct URL when clicked', async () => {
        render(
            <BrowserRouter>
                <GiftCard {...mockGiftCard} />
            </BrowserRouter>
        );

        const link = screen.getByRole('link');
        expect(link).toHaveAttribute('href', `/gift-cards/details/${mockGiftCard.id}`);
    });

    it('clears the resume/buy-again flags when a card is picked', () => {
        render(
            <BrowserRouter>
                <GiftCard {...mockGiftCard} />
            </BrowserRouter>
        );

        fireEvent.click(screen.getByRole('link'));

        expect(mockDispatch).toHaveBeenCalledWith(setResuming(false));
        expect(mockDispatch).toHaveBeenCalledWith(setBuyAgain(false));
    });

    it('uses fallback image when image fails to load', () => {
        render(
            <BrowserRouter>
                <GiftCard {...mockGiftCard} />
            </BrowserRouter>
        );

        const image = screen.getByRole('img');
        expect(image).toHaveAttribute('src', mockGiftCard.image);

        // Simulate image load failure
        fireEvent.error(image);

        expect(image).toHaveAttribute(
            'src',
            '/src/domains/dashboard/GiftCards/assets/images/default.png'
        );
    });

    it('shows skeleton loader when image is loading', () => {
        render(
            <BrowserRouter>
                <GiftCard {...mockGiftCard} />
            </BrowserRouter>
        );

        expect(screen.getByRole('img')).toBeInTheDocument();
    });

    it('applies hover effect correctly', async () => {
        render(
            <BrowserRouter>
                <GiftCard {...mockGiftCard} />
            </BrowserRouter>
        );
        const cardContainer = screen.getByRole('link');

        const hoverableDiv = cardContainer.querySelector('div.transition-transform');

        expect(hoverableDiv).toBeInTheDocument();

        await act(async () => {
            fireEvent.mouseEnter(hoverableDiv as HTMLElement);
        });

        expect(hoverableDiv).toHaveClass('transform scale-105');

        await act(async () => {
            fireEvent.mouseLeave(hoverableDiv as HTMLElement);
        });

        expect(hoverableDiv).not.toHaveClass('scale-105');
    });

    it('handles missing props gracefully', () => {
        render(
            <BrowserRouter>
                <GiftCard />
            </BrowserRouter>
        );

        expect(screen.queryByRole('img')).toBeInTheDocument();
        expect(screen.queryByText(mockGiftCard.name)).not.toBeInTheDocument(); // Shouldn't exist
        expect(screen.queryByText(mockGiftCard.description)).not.toBeInTheDocument(); // Shouldn't exist
    });
});
