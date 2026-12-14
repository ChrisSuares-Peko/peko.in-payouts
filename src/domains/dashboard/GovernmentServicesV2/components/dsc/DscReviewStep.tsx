import { ReactNode } from 'react';

import { Button, Checkbox, Flex } from 'antd';

interface DscReviewStepProps {
    // The doc's Figure 2 overview table.
    summary: ReactNode;
    isConfirmed: boolean;
    onConfirmChange: (checked: boolean) => void;
    onBack: () => void;
    onSubmit: () => void;
    isSubmitting: boolean;
}

// Review & Submit, same shape as the other govt services.
const DscReviewStep = ({ summary, isConfirmed, onConfirmChange, onBack, onSubmit, isSubmitting }: DscReviewStepProps) => (
    <div className="flex flex-col gap-5 w-full">
        {summary}

        <Checkbox checked={isConfirmed} disabled={isSubmitting} onChange={(e) => onConfirmChange(e.target.checked)}>
            I confirm the details above are correct.
        </Checkbox>

        <Flex justify="space-between" align="center" gap={12} wrap="wrap">
            <Button danger size="large" className="!min-w-[140px]" disabled={isSubmitting} onClick={onBack}>
                Back
            </Button>
            <Button type="primary" danger size="large" className="!min-w-[180px]" disabled={!isConfirmed} loading={isSubmitting} onClick={onSubmit}>
                Submit Application
            </Button>
        </Flex>
    </div>
);

export default DscReviewStep;
