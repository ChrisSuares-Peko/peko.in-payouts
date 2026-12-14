import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import RatingTab from '../../../components/seatSelection/RatingTab';

const filledStars = (container: HTMLElement) =>
    Array.from(container.querySelectorAll('span')).filter(
        s => s.textContent === '★' && s.style.color === 'rgb(250, 204, 21)',
    );

describe('RatingTab', () => {
    it('shows the empty message when there is no rating', () => {
        render(<RatingTab />);

        expect(screen.getByText('No ratings available for this bus.')).toBeInTheDocument();
    });

    it('treats a zero / unparsable rating as no rating', () => {
        const { rerender } = render(<RatingTab rating="0" totalRatingCount="10" />);
        expect(screen.getByText('No ratings available for this bus.')).toBeInTheDocument();

        rerender(<RatingTab rating="abc" />);
        expect(screen.getByText('No ratings available for this bus.')).toBeInTheDocument();
    });

    it('shows the score, rounded filled stars and the review count', () => {
        const { container } = render(<RatingTab rating="3.6" totalRatingCount="120" />);

        expect(screen.getByText('3.6')).toBeInTheDocument();
        expect(screen.getByText('120 reviews')).toBeInTheDocument();
        expect(filledStars(container)).toHaveLength(4);
    });

    it('hides the review count when total is zero', () => {
        render(<RatingTab rating="4" />);

        expect(screen.getByText('4.0')).toBeInTheDocument();
        expect(screen.queryByText(/reviews$/)).not.toBeInTheDocument();
    });

    it('renders a 5→1 breakdown with percentages of the total', () => {
        render(
            <RatingTab
                rating="4.2"
                totalRatingCount="200"
                ratingsBreakUp={{ '5': 100, '4': 50, '3': 30, '2': 20 }}
            />,
        );

        expect(screen.getByText('50%')).toBeInTheDocument();
        expect(screen.getByText('25%')).toBeInTheDocument();
        expect(screen.getByText('15%')).toBeInTheDocument();
        expect(screen.getByText('10%')).toBeInTheDocument();
        // 1-star missing from the breakup -> 0%
        expect(screen.getByText('0%')).toBeInTheDocument();
        const labels = ['5', '4', '3', '2', '1'].map(s => screen.getByText(s));
        expect(labels).toHaveLength(5);
        expect(screen.getByText('50%').previousElementSibling!.firstElementChild).toHaveStyle({ width: '50%' });
    });

    it('shows 0% for every bar when the total count is unknown', () => {
        render(<RatingTab rating="4.2" ratingsBreakUp={{ '5': 10 }} />);

        expect(screen.getAllByText('0%')).toHaveLength(5);
    });

    it('omits the breakdown when no breakup is provided', () => {
        render(<RatingTab rating="4.2" totalRatingCount="10" />);

        expect(screen.queryByText('0%')).not.toBeInTheDocument();
        expect(screen.queryByText(/%$/)).not.toBeInTheDocument();
    });
});
