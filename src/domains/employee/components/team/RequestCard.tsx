import React from 'react';

import { CheckOutlined, CloseOutlined, EditOutlined, PaperClipOutlined } from '@ant-design/icons';
import { Avatar, Button, Flex, Tooltip, Typography } from 'antd';

import { useAppDispatch, useAppSelector } from '@src/hooks/store';
import { showToast } from '@src/slices/apiSlice';

import { balanceLine, initials, requestTitle, sentText } from './teamText';
import { getLeaveDocument } from '../../api/leaves';
import { ApprovalRow, DecisionAction } from '../../types';
import { openDocumentBlob } from '../leave/LeaveDocumentPicker';
import { LeaveStatusTag } from '../leave/LeaveOverviewCards';
import { istDateTime } from '../leave/leaveText';

const { Text, Paragraph } = Typography;

// ESS → My team: one request waiting for this approver, as in the prototype — who, what, the
// balance line (red when short), the reason and where it is in the chain; on the right when it
// was sent, View, and Reject / Ask for update / Approve.

type Props = {
    row: ApprovalRow;
    onDecide: (action: DecisionAction) => void;
    onView: () => void;
    // Where the attached document opens from (default: the ESS approver route; HR passes its own).
    openDocument?: (kind: 'LEAVE' | 'CHANGE' | 'COMP_OFF', id: string) => Promise<Blob>;
};

const BALANCE_TONE = { normal: 'text-titleText', short: '', negative: '' };

const RequestCard = ({ row, onDecide, onView, openDocument }: Props) => {
    const dispatch = useAppDispatch();
    const { role, id } = useAppSelector(state => state.reducer.auth);
    const document = row.kind === 'LEAVE' ? row.document : row.change?.document;
    const openDoc = async () => {
        try {
            const blob = await (openDocument
                ? openDocument(row.kind, row.id)
                : getLeaveDocument({ userType: role, userId: id }, row.kind, row.id));
            openDocumentBlob(blob);
        } catch {
            dispatch(
                showToast({ description: 'The document couldn’t be opened.', variant: 'error' })
            );
        }
    };
    const balance = balanceLine(row.balance);
    const steps = row.chain || [];
    const current = steps.findIndex(step => step.state === 'WAITING');
    let balanceType: 'danger' | 'warning' | undefined;
    if (balance?.tone === 'short') balanceType = 'danger';
    else if (balance?.tone === 'negative') balanceType = 'warning';

    return (
        <div
            className={`rounded-lg border border-solid bg-white p-4 ${row.canDecide !== false ? 'border-brandBorder' : 'border-borderGray'}`}
        >
            <Flex gap={12} align="flex-start" wrap justify="space-between">
                <Flex gap={12} align="flex-start" className="min-w-0 flex-1 basis-[260px]">
                    <Avatar
                        className="shrink-0 !bg-brandPrimary"
                        src={row.employee.profileImage || undefined}
                    >
                        {initials(row.employee.name)}
                    </Avatar>
                    <Flex vertical gap={6} className="min-w-0 flex-1">
                        <Flex gap={6} wrap align="baseline">
                            <Text strong>{row.employee.name}</Text>
                            {row.employee.designation && (
                                <Text type="secondary" className="text-xs">
                                    {row.employee.designation}
                                </Text>
                            )}
                        </Flex>
                        <Text className="font-medium text-valueText">{requestTitle(row)}</Text>
                        {balance && (
                            <Text
                                type={balanceType}
                                className={`text-sm ${BALANCE_TONE[balance.tone]}`}
                            >
                                {balance.text}
                            </Text>
                        )}
                        {document && (
                            <Button
                                type="link"
                                size="small"
                                className="!h-auto self-start !px-0"
                                icon={<PaperClipOutlined />}
                                onClick={openDoc}
                            >
                                {document.name}
                            </Button>
                        )}
                        {row.reason && (
                            <Paragraph type="secondary" className="!mb-0 text-sm">
                                <span className="font-medium text-valueText">Reason: </span>
                                {row.reason}
                            </Paragraph>
                        )}
                        <Flex gap={8} wrap align="center">
                            <LeaveStatusTag
                                status={row.status}
                                waitingFor={row.waitingFor?.name || null}
                            />
                            {steps.length > 1 && current >= 0 && (
                                <Text type="secondary" className="text-xs">
                                    Step {current + 1} of {steps.length}
                                </Text>
                            )}
                        </Flex>
                    </Flex>
                </Flex>
                <Flex vertical align="flex-end" gap={8} className="ml-auto">
                    <Tooltip title={istDateTime(row.createdAt)}>
                        <Text type="secondary" className="whitespace-nowrap text-xs">
                            {sentText(row.createdAt)}
                        </Text>
                    </Tooltip>
                    <Button size="small" type="text" onClick={onView}>
                        View
                    </Button>
                    {row.canDecide !== false && (
                        <Flex gap={8} wrap justify="flex-end">
                            <Button
                                size="small"
                                icon={<CloseOutlined />}
                                onClick={() => onDecide('REJECT')}
                            >
                                Reject
                            </Button>
                            <Button
                                size="small"
                                icon={<EditOutlined />}
                                onClick={() => onDecide('UPDATE')}
                            >
                                Ask for update
                            </Button>
                            <Button
                                size="small"
                                type="primary"
                                icon={<CheckOutlined />}
                                onClick={() => onDecide('APPROVE')}
                            >
                                Approve
                            </Button>
                        </Flex>
                    )}
                </Flex>
            </Flex>
        </div>
    );
};

export default RequestCard;
