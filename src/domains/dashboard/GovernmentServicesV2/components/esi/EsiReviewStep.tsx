import { useState } from 'react';

import { Button, Checkbox, Flex, Typography } from 'antd';

import EsiPreview from './EsiPreview';
import { EsiApplicantDetailsValues } from '../../types';

const { Text } = Typography;

interface EsiReviewStepProps {
    values: EsiApplicantDetailsValues;
    businessName: string;
    isPreviewConfirmed: boolean;
    onConfirmChange: (checked: boolean) => void;
    onBack: () => void;
    onSubmit: () => void;
    isSubmitting: boolean;
}

const EsiReviewStep = ({ values, businessName, isPreviewConfirmed, onConfirmChange, onBack, onSubmit, isSubmitting }: EsiReviewStepProps) => {
    const [showConfirmError, setShowConfirmError] = useState(false);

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
                className="p-6"
                style={{
                    border: '1px solid #F0F0F0',
                    backgroundColor: '#FFFFFF',
                    borderRadius: 20,
                    boxShadow: '0 2px 12px rgba(0,0,0,0.08)',
                }}
            >
                <EsiPreview values={values} businessName={businessName} />
            </Flex>

            <Flex vertical gap={4}>
                <Checkbox
                    checked={isPreviewConfirmed}
                    onChange={(e) => {
                        onConfirmChange(e.target.checked);
                        if (e.target.checked) setShowConfirmError(false);
                    }}
                >
                    I have reviewed and confirm that all the above details are accurate.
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

export default EsiReviewStep;
