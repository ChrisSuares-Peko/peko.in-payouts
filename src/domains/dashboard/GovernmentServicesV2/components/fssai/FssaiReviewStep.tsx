import { useState } from 'react';

import { Button, Checkbox, Flex, Typography } from 'antd';

import FssaiPreview from './FssaiPreview';
import { FssaiFoodProduct, FssaiKindOfBusinessRow } from '../../apis/fssai';
import { FssaiApplicantDetailsValues } from '../../types';

const { Text } = Typography;

const CONFIRM_TEXT = 'I have reviewed and confirm that all the above details are accurate.';

interface FssaiReviewStepProps {
    values: FssaiApplicantDetailsValues;
    businessName: string;
    kindOfBusinessRows: FssaiKindOfBusinessRow[];
    selectedFoodProducts: FssaiFoodProduct[];
    isPreviewConfirmed: boolean;
    onConfirmChange: (checked: boolean) => void;
    onEdit: (step: number) => void;
    onBack: () => void;
    isSubmitting: boolean;
    onSubmit: () => void;
}

// Final step — summary card, confirm checkbox, Back/Submit row. Submitting here files the Smart
// Form directly (no OTP/email confirmation step), same as Trademark Registration/Objection.
const FssaiReviewStep = ({
    values,
    businessName,
    kindOfBusinessRows,
    selectedFoodProducts,
    isPreviewConfirmed,
    onConfirmChange,
    onEdit,
    onBack,
    isSubmitting,
    onSubmit,
}: FssaiReviewStepProps) => {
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
                <FssaiPreview
                    values={values}
                    businessName={businessName}
                    kindOfBusinessRows={kindOfBusinessRows}
                    selectedFoodProducts={selectedFoodProducts}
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
                    className="!min-w-[180px]"
                    loading={isSubmitting}
                    onClick={handleSubmit}
                >
                    Submit Application
                </Button>
            </Flex>
        </div>
    );
};

export default FssaiReviewStep;
