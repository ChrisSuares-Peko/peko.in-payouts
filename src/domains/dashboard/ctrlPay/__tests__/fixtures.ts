import { ApiWalletOverview } from '../api/walletApi';
import { WalletTransaction } from '../types';
import {
    CtrlPayApplicationStatus,
    OnboardingChecklist,
    OnboardingDocument,
    OnboardingStatus,
} from '../types/onboarding';
import { ExpensePolicy, TeamMember } from '../types/team';

export const BUSINESS = 'VANTA LOGISTICS PRIVATE LIMITED';

export const onboardingStatus = (
    code: CtrlPayApplicationStatus | null,
    overrides: Partial<OnboardingStatus> = {}
): OnboardingStatus => ({
    connected: code !== null,
    reconnectRequired: false,
    account: code !== null ? { email: 'milind@vantalogistics.in' } : null,
    application: code
        ? {
              status: code,
              customerName: BUSINESS,
              constitutionCode: 'D',
              constitutionDescription: 'Private Limited Company',
          }
        : null,
    defaultMobile: '9820012345',
    walletLiveAt: null,
    dashboardEntered: false,
    vpa: null,
    ckycResendsLeft: null,
    phoneOtpSentAt: null,
    verificationMobile: null,
    ...overrides,
});

export const checklistDocument = (
    fileName: string,
    status: OnboardingDocument['status'] = 'NOT_UPLOADED',
    name = fileName
): OnboardingDocument => ({
    fileName,
    name,
    status,
    remarks: null,
    required: true,
    uploadedFileName: null,
});

export const companyChecklist = (
    overrides: Partial<OnboardingChecklist> = {}
): OnboardingChecklist => ({
    constitutionCode: 'D',
    constitutionDescription: 'Private Limited Company',
    requirement: 'all',
    panCard: checklistDocument('pan_card', 'NOT_UPLOADED', 'PAN card of Legal Entity'),
    entityDocuments: [
        checklistDocument(
            'CERTIFICATE_OF_INCORPORATION',
            'NOT_UPLOADED',
            'Certificate of Incorporation'
        ),
    ],
    ovd: { ...checklistDocument('ovd_of_ubo'), required: false, ovdType: null },
    ovdBack: { ...checklistDocument('ovd_of_ubo_back'), required: false },
    complete: false,
    ...overrides,
});

export const walletOverview = (overrides: Partial<ApiWalletOverview> = {}): ApiWalletOverview => ({
    balance: 85650,
    vpa: 'vanta.logistics@ctrlpay',
    liveSince: '2026-08-05T10:00:00.000Z',
    loadedThisMonth: 115000,
    loadedTotal: 322260,
    loadCount: 6,
    lastLoad: { amount: 15000, methodLabel: 'Load via UPI', createdAt: '2026-10-16T03:45:00.000Z' },
    whitelistedAccountCount: 2,
    dailyLimits: {
        newPayees: { amountLeft: 38650, countLeft: 22, amountCap: 50000, countCap: 25 },
        savedPayees: { amountLeft: 100000, countLeft: 50, amountCap: 100000, countCap: 50 },
    },
    policyLimits: { perTransaction: 1000, monthly: 20000, monthSpent: 4640, noteAbove: 100 },
    ...overrides,
});

export const apiTransaction = (overrides: Partial<WalletTransaction> = {}): WalletTransaction => ({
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

export const expensePolicy = (overrides: Partial<ExpensePolicy> = {}): ExpensePolicy => ({
    id: 'EXP-POL-00001',
    name: 'STANDARD POLICY',
    description: '',
    draft: false,
    active: true,
    perTransactionLimit: 5000,
    monthlyLimit: 50000,
    noteAbove: 1000,
    receiptAbove: 2000,
    autoApproveBelow: 0,
    allMerchantCategories: true,
    merchantCategories: [],
    memberEmails: ['jane.smith@vantalogistics.in'],
    memberCount: 1,
    createdAt: '2026-10-01T04:30:00.000Z',
    ...overrides,
});

export const teamMember = (overrides: Partial<TeamMember> = {}): TeamMember => ({
    id: 'row-1',
    email: 'jane.smith@vantalogistics.in',
    name: 'JANE SMITH',
    mobile: '9876543211',
    policyId: 'EXP-POL-00001',
    accepted: true,
    status: 'Active',
    vpa: 'jane.smith@ctrlpay',
    inviteExpiresAt: null,
    ...overrides,
});
