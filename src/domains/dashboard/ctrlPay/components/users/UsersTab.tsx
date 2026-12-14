import { useEffect, useMemo, useState } from 'react';

import { PlusOutlined, SearchOutlined } from '@ant-design/icons';
import { Button, Input, Select, Tabs, Tooltip } from 'antd';

import ConfirmActionModal from '@domains/dashboard/corporateCards/components/common/ConfirmActionModal';
import { StatItem } from '@domains/dashboard/corporateCards/utils/types';
import { removeEmoji } from '@utils/regex';

import EditUserModal from './EditUserModal';
import InviteUserDrawer from './InviteUserDrawer';
import MembersTable, { MemberAction } from './MembersTable';
import PoliciesTable, { PolicyAction } from './PoliciesTable';
import PolicyDrawer from './PolicyDrawer';
import {
    cancelInvite,
    createPolicy,
    fetchMembers,
    fetchPolicies,
    inviteMember,
    removeMember,
    resendInvite,
    setMemberBlocked,
    setPolicyActive,
    updateMember,
    updatePolicy,
} from '../../api/teamApi';
import { useCtrlPayMutation } from '../../hooks/useCtrlPayMutation';
import { useCtrlPayResource } from '../../hooks/useCtrlPayResource';
import {
    ExpensePolicy,
    InvitePayload,
    MemberChanges,
    MemberStatus,
    PolicyChanges,
    PolicyFields,
    PolicySaveResult,
    TeamMember,
} from '../../types/team';
import { MAX_EXPENSE_POLICIES, TEAM_PAGE_SIZE } from '../../utils/constants';
import { countLabel } from '../../utils/format';
import {
    isAssignablePolicy,
    isAwaitingActivation,
    memberMatches,
    policyById,
} from '../../utils/team';
import EmptyState from '../common/EmptyState';
import LoadFailed from '../common/LoadFailed';
import StatGrid from '../common/StatGrid';
import TabHeader from '../common/TabHeader';

type Section = 'wallet' | 'invitees' | 'policies';

type Confirmation =
    | { kind: 'member'; member: TeamMember; action: Exclude<MemberAction, 'edit'> }
    | { kind: 'policy'; policy: ExpensePolicy; action: Exclude<PolicyAction, 'edit'> };

const SECTIONS: { key: Section; label: string }[] = [
    { key: 'wallet', label: 'Wallet users' },
    { key: 'invitees', label: 'Invitees' },
    { key: 'policies', label: 'Expense policies' },
];

const SECTION_STATUSES: Record<Exclude<Section, 'policies'>, MemberStatus[]> = {
    wallet: ['Active', 'Blocked', 'Device binding pending'],
    invitees: ['Invited', 'Expired', 'Blocked'],
};

const MEMBER_CONFIRM = {
    block: {
        title: (name: string) => `Block ${name}?`,
        description:
            'They cannot pay from the wallet until you unblock them. Their past transactions stay in the ledger.',
        confirmLabel: 'Block user',
        danger: true,
        done: (name: string) => `${name} is blocked`,
    },
    unblock: {
        title: (name: string) => `Unblock ${name}?`,
        description: 'They can pay from the wallet again within their expense policy.',
        confirmLabel: 'Unblock',
        danger: false,
        done: (name: string) => `${name} can pay again`,
    },
    resend: {
        title: (name: string) => `Resend the invite to ${name}?`,
        description:
            'They get a new invitation email, open for 7 days. The link in the earlier email stops working.',
        confirmLabel: 'Resend invite',
        danger: false,
        done: (name: string) => `Invite resent to ${name} successfully.`,
    },
    withdraw: {
        title: (name: string) => `Withdraw the invite to ${name}?`,
        description:
            'The invitation stops working and they drop off this list. You can invite them again later.',
        confirmLabel: 'Withdraw invite',
        danger: true,
        done: (name: string) => `Invite to ${name} withdrawn`,
    },
    remove: {
        title: (name: string) => `Remove ${name} from the wallet?`,
        description:
            'They stay blocked and drop off every list. Inviting the same email again later restores their seat.',
        confirmLabel: 'Remove user',
        danger: true,
        done: (name: string) => `${name} removed from the wallet`,
    },
} as const;

const POLICY_CONFIRM = {
    deactivate: {
        title: (name: string) => `Deactivate ${name}?`,
        description: 'It can no longer be given to users. You can activate it again at any time.',
        confirmLabel: 'Deactivate',
        danger: true,
        done: (name: string) => `${name} deactivated`,
    },
    activate: {
        title: (name: string) => `Activate ${name}?`,
        description: 'It can be given to users again.',
        confirmLabel: 'Activate',
        danger: false,
        done: (name: string) => `${name} activated`,
    },
} as const;

const policySavedMessage = (name: string, result: PolicySaveResult): string => {
    if (result.awaitingOrganisation) {
        return `${name} is saved as a draft. Your organisation has to approve it before it can be used.`;
    }
    return result.draft ? `${name} saved as a draft` : `${name} is ready to give to users`;
};

const displayName = (member: TeamMember): string => member.name || member.email;

const UsersTab = () => {
    const members = useCtrlPayResource(fetchMembers);
    const policies = useCtrlPayResource(fetchPolicies);
    const { run, isSubmitting } = useCtrlPayMutation();
    const [section, setSection] = useState<Section>('wallet');
    const [status, setStatus] = useState<MemberStatus | undefined>();
    const [search, setSearch] = useState('');
    const [page, setPage] = useState(1);
    const [isInviteOpen, setIsInviteOpen] = useState(false);
    const [editing, setEditing] = useState<TeamMember | null>(null);
    const [policyDrawer, setPolicyDrawer] = useState<{
        open: boolean;
        policy: ExpensePolicy | null;
    }>({ open: false, policy: null });
    const [confirming, setConfirming] = useState<Confirmation | null>(null);

    const policyMap = useMemo(() => policyById(policies.data), [policies.data]);
    const assignablePolicies = useMemo(
        () => (policies.data ?? []).filter(isAssignablePolicy),
        [policies.data]
    );
    const allMembers = useMemo(() => members.data ?? [], [members.data]);

    const visibleMembers = useMemo(() => {
        const term = search.trim().toLowerCase();
        return allMembers.filter(
            member =>
                (section === 'wallet' ? member.accepted : !member.accepted) &&
                (!status || member.status === status) &&
                memberMatches(
                    member,
                    term,
                    member.policyId ? policyMap.get(member.policyId)?.name : undefined
                )
        );
    }, [allMembers, section, status, search, policyMap]);

    const refreshAll = () => {
        members.refresh();
        policies.refresh();
    };

    const count = (predicate: (member: TeamMember) => boolean) =>
        allMembers.filter(predicate).length;

    const policyList = policies.data ?? [];
    const sectionRowCount = section === 'policies' ? policyList.length : visibleMembers.length;
    const lastPage = Math.max(1, Math.ceil(sectionRowCount / TEAM_PAGE_SIZE));
    const currentPage = Math.min(page, lastPage);

    useEffect(() => {
        if (page > lastPage) setPage(lastPage);
    }, [page, lastPage]);

    const stats: StatItem[] = [
        {
            key: 'users',
            icon: 'members',
            tone: 'lilac',
            label: 'Users',
            value: members.data ? String(allMembers.length) : '—',
            caption: members.data
                ? `${countLabel(
                      count(member => !member.accepted),
                      'invite'
                  )} pending`
                : 'Could not load',
        },
        {
            key: 'active',
            icon: 'card',
            tone: 'mint',
            label: 'Active',
            value: members.data ? String(count(member => member.status === 'Active')) : '—',
            caption: members.data
                ? `${count(member => member.status === 'Blocked')} blocked`
                : 'Could not load',
        },
        {
            key: 'pending',
            icon: 'clock',
            tone: 'lavender',
            label: 'Pending activation',
            value: members.data ? String(count(isAwaitingActivation)) : '—',
            caption: 'Finishing setup in the app',
        },
        {
            key: 'policies',
            icon: 'spend',
            tone: 'cream',
            label: 'Expense policies',
            value: policies.data ? String(assignablePolicies.length) : '—',
            caption: policies.data
                ? `${policyList.length} of ${MAX_EXPENSE_POLICIES} in use`
                : 'Could not load',
        },
    ];

    const handleInvite = (invite: InvitePayload) =>
        run(() => inviteMember(invite), `Invite sent to ${invite.name}`).then(done => {
            if (done) refreshAll();
            return done;
        });

    const handleEdit = (changes: MemberChanges) =>
        run(() => updateMember(changes), `${editing ? displayName(editing) : 'User'} updated`).then(
            done => {
                if (done) refreshAll();
                return done;
            }
        );

    const handleCreatePolicy = (fields: PolicyFields & { submit: boolean }) =>
        run(
            () => createPolicy(fields),
            result => policySavedMessage(fields.name, result)
        ).then(done => {
            if (done) policies.refresh();
            return done;
        });

    const handleUpdatePolicy = (policy: ExpensePolicy, changes: PolicyChanges) =>
        run(
            () => updatePolicy(policy.id, changes),
            result => policySavedMessage(changes.name ?? policy.name, result)
        ).then(done => {
            if (done) policies.refresh();
            return done;
        });

    const handleMemberAction = (member: TeamMember, action: MemberAction) => {
        if (action === 'edit') setEditing(member);
        else setConfirming({ kind: 'member', member, action });
    };

    const handlePolicyAction = (policy: ExpensePolicy, action: PolicyAction) => {
        if (action === 'edit') setPolicyDrawer({ open: true, policy });
        else setConfirming({ kind: 'policy', policy, action });
    };

    const memberRequest = (
        member: TeamMember,
        action: Exclude<MemberAction, 'edit'>
    ): (() => Promise<unknown>) => {
        if (action === 'withdraw') return () => cancelInvite(member.email);
        if (action === 'resend') return () => resendInvite(member.email);
        if (action === 'remove') return () => removeMember(member.email);
        return () => setMemberBlocked(member.email, action === 'block');
    };

    const handleConfirm = async () => {
        if (!confirming) return;
        const done =
            confirming.kind === 'member'
                ? await run(
                      memberRequest(confirming.member, confirming.action),
                      MEMBER_CONFIRM[confirming.action].done(displayName(confirming.member))
                  )
                : await run(
                      () => setPolicyActive(confirming.policy.id, confirming.action === 'activate'),
                      POLICY_CONFIRM[confirming.action].done(confirming.policy.name)
                  );
        if (!done) return;
        setConfirming(null);
        refreshAll();
    };

    const confirmCopy =
        confirming &&
        (confirming.kind === 'member'
            ? {
                  ...MEMBER_CONFIRM[confirming.action],
                  name: displayName(confirming.member),
              }
            : { ...POLICY_CONFIRM[confirming.action], name: confirming.policy.name });

    const hasFilters = Boolean(status || search.trim());
    let emptyTitle = section === 'invitees' ? 'No pending invites' : 'No users yet';
    if (hasFilters) emptyTitle = 'No users match these filters';
    const membersEmptyText =
        !members.isLoading && !members.data ? (
            <LoadFailed message="We could not load your users." onRetry={members.retry} />
        ) : (
            <EmptyState
                title={emptyTitle}
                body={
                    hasFilters
                        ? 'Clear the search or the status filter to see everyone.'
                        : 'Invite your team. They show up here once they join the wallet.'
                }
            />
        );
    const policiesEmptyText =
        !policies.isLoading && !policies.data ? (
            <LoadFailed
                message="We could not load your expense policies."
                onRetry={policies.retry}
            />
        ) : (
            <EmptyState
                title="No expense policies yet"
                body="Create a policy to set what your team can spend, then invite users onto it."
            />
        );

    const canInvite = assignablePolicies.length > 0;
    const canCreatePolicy = Boolean(policies.data) && policyList.length < MAX_EXPENSE_POLICIES;

    return (
        <div className="flex min-w-0 flex-col gap-6">
            <TabHeader
                title="Users"
                description="Employees who pay from the company wallet, and the expense policy that sets what each one can spend."
                actions={
                    <>
                        <Tooltip
                            title={
                                canCreatePolicy || !policies.data
                                    ? undefined
                                    : `You can have up to ${MAX_EXPENSE_POLICIES} expense policies`
                            }
                        >
                            <Button
                                icon={<PlusOutlined />}
                                disabled={!canCreatePolicy}
                                onClick={() => setPolicyDrawer({ open: true, policy: null })}
                                className="font-medium"
                            >
                                New policy
                            </Button>
                        </Tooltip>
                        <Tooltip
                            title={
                                canInvite
                                    ? undefined
                                    : 'Create and submit an expense policy before inviting users'
                            }
                        >
                            <Button
                                type="primary"
                                icon={<PlusOutlined />}
                                disabled={!canInvite}
                                onClick={() => setIsInviteOpen(true)}
                                className="font-medium"
                            >
                                Invite user
                            </Button>
                        </Tooltip>
                    </>
                }
            />

            <StatGrid stats={stats} isLoading={members.isLoading || policies.isLoading} />

            {section !== 'policies' && (
                <div className="rounded-2xl border border-borderCard bg-white p-5">
                    <div className="flex flex-wrap gap-4">
                        <div className="flex w-full flex-col gap-1.5 sm:w-52">
                            <span className="text-sm text-textBody">Status</span>
                            <Select
                                allowClear
                                placeholder="All"
                                value={status}
                                onChange={value => {
                                    setStatus(value);
                                    setPage(1);
                                }}
                                options={SECTION_STATUSES[section].map(value => ({
                                    label: value,
                                    value,
                                }))}
                                className="w-full"
                            />
                        </div>
                        <div className="flex w-full flex-col gap-1.5 sm:w-72">
                            <span className="text-sm text-textBody">Search</span>
                            <Input
                                allowClear
                                prefix={<SearchOutlined className="text-textGreyLight" />}
                                placeholder="Name, email, mobile or policy"
                                value={search}
                                maxLength={60}
                                onChange={event => {
                                    setSearch(event.target.value.replace(removeEmoji, ''));
                                    setPage(1);
                                }}
                            />
                        </div>
                    </div>
                </div>
            )}

            <Tabs
                activeKey={section}
                onChange={key => {
                    setSection(key as Section);
                    setStatus(undefined);
                    setPage(1);
                }}
                items={SECTIONS.map(({ key, label }) => ({ key, label }))}
                className="-mb-4"
            />

            {section === 'policies' ? (
                <PoliciesTable
                    policies={policyList}
                    isLoading={policies.isLoading}
                    currentPage={currentPage}
                    onPageChange={setPage}
                    emptyText={policiesEmptyText}
                    onAction={handlePolicyAction}
                />
            ) : (
                <MembersTable
                    key={section}
                    members={visibleMembers}
                    policies={policyMap}
                    isLoading={members.isLoading}
                    section={section}
                    currentPage={currentPage}
                    onPageChange={setPage}
                    emptyText={membersEmptyText}
                    onAction={handleMemberAction}
                />
            )}

            <InviteUserDrawer
                open={isInviteOpen}
                policies={assignablePolicies}
                onClose={() => setIsInviteOpen(false)}
                onSubmit={handleInvite}
            />

            <EditUserModal
                member={editing}
                policies={assignablePolicies}
                onClose={() => setEditing(null)}
                onSubmit={handleEdit}
            />

            <PolicyDrawer
                open={policyDrawer.open}
                policy={policyDrawer.policy}
                onClose={() => setPolicyDrawer({ open: false, policy: null })}
                onCreate={handleCreatePolicy}
                onUpdate={handleUpdatePolicy}
            />

            <ConfirmActionModal
                open={Boolean(confirming)}
                title={confirmCopy ? confirmCopy.title(confirmCopy.name) : ''}
                description={confirmCopy?.description ?? ''}
                confirmLabel={confirmCopy?.confirmLabel ?? ''}
                danger={confirmCopy?.danger}
                loading={isSubmitting}
                onCancel={() => setConfirming(null)}
                onConfirm={handleConfirm}
            />
        </div>
    );
};

export default UsersTab;
