import { ReactNode } from 'react';

import { CheckCircleOutlined, EditOutlined, PauseCircleOutlined } from '@ant-design/icons';
import { Button, Tooltip, Typography } from 'antd';

import GenericTable, { GenericColumns } from '@components/atomic/GenericTable';

import { ExpensePolicy } from '../../types/team';
import { POLICY_STATE_TONE, TEAM_PAGE_SIZE } from '../../utils/constants';
import { countLabel } from '../../utils/format';
import { limitText, merchantCategorySummary, policyState, thresholdText } from '../../utils/team';
import CtrlPayPill from '../common/CtrlPayPill';

const { Text } = Typography;

export type PolicyAction = 'edit' | 'activate' | 'deactivate';

interface PoliciesTableProps {
    policies: ExpensePolicy[];
    isLoading: boolean;
    currentPage: number;
    onPageChange: (page: number) => void;
    emptyText: ReactNode;
    onAction: (policy: ExpensePolicy, action: PolicyAction) => void;
}

const POLICY_HINT = {
    Draft: 'Not in use yet. Submit it to assign it to users.',
    Inactive: 'Cannot be given to new users until you activate it.',
} as const;

const PoliciesTable = ({
    policies,
    isLoading,
    currentPage,
    onPageChange,
    emptyText,
    onAction,
}: PoliciesTableProps) => {
    const columns: GenericColumns<ExpensePolicy> = [
        {
            title: 'Policy',
            dataIndex: 'name',
            key: 'name',
            width: 240,
            render: (name: string, policy: ExpensePolicy) => (
                <div className="flex min-w-0 flex-col">
                    <Text className="truncate text-sm font-medium text-textHeadings">{name}</Text>
                    <Text className="text-xs text-textGreyLight">
                        {merchantCategorySummary(policy)}
                    </Text>
                </div>
            ),
        },
        {
            title: 'Status',
            key: 'status',
            width: 120,
            render: (_: unknown, policy: ExpensePolicy) => {
                const state = policyState(policy);
                return (
                    <CtrlPayPill
                        label={state}
                        tone={POLICY_STATE_TONE[state]}
                        tooltip={state === 'Active' ? undefined : POLICY_HINT[state]}
                    />
                );
            },
        },
        {
            title: 'Per transaction',
            dataIndex: 'perTransactionLimit',
            key: 'perTransactionLimit',
            width: 140,
            render: limitText,
        },
        {
            title: 'Per month',
            dataIndex: 'monthlyLimit',
            key: 'monthlyLimit',
            width: 140,
            render: limitText,
        },
        {
            title: 'Users',
            dataIndex: 'memberCount',
            key: 'memberCount',
            width: 100,
            render: (count: number) => countLabel(count, 'user'),
        },
        {
            title: 'Actions',
            key: 'actions',
            align: 'center',
            neverFold: true,
            width: 120,
            render: (_: unknown, policy: ExpensePolicy) => {
                const inUse = policy.memberCount > 0;
                return (
                    <div className="flex flex-nowrap items-center justify-center gap-1">
                        <Tooltip title="Edit policy">
                            <Button
                                type="text"
                                size="small"
                                aria-label={`Edit policy: ${policy.name}`}
                                icon={<EditOutlined />}
                                className="text-textBody"
                                onClick={() => onAction(policy, 'edit')}
                            />
                        </Tooltip>
                        {policy.active && !policy.draft && (
                            <Tooltip
                                title={
                                    inUse
                                        ? 'Move its users to another policy before deactivating it'
                                        : 'Deactivate'
                                }
                            >
                                <Button
                                    type="text"
                                    size="small"
                                    danger
                                    disabled={inUse}
                                    aria-label={`Deactivate policy: ${policy.name}`}
                                    icon={<PauseCircleOutlined />}
                                    onClick={() => onAction(policy, 'deactivate')}
                                />
                            </Tooltip>
                        )}
                        {!policy.active && !policy.draft && (
                            <Tooltip title="Activate">
                                <Button
                                    type="text"
                                    size="small"
                                    aria-label={`Activate policy: ${policy.name}`}
                                    icon={<CheckCircleOutlined />}
                                    className="text-savingsTagLightText"
                                    onClick={() => onAction(policy, 'activate')}
                                />
                            </Tooltip>
                        )}
                    </div>
                );
            },
        },
        {
            title: 'Note above',
            dataIndex: 'noteAbove',
            key: 'noteAbove',
            width: 120,
            render: thresholdText,
        },
        {
            title: 'Receipt above',
            dataIndex: 'receiptAbove',
            key: 'receiptAbove',
            width: 130,
            render: thresholdText,
        },
        {
            title: 'Auto-approve below',
            dataIndex: 'autoApproveBelow',
            key: 'autoApproveBelow',
            width: 160,
            render: thresholdText,
        },
    ];

    return (
        <div className="min-w-0 overflow-x-auto">
            <GenericTable
                columns={columns}
                dataSource={policies.slice(
                    (currentPage - 1) * TEAM_PAGE_SIZE,
                    currentPage * TEAM_PAGE_SIZE
                )}
                loading={isLoading}
                rowKey="id"
                locale={{ emptyText }}
                pagination={{
                    current: currentPage,
                    pageSize: TEAM_PAGE_SIZE,
                    total: policies.length,
                    onChange: onPageChange,
                }}
            />
        </div>
    );
};

export default PoliciesTable;
