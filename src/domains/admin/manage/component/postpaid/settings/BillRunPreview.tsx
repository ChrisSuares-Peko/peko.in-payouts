import { Flex, Typography } from 'antd';
import { useFormikContext } from 'formik';

import { StatusTag } from '@components/molecular/statusTag';

import { PostpaidSettingsFormValues } from '../../../types/postpaid/settings';
import { billRunPreview } from '../../../utils/postpaid/settingsForm';
import ReviewCard from '../applications/ReviewCard';

const { Text } = Typography;

const BillRunPreview = () => {
    const { values } = useFormikContext<PostpaidSettingsFormValues>();
    const preview = billRunPreview(values);

    return (
        <ReviewCard
            title="How a bill runs"
            extra={<StatusTag tone="muted" dot={false} label="Preview" />}
        >
            {!preview ? (
                <Text className="text-sm text-textBody">
                    Enter the days to pay to see when a bill is due and becomes overdue.
                </Text>
            ) : (
                <>
                    <Flex vertical>
                        {preview.steps.map(step => (
                            <Flex
                                key={step.key}
                                gap={12}
                                align="start"
                                className="border-t border-borderDivider py-2 first:border-t-0"
                            >
                                <Text className="w-14 shrink-0 text-sm font-medium text-textHeadings">
                                    {step.date}
                                </Text>
                                <Flex vertical gap={0}>
                                    <Text className="text-sm text-textHeadings">{step.title}</Text>
                                    <Text className="text-xs text-muted">{step.note}</Text>
                                </Flex>
                            </Flex>
                        ))}
                    </Flex>
                    <Text className="text-xs text-muted">
                        Shown for a bill issued on {preview.runLabel} with the values on this page.
                    </Text>
                </>
            )}
        </ReviewCard>
    );
};

export default BillRunPreview;
