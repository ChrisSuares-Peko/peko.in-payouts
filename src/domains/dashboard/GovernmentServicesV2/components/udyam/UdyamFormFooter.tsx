import { Button, Checkbox, Flex } from 'antd';

interface UdyamFormFooterProps {
    isPreviewStep: boolean;
    isConfirmed: boolean;
    onConfirmChange: (checked: boolean) => void;
    isFirstStep: boolean;
    isSaving: boolean;
    onBack: () => void;
    onContinue: () => void;
    onSubmit: () => Promise<void>;
}

// Back / Continue, and on the Preview step the confirmation checkbox plus Submit. Split out of
// UdyamFormBody to keep that file under the 200-line cap.
const UdyamFormFooter = ({
    isPreviewStep,
    isConfirmed,
    onConfirmChange,
    isFirstStep,
    isSaving,
    onBack,
    onContinue,
    onSubmit,
}: UdyamFormFooterProps) => (
    <>
        {isPreviewStep && (
            <Checkbox
                checked={isConfirmed}
                onChange={(e) => onConfirmChange(e.target.checked)}
                className="!text-[14px]"
            >
                I confirm all the details shown above are correct.
            </Checkbox>
        )}

        <Flex justify="space-between" gap={12}>
            <Button danger size="large" className="!min-w-[140px]" disabled={isFirstStep} onClick={onBack}>
                Back
            </Button>
            <Button
                type="primary"
                danger
                size="large"
                className="!min-w-[140px]"
                loading={isSaving}
                disabled={isPreviewStep && !isConfirmed}
                onClick={isPreviewStep ? onSubmit : onContinue}
            >
                {isPreviewStep ? 'Submit' : 'Continue'}
            </Button>
        </Flex>
    </>
);

export default UdyamFormFooter;
