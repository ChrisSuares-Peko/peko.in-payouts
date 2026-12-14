export interface MerchantCategory {
    group: string;
    subgroups: string[];
}

export interface ExpensePolicy {
    id: string;
    name: string;
    description: string;
    draft: boolean;
    active: boolean;
    perTransactionLimit: number | null;
    monthlyLimit: number | null;
    noteAbove: number;
    receiptAbove: number;
    autoApproveBelow: number;
    allMerchantCategories: boolean;
    merchantCategories: MerchantCategory[];
    memberEmails: string[];
    memberCount: number;
    createdAt: string | null;
}

export type PolicyState = 'Active' | 'Inactive' | 'Draft';

export interface PolicyFields {
    name: string;
    description: string;
    perTransactionLimit: number;
    monthlyLimit: number;
    noteAbove: number;
    receiptAbove: number;
    autoApproveBelow: number;
}

export type PolicyChanges = Partial<PolicyFields> & { submit?: boolean };

export interface PolicySaveResult {
    id: string | null;
    draft: boolean;
    awaitingOrganisation: boolean;
}

export type MemberStatus = 'Active' | 'Blocked' | 'Invited' | 'Expired' | 'Device binding pending';

export interface TeamMember {
    id: string;
    email: string;
    name: string;
    mobile: string | null;
    policyId: string | null;
    accepted: boolean;
    status: MemberStatus;
    vpa: string | null;
    inviteExpiresAt: string | null;
}

export interface InvitePayload {
    name: string;
    email: string;
    mobile: string;
    policyId: string;
    expiresInDays: number;
}

export interface MemberChanges {
    email: string;
    name?: string;
    mobile?: string;
    policyId?: string;
}
