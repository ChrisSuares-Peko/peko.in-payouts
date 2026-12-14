import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { Mock, beforeEach, describe, expect, it, vi } from 'vitest';

import { useLatestTicket } from '@domains/dashboard/needHelp/hooks/useLatestTicket';
import { checkSubServiceAccessCorporate } from '@utils/checkAccess';
import { formattedDateTime } from '@utils/dateFormat';

import SupportCard from '../../components/settings/SupportCard';

vi.mock('@utils/checkAccess', () => ({ checkSubServiceAccessCorporate: vi.fn() }));
vi.mock('@domains/dashboard/needHelp/hooks/useLatestTicket', () => ({ useLatestTicket: vi.fn() }));

const RAISED_AT = '2026-11-12T10:15:00.000Z';

const lastQuery = (overrides: Partial<ReturnType<typeof useLatestTicket>> = {}) =>
    (useLatestTicket as Mock).mockReturnValue({
        lastRaisedAt: null,
        isLoading: false,
        hasFailed: false,
        ...overrides,
    });

const NeedHelpProbe = () => {
    const { pathname, state } = useLocation();
    return <div data-testid="need-help">{`${pathname} ${JSON.stringify(state)}`}</div>;
};

const renderCard = () =>
    render(
        <MemoryRouter initialEntries={['/ctrlpay?tab=settings']}>
            <Routes>
                <Route path="/ctrlpay" element={<SupportCard />} />
                <Route path="/need-help" element={<NeedHelpProbe />} />
            </Routes>
        </MemoryRouter>
    );

describe('SupportCard', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        (checkSubServiceAccessCorporate as Mock).mockReturnValue(true);
        lastQuery();
    });

    it('sends the user to Need Help to raise a CTRLPay ticket', () => {
        renderCard();

        expect(screen.getByText('022 489 30373')).toBeInTheDocument();
        fireEvent.click(screen.getByRole('button', { name: 'Raise a query' }));

        expect(screen.getByTestId('need-help')).toHaveTextContent(
            '/need-help {"raiseTicket":true,"ticketModule":"CTRLPay"}'
        );
        expect(checkSubServiceAccessCorporate).toHaveBeenCalledWith('Need Help', 'Tickets');
    });

    it('shows when the last CTRLPay query was raised', () => {
        lastQuery({ lastRaisedAt: RAISED_AT });
        renderCard();

        expect(useLatestTicket).toHaveBeenCalledWith('CTRLPay', true);
        expect(
            screen.getByText(`Last query raised on ${formattedDateTime(new Date(RAISED_AT))}`)
        ).toBeInTheDocument();
    });

    it('says no query was raised when there is none', () => {
        renderCard();

        expect(screen.getByText('No queries raised yet')).toBeInTheDocument();
    });

    it('shows neither line while the date is loading', () => {
        lastQuery({ isLoading: true });
        renderCard();

        expect(screen.queryByText('No queries raised yet')).not.toBeInTheDocument();
        expect(screen.queryByText(/Last query raised on/)).not.toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Raise a query' })).toBeInTheDocument();
    });

    it('keeps the button but drops the line when the date could not be loaded', () => {
        lastQuery({ hasFailed: true });
        renderCard();

        expect(screen.queryByText('No queries raised yet')).not.toBeInTheDocument();
        expect(screen.queryByText(/Last query raised on/)).not.toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Raise a query' })).toBeInTheDocument();
    });

    it('hides the ticket row and skips the lookup when the company cannot use tickets', () => {
        (checkSubServiceAccessCorporate as Mock).mockReturnValue(false);
        renderCard();

        expect(useLatestTicket).toHaveBeenCalledWith('CTRLPay', false);
        expect(screen.queryByRole('button', { name: 'Raise a query' })).not.toBeInTheDocument();
        expect(screen.queryByText('No queries raised yet')).not.toBeInTheDocument();
        expect(screen.getByText('reach@peko.one')).toBeInTheDocument();
    });
});
