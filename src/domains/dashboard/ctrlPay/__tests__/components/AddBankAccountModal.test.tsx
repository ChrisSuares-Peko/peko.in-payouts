import '@testing-library/jest-dom/vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import AddBankAccountModal from '../../components/funds/AddBankAccountModal';

const fill = (placeholder: string, value: string) => {
    const input = screen.getByPlaceholderText(placeholder);
    fireEvent.change(input, { target: { value } });
    fireEvent.blur(input);
};

const setup = (onSubmit = vi.fn().mockResolvedValue(true)) => {
    const onClose = vi.fn();
    render(<AddBankAccountModal open onClose={onClose} onSubmit={onSubmit} />);
    return { onSubmit, onClose, submit: () => screen.getByRole('button', { name: 'Add account' }) };
};

describe('AddBankAccountModal', () => {
    it('keeps the submit disabled until every field is valid', async () => {
        const { submit } = setup();

        await waitFor(() => expect(submit()).toBeDisabled());

        fill('As shown on the bank statement', 'vanta logistics');
        fill('Enter the account number', '50200012344410');
        fill('Enter the account number again', '50200012344411');
        fill('e.g. HDFC0000240', 'hdfc0000240');

        expect(await screen.findByText('Account numbers do not match')).toBeInTheDocument();
        expect(submit()).toBeDisabled();
    });

    it('submits the normalised account and closes once it is whitelisted', async () => {
        const { submit, onSubmit, onClose } = setup();

        fill('As shown on the bank statement', 'vanta logistics');
        fill('Enter the account number', '50200012344410');
        fill('Enter the account number again', '50200012344410');
        fill('e.g. HDFC0000240', 'hdfc0000240');

        await waitFor(() => expect(submit()).toBeEnabled());
        fireEvent.click(submit());

        await waitFor(() =>
            expect(onSubmit).toHaveBeenCalledWith({
                accountName: 'VANTA LOGISTICS',
                accountNumber: '50200012344410',
                ifsc: 'HDFC0000240',
            })
        );
        await waitFor(() => expect(onClose).toHaveBeenCalled());
    });

    it('stays open when the account could not be whitelisted', async () => {
        const { submit, onSubmit, onClose } = setup(vi.fn().mockResolvedValue(false));

        fill('As shown on the bank statement', 'vanta logistics');
        fill('Enter the account number', '50200012344410');
        fill('Enter the account number again', '50200012344410');
        fill('e.g. HDFC0000240', 'HDFC0000240');

        await waitFor(() => expect(submit()).toBeEnabled());
        fireEvent.click(submit());

        await waitFor(() => expect(onSubmit).toHaveBeenCalled());
        expect(onClose).not.toHaveBeenCalled();
    });
});
