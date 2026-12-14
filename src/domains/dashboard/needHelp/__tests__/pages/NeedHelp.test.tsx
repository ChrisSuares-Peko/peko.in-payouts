import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { Mock, beforeEach, describe, expect, it, vi } from 'vitest';

import { checkSubServiceAccessCorporate } from '@utils/checkAccess';

import NeedHelp from '../../pages/NeedHelp';

vi.mock('@utils/checkAccess', () => ({ checkSubServiceAccessCorporate: vi.fn() }));
vi.mock('@src/hooks/useScreenSize', () => ({ default: () => ({ xs: false }) }));
vi.mock('../../components', () => ({
    ContactUs: () => <div>contact-us-pane</div>,
    Tickets: () => <div>tickets-pane</div>,
    Chats: () => <div>chats-pane</div>,
}));

const renderAt = (state?: Record<string, unknown>) =>
    render(
        <MemoryRouter initialEntries={[{ pathname: '/need-help', state }]}>
            <NeedHelp />
        </MemoryRouter>
    );

const activeTab = () => screen.getByRole('tab', { selected: true });

describe('NeedHelp', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        (checkSubServiceAccessCorporate as Mock).mockReturnValue(true);
    });

    it('opens on Contact Us by default', () => {
        renderAt();

        expect(activeTab()).toHaveTextContent('Contact Us');
        expect(screen.getByText('contact-us-pane')).toBeInTheDocument();
    });

    it('opens on Tickets when sent here to raise a ticket', () => {
        renderAt({ raiseTicket: true });

        expect(activeTab()).toHaveTextContent('Tickets');
        expect(screen.getByText('tickets-pane')).toBeInTheDocument();
    });

    it('stays on Contact Us when the company cannot use tickets', () => {
        (checkSubServiceAccessCorporate as Mock).mockImplementation(
            (_category: string, service: string) => service !== 'Tickets'
        );
        renderAt({ raiseTicket: true });

        expect(activeTab()).toHaveTextContent('Contact Us');
        expect(screen.queryByRole('tab', { name: 'Tickets' })).not.toBeInTheDocument();
    });
});
