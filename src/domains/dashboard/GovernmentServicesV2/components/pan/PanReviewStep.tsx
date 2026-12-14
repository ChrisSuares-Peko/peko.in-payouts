import { useState } from 'react';

import { Button, Checkbox, Flex, Typography } from 'antd';

import PanPreview from './PanPreview';
import { PanApplicantDetailsValues } from '../../types';

const { Text } = Typography;

const CONFIRM_TEXT = 'I have reviewed and confirm that all the above details are accurate.';

interface PanReviewStepProps {
    values: PanApplicantDetailsValues;
    businessName: string;
    entityType: string;
    businessAddress: string;
    isPreviewConfirmed: boolean;
    onConfirmChange: (checked: boolean) => void;
    onEdit: (step: number) => void;
    onBack: () => void;
    onSubmit: () => void;
    isSubmitting: boolean;
}

const PanReviewStep = ({
    values,
    businessName,
    entityType,
    businessAddress,
    isPreviewConfirmed,
    onConfirmChange,
    onEdit,
    onBack,
    onSubmit,
    isSubmitting,
}: PanReviewStepProps) => {
    const [showConfirmError, setShowConfirmError] = useState(false);

    const handleConfirmChange = (checked: boolean) => {
        onConfirmChange(checked);
        if (checked) setShowConfirmError(false);
    };

    const handleSubmit = () => {
        if (!isPreviewConfirmed) {
            setShowConfirmError(true);
            return;
        }
        onSubmit();
    };

    return (
        <div className="flex flex-col gap-5 max-w-4xl mx-auto w-full">
            <Flex
                vertical
                gap={20}
                className="py-6 px-6 sm:px-10"
                style={{
                    border: '1px solid #F0F0F0',
                    backgroundColor: '#FFFFFF',
                    borderRadius: 20,
                    boxShadow: '0 2px 12px rgba(0,0,0,0.08)',
                }}
            >
                <PanPreview
                    values={values}
                    businessName={businessName}
                    entityType={entityType}
                    businessAddress={businessAddress}
                    onEdit={onEdit}
                />
            </Flex>

            <Flex vertical gap={4}>
                <Checkbox checked={isPreviewConfirmed} onChange={(e) => handleConfirmChange(e.target.checked)}>
                    {CONFIRM_TEXT}
                </Checkbox>
                {showConfirmError && (
                    <Text type="danger" className="!text-xs">
                        Please confirm the details before submitting.
                    </Text>
                )}
            </Flex>

            <Flex justify="space-between" gap={12}>
                <Button danger size="large" className="!min-w-[140px]" onClick={onBack}>
                    Back
                </Button>
                <Button
                    type="primary"
                    danger
                    size="large"
                    className="!min-w-[140px]"
                    loading={isSubmitting}
                    onClick={handleSubmit}
                >
                    Submit Application
                </Button>
            </Flex>
        </div>
    );
};

export default PanReviewStep;
