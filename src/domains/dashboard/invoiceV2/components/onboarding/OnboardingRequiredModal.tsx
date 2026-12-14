import React from 'react';

import { ClockCircleFilled, ExclamationCircleFilled } from '@ant-design/icons';
import { Button, Flex, Modal, Typography } from 'antd';
import { useNavigate } from 'react-router-dom';

import type { KybApplicationStatus } from '@domains/dashboard/paymentLinks/types/kybTypes';
import { paths } from '@src/routes/paths';

type Props = {
    open: boolean;
    onClose: () => void;
    kybStatus?: KybApplicationStatus | null;
};

// Single "can't generate a payment link yet" message, shared by every entry point
// (Invoice Details and Collect Payment) so users never see two contradictory states.
const OnboardingRequiredModal: React.FC<Props> = ({ open, onClose, kybStatus }) => {
    const navigate = useNavigate();
    const isUnderReview = kybStatus === 'SUBMITTED' || kybStatus === 'UNDER_REVIEW';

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
                    <ClockCircleFilled className="text-[40px] text-amber-500" />
                ) : (
                    <ExclamationCircleFilled className="text-[40px] text-amber-500" />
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
