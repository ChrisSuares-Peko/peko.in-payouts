import {
    expectShape,
    isAccountList,
    isOptionList,
    isOptionalRecord,
    isRecord,
    isStatement,
    isTransactionList,
    isTransactionPage,
    isWalletOverview,
} from './contracts';
import { ctrlPayDelete, ctrlPayGet, ctrlPayPost } from './http';
import {
    BankAccount,
    CompanyProfile,
    LastLoad,
    PolicyLimits,
    Statement,
    StatementQuery,
    TransactionMethodOption,
    TransactionPage,
    TransactionQuery,
    VirtualAccount,
    WalletTransaction,
} from '../types';

export interface ApiDailyLimit {
    amountLeft: number;
    countLeft: number;
    amountCap?: number | null;
    countCap?: number | null;
}

export interface ApiWalletOverview {
    balance: number;
    vpa: string | null;
    liveSince: string | null;
    loadedThisMonth: number | null;
    loadedTotal: number | null;
    loadCount: number | null;
    lastLoad: LastLoad | null;
    whitelistedAccountCount: number | null;
    dailyLimits: { newPayees: ApiDailyLimit; savedPayees: ApiDailyLimit };
    policyLimits?: PolicyLimits | null;
}

export type ApiTransactionFilters = Omit<TransactionQuery, 'page' | 'pageSize'>;

export const fetchWalletOverview = (): Promise<ApiWalletOverview> =>
    ctrlPayGet('wallet/overview').then(expectShape<ApiWalletOverview>(isWalletOverview));

export const fetchVirtualAccount = (): Promise<VirtualAccount | null> =>
    ctrlPayGet('wallet/virtual-account').then(expectShape<VirtualAccount | null>(isOptionalRecord));

export const fetchSenderAccounts = (): Promise<BankAccount[]> =>
    ctrlPayGet('wallet/sender-accounts').then(expectShape<BankAccount[]>(isAccountList));

export const createSenderAccount = (account: BankAccount): Promise<BankAccount[]> =>
    ctrlPayPost('wallet/sender-accounts', account);

export const deleteSenderAccount = (accountNumber: string): Promise<{ removed: boolean }> =>
    ctrlPayDelete(`wallet/sender-accounts/${encodeURIComponent(accountNumber)}`);

export const fetchTransactionPage = (query: TransactionQuery): Promise<TransactionPage> =>
    ctrlPayGet('wallet/transactions', query).then(expectShape<TransactionPage>(isTransactionPage));

export const fetchAllTransactions = (
    filters: ApiTransactionFilters
): Promise<WalletTransaction[]> =>
    ctrlPayGet('wallet/transactions/export', filters).then(
        expectShape<WalletTransaction[]>(isTransactionList)
    );

export const fetchStatement = (query: StatementQuery): Promise<Statement> =>
    ctrlPayGet('wallet/statement', query).then(expectShape<Statement>(isStatement));

export const fetchTransactionMethods = (): Promise<TransactionMethodOption[]> =>
    ctrlPayGet('wallet/transaction-methods').then(
        expectShape<TransactionMethodOption[]>(isOptionList)
    );

export const fetchCompanyProfile = (): Promise<CompanyProfile> =>
    ctrlPayGet('wallet/profile').then(expectShape<CompanyProfile>(isRecord));
