import { describe, expect, it } from 'vitest';

import { TransactionKind, TransactionStatus, WalletTransaction } from '../../types';
import {
    describeFailure,
    formatTransactionAmount,
    movesBalance,
    parseFailureCodes,
    signedAmount,
    statementDescription,
    statementReference,
} from '../../utils/transactions';

const transaction = (overrides: Partial<WalletTransaction> = {}): WalletTransaction => ({
    id: 'CTRL202610190004',
    reference: 'CTRL202610190004',
    status: 'Completed',
    kind: 'Spend',
    methodLabel: 'UPI',
    createdAt: '2026-10-19T06:36:00.000Z',
    amount: 4640,
    balanceAfter: 85650,
    counterpartyName: 'HP Petrol Pump - Lower Parel',
    counterpartyVpa: 'hpcl.lowerparel@okaxis',
    upiRrn: '629219123456',
    note: '',
    ...overrides,
});

describe('movesBalance', () => {
    it.each<[TransactionKind, TransactionStatus, boolean]>([
        ['Spend', 'Completed', true],
        ['Spend', 'Pending', true],
        ['Spend', 'Initiated', false],
        ['Spend', 'Failed', false],
        ['Load', 'Completed', true],
        ['Load', 'Pending', false],
        ['Load', 'Initiated', false],
        ['Load', 'Failed', false],
    ])('%s that is %s moves the balance: %s', (kind, status, expected) => {
        expect(movesBalance({ kind, status })).toBe(expected);
    });
});

describe('amounts', () => {
    it('signs only the rows that moved the balance', () => {
        expect(formatTransactionAmount(transaction())).toBe('-₹4,640.00');
        expect(
            formatTransactionAmount(
                transaction({
                    kind: 'Load',
                    amount: 100000,
                    methodLabel: 'Load via Internet Banking',
                })
            )
        ).toBe('+₹1,00,000.00');
        expect(
            formatTransactionAmount(
                transaction({ kind: 'Load', status: 'Initiated', amount: 25000 })
            )
        ).toBe('₹25,000.00');
        expect(formatTransactionAmount(transaction({ status: 'Failed', amount: 12640 }))).toBe(
            '₹12,640.00'
        );
    });

    it('returns zero for rows that never moved the balance', () => {
        expect(signedAmount(transaction())).toBe(-4640);
        expect(signedAmount(transaction({ kind: 'Load', amount: 15000 }))).toBe(15000);
        expect(signedAmount(transaction({ status: 'Failed' }))).toBe(0);
    });
});

describe('failure codes', () => {
    it('decodes the codes CtrlPay prefixes to a failed transaction id', () => {
        expect(parseFailureCodes('U16|RB|CTRL202610140002')).toEqual([
            { code: 'U16', reason: 'Risk threshold exceeded' },
            { code: 'RB', reason: null },
        ]);
        expect(describeFailure('U16|RB|CTRL202610140002')).toBe(
            'U16: Risk threshold exceeded · RB'
        );
    });

    it('returns no codes for a plain transaction id', () => {
        expect(parseFailureCodes('CTRL202610190004')).toEqual([]);
        expect(describeFailure('CTRL202610190004')).toBe('');
    });
});

describe('statement helpers', () => {
    it('describes spends by payee and loads by the channel CTRLPay names', () => {
        expect(statementDescription(transaction())).toBe('HP Petrol Pump - Lower Parel');
        expect(
            statementDescription(
                transaction({ kind: 'Load', methodLabel: 'Load via Internet Banking' })
            )
        ).toBe('Wallet load (Load via Internet Banking)');
        expect(statementDescription(transaction({ kind: 'Load', methodLabel: '' }))).toBe(
            'Wallet load'
        );
    });

    it('references loads by UPI RRN and spends by transaction id', () => {
        expect(statementReference(transaction())).toBe('CTRL202610190004');
        expect(statementReference(transaction({ kind: 'Load' }))).toBe('629219123456');
    });
});
