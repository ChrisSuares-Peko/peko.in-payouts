import { Button, Flex } from 'antd';

type ApplyFooterProps = {
    backLabel: string;
    onBack: () => void;
    onSaveDraft?: () => void;
    primaryLabel: string;
    onPrimary: () => void;
    isSaving?: boolean;
    isDisabled?: boolean;
};

const ApplyFooter = ({
    backLabel,
    onBack,
    onSaveDraft,
    primaryLabel,
    onPrimary,
    isSaving = false,
    isDisabled = false,
}: ApplyFooterProps) => (
    <Flex justify="space-between" align="center" gap={8} wrap>
        <Button onClick={onBack} disabled={isSaving}>
            {backLabel}
        </Button>
        <Flex gap={8}>
            {onSaveDraft && (
                <Button onClick={onSaveDraft} loading={isSaving} disabled={isDisabled}>
                    Save draft
                </Button>
            )}
            <Button type="primary" onClick={onPrimary} loading={isSaving} disabled={isDisabled}>
                {primaryLabel}
            </Button>
        </Flex>
    </Flex>
);

export default ApplyFooter;
