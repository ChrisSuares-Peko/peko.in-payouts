import { useState } from 'react';

import { Button, Checkbox, Flex, Typography } from 'antd';

import ExpeditedLivePreview from './ExpeditedLivePreview';
import { ExpeditedApplicantDetailsValues } from '../../types';

const { Text } = Typography;

const CONFIRM_TEXT = 'I have reviewed and confirm that all the above details are accurate.';

interface ExpeditedOverviewStepProps {
    values: ExpeditedApplicantDetailsValues;
    isPreviewConfirmed: boolean;
    onConfirmChange: (checked: boolean) => void;
    onEdit: (step: number) => void;
    onBack: () => void;
    onSubmit: () => void;
    isSubmitting: boolean;
}

// Doc §3-4: the overview screen shown before filing, Back returns to the form with data retained
// — same pattern as Protection's own overview step.
const ExpeditedOverviewStep = ({
    values,
    isPreviewConfirmed,
    onConfirmChange,
    onEdit,
    onBack,
    onSubmit,
    isSubmitting,
}: ExpeditedOverviewStepProps) => {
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
            <ExpeditedLivePreview values={values} onEdit={onEdit} />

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

export default ExpeditedOverviewStep;
