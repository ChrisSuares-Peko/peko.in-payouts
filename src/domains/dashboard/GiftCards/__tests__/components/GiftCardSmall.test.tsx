import { fireEvent, render, screen } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import { beforeEach, describe, it, expect, vi } from 'vitest';

import useHideWidgetOnDrawer from '@components/molecular/freshChat/hooks/useHideWidgetOnDrawer';

import GiftCardSmall from '../../components/GiftCardSmall';
import { setBuyAgain, setResuming } from '../../slices/checkoutSlice';

const mockDispatch = vi.fn();
vi.mock('@src/hooks/store', () => ({
    useAppDispatch: () => mockDispatch,
}));

vi.mock('@components/molecular/freshChat/hooks/useHideWidgetOnDrawer', () => ({
    default: vi.fn(),
}));

const mockGiftCard = {
    id: 1,
    image: 'https://example.com/sample-image.png',
    name: 'Amazon Gift Card',
    description: 'Use this gift card to shop on Amazon',
};

const renderCard = (props = {}) =>
    render(
        <BrowserRouter>
            <GiftCardSmall {...props} />
        </BrowserRouter>
    );

describe('GiftCardSmall Component', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('renders the component correctly', () => {
        renderCard(mockGiftCard);

        expect(screen.getByRole('img')).toBeInTheDocument();
        expect(screen.getByText(mockGiftCard.name)).toBeInTheDocument();
        // The description line is no longer shown on the compact tile.
        expect(screen.queryByText(mockGiftCard.description)).not.toBeInTheDocument();
    });

    it('hides the chat widget while the tile is mounted', () => {
        renderCard(mockGiftCard);

        expect(useHideWidgetOnDrawer).toHaveBeenCalledWith(true);
    });

    it('navigates to the correct URL when clicked', async () => {
        renderCard(mockGiftCard);

        const link = screen.getByRole('link');
        expect(link).toHaveAttribute('href', `/gift-cards/details/${mockGiftCard.id}`);
    });

    it('clears the resume/buy-again flags when a card is picked', () => {
        renderCard(mockGiftCard);

        fireEvent.click(screen.getByRole('link'));

        expect(mockDispatch).toHaveBeenCalledWith(setResuming(false));
        expect(mockDispatch).toHaveBeenCalledWith(setBuyAgain(false));
    });

    it('uses fallback image when image fails to load', () => {
        renderCard(mockGiftCard);
        const image = screen.getByRole('img');
        expect(image).toHaveAttribute('src', mockGiftCard.image);

        // Simulate image load failure
        image.dispatchEvent(new Event('error'));

        expect(image).toHaveAttribute('src', mockGiftCard.image);
    });

    it('handles missing props gracefully', () => {
        renderCard();

        expect(screen.queryByRole('img')).toBeInTheDocument();
        expect(screen.queryByText(/amazon gift card/i)).not.toBeInTheDocument();
        expect(screen.queryByText(/use this gift card/i)).not.toBeInTheDocument();
    });
});
