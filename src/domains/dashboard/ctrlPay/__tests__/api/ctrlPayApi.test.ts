import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
    getDashboardSummary,
    getRecentTransactions,
    getStatement,
    getTransactionMethods,
    getTransactions,
    getWalletOverview,
    listTransactions,
} from '../../api/ctrlPayApi';
import * as walletApi from '../../api/walletApi';
import { apiTransaction, walletOverview } from '../fixtures';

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

const wallet = vi.mocked(walletApi);

beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 9, 19, 14, 0, 0));
});

afterEach(() => {
    vi.useRealTimers();
});

describe('CTRLPay data composition', () => {
    it('reads the wallet from CTRLPay and shows what is left of today, nothing made up', async () => {
        wallet.fetchWalletOverview.mockResolvedValue(
            walletOverview({
                dailyLimits: {
                    newPayees: { amountLeft: 38650, countLeft: 22 },
                    savedPayees: { amountLeft: 250000, countLeft: 80 },
                },
            })
        );

        const overview = await getWalletOverview();

        expect(overview).toEqual({
            balance: 85650,
            vpa: 'vanta.logistics@ctrlpay',
            liveSince: '2026-08-05T10:00:00.000Z',
            loadedThisMonth: 115000,
            loadedTotal: 322260,
            loadCount: 6,
            lastLoad: {
                amount: 15000,
                methodLabel: 'Load via UPI',
                createdAt: '2026-10-16T03:45:00.000Z',
            },
            whitelistedAccountCount: 2,
            dailyLimits: [
                {
                    key: 'newPayees',
                    label: 'New payees',
                    amountLeft: 38650,
                    countLeft: 22,
                    amountCap: null,
                    countCap: null,
                },
                {
                    key: 'savedPayees',
                    label: 'Saved payees',
                    amountLeft: 250000,
                    countLeft: 80,
                    amountCap: null,
                    countCap: null,
                },
            ],
            policyLimits: {
                perTransaction: 1000,
                monthly: 20000,
                monthSpent: 4640,
                noteAbove: 100,
            },
        });
    });

    it('reads a missing spending policy as none', async () => {
        const { policyLimits, ...withoutPolicy } = walletOverview();
        wallet.fetchWalletOverview.mockResolvedValue(withoutPolicy);

        expect((await getWalletOverview()).policyLimits).toBeNull();
        expect(policyLimits).not.toBeNull();
    });

    it('pages through CTRLPay with only the filters that are set', async () => {
        wallet.fetchTransactionPage.mockResolvedValue({ total: 41, rows: [apiTransaction()] });

        const page = await getTransactions({
            page: 2,
            pageSize: 10,
            kind: 'Spend',
            status: 'Completed',
            search: '',
            from: '2026-10-01',
        });

        expect(wallet.fetchTransactionPage).toHaveBeenCalledWith({
            page: 2,
            pageSize: 10,
            kind: 'Spend',
            status: 'Completed',
            from: '2026-10-01',
        });
        expect(page).toEqual({ total: 41, rows: [apiTransaction()] });
    });

    it('exports with the same filters and returns the rows as CTRLPay sent them', async () => {
        wallet.fetchAllTransactions.mockResolvedValue([apiTransaction()]);

        const rows = await listTransactions({ method: 'UPI', search: 'petrol', to: undefined });

        expect(wallet.fetchAllTransactions).toHaveBeenCalledWith({
            method: 'UPI',
            search: 'petrol',
        });
        expect(rows).toEqual([apiTransaction()]);
    });

    it("builds this month's spend and top payees from the real spends only", async () => {
        wallet.fetchAllTransactions.mockResolvedValue([
            apiTransaction({ id: 'A', amount: 1200.1, counterpartyName: 'HP Petrol Pump' }),
            apiTransaction({ id: 'B', amount: 800.2, counterpartyName: 'Swiggy' }),
            apiTransaction({ id: 'C', amount: 300.3, counterpartyName: 'HP Petrol Pump' }),
            apiTransaction({ id: 'D', amount: 999, status: 'Failed', counterpartyName: 'Zomato' }),
            apiTransaction({
                id: 'E',
                amount: 100,
                counterpartyName: '',
                counterpartyVpa: 'shop@okaxis',
            }),
        ]);

        const summary = await getDashboardSummary();

        expect(wallet.fetchAllTransactions).toHaveBeenCalledWith({
            kind: 'Spend',
            from: '2026-10-01',
        });
        expect(summary).toEqual({
            spentThisMonth: 2400.6,
            spendCount: 4,
            topPayees: [
                { name: 'HP Petrol Pump', amount: 1500.4, percent: 63 },
                { name: 'Swiggy', amount: 800.2, percent: 33 },
                { name: 'shop@okaxis', amount: 100, percent: 4 },
            ],
        });
    });

    it('shows no payees when nothing was spent this month', async () => {
        wallet.fetchAllTransactions.mockResolvedValue([]);

        expect(await getDashboardSummary()).toEqual({
            spentThisMonth: 0,
            spendCount: 0,
            topPayees: [],
        });
    });

    it('reads the recent transactions on their own', async () => {
        wallet.fetchTransactionPage.mockResolvedValue({ total: 1, rows: [apiTransaction()] });

        const recent = await getRecentTransactions();

        expect(wallet.fetchTransactionPage).toHaveBeenCalledWith({ page: 1, pageSize: 4 });
        expect(recent).toEqual([apiTransaction()]);
        expect(wallet.fetchAllTransactions).not.toHaveBeenCalled();
    });

    it('returns the transaction methods exactly as the backend lists them', async () => {
        const methods = [
            { value: 'LOAD_VIA_AXIS', label: 'Load via Internet Banking' },
            { value: 'LOAD_VIA_CTRLPAY_UPI', label: 'Load via CTRLPay UPI' },
        ];
        wallet.fetchTransactionMethods.mockResolvedValue(methods);

        expect(await getTransactionMethods()).toEqual(methods);
    });

    it('keeps the statement exactly as CTRLPay built it', async () => {
        const statement = {
            from: '2026-10-01',
            to: '2026-10-19',
            openingBalance: 20000,
            moneyIn: 10000,
            moneyOut: 3500.5,
            closingBalance: 26499.5,
            debitCount: 2,
            rows: [apiTransaction()],
        };
        wallet.fetchStatement.mockResolvedValue(statement);

        expect(await getStatement({ from: '2026-10-01', to: '2026-10-19' })).toEqual(statement);
    });
});
