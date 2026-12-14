import { describe, expect, it } from 'vitest';

import {
    expectShape,
    isChecklist,
    isConsentCheck,
    isMemberList,
    isOnboardingStatus,
    isOptionList,
    isPolicyList,
    isStatement,
    isTransactionPage,
    isWalletOverview,
} from '../../api/contracts';
import { CtrlPayRequestError } from '../../api/errors';
import { GENERIC_ERROR_MESSAGE } from '../../utils/constants';
import {
    apiTransaction,
    companyChecklist,
    expensePolicy,
    teamMember,
    walletOverview,
} from '../fixtures';

const statement = {
    from: '2026-10-01',
    to: '2026-10-31',
    openingBalance: 0,
    moneyIn: 0,
    moneyOut: 0,
    closingBalance: 0,
    debitCount: 0,
    rows: [apiTransaction()],
};

describe('CTRLPay response contracts', () => {
    it('accepts the shapes the backend sends', () => {
        expect(isWalletOverview(walletOverview())).toBe(true);
        expect(
            isWalletOverview(walletOverview({ vpa: null, lastLoad: null, liveSince: null }))
        ).toBe(true);
        expect(
            isWalletOverview(
                walletOverview({
                    loadedThisMonth: null,
                    loadedTotal: null,
                    loadCount: null,
                    lastLoad: null,
                    whitelistedAccountCount: null,
                })
            )
        ).toBe(true);
        expect(isTransactionPage({ total: 0, rows: [] })).toBe(true);
        expect(isStatement(statement)).toBe(true);
        expect(isOnboardingStatus({ connected: false, application: null })).toBe(true);
        expect(isChecklist(companyChecklist())).toBe(true);
        expect(isConsentCheck({ required: false, consent: null })).toBe(true);
        expect(
            isConsentCheck({ required: true, consent: { masterName: 'CST1', text: 'I consent' } })
        ).toBe(true);
    });

    it('takes the spending policy as optional, but never a broken one', () => {
        const { policyLimits, ...withoutPolicy } = walletOverview();

        expect(isWalletOverview(withoutPolicy)).toBe(true);
        expect(isWalletOverview(walletOverview({ policyLimits: null }))).toBe(true);
        expect(
            isWalletOverview(
                walletOverview({
                    policyLimits: {
                        perTransaction: null,
                        monthly: 20000,
                        monthSpent: null,
                        noteAbove: null,
                    },
                })
            )
        ).toBe(true);
        expect(
            isWalletOverview({
                ...walletOverview(),
                policyLimits: { ...policyLimits, monthly: '20000' },
            })
        ).toBe(false);
        expect(isWalletOverview({ ...walletOverview(), policyLimits: 'none' })).toBe(false);
    });

    it('never asks for consent without the wording to show', () => {
        expect(isConsentCheck({ required: true, consent: null })).toBe(false);
        expect(isConsentCheck({ required: true, consent: { masterName: 'CST1' } })).toBe(false);
        expect(isConsentCheck({ consent: null })).toBe(false);
    });

    it('takes a method list only as value and label pairs', () => {
        expect(isOptionList([{ value: 'LOAD_VIA_AXIS', label: 'Load via Internet Banking' }])).toBe(
            true
        );
        expect(isOptionList([])).toBe(true);
        expect(isOptionList([{ value: 'UPI' }])).toBe(false);
        expect(isOptionList({ value: 'UPI', label: 'UPI' })).toBe(false);
    });

    it('takes the team lists only in the shape the Users tab reads', () => {
        expect(isPolicyList([expensePolicy(), expensePolicy({ perTransactionLimit: null })])).toBe(
            true
        );
        expect(isMemberList([teamMember(), teamMember({ mobile: null, policyId: null })])).toBe(
            true
        );
        expect(isPolicyList([{ ...expensePolicy(), merchantCategories: undefined }])).toBe(false);
        expect(isPolicyList([{ ...expensePolicy(), memberCount: '1' }])).toBe(false);
        expect(isMemberList([{ ...teamMember(), accepted: 'yes' }])).toBe(false);
        expect(isMemberList({ members: [] })).toBe(false);
    });

    it('rejects the shapes a screen would crash on', () => {
        expect(isWalletOverview({ ...walletOverview(), dailyLimits: undefined })).toBe(false);
        expect(
            isWalletOverview({
                ...walletOverview(),
                dailyLimits: {
                    newPayees: { amountLeft: 1, countLeft: 1, amountCap: '50000' },
                    savedPayees: { amountLeft: 1, countLeft: 1 },
                },
            })
        ).toBe(false);
        expect(isWalletOverview({ ...walletOverview(), balance: null })).toBe(false);
        expect(isTransactionPage({ total: 1 })).toBe(false);
        expect(isTransactionPage({ total: 1, rows: [null] })).toBe(false);
        expect(isStatement({ ...statement, rows: undefined })).toBe(false);
        expect(isOnboardingStatus({ application: null })).toBe(false);
        expect(isChecklist({ ...companyChecklist(), entityDocuments: undefined })).toBe(false);
        expect(isTransactionPage(null)).toBe(false);
    });

    it('turns a broken response into a generic request error the screen can retry', () => {
        let caught: unknown;
        try {
            expectShape(isTransactionPage)({ rows: 'oops' });
        } catch (error) {
            caught = error;
        }

        expect(caught).toBeInstanceOf(CtrlPayRequestError);
        expect((caught as CtrlPayRequestError).message).toBe(GENERIC_ERROR_MESSAGE);
        expect((caught as CtrlPayRequestError).notified).toBe(false);
        expect(expectShape(isTransactionPage)({ total: 0, rows: [] })).toEqual({
            total: 0,
            rows: [],
        });
    });
});
