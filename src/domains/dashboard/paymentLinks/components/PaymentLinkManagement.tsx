import { useState } from 'react';

import {
    CloseCircleOutlined,
    EditOutlined,
    MailOutlined,
    MessageOutlined,
} from '@ant-design/icons';
import {
    Button,
    Card,
    Descriptions,
    Divider,
    Flex,
    Skeleton,
    Tag,
    Tooltip,
    Typography,
} from 'antd';

import ConfirmationModal from '@components/molecular/modals/ConfirmationModal';
import { formattedDateTime } from '@utils/dateFormat';
import { snakeCaseToSentenceCase } from '@utils/wordFormat';

import UpdatePaymentLinkModal from './UpdatePaymentLinkModal';
import usePaymentLinkV2 from '../hooks/usePaymentLinkV2';
import type { PaymentLinkV2, UpdatePaymentLinkV2Values } from '../types/paymentLinkTypes';
import {
    ACTIVE_PAYMENT_LINK_V2_STATUSES,
    formatAmount,
    getPaymentLinkV2Status,
    getPaymentMethodLabel,
    getStatusColor,
} from '../utils/data';

interface PaymentLinkManagementProps {
    linkId: number;
    onChanged?: () => void;
}

const cardStyle = { borderRadius: 16 };

const describePartialPayments = (link: PaymentLinkV2) => {
    if (!link.acceptPartial) return 'Not allowed';
    if (link.firstMinPartialAmount) {
        return `Allowed (first payment at least ${formatAmount(link.firstMinPartialAmount)})`;
    }
    return 'Allowed';
};

const PaymentLinkManagement = ({ linkId, onChanged }: PaymentLinkManagementProps) => {
    const { isLoading, link, pendingAction, refetch, notify, update, cancel } =
        usePaymentLinkV2(linkId);
    const [isUpdateOpen, setIsUpdateOpen] = useState(false);
    const [isCancelOpen, setIsCancelOpen] = useState(false);
    const [isRetrying, setIsRetrying] = useState(false);

    if (isLoading) {
        return (
            <Card style={cardStyle} styles={{ body: { padding: 20 } }}>
                <Skeleton active paragraph={{ rows: 5 }} />
            </Card>
        );
    }

    if (!link) {
        const handleRetry = async () => {
            setIsRetrying(true);
            await refetch();
            setIsRetrying(false);
        };

        return (
            <Card style={cardStyle} styles={{ body: { padding: 20 } }}>
                <Flex vertical gap={12} align="flex-start">
                    <Typography.Text strong className="text-base">
                        Manage Payment Link
                    </Typography.Text>
                    <Typography.Text type="secondary">
                        We could not load the link details right now.
                    </Typography.Text>
                    <Button onClick={handleRetry} loading={isRetrying}>
                        Try Again
                    </Button>
                </Flex>
            </Card>
        );
    }

    const status = getPaymentLinkV2Status(link.status);
    const isActive = ACTIVE_PAYMENT_LINK_V2_STATUSES.has(link.status);
    const isBusy = pendingAction !== null;

    const handleUpdate = async (values: UpdatePaymentLinkV2Values) => {
        const updated = await update(values);
        if (!updated) return;
        setIsUpdateOpen(false);
        onChanged?.();
    };

    const handleCancel = async () => {
        const cancelled = await cancel();
        setIsCancelOpen(false);
        if (cancelled) onChanged?.();
    };

    const cancelBlockedReason =
        link.status === 'PARTIALLY_PAID' ? 'A partially paid link cannot be cancelled' : undefined;

    return (
        <Card style={cardStyle} styles={{ body: { padding: 20 } }}>
            <Flex vertical gap={12}>
                <Flex justify="space-between" align="center" gap={8}>
                    <Typography.Text strong className="text-base">
                        Manage Payment Link
                    </Typography.Text>
                    <Tag color={status.color} className="m-0">
                        {status.label}
                    </Tag>
                </Flex>

                <Descriptions
                    size="small"
                    column={1}
                    items={[
                        {
                            key: 'type',
                            label: 'Link Type',
                            children: link.type === 'upi' ? 'UPI' : 'Standard',
                        },
                        {
                            key: 'amountPaid',
                            label: 'Amount Paid',
                            children: `${formatAmount(link.amountPaid ?? 0)} of ${formatAmount(link.amount)}`,
                        },
                        {
                            key: 'expiresAt',
                            label: 'Expires On',
                            children: link.expiresAt
                                ? formattedDateTime(new Date(link.expiresAt))
                                : 'No expiry',
                        },
                        {
                            key: 'reminders',
                            label: 'Reminders',
                            children: link.reminderEnable ? 'On' : 'Off',
                        },
                        {
                            key: 'partial',
                            label: 'Partial Payments',
                            children: describePartialPayments(link),
                        },
                    ]}
                />

                {isActive ? (
                    <Flex gap={8} wrap="wrap">
                        <Tooltip
                            title={
                                link.customerPhone
                                    ? undefined
                                    : 'No customer phone number on this link'
                            }
                        >
                            <Button
                                icon={<MessageOutlined />}
                                onClick={() => notify('sms')}
                                loading={pendingAction === 'sms'}
                                disabled={
                                    !link.customerPhone || (isBusy && pendingAction !== 'sms')
                                }
                            >
                                Send SMS
                            </Button>
                        </Tooltip>
                        <Tooltip
                            title={
                                link.customerEmail ? undefined : 'No customer email on this link'
                            }
                        >
                            <Button
                                icon={<MailOutlined />}
                                onClick={() => notify('email')}
                                loading={pendingAction === 'email'}
                                disabled={
                                    !link.customerEmail || (isBusy && pendingAction !== 'email')
                                }
                            >
                                Send Email
                            </Button>
                        </Tooltip>
                        <Button
                            icon={<EditOutlined />}
                            onClick={() => setIsUpdateOpen(true)}
                            disabled={isBusy}
                        >
                            Update Link
                        </Button>
                        <Tooltip title={cancelBlockedReason}>
                            <Button
                                danger
                                icon={<CloseCircleOutlined />}
                                onClick={() => setIsCancelOpen(true)}
                                disabled={Boolean(cancelBlockedReason) || isBusy}
                            >
                                Cancel Link
                            </Button>
                        </Tooltip>
                    </Flex>
                ) : (
                    <Typography.Text type="secondary" className="text-sm">
                        This link is {status.label.toLowerCase()} and can no longer be changed.
                    </Typography.Text>
                )}

                {link.payments.length > 0 && (
                    <>
                        <Divider className="my-1" />
                        <Typography.Text strong>Payments Received</Typography.Text>
                        <Flex vertical gap={8}>
                            {link.payments.map(payment => (
                                <Flex
                                    key={payment.paymentId}
                                    justify="space-between"
                                    align="center"
                                    gap={8}
                                    className="bg-gray-100 rounded-xl p-3"
                                >
                                    <Flex vertical gap={2}>
                                        <Typography.Text className="font-semibold text-sm">
                                            {formatAmount(payment.amount ?? 0)}
                                        </Typography.Text>
                                        <Typography.Text type="secondary" className="text-xs">
                                            {[
                                                payment.method
                                                    ? getPaymentMethodLabel(payment.method)
                                                    : null,
                                                payment.paidAt
                                                    ? formattedDateTime(new Date(payment.paidAt))
                                                    : null,
                                            ]
                                                .filter(Boolean)
                                                .join(' · ')}
                                        </Typography.Text>
                                    </Flex>
                                    <Tag color={getStatusColor(payment.status)} className="m-0">
                                        {snakeCaseToSentenceCase(payment.status)}
                                    </Tag>
                                </Flex>
                            ))}
                        </Flex>
                    </>
                )}
            </Flex>

            <UpdatePaymentLinkModal
                open={isUpdateOpen}
                link={link}
                isSubmitting={pendingAction === 'update'}
                onCancel={() => setIsUpdateOpen(false)}
                onSubmit={handleUpdate}
            />

            <ConfirmationModal
                isOpen={isCancelOpen}
                title="Cancel this payment link?"
                description="The customer will no longer be able to pay using this link. This cannot be undone."
                okText="Cancel Link"
                isLoading={pendingAction === 'cancel'}
                handleSubmit={handleCancel}
                handleCancel={() => setIsCancelOpen(false)}
            />
        </Card>
    );
};

export default PaymentLinkManagement;
