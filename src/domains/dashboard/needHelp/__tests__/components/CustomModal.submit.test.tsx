import { act, fireEvent, render, screen } from '@testing-library/react';
import { vi, describe, it, expect, beforeEach } from 'vitest';

import CustomModal from '../../components/CustomModal';

const VALUES = {
    issueType: 'Bug',
    module: 'Payroll',
    description: 'Salary not credited',
    screenshotImage: '',
};

const { handleTicketCreation, resetForm } = vi.hoisted(() => ({
    handleTicketCreation: vi.fn(),
    resetForm: vi.fn(),
}));

vi.mock('../../hooks/useTicketCreate', () => ({
    default: () => ({ handleTicketCreation, isLoading: false }),
}));

vi.mock('@src/hooks/store', () => ({
    useAppSelector: vi.fn(() => ({ moduleDetails: [], issueDetails: [] })),
}));

vi.mock('@components/molecular/modals/CustomModalWithForm', () => ({
    default: ({ handleFormSubmit }: any) => (
        <button type="button" onClick={() => handleFormSubmit(VALUES, { resetForm })}>
            Submit ticket
        </button>
    ),
}));

describe('Raise a Ticket submission', () => {
    let closeModal: any;
    let getTicketList: any;

    beforeEach(() => {
        vi.clearAllMocks();
        closeModal = vi.fn();
        getTicketList = vi.fn();
    });

    const submit = async () => {
        render(<CustomModal open closeModal={closeModal} getTicketList={getTicketList} />);
        await act(async () => {
            fireEvent.click(screen.getByRole('button', { name: 'Submit ticket' }));
        });
    };

    it('refreshes the list, clears the form and closes once the ticket is created', async () => {
        handleTicketCreation.mockResolvedValue(true);

        await submit();

        expect(handleTicketCreation).toHaveBeenCalledWith(VALUES);
        expect(getTicketList).toHaveBeenCalledTimes(1);
        expect(resetForm).toHaveBeenCalledTimes(1);
        expect(closeModal).toHaveBeenCalledTimes(1);
    });

    it('stays open with the customer’s input when the ticket could not be created', async () => {
        handleTicketCreation.mockResolvedValue(false);

        await submit();

        expect(handleTicketCreation).toHaveBeenCalledWith(VALUES);
        expect(closeModal).not.toHaveBeenCalled();
        expect(resetForm).not.toHaveBeenCalled();
        expect(getTicketList).not.toHaveBeenCalled();
    });
});
