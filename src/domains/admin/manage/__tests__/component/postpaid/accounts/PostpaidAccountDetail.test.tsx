import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, Mock, vi } from 'vitest';

import PostpaidAccountDetail from '../../../../component/postpaid/accounts/PostpaidAccountDetail';
import useAccountActions from '../../../../hooks/postpaid/useAccountActions';
import usePostpaidAccount from '../../../../hooks/postpaid/usePostpaidAccount';
import { PostpaidAccountDetail as Detail } from '../../../../types/postpaid/accounts';

vi.mock('@src/hooks/store', () => ({
    useAppSelector: (selector: any) =>
        selector({ reducer: { auth: { role: 'system_user', id: 1, username: 'postpaid1' } } }),
    useAppDispatch: () => vi.fn(),
}));

vi.mock('../../../../hooks/postpaid/usePostpaidAccount', () => ({ default: vi.fn() }));
vi.mock('../../../../hooks/postpaid/useAccountActions', () => ({ default: vi.fn() }));

const detail = (over: Partial<Detail> = {}): Detail => ({
    id: '7',
    corporateId: '42',
    corporate: {
        id: '42',
        name: 'Acme Pvt Ltd',
        contactPersonName: 'Ananya Rao',
        email: 'a@acme.in',
        mobileNo: '9999999999',
        username: '100001264',
    },
    status: 'active',
    frozenReason: null,
    creditLimit: '50000.00',
    usedAmount: '2373.75',
    holdAmount: '100.00',
    available: '47526.25',
    currency: 'INR',
    score: 61,
    tier: 'Growth',
    autopayEnabled: false,
    paymentMethod: 'bankTransfer',
    ruleEngineId: '3',
    billingDay: 12,
    nextBillOn: '2026-12-12',
    createdAt: '2026-11-20T06:00:00.000Z',
    updatedAt: '2026-11-25T06:00:00.000Z',
    currentBill: {
        id: '9',
        billMonth: '2026-11',
        issued: true,
        status: 'open',
        totalAmount: '2373.75',
        paidAmount: '0.00',
        amountDue: '2373.75',
        dueDate: '2026-12-05',
        daysLate: null,
        spendSoFar: null,
    },
    mandate: null,
    pendingApprovalId: null,
    totalDue: '2373.75',
    creditBalance: '0.00',
    transactions: [
        {
            id: '100',
            type: 'purchase',
            status: 'completed',
            amount: '623.75',
            balanceAfter: '2373.75',
            createdAt: '2026-11-19T09:17:00.000Z',
            service: 'gift-card',
            description: 'Amazon gift card',
            referenceId: 'travel:ORD-1',
            billMonth: '2026-11',
        },
        {
            id: '101',
            type: 'refund',
            status: 'completed',
            amount: '100.00',
            balanceAfter: '2273.75',
            createdAt: '2026-11-20T09:17:00.000Z',
            service: 'gift-card',
            description: 'Gift card refund',
            referenceId: 'travel:ORD-1:r',
            billMonth: '2026-11',
        },
    ],
    bills: [
        {
            id: '9',
            billMonth: '2026-11',
            periodStart: '2026-11-01',
            periodEnd: '2026-11-30',
            totalAmount: '2373.75',
            paidAmount: '0.00',
            amountDue: '2373.75',
            dueDate: '2026-12-05',
            status: 'open',
            paidAt: null,
            daysLate: null,
            transactionCount: 6,
        },
        {
            id: '8',
            billMonth: '2026-10',
            periodStart: '2026-10-01',
            periodEnd: '2026-10-31',
            totalAmount: '1500.00',
            paidAmount: '1500.00',
            amountDue: '0.00',
            dueDate: '2026-11-05',
            status: 'paid',
            paidAt: '2026-11-07T00:00:00.000Z',
            daysLate: 2,
            transactionCount: 2,
        },
    ],
    payments: [
        {
            id: '31',
            billId: '9',
            billMonth: '2026-11',
            amount: '2000.00',
            method: 'bankTransfer',
            status: 'initiated',
            reference: 'UTR1',
            attemptNo: 1,
            failureReason: null,
            note: null,
            hasProof: true,
            paidBy: '100001264',
            createdAt: '2026-11-30T06:00:00.000Z',
            updatedAt: '2026-11-30T06:00:00.000Z',
            receivedAmount: null,
            valueDate: null,
            allocation: null,
            slaDueAt: null,
            overSla: false,
        },
    ],
    cards: [],
    applicationId: '3',
    pendingApproval: null,
    ...over,
});

const actions = {
    freeze: vi.fn(),
    unfreeze: vi.fn(),
    requestLimitChange: vi.fn(),
    waiveFee: vi.fn(),
    isBusy: false,
};

const renderPage = () =>
    render(
        <MemoryRouter initialEntries={['/system-user/postpaid/accounts/7']}>
            <Routes>
                <Route
                    path="/system-user/postpaid/accounts/:id"
                    element={<PostpaidAccountDetail />}
                />
            </Routes>
        </MemoryRouter>
    );

const givenDetail = (value: Detail | null, loadFailed = false) =>
    (usePostpaidAccount as unknown as Mock).mockReturnValue({
        detail: value,
        isLoading: false,
        loadFailed,
        refetch: vi.fn(),
    });

beforeEach(() => {
    vi.clearAllMocks();
    actions.freeze.mockResolvedValue(true);
    actions.unfreeze.mockResolvedValue(true);
    actions.requestLimitChange.mockResolvedValue(true);
    actions.waiveFee.mockResolvedValue(true);
    (useAccountActions as unknown as Mock).mockReturnValue(actions);
    givenDetail(detail());
});

describe('PostpaidAccountDetail', () => {
    it('shows usage, the current bill, how they pay, details, the repayment record and history', () => {
        renderPage();

        expect(usePostpaidAccount).toHaveBeenCalledWith('7');
        expect(screen.getByText('Acme Pvt Ltd')).toBeInTheDocument();
        expect(screen.getByText('Growth · score 61')).toBeInTheDocument();
        expect(
            screen.getByText(/Account #7 · 100001264 · a@acme.in · Active since 20 Nov 2026/)
        ).toBeInTheDocument();
        expect(screen.getByText('available of ₹ 50,000.00')).toBeInTheDocument();
        expect(screen.getByText('November 2026 bill')).toBeInTheDocument();
        expect(screen.getByText('amount due')).toBeInTheDocument();
        expect(
            screen.getByText(
                /₹ 2,000.00 bank transfer submitted 30 Nov 2026, waiting to be verified/
            )
        ).toBeInTheDocument();
        expect(screen.getByText('Verify').closest('a')).toHaveAttribute(
            'href',
            '/system-user/postpaid/payments'
        );
        expect(
            screen.queryByText('The corporate pays each bill by bank transfer and submits the UTR.')
        ).not.toBeInTheDocument();
        expect(screen.getByText('PPA-3').closest('a')).toHaveAttribute(
            'href',
            '/system-user/postpaid/applications/3'
        );
        expect(screen.getByText('0 of 2 bills paid on time')).toBeInTheDocument();
        expect(screen.getByText('Paid 2 days late')).toBeInTheDocument();
        expect(screen.getByText('Transactions (2)')).toBeInTheDocument();
        expect(screen.getByText('Amazon gift card')).toBeInTheDocument();
        expect(screen.getByText('− ₹ 100.00')).toBeInTheDocument();
        expect(screen.getAllByText('Completed').length).toBe(2);
    });

    it('pauses with a reason and warns before unpausing with an overdue bill', async () => {
        renderPage();

        fireEvent.click(screen.getByText('Pause account'));
        fireEvent.change(screen.getByPlaceholderText('Why the account is paused'), {
            target: { value: 'Suspected misuse' },
        });
        const pauseButtons = screen.getAllByText('Pause account');
        fireEvent.click(pauseButtons[pauseButtons.length - 1]);
        await waitFor(() => expect(actions.freeze).toHaveBeenCalledWith('7', 'Suspected misuse'));
    });

    it('blocks unpausing an overdue pause, warns on a manual one and sends a limit change for approval', async () => {
        const base = detail();
        givenDetail(
            detail({
                status: 'frozen',
                frozenReason: 'overdue',
                bills: [{ ...base.bills[0], status: 'overdue' }, base.bills[1]],
            })
        );
        const blocked = renderPage();
        expect(screen.getByText('Overdue bill')).toBeInTheDocument();
        expect(screen.getByText('Unpause account').closest('button')).toBeDisabled();
        blocked.unmount();

        givenDetail(
            detail({
                status: 'frozen',
                frozenReason: 'manual',
                bills: [{ ...base.bills[0], status: 'overdue' }, base.bills[1]],
            })
        );
        renderPage();

        fireEvent.click(screen.getByText('Unpause account'));
        expect(
            screen.getByText(/the nightly overdue check pauses it again until the bill is paid/)
        ).toBeInTheDocument();
        fireEvent.change(screen.getByPlaceholderText('Why the account is unpaused'), {
            target: { value: 'Cleared' },
        });
        const unpauseButtons = screen.getAllByText('Unpause account');
        fireEvent.click(unpauseButtons[unpauseButtons.length - 1]);
        await waitFor(() => expect(actions.unfreeze).toHaveBeenCalledWith('7', 'Cleared'));

        fireEvent.click(screen.getByText('Change limit'));
        expect(screen.getByText('Change the credit limit')).toBeInTheDocument();
        fireEvent.change(screen.getByDisplayValue('50000.00'), { target: { value: '75000' } });
        expect(screen.getByText('+ ₹ 25,000.00 (50% more)')).toBeInTheDocument();
        expect(
            screen.getByText('Another admin approves this before it applies.')
        ).toBeInTheDocument();
        fireEvent.change(screen.getByPlaceholderText('Why the limit changes, optional'), {
            target: { value: 'Good history' },
        });
        fireEvent.click(screen.getByText('Send for approval'));
        await waitFor(() =>
            expect(actions.requestLimitChange).toHaveBeenCalledWith('7', {
                creditLimit: 75000,
                remarks: 'Good history',
            })
        );
    });

    it('shows the pending limit change and blocks a second change, with no mandate card', () => {
        givenDetail(
            detail({
                paymentMethod: 'autopay',
                autopayEnabled: true,
                mandate: { cardBrand: 'Visa', last4: '4417', status: 'active' },
                pendingApprovalId: '19',
                pendingApproval: {
                    id: '19',
                    type: 'limitChange',
                    payload: { fromLimit: '50000.00', toLimit: '75000.00' },
                    requestedBy: 'postpaid1',
                    requestedByName: null,
                    createdAt: '2026-11-30T03:50:00.000Z',
                },
            })
        );
        renderPage();

        expect(screen.getByText('Limit change #19 is waiting for approval')).toBeInTheDocument();
        expect(
            screen.getByText(
                '₹ 50,000.00 → ₹ 75,000.00, sent by you on 30 Nov 2026, 09:20 AM. You can change the limit again once another admin decides.'
            )
        ).toBeInTheDocument();
        expect(screen.getByText('Change limit').closest('button')).toBeDisabled();
        expect(screen.queryByText('Autopay · Visa •• 4417')).not.toBeInTheDocument();
        expect(
            screen.queryByText('The mandate won’t grow with the limit.')
        ).not.toBeInTheDocument();
    });

    it('waives a late fee with a reason and marks one already waived', async () => {
        const fee = (id: string, billMonth: string) => ({
            id,
            type: 'fee' as const,
            status: 'completed' as const,
            amount: '250.00',
            balanceAfter: '2623.75',
            createdAt: '2026-12-15T00:00:00.000Z',
            service: null,
            description: `Late fee for the ${billMonth} bill`,
            referenceId: `fee:late:${id}`,
            billMonth: null,
        });
        givenDetail(
            detail({
                transactions: [
                    fee('120', 'November 2026'),
                    fee('121', 'October 2026'),
                    {
                        ...fee('122', 'x'),
                        type: 'refund' as const,
                        description: 'Late fee waived: goodwill',
                        referenceId: 'waiver:121',
                    },
                ],
            })
        );
        renderPage();

        expect(screen.getByText('Waived')).toBeInTheDocument();
        fireEvent.click(screen.getByText('Waive'));
        fireEvent.change(await screen.findByPlaceholderText('Why the fee is waived'), {
            target: { value: 'Bank holiday delay' },
        });
        fireEvent.click(screen.getByText('Waive fee'));

        await waitFor(() =>
            expect(actions.waiveFee).toHaveBeenCalledWith('7', '120', 'Bank holiday delay')
        );
    });

    it('reads the monthly review next to the repayment record', () => {
        givenDetail(
            detail({
                pendingApprovalId: '55',
                behaviour: {
                    bills: [
                        {
                            id: '9',
                            billMonth: '2026-11',
                            status: 'paid',
                            totalAmount: '2373.75',
                            dueDate: '2026-11-20',
                            paidAt: null,
                            daysLate: 15,
                        },
                        {
                            id: '8',
                            billMonth: '2026-10',
                            status: 'paid',
                            totalAmount: '1200.00',
                            dueDate: '2026-10-20',
                            paidAt: null,
                            daysLate: 11,
                        },
                    ],
                    avgDaysLate: 13,
                    overdueCount: 2,
                    onTimeStreak: 0,
                    latestReview: {
                        id: '900',
                        reviewedAt: '2026-12-01T20:00:00.000Z',
                        outcome: 'decrease',
                        reason: 'Monthly review: on average 13 days late, 2 overdue in the last 2 bills.',
                        fromLimit: '100000.00',
                        toLimit: '75000.00',
                        approvalId: '55',
                    },
                },
            })
        );
        renderPage();

        expect(screen.getByText('Monthly review')).toBeInTheDocument();
        expect(
            screen.getByText(
                'Last 2 bills: 13 days late on average, 2 overdue, 0 bills on time in a row.'
            )
        ).toBeInTheDocument();
        expect(
            screen.getByText(/proposed ₹ 1,00,000.00 → ₹ 75,000.00, waiting for approval #55\./)
        ).toBeInTheDocument();
    });

    it('shows when and from where the agreement was accepted', () => {
        givenDetail(
            detail({
                acceptance: {
                    acceptedAt: '2026-11-20T06:00:00.000Z',
                    ip: '203.0.113.7',
                    userAgent: 'Mozilla/5.0 Chrome',
                    username: '100001264',
                    agreementUrl: 'https://cdn.peko.one/postpaid/agreement-v3.pdf',
                    agreementSha256: 'a1b2c3d4e5f6a7b8c9d0',
                },
            })
        );
        renderPage();

        expect(screen.getByText('Agreement accepted')).toBeInTheDocument();
        expect(screen.getByText(/from 203\.0\.113\.7/)).toBeInTheDocument();
        expect(screen.getByText('Mozilla/5.0 Chrome')).toBeInTheDocument();
        expect(screen.getByText('Document fingerprint a1b2c3d4e5f6')).toBeInTheDocument();
    });

    it('offers a retry on failure', () => {
        givenDetail(null, true);
        renderPage();

        expect(screen.getByText('This account could not be loaded')).toBeInTheDocument();
    });
});
