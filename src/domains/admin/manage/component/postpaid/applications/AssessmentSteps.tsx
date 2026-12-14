import { Flex, Typography } from 'antd';

import { ApplicationAssessment } from '../../../types/postpaid/applications';
import {
    assessmentLinesOf,
    itemMaxOf,
    pointsRowsOf,
} from '../../../utils/postpaid/applicationReview';
import { formatMoney } from '../../../utils/postpaid/money';

const { Text } = Typography;

type AssessmentStepsProps = {
    assessment: ApplicationAssessment;
};

const AssessmentSteps = ({ assessment }: AssessmentStepsProps) => {
    const lines = assessmentLinesOf(assessment);
    const rows = pointsRowsOf(assessment);
    const itemMax = itemMaxOf(assessment);

    return (
        <Flex vertical gap={12}>
            <Flex vertical>
                {lines.map(line => (
                    <Flex
                        key={line.key}
                        justify="space-between"
                        gap={12}
                        className="border-t border-borderDivider py-2 first:border-t-0"
                    >
                        <Text className="text-sm text-textBody">{line.text}</Text>
                        <Text className="whitespace-nowrap text-sm font-medium text-textHeadings">
                            {line.limit === null ? '–' : formatMoney(line.limit)}
                        </Text>
                    </Flex>
                ))}
            </Flex>
            {rows.length > 0 && (
                <Flex vertical gap={4}>
                    <Text className="text-xs font-medium text-muted">
                        Points by answer
                        {itemMax !== null && ` (each item is worth up to ${itemMax})`}
                    </Text>
                    <Flex vertical className="rounded-xl bg-bgLightGray px-3">
                        {rows.map(row => (
                            <Flex
                                key={row.key}
                                justify="space-between"
                                align="center"
                                gap={12}
                                className="border-t border-white py-2 first:border-t-0"
                            >
                                <Flex vertical gap={0} className="min-w-0">
                                    <Text className="text-sm text-textHeadings">{row.label}</Text>
                                    <Text className="text-xs text-muted">{row.answer}</Text>
                                </Flex>
                                <Text className="text-sm font-medium text-textHeadings">
                                    {row.points.toFixed(2)}
                                </Text>
                            </Flex>
                        ))}
                    </Flex>
                </Flex>
            )}
        </Flex>
    );
};

export default AssessmentSteps;
