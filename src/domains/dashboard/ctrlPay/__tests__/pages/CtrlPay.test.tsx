import '@testing-library/jest-dom/vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { Mock, beforeEach, describe, expect, it, vi } from 'vitest';

import { useAppDispatch } from '@src/hooks/store';
import { showToast } from '@src/slices/apiSlice';

import { checkConsent, getOnboardingStatus, recordConsent } from '../../api/onboardingApi';
import { fetchMembers } from '../../api/teamApi';
import * as walletApi from '../../api/walletApi';
import CtrlPay from '../../pages/CtrlPay';
import { CTRLPAY_APP_LINKS } from '../../utils/constants';
import {
    BUSINESS,
    apiTransaction,
    onboardingStatus,
    teamMember,
    walletOverview,
} from '../fixtures';

vi.mock('@src/hooks/store', () => ({
    useAppDispatch: vi.fn(),
    useAppSelector: vi.fn(),
}));
vi.mock('@domains/dashboard/needHelp/hooks/useLatestTicket', () => ({
    useLatestTicket: vi.fn(() => ({ lastRaisedAt: null, isLoading: false, hasFailed: false })),
}));
vi.mock('../../api/onboardingApi', () => ({
    getOnboardingStatus: vi.fn(),
    checkConsent: vi.fn(),
    recordConsent: vi.fn(),
}));
vi.mock('../../api/teamApi', async importOriginal => ({
    ...(await importOriginal<typeof import('../../api/teamApi')>()),
    fetchMembers: vi.fn(),
}));
vi.mock('../../api/walletApi', () => ({
    fetchWalletOverview: vi.fn(),
    fetchVirtualAccount: vi.fn(),
    fetchSenderAccounts: vi.fn(),
    createSenderAccount: vi.fn(),
    deleteSenderAccount: vi.fn(),
    fetchTransactionPage: vi.fn(),
    fetchAllTransactions: vi.fn(),
    fetchStatement: vi.fn(),
    fetchCompanyProfile: vi.fn(),
    fetchTransactionMethods: vi.fn(),
}));

const walletTeam = () => [
    ...['a', 'b', 'c', 'd', 'e'].map(id => teamMember({ id, status: 'Active' })),
    teamMember({ id: 'f', accepted: false, status: 'Invited' }),
    teamMember({ id: 'g', accepted: false, status: 'Invited' }),
    teamMember({ id: 'h', status: 'Device binding pending' }),
    teamMember({ id: 'i', status: 'Blocked' }),
];

const LocationProbe = () => <span data-testid="location">{useLocation().search}</span>;

const renderPage = (entry = '/ctrlpay') =>
    render(
        <MemoryRouter initialEntries={[entry]}>
            <CtrlPay />
            <LocationProbe />
        </MemoryRouter>
    );

const sectionTitled = async (title: string): Promise<HTMLElement> =>
    (await screen.findByText(title)).closest('section') as HTMLElement;

beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
    (useAppDispatch as unknown as Mock).mockReturnValue(vi.fn());
    (getOnboardingStatus as Mock).mockResolvedValue(
        onboardingStatus('WALLET_CREATED', { dashboardEntered: true })
    );
    (checkConsent as Mock).mockResolvedValue({ required: false, consent: null });
    (walletApi.fetchWalletOverview as Mock).mockResolvedValue(walletOverview());
    (walletApi.fetchAllTransactions as Mock).mockResolvedValue([apiTransaction()]);
    (walletApi.fetchTransactionPage as Mock).mockResolvedValue({
        total: 1,
        rows: [apiTransaction()],
    });
    (walletApi.fetchSenderAccounts as Mock).mockResolvedValue([]);
    (fetchMembers as Mock).mockResolvedValue(walletTeam());
    (walletApi.fetchVirtualAccount as Mock).mockResolvedValue(null);
    (walletApi.fetchTransactionMethods as Mock).mockResolvedValue([
        { value: 'UPI', label: 'UPI' },
        { value: 'WALLET', label: 'Wallet' },
        { value: 'LOAD_VIA_UPI', label: 'Load via UPI' },
        { value: 'LOAD_VIA_AXIS', label: 'Load via Internet Banking' },
        { value: 'LOAD_VIA_CTRLPAY_UPI', label: 'Load via CTRLPay UPI' },
    ]);
});

describe('CtrlPay page', () => {
    it('opens on the dashboard with only the tabs CTRLPay can back, and the real wallet', async () => {
        renderPage();

        expect(await screen.findByRole('tab', { name: 'Dashboard' })).toBeInTheDocument();
        expect(screen.getAllByRole('tab').map(tab => tab.textContent)).toEqual([
            'Dashboard',
            'Funds',
            'Users',
            'Transactions',
            'Statements',
            'Settings',
        ]);
        expect(screen.getAllByAltText('Mswipe').length).toBeGreaterThan(0);
        expect(screen.getByText('CTRLPay Dashboard')).toBeInTheDocument();
        expect((await screen.findAllByText('₹85,650.00')).length).toBeGreaterThan(0);
        expect(screen.getByText('of the ₹2,00,000 cap')).toBeInTheDocument();
        expect(screen.getByText('43% of the ₹2,00,000.00 RBI cap')).toBeInTheDocument();
        expect(screen.getByText('2/5')).toBeInTheDocument();
        expect(screen.getByText('Active users')).toBeInTheDocument();
        expect(screen.getByText('5/9')).toBeInTheDocument();
        expect(screen.getByText('3 pending activation')).toBeInTheDocument();
        expect(screen.queryByText('This month loaded')).not.toBeInTheDocument();
        expect(screen.queryByText('Top spenders')).not.toBeInTheDocument();
        await waitFor(() =>
            expect(screen.getAllByText('HP Petrol Pump - Lower Parel')).toHaveLength(2)
        );
        expect(walletApi.fetchAllTransactions).toHaveBeenCalledWith(
            expect.objectContaining({ kind: 'Spend' })
        );
    });

    it("ranks this month's payees and shows what is left of today's limits", async () => {
        renderPage();

        const payees = await sectionTitled('Top payees');
        expect(await within(payees).findByText('HP Petrol Pump - Lower Parel')).toBeInTheDocument();
        expect(within(payees).getByText('₹4,640.00 (100%)')).toBeInTheDocument();

        const limits = await sectionTitled("Today's limits");
        expect(await within(limits).findByRole('img', { name: '23% used' })).toBeInTheDocument();
        expect(within(limits).getByRole('img', { name: '0% used' })).toBeInTheDocument();
        expect(within(limits).getByText('₹38,650.00 left')).toBeInTheDocument();
        expect(within(limits).getByText('22 of 25 payments left')).toBeInTheDocument();
        expect(within(limits).getByText('of ₹50,000 cap')).toBeInTheDocument();
        expect(within(limits).getByText('₹1,00,000.00 left')).toBeInTheDocument();
        expect(within(limits).getByText('of ₹1,00,000 cap')).toBeInTheDocument();
    });

    it('shows the allowance without a gauge until its daily cap is known', async () => {
        (walletApi.fetchWalletOverview as Mock).mockResolvedValue(
            walletOverview({
                dailyLimits: {
                    newPayees: {
                        amountLeft: 38650,
                        countLeft: 22,
                        amountCap: null,
                        countCap: null,
                    },
                    savedPayees: { amountLeft: 100000, countLeft: 50 },
                },
            })
        );
        renderPage();

        const limits = await sectionTitled("Today's limits");
        expect(await within(limits).findByText('₹38,650.00 left')).toBeInTheDocument();
        expect(within(limits).getByText('22 payments left')).toBeInTheDocument();
        expect(within(limits).queryByRole('img')).not.toBeInTheDocument();
        expect(within(limits).queryByText(/cap$/)).not.toBeInTheDocument();
    });

    it("measures this month's spend against the wallet's monthly limit", async () => {
        renderPage();

        const policy = await sectionTitled('Spending limits');
        expect(await within(policy).findByText('₹4,640.00 / ₹20,000.00')).toBeInTheDocument();
        expect(within(policy).getByText('Spent this month')).toBeInTheDocument();
        expect(within(policy).getByText('Up to ₹1,000.00')).toBeInTheDocument();
        expect(within(policy).getByText('₹100.00')).toBeInTheDocument();
    });

    it('says so when CTRLPay sets no spending policy on the wallet', async () => {
        (walletApi.fetchWalletOverview as Mock).mockResolvedValue(
            walletOverview({ policyLimits: null })
        );
        renderPage();

        const policy = await sectionTitled('Spending limits');
        expect(await within(policy).findByText('No spending limits')).toBeInTheDocument();
        expect(within(policy).queryByRole('img')).not.toBeInTheDocument();
    });

    it('invites the user to the app with both store links', async () => {
        renderPage();

        expect(await screen.findByText('Have an assistant in your pocket')).toBeInTheDocument();
        expect(
            screen.getByRole('link', { name: 'Get the CTRLPay app on Google Play' })
        ).toHaveAttribute('href', CTRLPAY_APP_LINKS.playStore);
        expect(
            screen.getByRole('link', { name: 'Get the CTRLPay app on App Store' })
        ).toHaveAttribute('href', CTRLPAY_APP_LINKS.appStore);
    });

    it('falls back to the dashboard for an unknown tab', async () => {
        renderPage('/ctrlpay?tab=unknown');
        expect(await screen.findByText('CTRLPay Dashboard')).toBeInTheDocument();
    });

    it('opens the dashboard for an old mandates link, with no demo data behind it', async () => {
        renderPage('/ctrlpay?tab=mandates');

        expect(await screen.findByText('CTRLPay Dashboard')).toBeInTheDocument();
        expect(screen.queryByText('Zoom Video')).not.toBeInTheDocument();
    });

    it('keeps the Users tab from a wallet member who is not the admin', async () => {
        (getOnboardingStatus as Mock).mockResolvedValue(
            onboardingStatus('WALLET_CREATED', {
                dashboardEntered: true,
                application: {
                    status: 'WALLET_CREATED',
                    customerName: BUSINESS,
                    constitutionCode: 'D',
                    constitutionDescription: 'Private Limited Company',
                    role: 'Regular',
                },
            })
        );
        renderPage('/ctrlpay?tab=users');

        expect(await screen.findByText('CTRLPay Dashboard')).toBeInTheDocument();
        expect(screen.queryByRole('tab', { name: 'Users' })).not.toBeInTheDocument();
        expect(await screen.findByText('This month loaded')).toBeInTheDocument();
        expect(screen.queryByText('Active users')).not.toBeInTheDocument();
        expect(fetchMembers).not.toHaveBeenCalled();
    });

    it('keeps the rest of the dashboard when the wallet users cannot be read', async () => {
        (fetchMembers as Mock).mockRejectedValue(new Error('team list failed'));
        renderPage();

        expect((await screen.findAllByText('₹85,650.00')).length).toBeGreaterThan(0);
        const tile = (await screen.findByText('Active users')).closest('div')
            ?.parentElement as HTMLElement;
        expect(within(tile).getByText('Could not load')).toBeInTheDocument();
        expect(screen.getByText('2/5')).toBeInTheDocument();
    });

    it('keeps the active tab in the URL and shows the wallet UPI ID', async () => {
        renderPage();

        fireEvent.click(await screen.findByRole('tab', { name: 'Funds' }));

        expect(screen.getByTestId('location')).toHaveTextContent('?tab=funds');
        expect(
            screen.getByText(
                'Load the wallet from a whitelisted bank account or by UPI, and choose which accounts may fund it.'
            )
        ).toBeInTheDocument();
        expect(await screen.findByText('vanta.logistics@ctrlpay')).toBeInTheDocument();
    });

    it('opens the Funds tab from the wallet card', async () => {
        renderPage();

        const walletCard = (await screen.findByText('Available balance')).closest('section');
        fireEvent.click(
            within(walletCard as HTMLElement).getByRole('button', { name: 'View all' })
        );

        expect(screen.getByTestId('location')).toHaveTextContent('?tab=funds');
    });

    it('shows each whitelisted account as a card and removes one only after confirming', async () => {
        (walletApi.fetchSenderAccounts as Mock).mockResolvedValue([
            {
                accountName: 'VANTA LOGISTICS PRIVATE LIMITED',
                accountNumber: '50100234554410',
                ifsc: 'HDFC0000240',
            },
            {
                accountName: 'VANTA OPERATIONS',
                accountNumber: '918020012342398',
                ifsc: 'UTIB0000123',
            },
        ]);
        (walletApi.deleteSenderAccount as Mock).mockResolvedValue({ removed: true });
        const dispatch = vi.fn();
        (useAppDispatch as unknown as Mock).mockReturnValue(dispatch);
        renderPage('/ctrlpay?tab=funds');

        fireEvent.click(await screen.findByRole('tab', { name: 'Bank accounts' }));

        const accounts = await sectionTitled('Whitelisted bank accounts');
        expect(within(accounts).getByText('VANTA LOGISTICS PRIVATE LIMITED')).toBeInTheDocument();
        expect(within(accounts).getAllByText('Account number')).toHaveLength(2);
        expect(within(accounts).getAllByText('IFSC code')).toHaveLength(2);
        expect(within(accounts).getByText('HDFC0000240')).toBeInTheDocument();
        expect(within(accounts).getByText('2 of 5 used.', { exact: false })).toBeInTheDocument();
        expect(within(accounts).queryByText(/default/i)).not.toBeInTheDocument();
        expect(within(accounts).queryByRole('button', { name: /edit/i })).not.toBeInTheDocument();

        const [removeFirst] = within(accounts).getAllByRole('button', { name: /^Remove account/ });
        fireEvent.click(removeFirst);
        expect(walletApi.deleteSenderAccount).not.toHaveBeenCalled();

        fireEvent.click(await screen.findByRole('button', { name: 'Remove' }));
        await waitFor(() =>
            expect(walletApi.deleteSenderAccount).toHaveBeenCalledWith('50100234554410')
        );
        await waitFor(() =>
            expect(dispatch).toHaveBeenCalledWith(
                showToast({ variant: 'success', description: 'Bank account removed successfully.' })
            )
        );
    });

    it('lists the whitelisted bank accounts on Settings too', async () => {
        (walletApi.fetchSenderAccounts as Mock).mockResolvedValue([
            {
                accountName: 'VANTA LOGISTICS PRIVATE LIMITED',
                accountNumber: '50100234554410',
                ifsc: 'HDFC0000240',
            },
            {
                accountName: 'VANTA LOGISTICS PRIVATE LIMITED',
                accountNumber: '918020012342398',
                ifsc: 'ICIC0000007',
            },
        ]);
        renderPage('/ctrlpay?tab=settings');

        const accounts = await sectionTitled('Bank accounts');
        expect(
            await within(accounts).findByText('Whitelisted to fund the wallet. 2 of 5 used.')
        ).toBeInTheDocument();
        expect(within(accounts).getByRole('button', { name: /Add Bank Account/ })).toBeEnabled();
        expect(within(accounts).getAllByText('VANTA LOGISTICS PRIVATE LIMITED')).toHaveLength(2);
        expect(within(accounts).getByText('ICIC0000007')).toBeInTheDocument();
        expect(within(accounts).getAllByRole('button', { name: /^Remove account/ })).toHaveLength(
            2
        );
        expect(await sectionTitled('Support')).toBeInTheDocument();
    });

    it('invites a first bank account when none is whitelisted yet', async () => {
        renderPage('/ctrlpay?tab=funds');

        fireEvent.click(await screen.findByRole('tab', { name: 'Bank accounts' }));

        const accounts = await sectionTitled('Whitelisted bank accounts');
        expect(await within(accounts).findByText('No bank account yet')).toBeInTheDocument();
        expect(within(accounts).getByRole('button', { name: /Add account/ })).toBeEnabled();
    });

    it('lists recent transactions with payee, time, full date and signed amount', async () => {
        renderPage();

        const recent = await sectionTitled('Recent Transactions');
        const payee = await within(recent).findByText('HP Petrol Pump - Lower Parel');
        const row = payee.closest('li') as HTMLElement;
        expect(within(row).getByText(/^\d{1,2}:\d{2} (AM|PM)$/)).toBeInTheDocument();
        expect(within(row).getByText('19 October 2026')).toBeInTheDocument();
        expect(within(row).getByText('-₹4,640.00')).toBeInTheDocument();
        expect(within(recent).getByRole('button', { name: 'View all' })).toBeInTheDocument();
    });

    it('says so when the wallet has no transactions yet', async () => {
        (walletApi.fetchAllTransactions as Mock).mockResolvedValue([]);
        (walletApi.fetchTransactionPage as Mock).mockResolvedValue({ total: 0, rows: [] });
        renderPage();

        const recent = await sectionTitled('Recent Transactions');
        expect(await within(recent).findByText('No recent transactions')).toBeInTheDocument();
        const payees = await sectionTitled('Top payees');
        expect(await within(payees).findByText('Nothing spent this month')).toBeInTheDocument();
    });

    it('offers a retry instead of loading forever when the wallet details fail', async () => {
        (walletApi.fetchWalletOverview as Mock).mockRejectedValueOnce(
            new Error('Request failed with status code 502')
        );
        renderPage();

        const failure = await screen.findByText('We could not load your wallet details.');
        expect(screen.getByText("We could not load today's limits.")).toBeInTheDocument();
        expect(screen.getAllByText('Could not load')).toHaveLength(2);
        expect(screen.getByText('5/9')).toBeInTheDocument();

        fireEvent.click(
            within(failure.closest('section') as HTMLElement).getByRole('button', {
                name: 'Try again',
            })
        );

        expect(await screen.findByText('Available balance')).toBeInTheDocument();
        expect(screen.queryByText("We could not load today's limits.")).not.toBeInTheDocument();
        expect(screen.getByText('of the ₹2,00,000 cap')).toBeInTheDocument();
    });

    it('keeps the balance and limits when only the load history cannot be read', async () => {
        (walletApi.fetchWalletOverview as Mock).mockResolvedValue(
            walletOverview({
                loadedThisMonth: null,
                loadedTotal: null,
                loadCount: null,
                lastLoad: null,
                whitelistedAccountCount: null,
            })
        );
        renderPage();

        expect(await screen.findByText('Available balance')).toBeInTheDocument();
        expect(screen.getAllByText('₹85,650.00').length).toBeGreaterThan(0);
        expect(screen.getByText('₹38,650.00 left')).toBeInTheDocument();
        expect(screen.getByText('Up to ₹1,000.00')).toBeInTheDocument();
        expect(
            screen.queryByText('We could not load your wallet details.')
        ).not.toBeInTheDocument();
        expect(screen.queryByText('No loads yet')).not.toBeInTheDocument();
        expect(screen.getAllByText('Could not load')).toHaveLength(3);
        expect(screen.getByRole('button', { name: 'Load money' })).toBeEnabled();
    });

    it('keeps the rest of the dashboard when only the recent transactions fail', async () => {
        (walletApi.fetchTransactionPage as Mock).mockRejectedValueOnce(
            new Error('Request failed with status code 502')
        );
        renderPage();

        const failure = await screen.findByText('We could not load recent transactions.');
        expect(
            screen.queryByText("We could not load this month's activity.")
        ).not.toBeInTheDocument();
        expect(await screen.findAllByText('₹85,650.00')).not.toHaveLength(0);

        fireEvent.click(
            within(failure.closest('section') as HTMLElement).getByRole('button', {
                name: 'Try again',
            })
        );

        const recent = await sectionTitled('Recent Transactions');
        expect(await within(recent).findByText('HP Petrol Pump - Lower Parel')).toBeInTheDocument();
        expect(
            screen.queryByText('We could not load recent transactions.')
        ).not.toBeInTheDocument();
    });

    it("offers a retry on the payees card when this month's activity fails", async () => {
        (walletApi.fetchAllTransactions as Mock).mockRejectedValueOnce(new Error('offline'));
        renderPage();

        expect(await screen.findAllByText("We could not load this month's activity.")).toHaveLength(
            1
        );
        const recent = await sectionTitled('Recent Transactions');
        expect(await within(recent).findByText('HP Petrol Pump - Lower Parel')).toBeInTheDocument();

        fireEvent.click(
            within(await sectionTitled('Top payees')).getByRole('button', { name: 'Try again' })
        );

        await waitFor(() =>
            expect(
                screen.queryByText("We could not load this month's activity.")
            ).not.toBeInTheDocument()
        );
        expect(screen.getByText('This month spent')).toBeInTheDocument();
    });

    it.each([
        [
            'transactions',
            'fetchTransactionPage',
            'We could not load your transactions.',
            'No transactions match these filters',
        ],
        ['funds', 'fetchTransactionPage', 'We could not load your load history.', 'No loads yet'],
        [
            'statements',
            'fetchStatement',
            'We could not load this statement.',
            'No transactions in this period',
        ],
    ] as const)(
        'says the %s list could not load instead of calling it empty',
        async (tab, call, failure, empty) => {
            (walletApi[call] as Mock).mockRejectedValue(
                new Error('Request failed with status code 502')
            );
            renderPage(`/ctrlpay?tab=${tab}`);

            expect(await screen.findByText(failure)).toBeInTheDocument();
            expect(screen.queryByText(empty)).not.toBeInTheDocument();
            expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument();
        }
    );

    it('loads the transactions again from the failure state', async () => {
        (walletApi.fetchTransactionPage as Mock).mockRejectedValueOnce(
            new Error('Request failed with status code 502')
        );
        renderPage('/ctrlpay?tab=transactions');

        fireEvent.click(await screen.findByRole('button', { name: 'Try again' }));

        expect(await screen.findByText('HP Petrol Pump - Lower Parel')).toBeInTheDocument();
        expect(screen.queryByText('We could not load your transactions.')).not.toBeInTheDocument();
    });

    it('offers the methods the backend lists and filters by the chosen one', async () => {
        renderPage('/ctrlpay?tab=transactions');

        const methodField = (await screen.findByText('Method')).parentElement as HTMLElement;
        await waitFor(() => expect(walletApi.fetchTransactionMethods).toHaveBeenCalledTimes(1));
        fireEvent.mouseDown(within(methodField).getByRole('combobox'));

        expect(await screen.findByText('Load via Internet Banking')).toBeInTheDocument();
        expect(screen.queryByText('Load via Axis')).not.toBeInTheDocument();
        fireEvent.click(screen.getByText('Load via CTRLPay UPI'));

        await waitFor(() =>
            expect(walletApi.fetchTransactionPage).toHaveBeenLastCalledWith(
                expect.objectContaining({ method: 'LOAD_VIA_CTRLPAY_UPI', page: 1 })
            )
        );
    });

    it('keeps the other filters usable when the method list cannot load', async () => {
        (walletApi.fetchTransactionMethods as Mock).mockRejectedValue(new Error('down'));
        renderPage('/ctrlpay?tab=transactions');

        const methodField = (await screen.findByText('Method')).parentElement as HTMLElement;
        expect(await within(methodField).findByText('Unavailable')).toBeInTheDocument();
        expect(screen.getByPlaceholderText('Payee, payer or transaction ID')).toBeEnabled();
    });

    it('filters transactions without any user or business-or-personal filter', async () => {
        renderPage('/ctrlpay?tab=transactions');

        expect(
            await screen.findByPlaceholderText('Payee, payer or transaction ID')
        ).toBeInTheDocument();
        expect(screen.queryByText('User')).not.toBeInTheDocument();
        expect(screen.queryByText('Business or personal')).not.toBeInTheDocument();
    });

    it('asks for the updated consent before the wallet can be used, and records it', async () => {
        (checkConsent as Mock).mockResolvedValue({
            required: true,
            consent: { masterName: 'CST20261101EXMP', text: 'I consent to the **new** terms.' },
        });
        (recordConsent as Mock).mockResolvedValue({ recorded: true });
        renderPage();

        expect(await screen.findByText('Updated consent')).toBeInTheDocument();
        expect(screen.getByText('new')).toBeInTheDocument();

        fireEvent.click(screen.getByRole('button', { name: 'I agree' }));

        await waitFor(() => expect(recordConsent).toHaveBeenCalledWith('CST20261101EXMP'));
        await waitFor(() => expect(screen.queryByText('Updated consent')).not.toBeInTheDocument());
    });

    it('keeps the wallet usable when the consent check itself fails', async () => {
        (checkConsent as Mock).mockRejectedValue(new Error('offline'));
        renderPage();

        expect(await screen.findByText('CTRLPay Dashboard')).toBeInTheDocument();
        await waitFor(() => expect(checkConsent).toHaveBeenCalled());
        expect(screen.queryByText('Updated consent')).not.toBeInTheDocument();
    });

    it('shows a retry card when the status cannot be loaded', async () => {
        (getOnboardingStatus as Mock).mockRejectedValueOnce(new Error('offline'));
        renderPage();

        fireEvent.click(await screen.findByRole('button', { name: 'Try again' }));

        expect(await screen.findByRole('tab', { name: 'Dashboard' })).toBeInTheDocument();
    });
});
