import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import BankDetailsModal from '../../../components/employeeDetails/modals/BankDetailsModal';

const addBankDetailsAction = vi.fn();
const updateBankDetailsAction = vi.fn();
const checkFromForm = vi.fn();

vi.mock('../../../hooks/employeeProfileHooks/useEmployeeBankApi', () => ({
    useEployeeBankApi: () => ({
        addBankDetailsAction,
        updateBankDetailsAction,
        isUpdating: false,
        isAdding: false,
    }),
}));
vi.mock('../../../hooks/employeeProfileHooks/useBankCheckApi', () => ({
    useBankCheckApi: () => ({ checkFromForm, checkSaved: vi.fn(), saveWithBankName: vi.fn() }),
}));
vi.mock('@components/molecular/freshChat/hooks/useHideWidgetOnDrawer', () => ({ default: () => {} }));

const SAVED = {
    id: 'bank-1',
    accountName: 'Amit Verma',
    accountNumber: '000500000055',
    bankName: 'ICICI',
    ifscCode: 'ICIC0000589',
    isDefaultAccount: true,
    isBankVerified: true,
};

const field = (placeholder: string) => screen.getByPlaceholderText(placeholder) as HTMLInputElement;
const type = (placeholder: string, value: string) =>
    fireEvent.change(field(placeholder), { target: { value } });
const submit = () => fireEvent.click(screen.getByRole('button', { name: 'Submit' }));
const POPUP = /Do you want to proceed with a real-time bank validation/;

const fillValid = () => {
    type('Enter account holder name', 'Amit Verma');
    type('Enter account number', '000500000055');
    type('Enter bank name', 'ICICI');
    type('Enter IFSC code', 'ICIC0000589');
};

const renderModal = (selectedRecordData: any = null) => {
    const handleCancel = vi.fn();
    const reloadTable = vi.fn();
    render(
        <BankDetailsModal
            open
            employeeId="emp-1"
            handleCancel={handleCancel}
            selectedRecordData={selectedRecordData}
            reloadTable={reloadTable}
        />
    );
    return { handleCancel, reloadTable };
};

describe('BankDetailsModal (profile Add/Edit bank account)', () => {
    beforeEach(() => vi.clearAllMocks());

    it('8-digit account number: field message, no pop-up', async () => {
        renderModal();
        fillValid();
        type('Enter account number', '12345678');
        submit();
        expect(await screen.findByText('Account number must be 9 to 18 digits')).toBeInTheDocument();
        expect(screen.queryByText(POPUP)).toBeNull();
    });

    it('keeps only digits in the account number, up to 18', () => {
        renderModal();
        type('Enter account number', '00a5 0.0-0000055');
        expect(field('Enter account number').value).toBe('005000000055');
        expect(field('Enter account number').maxLength).toBe(18);
    });

    it('IFSC without the zero in fifth place: IFSC message, no pop-up', async () => {
        renderModal();
        fillValid();
        type('Enter IFSC code', 'ICIC1000589');
        submit();
        expect(
            await screen.findByText('IFSC must be 4 letters, a zero, then 6 letters or digits')
        ).toBeInTheDocument();
        expect(screen.queryByText(POPUP)).toBeNull();
    });

    it('"Default Bank Account" sits with its box and clicking the label ticks it', () => {
        renderModal();
        const box = screen.getByRole('checkbox') as HTMLInputElement;
        const label = screen.getByText('Default Bank Account');
        expect(label.closest('label')?.getAttribute('for')).toBe(box.id);
        expect(box.checked).toBe(false);
        fireEvent.click(label);
        expect(box.checked).toBe(true);
    });

    it('valid new account opens the pop-up; closing it keeps the typed values', async () => {
        renderModal();
        fillValid();
        submit();
        expect(await screen.findByText(POPUP)).toBeInTheDocument();
        fireEvent.click(screen.getAllByRole('button', { name: /close/i }).at(-1)!);
        await waitFor(() => expect(screen.queryByText(POPUP)).toBeNull());
        expect(field('Enter account number').value).toBe('000500000055');
        expect(addBankDetailsAction).not.toHaveBeenCalled();
    });

    it('editing only the bank name saves straight away with no pop-up', async () => {
        updateBankDetailsAction.mockResolvedValue({});
        const { handleCancel, reloadTable } = renderModal(SAVED);
        type('Enter bank name', 'ICICI Bank');
        submit();
        await waitFor(() => expect(updateBankDetailsAction).toHaveBeenCalled());
        expect(updateBankDetailsAction.mock.calls[0][0]).toMatchObject({ bankId: 'bank-1', bankName: 'ICICI Bank' });
        expect(screen.queryByText(POPUP)).toBeNull();
        await waitFor(() => expect(handleCancel).toHaveBeenCalled());
        expect(reloadTable).toHaveBeenCalled();
    });

    it('editing the account number opens the pop-up; Save without verifying saves', async () => {
        updateBankDetailsAction.mockResolvedValue({});
        const { handleCancel } = renderModal(SAVED);
        type('Enter account number', '000500000066');
        submit();
        expect(await screen.findByText(POPUP)).toBeInTheDocument();
        fireEvent.click(screen.getByRole('button', { name: 'Save without verifying' }));
        await waitFor(() => expect(updateBankDetailsAction).toHaveBeenCalled());
        expect(updateBankDetailsAction.mock.calls[0][0]).toMatchObject({ bankId: 'bank-1', accountNumber: '000500000066' });
        await waitFor(() => expect(handleCancel).toHaveBeenCalled());
    });

    it('editing the holder name opens the pop-up and Proceed sends the bank id', async () => {
        checkFromForm.mockResolvedValue({ result: 'UNAVAILABLE', saved: false, reason: 'x' });
        renderModal(SAVED);
        type('Enter account holder name', 'Amit Kumar Verma');
        submit();
        fireEvent.click(await screen.findByRole('button', { name: 'Proceed' }));
        await waitFor(() => expect(checkFromForm).toHaveBeenCalled());
        expect(checkFromForm.mock.calls[0][0]).toMatchObject({
            employeeId: 'emp-1',
            bankId: 'bank-1',
            accountName: 'Amit Kumar Verma',
        });
    });

    it('a failed save keeps the form open', async () => {
        updateBankDetailsAction.mockResolvedValue(false);
        const { handleCancel } = renderModal(SAVED);
        type('Enter bank name', 'ICICI Bank');
        submit();
        await waitFor(() => expect(updateBankDetailsAction).toHaveBeenCalled());
        expect(handleCancel).not.toHaveBeenCalled();
    });
});
