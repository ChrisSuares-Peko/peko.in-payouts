import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import { Mock, vi, describe, it, expect, beforeEach, afterEach } from 'vitest';

import { useAppSelector } from '@src/hooks/store';

import CustomModal from '../../components/CustomModal';

vi.mock('../../hooks/useTicketCreate', () => ({
    default: vi.fn(() => ({ handleTicketCreation: vi.fn(), isLoading: false })),
}));

vi.mock('@src/hooks/store', async importOriginal => {
    const actual = (await importOriginal()) as any;
    return {
        ...actual,
        useAppSelector: vi.fn(() => ({
            moduleDetails: [],
            issueDetails: [],
        })),
        useAppDispatch: vi.fn(() => vi.fn()), // Mock dispatch function
    };
});

describe('CustomModal Component', () => {
    let closeModalMock: any;
    let getTicketListMock: any;

    beforeEach(() => {
        closeModalMock = vi.fn();
        getTicketListMock = vi.fn();
    });

    it('renders the modal with correct title', () => {
        render(
            <BrowserRouter>
                <CustomModal open closeModal={closeModalMock} getTicketList={getTicketListMock} />
            </BrowserRouter>
        );

        expect(screen.getByText(/Raise A Ticket/i)).toBeInTheDocument();
    });

    it('closes the modal when cancel button is clicked', () => {
        render(
            <BrowserRouter>
                <CustomModal open closeModal={closeModalMock} getTicketList={getTicketListMock} />
            </BrowserRouter>
        );

        const closeButton = screen.getByText(/Cancel/i);
        fireEvent.click(closeButton);

        expect(closeModalMock).toHaveBeenCalled();
    });
});

describe('CustomModal module prefill', () => {
    const supportState = (moduleDetails: { label: string; value: string }[]) => ({
        moduleDetails,
        issueDetails: [],
    });
    const withModules = (moduleDetails: { label: string; value: string }[]) =>
        (useAppSelector as Mock).mockImplementation(() => supportState(moduleDetails));

    const modal = (defaultModule?: string) => (
        <BrowserRouter>
            <CustomModal
                open
                closeModal={vi.fn()}
                getTicketList={vi.fn()}
                defaultModule={defaultModule}
            />
        </BrowserRouter>
    );

    afterEach(() => {
        withModules([]);
    });

    it('selects the module it was opened for when the list offers it', async () => {
        withModules([
            { label: 'Invoicing', value: 'Invoicing' },
            { label: 'CTRLPay', value: 'CTRLPay' },
        ]);
        render(modal('CTRLPay'));

        expect(await screen.findByTitle('CTRLPay')).toBeInTheDocument();
    });

    it('waits for the module list to load before selecting', async () => {
        withModules([]);
        const { rerender } = render(modal('CTRLPay'));
        expect(screen.queryByTitle('CTRLPay')).not.toBeInTheDocument();

        withModules([{ label: 'CTRLPay', value: 'CTRLPay' }]);
        rerender(modal('CTRLPay'));

        expect(await screen.findByTitle('CTRLPay')).toBeInTheDocument();
    });

    it('leaves the module empty when the list does not offer it', async () => {
        withModules([{ label: 'Invoicing', value: 'Invoicing' }]);
        render(modal('CTRLPay'));

        await waitFor(() => expect(screen.getByText('Raise a Ticket')).toBeInTheDocument());
        expect(screen.queryByTitle('CTRLPay')).not.toBeInTheDocument();
    });

    it('leaves the module empty when nothing was asked for', async () => {
        withModules([{ label: 'CTRLPay', value: 'CTRLPay' }]);
        render(modal());

        await waitFor(() => expect(screen.getByText('Raise a Ticket')).toBeInTheDocument());
        expect(screen.queryByTitle('CTRLPay')).not.toBeInTheDocument();
    });
});
