import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';

import KybOverview from '../../../component/ctrlPayKyb/KybOverview';

const summary = { total: 9, IN_PROGRESS: 3, SUBMITTED: 2, APPROVED: 2, REJECTED: 1, BLOCKED: 1 };

describe('KybOverview', () => {
    it('shows placeholders until the counts arrive', () => {
        render(<KybOverview summary={null} loading activeStatus="" onSelectStatus={vi.fn()} />);

        expect(screen.getByTestId('kyb-overview-loading')).toBeInTheDocument();
        expect(screen.queryByText('Total Corporates')).not.toBeInTheDocument();
    });

    it('shows nothing rather than zeros when the counts could not be loaded', () => {
        const { container } = render(
            <KybOverview summary={null} loading={false} activeStatus="" onSelectStatus={vi.fn()} />
        );

        expect(container).toBeEmptyDOMElement();
    });

    it('shows the total and the count for every KYB status', () => {
        render(
            <KybOverview
                summary={summary}
                loading={false}
                activeStatus=""
                onSelectStatus={vi.fn()}
            />
        );

        expect(screen.getByText('Total Corporates').parentElement).toHaveTextContent('9');
        expect(screen.getByRole('button', { name: /In progress/ })).toHaveTextContent('3');
        expect(screen.getByRole('button', { name: /Submitted/ })).toHaveTextContent('2');
        expect(screen.getByRole('button', { name: /Approved/ })).toHaveTextContent('2');
        expect(screen.getByRole('button', { name: /Rejected/ })).toHaveTextContent('1');
        expect(screen.getByRole('button', { name: /Blocked/ })).toHaveTextContent('1');
    });

    it('filters by a status tile and clears when the active tile is clicked again', () => {
        const onSelectStatus = vi.fn();
        const { rerender } = render(
            <KybOverview
                summary={summary}
                loading={false}
                activeStatus=""
                onSelectStatus={onSelectStatus}
            />
        );

        fireEvent.click(screen.getByRole('button', { name: /Rejected/ }));
        expect(onSelectStatus).toHaveBeenLastCalledWith('REJECTED');

        rerender(
            <KybOverview
                summary={summary}
                loading={false}
                activeStatus="REJECTED"
                onSelectStatus={onSelectStatus}
            />
        );
        const active = screen.getByRole('button', { name: /Rejected/ });
        expect(active).toHaveAttribute('aria-pressed', 'true');

        fireEvent.click(active);
        expect(onSelectStatus).toHaveBeenLastCalledWith('');
    });
});
