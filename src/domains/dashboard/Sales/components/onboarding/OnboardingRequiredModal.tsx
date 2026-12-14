import React from 'react';

import { ClockCircleFilled, ExclamationCircleFilled } from '@ant-design/icons';
import { Button, Flex, Modal, Typography } from 'antd';
import { useNavigate } from 'react-router-dom';

import { paths } from '@src/routes/paths';

type Props = {
    open: boolean;
    onClose: () => void;
    // Onboarding record status from the payment-links onboarding API (e.g. 'approval-pending').
    onboardingStatus?: string | null;
};

// "Can't generate a payment link yet" message on Invoice Details, instead of silently jumping
// to a different full page. Same dialog as Invoicing.
const OnboardingRequiredModal: React.FC<Props> = ({ open, onClose, onboardingStatus }) => {
    const navigate = useNavigate();
    const isUnderReview = onboardingStatus === 'approval-pending';

    return (
        <Modal
            open={open}
            onCancel={onClose}
            width={420}
            centered
            footer={null}
            className="[&_.ant-modal-content]:rounded-[20px] [&_.ant-modal-content]:p-7"
        >
            <Flex vertical gap={16} align="center" className="text-center">
                {isUnderReview ? (
                    <ClockCircleFilled className="text-[40px] text-warning" />
                ) : (
                    <ExclamationCircleFilled className="text-[40px] text-warning" />
                )}
                <Typography.Title level={5} className="!mb-0">
                    {isUnderReview ? 'Activation under review' : 'Onboarding required'}
                </Typography.Title>
                <Typography.Text className="text-[#475569]">
                    {isUnderReview
                        ? 'Your Payment Links onboarding has been submitted and is being verified. You can generate payment links once it is approved.'
                        : 'Complete your Payment Links onboarding to start generating payment links. Verification can take some time after you submit.'}
                </Typography.Text>
                <Flex gap={12} className="w-full pt-1">
                    <Button block className="h-9 rounded-lg" onClick={onClose}>
                        {isUnderReview ? 'Close' : 'Cancel'}
                    </Button>
                    <Button
                        block
                        type="primary"
                        danger
                        className="h-9 rounded-lg"
                        onClick={() => navigate(paths.dashboard.paymentLinks)}
                    >
                        {isUnderReview ? 'View Status' : 'Go to Onboarding'}
                    </Button>
                </Flex>
            </Flex>
        </Modal>
    );
};

export default OnboardingRequiredModal;
