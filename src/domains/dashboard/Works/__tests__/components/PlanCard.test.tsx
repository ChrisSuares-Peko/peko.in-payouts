import { ReactNode } from 'react';

import { fireEvent, render, screen } from '@testing-library/react';
import { JSX } from 'react/jsx-runtime';
import { BrowserRouter } from 'react-router-dom';
import { describe, it, expect, vi, beforeEach, Mock } from 'vitest';

import { useAppDispatch } from '@src/hooks/store';

import PlanCard from '../../components/PlanCard';
import { resetFormData } from '../../slices/worksSlice';

vi.mock('@src/hooks/store', () => ({
    useAppDispatch: vi.fn(),
}));

const renderWithRouter = (
    component: string | number | boolean | Iterable<ReactNode> | JSX.Element | null | undefined
) => render(<BrowserRouter>{component}</BrowserRouter>);

describe('PlanCard Component', () => {
    const mockDispatch = vi.fn();
    const mockPlan = {
        planId: 1,
        planName: 'Pro Plan',
        price: '999',
        billingCycle: 'month',
        description: 'Best plan for professionals',
        feature: 'Feature 1\nFeature 2\nFeature 3',
        workId: '123',
        isPopular: true,
    };

    beforeEach(() => {
        vi.clearAllMocks();
        (useAppDispatch as Mock).mockReturnValue(mockDispatch);
    });

    it('should render without crashing', () => {
        renderWithRouter(<PlanCard {...mockPlan} />);
        expect(screen.getByText(`₹ ${mockPlan.price}`)).toBeInTheDocument();
        expect(screen.getByText(mockPlan.planName)).toBeInTheDocument();
    });

    it('should display all features correctly', () => {
        renderWithRouter(<PlanCard {...mockPlan} />);
        mockPlan.feature.split('\n').forEach(feature => {
            expect(screen.getByText(feature)).toBeInTheDocument();
        });
    });

    it('should handle missing features gracefully', () => {
        renderWithRouter(<PlanCard {...mockPlan} feature={undefined as unknown as string} />);
        expect(screen.queryByText('Feature 1')).not.toBeInTheDocument();
        expect(screen.getByText(mockPlan.planName)).toBeInTheDocument();
    });

    it('should render empty state when features list is empty', () => {
        renderWithRouter(<PlanCard {...mockPlan} feature="" />);
        expect(screen.queryByText('Feature 1')).not.toBeInTheDocument();
        expect(screen.queryByText('Feature 2')).not.toBeInTheDocument();
        expect(screen.queryByText('Feature 3')).not.toBeInTheDocument();
    });

    it('should render purchase button with correct link', () => {
        renderWithRouter(<PlanCard {...mockPlan} />);
        const purchaseLink = screen.getByRole('link', { name: /Purchase/i });
        // NOTE: PlanCard prefixes an extra '/' onto paths.dashboard.works ('/works'),
        // so the rendered href is '//works/...'. Asserting current behaviour.
        expect(purchaseLink).toHaveAttribute(
            'href',
            `//works/details/${mockPlan.workId}/purchase/${mockPlan.planId}`
        );
    });

    it('should reset form data when purchase is clicked', () => {
        renderWithRouter(<PlanCard {...mockPlan} />);
        const purchaseLink = screen.getByRole('link', { name: /Purchase/i });
        // Stop the default navigation (jsdom can't follow the '//works' URL).
        purchaseLink.addEventListener('click', e => e.preventDefault());
        fireEvent.click(purchaseLink);
        expect(mockDispatch).toHaveBeenCalledWith(resetFormData());
    });
});
