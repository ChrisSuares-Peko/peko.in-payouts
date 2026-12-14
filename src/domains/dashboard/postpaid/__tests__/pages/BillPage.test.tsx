import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, Mock, vi } from 'vitest';

import usePostpaidBill from '../../hooks/usePostpaidBill';
import BillPage from '../../pages/BillPage';
import { BillDetail } from '../../types';
import { installMatchMedia } from '../fixtures/application';

const mockNavigate = vi.fn();

vi.mock('react-router-dom', async () => ({
    ...(await vi.importActual<typeof import('react-router-dom')>('react-router-dom')),
    useNavigate: () => mockNavigate,
}));

vi.mock('../../hooks/usePostpaidBill', () => ({ default: vi.fn() }));
vi.mock('../../hooks/useSubmitPayment', () => ({
    default: () => ({ submit: vi.fn().mockResolvedValue(true), isSubmitting: false }),
}));
const mockAuth = {
    role: 'corporate',
    id: 11,
    username: 'PEKO0042',
    subCorporateId: 0 as number | null,
};

vi.mock('@src/hooks/store', () => ({
    useAppSelector: (selector: any) => selector({ reducer: { auth: mockAuth } }),
    useAppDispatch: () => vi.fn(),
}));

const bill = (over: Partial<BillDetail> = {}): BillDetail => ({
    id: '9',
    billMonth: '2026-11',
    periodStart: '2026-11-01',
    periodEnd: '2026-11-30',
    totalAmount: '2373.75',
    paidAmount: '0.00',
    creditCarried: '0.00',
    amountDue: '2373.75',
    dueDate: '2099-12-05',
    status: 'open',
    paidAt: null,
    daysLate: null,
    transactionCount: 1,
    issued: true,
    transactions: [
        {
            id: '106',
            type: 'purchase',
            status: 'completed',
            amount: '2373.75',
            balanceAfter: '2373.75',
            createdAt: '2026-11-19T09:17:00.000Z',
            service: 'bbps_utility_electricity',
            serviceLabel: 'bbps_utility_electricity',
            description: 'Tata Power, electricity',
            referenceId: 'others:ORD-106',
            billId: '9',
            billMonth: '2026-11',
        },
    ],
    autopayEnabled: false,
    paymentMethod: 'bankTransfer',
    autopayCard: null,
    bankAccount: null,
    totalDue: '2373.75',
    creditBalance: '0.00',
    pendingAmount: '1000.00',
    schedule: {
        chargeOn: '2099-12-05',
        retries: ['2099-12-06', '2099-12-08'],
        pausesAfter: '2099-12-12',
    },
    payments: [
        {
            id: '31',
            billId: '9',
            billMonth: '2026-11',
            amount: '1000.00',
            receivedAmount: null,
            valueDate: null,
            allocation: null,
            method: 'bankTransfer',
            status: 'initiated',
            reference: 'UTR123456',
            attemptNo: 1,
            failureReason: null,
            note: null,
            hasProof: true,
            paidBy: '100001264',
            createdAt: '2026-12-03T05:50:00.000Z',
            updatedAt: '2026-12-03T05:50:00.000Z',
            slaDueAt: null,
            overSla: false,
        },
    ],
    ...over,
});

const givenBill = (value: BillDetail | null, loadFailed = false) =>
    (usePostpaidBill as unknown as Mock).mockReturnValue({
        bill: value,
        isLoading: false,
        loadFailed,
        refetch: vi.fn(),
    });

const renderPage = (billMonth = '2026-11') =>
    render(
        <MemoryRouter initialEntries={[`/postpaid/bills/${billMonth}`]}>
            <Routes>
                <Route path="/postpaid/bills/:billMonth" element={<BillPage />} />
            </Routes>
        </MemoryRouter>
    );

beforeEach(() => {
    vi.clearAllMocks();
    mockAuth.subCorporateId = 0;
    installMatchMedia();
    givenBill(bill());
});

describe('BillPage', () => {
    it('shows an issued bill with its schedule, rows and payment details', () => {
        renderPage();

        expect(usePostpaidBill).toHaveBeenCalledWith('2026-11');
        expect(screen.getByText('November 2026 bill')).toBeInTheDocument();
        expect(screen.getByText(/Due in \d+ days/)).toBeInTheDocument();
        expect(screen.getByText('Billing period 01 Nov 2026 to 30 Nov 2026')).toBeInTheDocument();
        expect(screen.getByText('Pay by 05 Dec 2099 by bank transfer')).toBeInTheDocument();
        expect(screen.getByText('Grace period ends')).toBeInTheDocument();
        expect(screen.getByText('Tata Power, electricity')).toBeInTheDocument();
        expect(screen.getAllByText('₹ 2,373.75').length).toBeGreaterThan(1);
        expect(screen.getByText('Bank transfer with a payment reference')).toBeInTheDocument();

        expect(screen.getByText('Payments on this bill')).toBeInTheDocument();
        expect(screen.getByText('Bank transfer · UTR123456')).toBeInTheDocument();
        expect(screen.getByText('Awaiting verification')).toBeInTheDocument();
        expect(screen.getByText('Payment under verification')).toBeInTheDocument();
        expect(
            screen.getByText(
                /We’re checking your transfer of ₹ 1,000.00 \(UTR UTR123456\), submitted 03 Dec 2026, .* against the bank credit\. This usually takes one business day\. ₹ 1,373.75 stays due after that\./
            )
        ).toBeInTheDocument();
        expect(screen.queryByText('Pay ₹ 2,373.75 now')).not.toBeInTheDocument();
        fireEvent.click(screen.getByText('Pay remaining ₹ 1,373.75'));
        expect(screen.getByText('Submit payment')).toBeInTheDocument();
        expect(screen.getByDisplayValue('1373.75')).toBeInTheDocument();

        fireEvent.click(screen.getByText('Download statement'));
        expect(mockNavigate).toHaveBeenCalledWith('/postpaid/bills/2026-11/statement');
    });

    it('asks for everything due when other bills are unpaid too', () => {
        givenBill(bill({ totalDue: '3373.75', pendingAmount: '0.00', payments: [] }));
        renderPage();

        expect(screen.getByText('Pay ₹ 3,373.75 now')).toBeInTheDocument();
        expect(
            screen.getByText('Includes ₹ 1,000.00 from other unpaid bills.')
        ).toBeInTheDocument();
        fireEvent.click(screen.getByText('Pay ₹ 3,373.75 now'));
        expect(screen.getByDisplayValue('3373.75')).toBeInTheDocument();
        expect(
            screen.getByText(
                /Transfer ₹ 3,373.75 to settle everything due on your Postpaid account/
            )
        ).toBeInTheDocument();
    });

    it('offers the full amount when nothing is pending and blocks paying once the transfers cover the bill', () => {
        givenBill(bill({ pendingAmount: '0.00', payments: [] }));
        const { unmount } = renderPage();
        expect(screen.queryByText('Payment under verification')).not.toBeInTheDocument();
        expect(screen.getByText('Pay ₹ 2,373.75 now')).toBeInTheDocument();
        expect(screen.getByText('No payments yet.')).toBeInTheDocument();
        unmount();

        const pending = bill().payments[0];
        givenBill(
            bill({
                pendingAmount: '2373.75',
                payments: [
                    { ...pending, id: '32', amount: '1373.75', reference: 'UTR222' },
                    pending,
                ],
            })
        );
        renderPage();
        expect(
            screen.getByText(
                'We’re checking your 2 transfers totalling ₹ 2,373.75 against the bank credit. This usually takes one business day. The bill closes once it’s confirmed.'
            )
        ).toBeInTheDocument();
        const blocked = screen.getByRole('button', { name: /Payment under verification/ });
        expect(blocked).toBeDisabled();
        expect(screen.queryByText(/^Pay (remaining|₹)/)).not.toBeInTheDocument();
        expect(screen.getByText('Bank transfer · UTR222')).toBeInTheDocument();
    });

    it('explains the current month before the bill is issued and keeps an autopay-flagged account on bank transfer', () => {
        givenBill(
            bill({
                id: null,
                issued: false,
                issueDate: '2026-12-01',
                autopayEnabled: true,
                paymentMethod: 'autopay',
                transactions: [],
                transactionCount: 0,
                totalDue: '0.00',
                pendingAmount: '0.00',
                payments: [],
            })
        );
        renderPage('current');

        expect(usePostpaidBill).toHaveBeenCalledWith('current');
        expect(screen.getByText('Not issued yet')).toBeInTheDocument();
        expect(screen.getByText('This bill is not issued yet')).toBeInTheDocument();
        expect(screen.getByText('Pay by 05 Dec 2099 by bank transfer')).toBeInTheDocument();
        expect(screen.getByText('Payment due')).toBeInTheDocument();
        expect(screen.queryByText('Autopay on 05 Dec 2099')).not.toBeInTheDocument();
        expect(screen.queryByText('Retry if it fails')).not.toBeInTheDocument();
        expect(screen.queryByText('Download statement')).not.toBeInTheDocument();
        expect(screen.getByText('No transactions in this bill.')).toBeInTheDocument();
        expect(screen.queryByText('Set up autopay mandate')).not.toBeInTheDocument();
        expect(screen.queryByText('Payments on this bill')).not.toBeInTheDocument();
        expect(screen.queryByText('Payments since the last bill')).not.toBeInTheDocument();
        expect(screen.getByText('Pay ₹ 2,373.75 now')).toBeInTheDocument();
    });

    it('says the verification is late and shows what the bank received on settled transfers', () => {
        const pending = bill().payments[0];
        givenBill(
            bill({
                payments: [
                    { ...pending, overSla: true },
                    {
                        ...pending,
                        id: '30',
                        status: 'success',
                        amount: '500.00',
                        receivedAmount: '450.00',
                        valueDate: '2026-11-28',
                        reference: 'UTR777',
                        overSla: false,
                    },
                ],
            })
        );
        renderPage();

        expect(screen.getByText('Verification is taking longer than usual')).toBeInTheDocument();
        expect(screen.getByText('Taking longer than usual. We’re on it.')).toBeInTheDocument();
        expect(screen.getByText('Received ₹ 450.00 on 28 Nov 2026')).toBeInTheDocument();
    });

    it('lists an early transfer under verification on the current month', () => {
        givenBill(
            bill({
                id: null,
                issued: false,
                issueDate: '2026-12-01',
                totalDue: '0.00',
                pendingAmount: '500.00',
                payments: [
                    { ...bill().payments[0], billId: null, billMonth: null, amount: '500.00' },
                ],
            })
        );
        renderPage('current');

        expect(screen.getByText('Payments since the last bill')).toBeInTheDocument();
        expect(screen.getByText('Payment under verification')).toBeInTheDocument();
        expect(screen.getByText('Pay remaining ₹ 1,873.75')).toBeInTheDocument();
    });

    it('tells a sub-user that only the owner can pay', () => {
        mockAuth.subCorporateId = 3;
        givenBill(bill({ pendingAmount: '0.00', payments: [] }));
        renderPage();

        expect(
            screen.getByText('Only the account owner can pay Postpaid bills.')
        ).toBeInTheDocument();
        expect(screen.queryByText('Pay ₹ 2,373.75 now')).not.toBeInTheDocument();
    });

    const settled = (over: Partial<BillDetail> = {}): BillDetail =>
        bill({
            id: null,
            issued: false,
            issueDate: '2099-12-01',
            totalDue: '0.00',
            amountDue: '2373.75',
            pendingAmount: '0.00',
            creditBalance: '2373.75',
            payments: [],
            ...over,
        });

    it('drops the Pay button and offers a quiet advance link once the credit covers everything', () => {
        givenBill(settled());
        renderPage('current');

        expect(screen.queryByText(/^Pay (remaining|₹)/)).not.toBeInTheDocument();
        expect(screen.queryByText('Payment under verification')).not.toBeInTheDocument();
        expect(screen.getByText('Pay in advance')).toBeInTheDocument();
    });

    it('names the credit left over above the spend', () => {
        givenBill(settled({ creditBalance: '3000.00' }));
        renderPage('current');

        expect(
            screen.getByText('₹ 626.25 stays as credit for your next bill.')
        ).toBeInTheDocument();
    });

    it('opens the advance window with an empty amount and credit wording', () => {
        givenBill(settled());
        renderPage('current');

        fireEvent.click(screen.getByText('Pay in advance'));

        expect(screen.getByText('Submit advance payment')).toBeInTheDocument();
        expect(screen.queryByDisplayValue('2373.75')).not.toBeInTheDocument();
    });

    it('says how much an advance payment carried to the next bill, and nothing when none did', () => {
        givenBill(
            bill({
                totalAmount: '0.00',
                amountDue: '0.00',
                totalDue: '0.00',
                status: 'paid',
                creditCarried: '5000.00',
            })
        );
        const { unmount } = renderPage('2026-11');

        expect(screen.getByText('Carried to next bill')).toBeInTheDocument();
        expect(screen.getByText('₹ 5,000.00')).toBeInTheDocument();

        unmount();
        givenBill(bill());
        renderPage('2026-11');

        expect(screen.queryByText('Carried to next bill')).not.toBeInTheDocument();
    });

    it('keeps the advance link away from a sub-user', () => {
        mockAuth.subCorporateId = 3;
        givenBill(settled());
        renderPage('current');

        expect(screen.queryByText('Pay in advance')).not.toBeInTheDocument();
        expect(
            screen.queryByText('Only the account owner can pay Postpaid bills.')
        ).not.toBeInTheDocument();
    });

    it('offers a retry when the bill cannot be loaded', () => {
        givenBill(null, true);
        renderPage();

        expect(screen.getByText('We couldn’t load this bill')).toBeInTheDocument();
        fireEvent.click(screen.getByText('Back to Peko Postpaid'));
        expect(mockNavigate).toHaveBeenCalledWith('/postpaid/dashboard');
    });
});
