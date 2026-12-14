import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import PaymentLinksKybOverview from '../../../component/paymentLinksKyb/PaymentLinksKybOverview';

const SUMMARY = { SUBMITTED: 4, UNDER_REVIEW: 2, VERIFIED: 9 };

describe('PaymentLinksKybOverview', () => {
    it('shows a skeleton while the first summary loads', () => {
        const { container } = render(
            <PaymentLinksKybOverview
                summary={null}
                loading
                activeStatus=""
                onSelectStatus={vi.fn()}
            />
        );

        expect(container.querySelector('.ant-skeleton')).toBeInTheDocument();
    });

    it('shows nothing when the summary could not be loaded', () => {
        const { container } = render(
            <PaymentLinksKybOverview
                summary={null}
                loading={false}
                activeStatus=""
                onSelectStatus={vi.fn()}
            />
        );

        expect(container).toBeEmptyDOMElement();
    });

    it('shows one tile per status the server counts, with its count and caption', () => {
        render(
            <PaymentLinksKybOverview
                summary={SUMMARY}
                loading={false}
                activeStatus=""
                onSelectStatus={vi.fn()}
            />
        );

        const tiles = screen.getAllByRole('button');
        expect(tiles).toHaveLength(3);
        expect(tiles[1]).toHaveTextContent('Under Review');
        expect(tiles[1]).toHaveTextContent('2');
        expect(tiles[1]).toHaveTextContent('With the payment partner');
    });

    it('keeps the tiles while a refresh is in flight', () => {
        render(
            <PaymentLinksKybOverview
                summary={SUMMARY}
                loading
                activeStatus=""
                onSelectStatus={vi.fn()}
            />
        );

        expect(screen.getAllByRole('button')).toHaveLength(3);
    });

    it('filters by a status when its tile is clicked', () => {
        const onSelectStatus = vi.fn();
        render(
            <PaymentLinksKybOverview
                summary={SUMMARY}
                loading={false}
                activeStatus=""
                onSelectStatus={onSelectStatus}
            />
        );

        fireEvent.click(screen.getByRole('button', { name: /Submitted/ }));

        expect(onSelectStatus).toHaveBeenCalledWith('SUBMITTED');
    });

    it('marks the active tile and clears the filter when it is clicked again', () => {
        const onSelectStatus = vi.fn();
        render(
            <PaymentLinksKybOverview
                summary={SUMMARY}
                loading={false}
                activeStatus="VERIFIED"
                onSelectStatus={onSelectStatus}
            />
        );

        const verified = screen.getByRole('button', { name: /Verified/ });
        expect(verified).toHaveAttribute('aria-pressed', 'true');
        expect(screen.getByRole('button', { name: /Submitted/ })).toHaveAttribute(
            'aria-pressed',
            'false'
        );

        fireEvent.click(verified);

        expect(onSelectStatus).toHaveBeenCalledWith('');
    });
});
