import { ReactNode } from 'react';

import {
    BankOutlined,
    ExperimentOutlined,
    FileTextOutlined,
    FormOutlined,
    RollbackOutlined,
    SettingOutlined,
    WalletOutlined,
} from '@ant-design/icons';
import { Flex } from 'antd';

import { APPROVAL_TYPE_META } from './statusMeta';
import { PostpaidApprovalRow, PostpaidApprovalType } from '../../../types/postpaid/approvals';

export const APPROVAL_TYPE_ICONS: Record<PostpaidApprovalType, ReactNode> = {
    settings: <SettingOutlined />,
    ruleEngine: <ExperimentOutlined />,
    onboardingForm: <FormOutlined />,
    application: <FileTextOutlined />,
    limitChange: <WalletOutlined />,
    paymentVerification: <BankOutlined />,
    paymentReversal: <RollbackOutlined />,
};

export const ApprovalTypeTile = ({
    type,
    size = 36,
}: {
    type: PostpaidApprovalType;
    size?: number;
}) => (
    <Flex
        align="center"
        justify="center"
        aria-hidden
        style={{ width: size, height: size }}
        className="shrink-0 rounded-xl bg-bgIconCard text-lg text-brandColor"
    >
        {APPROVAL_TYPE_ICONS[type]}
    </Flex>
);

export const approvalReference = (row: PostpaidApprovalRow) => {
    const payload = row.payload ?? {};
    if (row.type === 'settings') return `Change #${row.id}`;
    if (row.type === 'application') return `PPA-${payload.applicationId ?? row.referenceId}`;
    if (row.type === 'limitChange') return `Account #${payload.creditAccountId ?? row.referenceId}`;
    if (row.type === 'paymentVerification' || row.type === 'paymentReversal') {
        return `Payment #${payload.paymentId ?? row.referenceId}`;
    }
    return typeof payload.name === 'string' ? payload.name : `#${row.referenceId}`;
};

export const approvalTitle = (row: PostpaidApprovalRow) =>
    `${APPROVAL_TYPE_META[row.type]?.label ?? row.type} · ${approvalReference(row)}`;
