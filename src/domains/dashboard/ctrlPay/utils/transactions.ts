import { FAILURE_REASONS } from './constants';
import { formatInr } from './format';
import { WalletTransaction } from '../types';

type BalanceFields = Pick<WalletTransaction, 'kind' | 'status'>;

export const movesBalance = ({ kind, status }: BalanceFields): boolean =>
    kind === 'Spend' ? status === 'Completed' || status === 'Pending' : status === 'Completed';

export const signedAmount = (txn: BalanceFields & Pick<WalletTransaction, 'amount'>): number => {
    if (!movesBalance(txn)) return 0;
    return txn.kind === 'Spend' ? -txn.amount : txn.amount;
};

export const formatTransactionAmount = (
    txn: BalanceFields & Pick<WalletTransaction, 'amount'>
): string => {
    const amount = formatInr(txn.amount);
    if (!movesBalance(txn)) return amount;
    return txn.kind === 'Spend' ? `-${amount}` : `+${amount}`;
};

export interface FailureCode {
    code: string;
    reason: string | null;
}

export const parseFailureCodes = (reference: string): FailureCode[] =>
    reference
        .split('|')
        .slice(0, -1)
        .filter(Boolean)
        .map(code => ({ code, reason: FAILURE_REASONS[code] ?? null }));

export const describeFailure = (reference: string): string =>
    parseFailureCodes(reference)
        .map(({ code, reason }) => (reason ? `${code}: ${reason}` : code))
        .join(' · ');

export const statementReference = (txn: WalletTransaction): string =>
    txn.kind === 'Load' ? txn.upiRrn : txn.id;

export const statementDescription = (txn: WalletTransaction): string => {
    if (txn.kind === 'Spend') return txn.counterpartyName;
    return txn.methodLabel ? `Wallet load (${txn.methodLabel})` : 'Wallet load';
};
