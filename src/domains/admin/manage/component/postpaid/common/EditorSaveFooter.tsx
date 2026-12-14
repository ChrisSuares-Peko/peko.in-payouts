import { Button, Flex, Typography } from 'antd';

type EditorSaveFooterProps = {
    invalidLabels: string[];
    dirty: boolean;
    isSaving: boolean;
    isLocked: boolean;
    onSave: () => void;
};

const footerText = (invalidLabels: string[], dirty: boolean) => {
    if (invalidLabels.length) return `Fix the errors in: ${invalidLabels.join(', ')}`;
    return dirty ? 'Unsaved changes' : 'Saved draft';
};

const EditorSaveFooter = ({
    invalidLabels,
    dirty,
    isSaving,
    isLocked,
    onSave,
}: EditorSaveFooterProps) => (
    <Flex
        justify="space-between"
        align="center"
        gap={12}
        wrap
        className="border-t border-borderDivider pt-4"
    >
        <Typography.Text
            className={`text-xs ${invalidLabels.length ? 'text-errorTextRed' : 'text-textGreyLight'}`}
        >
            {footerText(invalidLabels, dirty)}
        </Typography.Text>
        <Button type="primary" loading={isSaving} disabled={isLocked} onClick={onSave}>
            Save draft
        </Button>
    </Flex>
);

export default EditorSaveFooter;
