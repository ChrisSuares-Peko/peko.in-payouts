import dayjs from 'dayjs';

import { utilisationPercent } from '@domains/dashboard/corporateCards/utils/helpers';
import { roundMoney } from '@utils/priceFormat';

import {
    ApiDailyLimit,
    ApiTransactionFilters,
    createSenderAccount,
    deleteSenderAccount,
    fetchAllTransactions,
    fetchCompanyProfile,
    fetchSenderAccounts,
    fetchStatement,
    fetchTransactionMethods,
    fetchTransactionPage,
    fetchVirtualAccount,
    fetchWalletOverview,
} from './walletApi';
import {
    BankAccount,
    CompanyProfile,
    DailyLimit,
    DashboardSummary,
    PayeeSpend,
    Statement,
    StatementQuery,
    TransactionMethodOption,
    TransactionPage,
    TransactionQuery,
    VirtualAccount,
    WalletOverview,
    WalletTransaction,
} from '../types';
import { movesBalance } from '../utils/transactions';

const RECENT_TRANSACTION_COUNT = 4;

const TOP_PAYEE_COUNT = 5;

const UNNAMED_PAYEE = 'Unnamed payee';

const dailyLimit = (
    key: DailyLimit['key'],
    label: string,
    remaining: ApiDailyLimit
): DailyLimit => ({
    key,
    label,
    amountLeft: remaining.amountLeft,
    countLeft: remaining.countLeft,
    amountCap: remaining.amountCap ?? null,
    countCap: remaining.countCap ?? null,
});

const apiFilters = (filters: ApiTransactionFilters): ApiTransactionFilters =>
    Object.fromEntries(
        Object.entries(filters).filter(([, value]) => value !== undefined && value !== '')
    ) as ApiTransactionFilters;

const sumMoney = (amounts: number[]): number =>
    roundMoney(amounts.reduce((total, amount) => total + amount, 0));

const topPayees = (spends: WalletTransaction[], spentThisMonth: number): PayeeSpend[] => {
    const byPayee = new Map<string, number[]>();
    spends.forEach(txn => {
        const name = txn.counterpartyName || txn.counterpartyVpa || UNNAMED_PAYEE;
        byPayee.set(name, [...(byPayee.get(name) ?? []), txn.amount]);
    });
    return [...byPayee.entries()]
        .map(([name, amounts]) => {
            const amount = sumMoney(amounts);
            return { name, amount, percent: utilisationPercent(amount, spentThisMonth) };
        })
        .sort((a, b) => b.amount - a.amount)
        .slice(0, TOP_PAYEE_COUNT);
};

export const getWalletOverview = async (): Promise<WalletOverview> => {
    const overview = await fetchWalletOverview();
    return {
        balance: overview.balance,
        vpa: overview.vpa,
        liveSince: overview.liveSince,
        loadedThisMonth: overview.loadedThisMonth,
        loadedTotal: overview.loadedTotal,
        loadCount: overview.loadCount,
        lastLoad: overview.lastLoad,
        whitelistedAccountCount: overview.whitelistedAccountCount,
        dailyLimits: [
            dailyLimit('newPayees', 'New payees', overview.dailyLimits.newPayees),
            dailyLimit('savedPayees', 'Saved payees', overview.dailyLimits.savedPayees),
        ],
        policyLimits: overview.policyLimits ?? null,
    };
};

export const getDashboardSummary = async (): Promise<DashboardSummary> => {
    const monthSpends = await fetchAllTransactions({
        kind: 'Spend',
        from: dayjs().startOf('month').format('YYYY-MM-DD'),
    });
    const spends = monthSpends.filter(movesBalance);
    const spentThisMonth = sumMoney(spends.map(txn => txn.amount));
    return {
        spentThisMonth,
        spendCount: spends.length,
        topPayees: topPayees(spends, spentThisMonth),
    };
};

export const getRecentTransactions = async (): Promise<WalletTransaction[]> => {
    const { rows } = await fetchTransactionPage({ page: 1, pageSize: RECENT_TRANSACTION_COUNT });
    return rows;
};

export const listTransactions = (filters: ApiTransactionFilters): Promise<WalletTransaction[]> =>
    fetchAllTransactions(apiFilters(filters));

export const getTransactions = ({
    page,
    pageSize,
    ...filters
}: TransactionQuery): Promise<TransactionPage> =>
    fetchTransactionPage({ page, pageSize, ...apiFilters(filters) });

export const getVirtualAccount = (): Promise<VirtualAccount | null> => fetchVirtualAccount();

export const getBankAccounts = (): Promise<BankAccount[]> => fetchSenderAccounts();

export const addBankAccount = (account: BankAccount): Promise<BankAccount[]> =>
    createSenderAccount(account);

export const removeBankAccount = async (accountNumber: string): Promise<void> => {
    await deleteSenderAccount(accountNumber);
};

export const getStatement = (query: StatementQuery): Promise<Statement> => fetchStatement(query);

export const getCompanyProfile = (): Promise<CompanyProfile> => fetchCompanyProfile();

export const getTransactionMethods = (): Promise<TransactionMethodOption[]> =>
    fetchTransactionMethods();
