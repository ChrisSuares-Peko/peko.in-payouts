import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import PayBillModal from '../../components/bill/PayBillModal';
import { BillDetail } from '../../types';
import { installMatchMedia } from '../fixtures/application';

vi.mock('@src/hooks/store', () => ({
    useAppSelector: (selector: any) =>
        selector({ reducer: { auth: { role: 'corporate', id: 11, username: 'PEKO0042' } } }),
    useAppDispatch: () => vi.fn(),
}));

const bill = {
    id: '9',
    billMonth: '2026-11',
    periodStart: '2026-11-01',
    periodEnd: '2026-11-30',
    totalAmount: '2373.75',
    paidAmount: '0.00',
    creditCarried: '0.00',
    amountDue: '2373.75',
    dueDate: '2026-12-05',
    status: 'open',
    paidAt: null,
    daysLate: null,
    transactionCount: 1,
    issued: true,
    transactions: [],
    autopayEnabled: false,
    paymentMethod: 'bankTransfer',
    autopayCard: null,
    schedule: { chargeOn: '2026-12-05', retries: [], pausesAfter: '2026-12-12' },
    bankAccount: {
        accountName: 'Peko Platforms Private Limited',
        accountNumber: '50200012345678',
        ifsc: 'HDFC0001234',
        bankName: 'HDFC Bank',
        branch: 'Bengaluru',
    },
    totalDue: '2373.75',
    creditBalance: '0.00',
    pendingAmount: '0.00',
    payments: [],
} as BillDetail;

const onSubmit = vi.fn();
const onCancel = vi.fn();
const writeText = vi.fn();

beforeEach(() => {
    vi.clearAllMocks();
    installMatchMedia();
    onSubmit.mockResolvedValue(true);
    Object.assign(navigator, { clipboard: { writeText } });
});

describe('PayBillModal', () => {
    it('shows the account to pay into, with copy buttons, and the remark to add', () => {
        render(
            <PayBillModal open bill={bill} isBusy={false} onCancel={onCancel} onSubmit={onSubmit} />
        );

        expect(screen.getByText('Pay by bank transfer')).toBeInTheDocument();
        expect(
            screen.getByText(/Transfer ₹ 2,373.75 for your November 2026 bill/)
        ).toBeInTheDocument();
        expect(screen.getByText('Transfer to this account')).toBeInTheDocument();
        expect(screen.getByText('Peko Platforms Private Limited')).toBeInTheDocument();
        expect(screen.getByText('50200012345678')).toBeInTheDocument();
        expect(screen.getByText('HDFC0001234')).toBeInTheDocument();
        expect(screen.getByText('HDFC Bank, Bengaluru')).toBeInTheDocument();
        expect(screen.getByText('Add your Peko Account Number in the remarks')).toBeInTheDocument();
        expect(screen.getByText('PEKO0042')).toBeInTheDocument();
        expect(screen.getByText(/Put PEKO0042 in the remarks/)).toBeInTheDocument();

        fireEvent.click(screen.getByLabelText('Copy Account number'));
        expect(writeText).toHaveBeenLastCalledWith('50200012345678');
        fireEvent.click(screen.getByText('Copy all'));
        expect(writeText).toHaveBeenLastCalledWith(
            'Account name: Peko Platforms Private Limited\nAccount number: 50200012345678\nIFSC: HDFC0001234\nBank: HDFC Bank, Bengaluru'
        );
    });

    it('warns when no account is configured yet but still takes the reference', () => {
        render(
            <PayBillModal
                open
                bill={{ ...bill, bankAccount: null }}
                isBusy={false}
                onCancel={onCancel}
                onSubmit={onSubmit}
            />
        );

        expect(
            screen.getByText(
                'Bank transfer details aren’t available yet. Contact support before you transfer.'
            )
        ).toBeInTheDocument();
        expect(screen.queryByText('Transfer to this account')).not.toBeInTheDocument();
        expect(screen.getByPlaceholderText('For example N123456789012345')).toBeInTheDocument();
    });

    it('prefills the amount due and submits the reference against the bill month', async () => {
        render(
            <PayBillModal open bill={bill} isBusy={false} onCancel={onCancel} onSubmit={onSubmit} />
        );

        expect(screen.getByDisplayValue('2373.75')).toBeInTheDocument();

        fireEvent.change(screen.getByPlaceholderText('For example N123456789012345'), {
            target: { value: ' utr 1234-5678 9012 ' },
        });
        fireEvent.change(screen.getByPlaceholderText('Anything our team should know, optional'), {
            target: { value: 'NEFT from HDFC' },
        });
        fireEvent.click(screen.getByText('Submit payment'));

        await waitFor(() =>
            expect(onSubmit).toHaveBeenCalledWith({
                billMonth: '2026-11',
                amount: 2373.75,
                reference: 'UTR123456789012',
                note: 'NEFT from HDFC',
            })
        );
        await waitFor(() => expect(onCancel).toHaveBeenCalled());
    });

    it('asks only for what is still due when a transfer is under verification', () => {
        render(
            <PayBillModal
                open
                bill={{ ...bill, pendingAmount: '1000.00' }}
                isBusy={false}
                onCancel={onCancel}
                onSubmit={onSubmit}
            />
        );

        expect(screen.getByDisplayValue('1373.75')).toBeInTheDocument();
        expect(
            screen.getByText(
                /Transfer ₹ 1,373.75 for your November 2026 bill from your business bank account. ₹ 1,000.00 you submitted earlier is still under verification./
            )
        ).toBeInTheDocument();
    });

    it('refuses a short reference and asks for the receipt from ₹ 50,000', async () => {
        render(
            <PayBillModal
                open
                bill={{ ...bill, amountDue: '60000.00', totalDue: '60000.00' }}
                isBusy={false}
                onCancel={onCancel}
                onSubmit={onSubmit}
            />
        );

        expect(
            screen.getByText(/Transfers from personal accounts are returned/)
        ).toBeInTheDocument();
        fireEvent.change(screen.getByPlaceholderText('For example N123456789012345'), {
            target: { value: 'UTR9' },
        });
        fireEvent.click(screen.getByText('Submit payment'));
        await waitFor(() =>
            expect(screen.getByText(/12 to 22 letters or digits/)).toBeInTheDocument()
        );

        fireEvent.change(screen.getByPlaceholderText('For example N123456789012345'), {
            target: { value: 'N123456789012' },
        });
        fireEvent.click(screen.getByText('Submit payment'));
        await waitFor(() =>
            expect(
                screen.getByText('Attach the transfer receipt for payments of ₹ 50,000.00 or more.')
            ).toBeInTheDocument()
        );
        expect(onSubmit).not.toHaveBeenCalled();
    });

    it('refuses to submit without a bank reference', async () => {
        render(
            <PayBillModal open bill={bill} isBusy={false} onCancel={onCancel} onSubmit={onSubmit} />
        );

        fireEvent.click(screen.getByText('Submit payment'));

        await waitFor(() =>
            expect(
                screen.getByText('Enter the bank reference (UTR) of your transfer.')
            ).toBeInTheDocument()
        );
        expect(onSubmit).not.toHaveBeenCalled();
    });

    it('opens empty with advance framing and submits without a bill month', async () => {
        render(
            <PayBillModal
                open
                mode="advance"
                bill={{ ...bill, totalDue: '0.00', creditBalance: '2373.75' }}
                isBusy={false}
                onCancel={onCancel}
                onSubmit={onSubmit}
            />
        );

        expect(screen.getByText('Pay in advance')).toBeInTheDocument();
        expect(screen.getByText('Submit advance payment')).toBeInTheDocument();
        expect(screen.queryByDisplayValue('2373.75')).not.toBeInTheDocument();
        expect(
            screen.getByText(
                /Transfer any amount you want to keep as credit on your Postpaid account/
            )
        ).toBeInTheDocument();

        fireEvent.change(screen.getByPlaceholderText('0.00'), { target: { value: '5000' } });
        fireEvent.change(screen.getByPlaceholderText('For example N123456789012345'), {
            target: { value: 'N123456789012' },
        });
        fireEvent.click(screen.getByText('Submit advance payment'));

        await waitFor(() =>
            expect(onSubmit).toHaveBeenCalledWith({
                amount: 5000,
                reference: 'N123456789012',
                advance: true,
                note: '',
            })
        );
    });

    it('leaves the bill month out for the current month and rejects the wrong file type', async () => {
        render(
            <PayBillModal
                open
                bill={{ ...bill, id: null, issued: false }}
                isBusy={false}
                onCancel={onCancel}
                onSubmit={onSubmit}
            />
        );

        const input = document.querySelector('input[type="file"]') as HTMLInputElement;
        fireEvent.change(input, {
            target: { files: [new File(['x'], 'proof.exe', { type: 'application/octet-stream' })] },
        });
        await waitFor(() =>
            expect(screen.getByText(/This file type is not allowed/)).toBeInTheDocument()
        );

        fireEvent.change(screen.getByPlaceholderText('For example N123456789012345'), {
            target: { value: 'N123456789012' },
        });
        fireEvent.click(screen.getByText('Submit payment'));

        await waitFor(() =>
            expect(onSubmit).toHaveBeenCalledWith({
                amount: 2373.75,
                reference: 'N123456789012',
                note: '',
            })
        );
    });
});
