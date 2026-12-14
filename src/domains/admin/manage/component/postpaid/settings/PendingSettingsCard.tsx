import { Flex, Typography } from 'antd';

import { StatusTag } from '@components/molecular/statusTag';

import { SettingDiffRow } from '../../../utils/postpaid/approvalDiff';
import ReviewCard from '../applications/ReviewCard';

const { Text } = Typography;

type PendingSettingsCardProps = {
    rows: SettingDiffRow[];
};

const PendingSettingsCard = ({ rows }: PendingSettingsCardProps) => {
    const changed = rows.filter(row => row.changed);
    return (
        <ReviewCard
            title="Waiting for approval"
            extra={<StatusTag tone="warning" label="Waiting" />}
        >
            {changed.length === 0 ? (
                <Text className="text-sm text-textBody">Loading the pending change…</Text>
            ) : (
                <Flex vertical>
                    {changed.map(row => (
                        <Flex
                            key={row.key}
                            justify="space-between"
                            gap={12}
                            className="border-t border-borderDivider py-2 first:border-t-0"
                        >
                            <Text className="text-sm text-textBody">{row.label}</Text>
                            <Text className="text-sm font-medium text-textHeadings">
                                {row.now} → {row.after}
                            </Text>
                        </Flex>
                    ))}
                </Flex>
            )}
            <Text className="text-xs text-muted">
                Another admin decides this under Approvals. Settings stay read-only until then.
            </Text>
        </ReviewCard>
    );
};

export default PendingSettingsCard;
