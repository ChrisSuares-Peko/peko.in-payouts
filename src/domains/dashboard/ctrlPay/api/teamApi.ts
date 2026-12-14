import { expectShape, isMemberList, isPolicyList } from './contracts';
import { ctrlPayGet, ctrlPayPatch, ctrlPayPost } from './http';
import {
    ExpensePolicy,
    InvitePayload,
    MemberChanges,
    PolicyChanges,
    PolicyFields,
    PolicySaveResult,
    TeamMember,
} from '../types/team';

export const fetchPolicies = (): Promise<ExpensePolicy[]> =>
    ctrlPayGet('team/policies').then(expectShape<ExpensePolicy[]>(isPolicyList));

export const createPolicy = (
    fields: PolicyFields & { submit: boolean }
): Promise<PolicySaveResult> => ctrlPayPost('team/policies', fields);

export const updatePolicy = (policyId: string, changes: PolicyChanges): Promise<PolicySaveResult> =>
    ctrlPayPatch(`team/policies/${encodeURIComponent(policyId)}`, changes);

export const setPolicyActive = (
    policyId: string,
    active: boolean
): Promise<{ id: string; active: boolean }> =>
    ctrlPayPost(`team/policies/${encodeURIComponent(policyId)}/active`, { active });

export const fetchMembers = (): Promise<TeamMember[]> =>
    ctrlPayGet('team/members').then(expectShape<TeamMember[]>(isMemberList));

export const inviteMember = (invite: InvitePayload): Promise<{ invited: boolean }> =>
    ctrlPayPost('team/members', invite);

export const updateMember = (changes: MemberChanges): Promise<{ updated: boolean }> =>
    ctrlPayPatch('team/members', changes);

export const setMemberBlocked = (email: string, blocked: boolean): Promise<{ blocked: boolean }> =>
    ctrlPayPost('team/members/block', { email, blocked });

export const cancelInvite = (email: string): Promise<{ cancelled: boolean }> =>
    ctrlPayPost('team/members/cancel-invite', { email });

export const resendInvite = (email: string): Promise<{ resent: boolean }> =>
    ctrlPayPost('team/members/resend-invite', { email });

export const removeMember = (email: string): Promise<{ removed: boolean }> =>
    ctrlPayPost('team/members/remove', { email });
