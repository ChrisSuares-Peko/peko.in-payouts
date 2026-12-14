export type createDeductionComponentPayload = {
    eId?: string;
    userId: number;
    userType: string;
    deductionName: string;
    deductionType: string;
    calculationType: string;
    amount: number | string;
    calculationBasis: string;
    status: string;
};

type DeductionComponent = {
    corporateUser: string;
    employee: string | null; // Employee-specific or null for global
    deductionName: string;
    deductionType: string;
    calculationType: 'FIXED' | 'PERCENTAGE'; // Add other types if applicable
    amount: number;
    calculationBasis: 'MONTHLY' | 'ANNUAL'; // Add other options if needed
    status: 'ACTIVE' | 'INACTIVE'; // Define status options
    applicabilityCriteria: string | null;
    isGlobal: boolean;
    globalComponentId: string | null;
    createdAt: string; // ISO date string
    updatedAt: string; // ISO date string
    id: string;
};

export type CreateDeductionComponentResponse = {
    status: boolean;
    responseCode: string;
    message: string;
    data: DeductionComponent;
};

export type updateDeductionComponentPayload = {
    deductionName: string;
    deductionType: string;
    calculationType: string;
    amount?: string;
    percentage?: string;
    calculationBasis: string;
    status: string;
    id: string;
    employeeId?: string;
};

export type CreateBankDetailsPayload = {
    employeeId: string;
    accountName: string;
    accountNumber: string;
    bankName: string;
    ifscCode: string;
    isDefaultAccount?: boolean;
};

export type UpdateBankDetailsPayload = {
    bankId: string;
    accountName: string;
    accountNumber: string;
    bankName: string;
    ifscCode: string;
    isDefaultAccount?: boolean;
};

// Real-time bank check on the employee profile.
export type BankCheckResultType = 'VERIFIED' | 'NAME_MISMATCH' | 'INVALID' | 'UNAVAILABLE';

export type BankCheckDetails = {
    nameAtBank: string | null;
    nameMatchScore: number | null;
    bankName: string | null;
    branch: string | null;
    city: string | null;
    ifscCode: string | null;
    utr: string | null;
    referenceId?: string | null;
};

export type BankCheckResult = {
    result: BankCheckResultType;
    saved: boolean;
    details?: BankCheckDetails;
    reason?: string;
    nameEntered?: string;
    nameAtBank?: string | null;
    nameMatchScore?: number | null;
    attemptId?: string | null;
    accountNumber?: string;
    ifscCode?: string;
};

export type BankCheckFormPayload = {
    employeeId: string;
    bankId?: string;
    accountName: string;
    accountNumber: string;
    bankName: string;
    ifscCode: string;
    isDefaultAccount?: boolean;
};
