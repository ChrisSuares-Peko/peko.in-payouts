import { useState } from 'react';

import { Button, Flex, Tag, Typography } from 'antd';

import ConfirmationModal from '@components/molecular/modals/ConfirmationModal';
import { formatCompleteDate } from '@utils/dateFormat';

import KybSection from './KybSection';
import { PaymentLinksKybVendorEmail } from '../../types/paymentLinksKyb';

interface KybVendorEmailSectionProps {
    vendorEmail: PaymentLinksKybVendorEmail;
    canSend: boolean;
    sending: boolean;
    disabled: boolean;
    onSend: () => Promise<boolean>;
}

const vendorEmailState = ({ status, sentAt }: PaymentLinksKybVendorEmail) => {
    if (status === true) {
        return {
            color: 'success',
            label: 'Sent',
            detail: sentAt
                ? `Sent to the payment partner on ${formatCompleteDate(sentAt)}.`
                : 'Sent to the payment partner.',
            action: 'Send again',
        };
    }
    if (status === false) {
        return {
            color: 'error',
            label: 'Not sent',
            detail: 'The last attempt did not go out. Retry to send it.',
            action: 'Retry',
        };
    }
    return {
        color: 'default',
        label: 'Not attempted',
        detail: 'Nothing has been sent to the payment partner for this application yet.',
        action: 'Send',
    };
};

const KybVendorEmailSection = ({
    vendorEmail,
    canSend,
    sending,
    disabled,
    onSend,
}: KybVendorEmailSectionProps) => {
    const [confirmingResend, setConfirmingResend] = useState(false);
    const state = vendorEmailState(vendorEmail);

    const handleSend = () => {
        if (vendorEmail.status === true) {
            setConfirmingResend(true);
            return;
        }
        onSend();
    };

    const handleConfirmResend = async () => {
        await onSend();
        setConfirmingResend(false);
    };

    return (
        <KybSection
            title="Payment partner email"
            helper="The documents emailed to the payment partner when the application moved to under review."
        >
            <Flex justify="space-between" align="center" gap={12} wrap>
                <Flex vertical gap={4}>
                    <Tag bordered={false} color={state.color} className="!m-0 w-fit !rounded-full">
                        {state.label}
                    </Tag>
                    <Typography.Text className="text-xs text-textGreyLight">
                        {state.detail}
                    </Typography.Text>
                </Flex>
                {canSend && (
                    <Button
                        loading={sending}
                        disabled={disabled}
                        danger={vendorEmail.status === false}
                        onClick={handleSend}
                    >
                        {state.action}
                    </Button>
                )}
            </Flex>
            <ConfirmationModal
                isOpen={confirmingResend}
                title="Send the documents to the payment partner again?"
                description="The payment partner already has this application. They will get a second email with the same documents."
                okText="Send again"
                isLoading={sending}
                handleCancel={() => setConfirmingResend(false)}
                handleSubmit={handleConfirmResend}
            />
        </KybSection>
    );
};

export default KybVendorEmailSection;
