import { formatInr } from './format';
import { ExpensePolicy, PolicyState, TeamMember } from '../types/team';

export const policyState = (policy: ExpensePolicy): PolicyState => {
    if (policy.draft) return 'Draft';
    return policy.active ? 'Active' : 'Inactive';
};

export const isAssignablePolicy = (policy: ExpensePolicy): boolean =>
    !policy.draft && policy.active;

export const limitText = (amount: number | null): string =>
    amount === null ? '—' : formatInr(amount);

export const thresholdText = (amount: number): string => (amount > 0 ? formatInr(amount) : '—');

export const policyLimitSummary = (policy: ExpensePolicy): string =>
    `${limitText(policy.perTransactionLimit)} per payment · ${limitText(policy.monthlyLimit)} a month`;

export const merchantCategorySummary = (policy: ExpensePolicy): string => {
    if (policy.allMerchantCategories) return 'All merchant categories';
    if (policy.merchantCategories.length === 0) return 'No merchant categories';
    return policy.merchantCategories
        .map(({ group, subgroups }) =>
            subgroups.length > 0 ? `${group} (${subgroups.join(', ')})` : group
        )
        .join('; ');
};

export const isWalletUser = (member: TeamMember): boolean => member.accepted;

export const isAwaitingActivation = (member: TeamMember): boolean =>
    member.status === 'Invited' || member.status === 'Device binding pending';

export const memberMatches = (
    member: TeamMember,
    term: string,
    policyName: string | undefined
): boolean =>
    !term ||
    [member.name, member.email, member.mobile ?? '', member.vpa ?? '', policyName ?? '']
        .join(' ')
        .toLowerCase()
        .includes(term);

export const policyById = (policies: ExpensePolicy[] | null): Map<string, ExpensePolicy> =>
    new Map((policies ?? []).map(policy => [policy.id, policy]));
