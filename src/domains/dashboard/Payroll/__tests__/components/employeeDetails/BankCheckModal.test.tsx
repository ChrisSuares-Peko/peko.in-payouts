import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import BankCheckModal from '../../../components/employeeDetails/modals/BankCheckModal';

const checkFromForm = vi.fn();
const checkSaved = vi.fn();
const saveWithBankName = vi.fn();

vi.mock('../../../hooks/employeeProfileHooks/useBankCheckApi', () => ({
    useBankCheckApi: () => ({ checkFromForm, checkSaved, saveWithBankName }),
}));

const FORM = {
    employeeId: 'emp-1',
    accountName: 'Amit Verma',
    accountNumber: '000500000055',
    bankName: 'ICICI',
    ifscCode: 'ICIC0000589',
    isDefaultAccount: true,
};

const VERIFIED = {
    result: 'VERIFIED',
    saved: true,
    details: {
        nameAtBank: 'AMIT VERMA',
        nameMatchScore: 100,
        bankName: 'ICICI',
        branch: null,
        city: null,
        ifscCode: 'ICIC0000589',
        utr: '412345678901',
    },
};

const deferred = <T,>() => {
    let resolve!: (v: T) => void;
    const promise = new Promise<T>(r => {
        resolve = r;
    });
    return { promise, resolve };
};

const renderForm = (props = {}) => {
    const handlers = {
        onClose: vi.fn(),
        onSaved: vi.fn(),
        onSaveWithoutVerifying: vi.fn().mockResolvedValue(true),
    };
    render(<BankCheckModal open mode="form" formValues={FORM} {...handlers} {...props} />);
    return handlers;
};

const button = (name: RegExp | string) => screen.getByRole('button', { name });

describe('BankCheckModal (Add/Edit form)', () => {
    beforeEach(() => vi.clearAllMocks());

    it('asks before checking, with Proceed and Save without verifying', () => {
        renderForm();
        expect(screen.getByText('Do you want to proceed with a real-time bank validation?')).toBeInTheDocument();
        expect(screen.getByText('The beneficiary may receive a ₹1 credit in their bank account.')).toBeInTheDocument();
        expect(button('Proceed')).toBeInTheDocument();
        expect(button('Save without verifying')).toBeInTheDocument();
    });

    it('closing with the cross goes back to the form and saves nothing', () => {
        const h = renderForm();
        fireEvent.click(screen.getByRole('button', { name: /close/i }));
        expect(h.onClose).toHaveBeenCalled();
        expect(h.onSaved).not.toHaveBeenCalled();
        expect(checkFromForm).not.toHaveBeenCalled();
    });

    it('Proceed shows "Verifying with the bank", then the six details; Done closes', async () => {
        const d = deferred<typeof VERIFIED>();
        checkFromForm.mockReturnValue(d.promise);
        const h = renderForm();
        fireEvent.click(button('Proceed'));
        expect(await screen.findByText('Verifying with the bank')).toBeInTheDocument();
        await act(async () => d.resolve(VERIFIED));
        expect(await screen.findByText('Bank account verified')).toBeInTheDocument();
        ['Name at Bank', 'Name Match', 'Bank', 'IFSC Code', 'Bank Reference (UTR)'].forEach(l =>
            expect(screen.getByText(l)).toBeInTheDocument()
        );
        expect(screen.queryByText('Branch')).toBeNull();
        expect(screen.queryByText('City')).toBeNull();
        expect(screen.getByText('100%')).toBeInTheDocument();
        expect(screen.getByText('412345678901')).toBeInTheDocument();
        fireEvent.click(button('Done'));
        expect(h.onSaved).toHaveBeenCalled();
    });

    it('double-clicking Proceed runs only one check', async () => {
        const d = deferred<typeof VERIFIED>();
        checkFromForm.mockReturnValue(d.promise);
        renderForm();
        const proceed = button('Proceed');
        fireEvent.click(proceed);
        fireEvent.click(proceed);
        await act(async () => d.resolve(VERIFIED));
        await screen.findByText('Bank account verified');
        expect(checkFromForm).toHaveBeenCalledTimes(1);
    });

    it("name mismatch: 'Use the bank's name' saves as verified; 'Edit details' goes back", async () => {
        checkFromForm.mockResolvedValue({
            result: 'NAME_MISMATCH',
            saved: false,
            nameEntered: 'Amit Verma',
            nameAtBank: 'RAHUL SHARMA',
            nameMatchScore: 45,
            attemptId: 'att-1',
        });
        saveWithBankName.mockResolvedValue(VERIFIED);
        const h = renderForm();
        fireEvent.click(button('Proceed'));
        expect(await screen.findByText('Account verified but name mismatched.')).toBeInTheDocument();
        expect(screen.getByText('45%')).toBeInTheDocument();
        expect(screen.getByText('Name Entered')).toBeInTheDocument();
        expect(button('Edit details')).toBeInTheDocument();
        fireEvent.click(button("Use the bank's name"));
        await waitFor(() => expect(h.onSaved).toHaveBeenCalled());
        expect(saveWithBankName).toHaveBeenCalledWith('att-1');
        expect(h.onClose).not.toHaveBeenCalled();
    });

    it('Edit details after a mismatch returns to the form', async () => {
        checkFromForm.mockResolvedValue({
            result: 'NAME_MISMATCH',
            saved: false,
            nameEntered: 'Amit Verma',
            nameAtBank: 'RAHUL SHARMA',
            nameMatchScore: 45,
            attemptId: 'att-1',
        });
        const h = renderForm();
        fireEvent.click(button('Proceed'));
        fireEvent.click(await screen.findByRole('button', { name: 'Edit details' }));
        expect(h.onClose).toHaveBeenCalled();
        expect(h.onSaved).not.toHaveBeenCalled();
    });

    it('not valid: shows reason, account number and IFSC, with Edit details only', async () => {
        checkFromForm.mockResolvedValue({
            result: 'INVALID',
            saved: false,
            reason: 'This account number was not found at the bank.',
            accountNumber: '000500000055',
            ifscCode: 'ICIC0000589',
        });
        renderForm();
        fireEvent.click(button('Proceed'));
        expect(await screen.findByText('Bank account is not valid')).toBeInTheDocument();
        expect(screen.getByText('This account number was not found at the bank.')).toBeInTheDocument();
        expect(screen.getByTestId('bank-verify-result').dataset.outcome).toBe('invalid');
        expect(screen.getByText('000500000055')).toBeInTheDocument();
        expect(button('Edit details')).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Done' })).toBeNull();
    });

    it('could not verify: Try again re-checks; Save without verifying saves', async () => {
        checkFromForm.mockResolvedValue({
            result: 'UNAVAILABLE',
            saved: false,
            reason: "The employee's bank is offline.",
        });
        const h = renderForm();
        fireEvent.click(button('Proceed'));
        expect(await screen.findByText('Could not verify right now')).toBeInTheDocument();
        fireEvent.click(button('Try again'));
        await waitFor(() => expect(checkFromForm).toHaveBeenCalledTimes(2));
        await screen.findByText('Could not verify right now');
        fireEvent.click(button('Save without verifying'));
        await waitFor(() => expect(h.onSaved).toHaveBeenCalled());
        expect(h.onSaveWithoutVerifying).toHaveBeenCalled();
    });
});

describe('BankCheckModal ("Verify with bank" on a card)', () => {
    beforeEach(() => vi.clearAllMocks());

    it('offers Proceed and Cancel and closes the result with Done', async () => {
        checkSaved.mockResolvedValue(VERIFIED);
        const onSaved = vi.fn();
        render(<BankCheckModal open mode="saved" bankId="bank-1" onClose={vi.fn()} onSaved={onSaved} />);
        expect(button('Cancel')).toBeInTheDocument();
        fireEvent.click(button('Proceed'));
        await screen.findByText('Bank account verified');
        expect(checkSaved).toHaveBeenCalledWith('bank-1');
        fireEvent.click(button('Done'));
        expect(onSaved).toHaveBeenCalled();
    });

    it('a mismatch on a saved account closes with Close only', async () => {
        checkSaved.mockResolvedValue({
            result: 'NAME_MISMATCH',
            saved: false,
            nameEntered: 'Amit Verma',
            nameAtBank: 'RAHUL SHARMA',
            nameMatchScore: 45,
        });
        const onClose = vi.fn();
        render(<BankCheckModal open mode="saved" bankId="bank-1" onClose={onClose} onSaved={vi.fn()} />);
        fireEvent.click(button('Proceed'));
        await screen.findByText('Account verified but name mismatched.');
        expect(screen.queryByRole('button', { name: "Use the bank's name" })).toBeNull();
        fireEvent.click(screen.getAllByRole('button', { name: /close/i }).at(-1)!);
        expect(onClose).toHaveBeenCalled();
    });
});

describe('BankCheckModal layout', () => {
    beforeEach(() => vi.clearAllMocks());

    it('a card check the bank cannot answer offers Try again and Close', async () => {
        checkSaved.mockResolvedValue({ result: 'UNAVAILABLE', saved: false, reason: "The employee's bank is offline." });
        render(<BankCheckModal open mode="saved" bankId="bank-1" onClose={vi.fn()} onSaved={vi.fn()} />);
        fireEvent.click(button('Proceed'));
        expect(await screen.findByTestId('bank-verify-headline')).toHaveTextContent('Could not verify right now');
        expect(screen.getByTestId('bank-verify-reason')).toHaveTextContent("The employee's bank is offline.");
        fireEvent.click(screen.getByTestId('bank-verify-retry'));
        await waitFor(() => expect(checkSaved).toHaveBeenCalledTimes(2));
        expect(await screen.findByTestId('bank-verify-cancel')).toBeInTheDocument();
    });

    it('Edit details is the primary button when it is the only one', async () => {
        checkFromForm.mockResolvedValue({ result: 'INVALID', saved: false, reason: 'x', accountNumber: '1', ifscCode: 'I' });
        renderForm();
        fireEvent.click(button('Proceed'));
        const edit = await screen.findByTestId('bank-verify-edit');
        expect(edit.className).toContain('ant-btn-primary');
    });
});
