import { Button, Flex, Typography } from 'antd';
import { useFormikContext } from 'formik';

import { StatusTag } from '@components/molecular/statusTag';

import { PostpaidSettingsFormValues } from '../../../types/postpaid/settings';
import { settingsChanges } from '../../../utils/postpaid/settingsForm';
import ReviewCard from '../applications/ReviewCard';

const { Text } = Typography;

type YourChangesCardProps = {
    isSaving: boolean;
};

const YourChangesCard = ({ isSaving }: YourChangesCardProps) => {
    const { values, initialValues, submitForm, resetForm } =
        useFormikContext<PostpaidSettingsFormValues>();
    const changes = settingsChanges(values, initialValues);
    const count = changes.length;

    return (
        <ReviewCard
            title="Your changes"
            extra={<StatusTag tone={count ? 'warning' : 'muted'} dot={false} label={count} />}
        >
            {count === 0 ? (
                <Text className="text-sm text-textBody">
                    Nothing changed yet. Edit a setting on the left to see it here.
                </Text>
            ) : (
                <Flex vertical>
                    {changes.map(change => (
                        <Flex
                            key={change.key}
                            justify="space-between"
                            gap={12}
                            className="border-t border-borderDivider py-2 first:border-t-0"
                        >
                            <Text className="text-sm text-textBody">{change.label}</Text>
                            <Text className="text-sm font-medium text-textHeadings">
                                {change.from} → {change.to}
                            </Text>
                        </Flex>
                    ))}
                </Flex>
            )}
            <Flex gap={8} wrap>
                <Button
                    type="primary"
                    loading={isSaving}
                    disabled={count === 0}
                    onClick={() => submitForm()}
                >
                    {count === 0
                        ? 'Send changes for approval'
                        : `Send ${count} ${count === 1 ? 'change' : 'changes'} for approval`}
                </Button>
                <Button disabled={count === 0 || isSaving} onClick={() => resetForm()}>
                    Discard changes
                </Button>
            </Flex>
            <Text className="text-xs text-muted">
                Settings lock while a change waits for approval.
            </Text>
        </ReviewCard>
    );
};

export default YourChangesCard;
