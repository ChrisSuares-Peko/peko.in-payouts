import { ReactNode } from 'react';

import {
    CheckCircleOutlined,
    CloseCircleOutlined,
    DeleteOutlined,
    EditOutlined,
    MailOutlined,
    StopOutlined,
} from '@ant-design/icons';
import { Button, Tooltip, Typography } from 'antd';

import GenericTable, { GenericColumns } from '@components/atomic/GenericTable';
import InitialsAvatar from '@domains/dashboard/corporateCards/components/landingPage/InitialsAvatar';

import { ExpensePolicy, TeamMember } from '../../types/team';
import { MEMBER_STATUS_HINT, MEMBER_STATUS_TONE, TEAM_PAGE_SIZE } from '../../utils/constants';
import { formatDate } from '../../utils/format';
import { limitText } from '../../utils/team';
import CtrlPayPill from '../common/CtrlPayPill';

const { Text } = Typography;

export type MemberAction = 'edit' | 'block' | 'unblock' | 'resend' | 'withdraw' | 'remove';

const RESENDABLE_STATUSES: TeamMember['status'][] = ['Invited', 'Expired'];

interface MembersTableProps {
    members: TeamMember[];
    policies: Map<string, ExpensePolicy>;
    isLoading: boolean;
    section: 'wallet' | 'invitees';
    currentPage: number;
    onPageChange: (page: number) => void;
    emptyText: ReactNode;
    onAction: (member: TeamMember, action: MemberAction) => void;
}

const actionsFor = (member: TeamMember): MemberAction[] => {
    const editable = member.mobile !== null;
    const actions: MemberAction[] = editable ? ['edit'] : [];
    if (!member.accepted) {
        const resend: MemberAction[] = RESENDABLE_STATUSES.includes(member.status)
            ? ['resend']
            : [];
        return [...actions, ...resend, 'withdraw'];
    }
    if (member.status === 'Blocked') return [...actions, 'unblock', 'remove'];
    return [...actions, 'block'];
};

const ACTION_BUTTON: Record<
    MemberAction,
    { title: string; icon: ReactNode; danger?: boolean; className?: string }
> = {
    edit: { title: 'Edit user', icon: <EditOutlined />, className: 'text-textBody' },
    block: { title: 'Block', icon: <StopOutlined />, danger: true },
    unblock: {
        title: 'Unblock',
        icon: <CheckCircleOutlined />,
        className: 'text-savingsTagLightText',
    },
    resend: { title: 'Resend invite', icon: <MailOutlined />, className: 'text-textBody' },
    withdraw: { title: 'Withdraw invite', icon: <CloseCircleOutlined />, danger: true },
    remove: { title: 'Remove from wallet', icon: <DeleteOutlined />, danger: true },
};

const MembersTable = ({
    members,
    policies,
    isLoading,
    section,
    currentPage,
    onPageChange,
    emptyText,
    onAction,
}: MembersTableProps) => {
    const policyOf = (member: TeamMember) =>
        member.policyId ? policies.get(member.policyId) : undefined;

    const columns: GenericColumns<TeamMember> = [
        {
            title: 'User',
            dataIndex: 'name',
            key: 'name',
            width: 260,
            render: (_: string, member: TeamMember) => (
                <div className="flex min-w-0 items-center gap-3">
                    <InitialsAvatar name={member.name || member.email} size={36} />
                    <div className="flex min-w-0 flex-col">
                        <Text className="truncate text-sm font-medium text-textHeadings">
                            {member.name || '—'}
                        </Text>
                        <Text className="truncate text-xs text-textGreyLight">{member.email}</Text>
                    </div>
                </div>
            ),
        },
        {
            title: 'Status',
            dataIndex: 'status',
            key: 'status',
            width: 190,
            render: (status: TeamMember['status']) => (
                <CtrlPayPill
                    label={status}
                    tone={MEMBER_STATUS_TONE[status]}
                    tooltip={MEMBER_STATUS_HINT[status]}
                />
            ),
        },
        {
            title: 'Expense policy',
            dataIndex: 'policyId',
            key: 'policy',
            width: 180,
            render: (policyId: string | null, member: TeamMember) =>
                policyOf(member)?.name ?? policyId ?? '—',
        },
        {
            title: 'Per transaction',
            key: 'perTransaction',
            width: 140,
            render: (_: unknown, member: TeamMember) => {
                const policy = policyOf(member);
                return policy ? limitText(policy.perTransactionLimit) : '—';
            },
        },
        {
            title: 'Per month',
            key: 'monthly',
            width: 140,
            render: (_: unknown, member: TeamMember) => {
                const policy = policyOf(member);
                return policy ? limitText(policy.monthlyLimit) : '—';
            },
        },
        {
            title: 'Actions',
            key: 'actions',
            align: 'center',
            neverFold: true,
            width: 140,
            render: (_: unknown, member: TeamMember) => (
                <div className="flex flex-nowrap items-center justify-center gap-1">
                    {actionsFor(member).map(action => {
                        const { title, icon, danger, className } = ACTION_BUTTON[action];
                        return (
                            <Tooltip key={action} title={title}>
                                <Button
                                    type="text"
                                    size="small"
                                    danger={danger}
                                    aria-label={`${title}: ${member.name || member.email}`}
                                    icon={icon}
                                    className={className}
                                    onClick={() => onAction(member, action)}
                                />
                            </Tooltip>
                        );
                    })}
                </div>
            ),
        },
        {
            title: 'Mobile',
            dataIndex: 'mobile',
            key: 'mobile',
            width: 130,
            render: (mobile: string | null) => mobile ?? '—',
        },
        section === 'wallet'
            ? {
                  title: 'UPI ID',
                  dataIndex: 'vpa',
                  key: 'vpa',
                  width: 200,
                  render: (vpa: string | null) => vpa ?? '—',
              }
            : {
                  title: 'Invite open until',
                  dataIndex: 'inviteExpiresAt',
                  key: 'inviteExpiresAt',
                  width: 150,
                  render: (expiresAt: string | null) => (expiresAt ? formatDate(expiresAt) : '—'),
              },
    ];

    return (
        <div className="min-w-0 overflow-x-auto">
            <GenericTable
                columns={columns}
                dataSource={members.slice(
                    (currentPage - 1) * TEAM_PAGE_SIZE,
                    currentPage * TEAM_PAGE_SIZE
                )}
                loading={isLoading}
                rowKey="id"
                locale={{ emptyText }}
                pagination={{
                    current: currentPage,
                    pageSize: TEAM_PAGE_SIZE,
                    total: members.length,
                    onChange: onPageChange,
                }}
            />
        </div>
    );
};

export default MembersTable;
