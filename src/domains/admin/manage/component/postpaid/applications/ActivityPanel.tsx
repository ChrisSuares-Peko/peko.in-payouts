import { Empty, Flex, Timeline, Typography } from 'antd';

import { formatShortDateTime } from '@utils/dateFormat';

import ReviewCard from './ReviewCard';
import {
    ApplicationTimelineEntry,
    PostpaidApplicationDetail,
} from '../../../types/postpaid/applications';
import { actorLabel } from '../../../utils/postpaid/applicationReview';
import AdminName from '../common/AdminName';

const { Text } = Typography;

type ActivityPanelProps = {
    detail: PostpaidApplicationDetail;
};

const Actor = ({ entry }: { entry: ApplicationTimelineEntry }) => {
    if (entry.userType === 'admin') {
        return (
            <Flex align="center" gap={4}>
                <Text className="text-xs text-muted">·</Text>
                <AdminName username={entry.username} name={entry.userName} avatar={false} />
            </Flex>
        );
    }
    const label = actorLabel(entry.userType);
    return label ? <Text className="text-xs text-muted">· {label}</Text> : null;
};

const ActivityPanel = ({ detail }: ActivityPanelProps) => {
    const entries = [...detail.timeline].reverse();

    return (
        <ReviewCard title="Activity">
            {entries.length === 0 ? (
                <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="No activity yet." />
            ) : (
                <Timeline
                    className="mt-1"
                    items={entries.map((entry, index) => ({
                        key: `${entry.at}-${index}`,
                        children: (
                            <Flex vertical gap={0}>
                                <Text className="text-sm text-textHeadings">{entry.label}</Text>
                                <Flex align="center" gap={4} wrap>
                                    <Text className="text-xs text-muted">
                                        {formatShortDateTime(entry.at)}
                                    </Text>
                                    <Actor entry={entry} />
                                </Flex>
                            </Flex>
                        ),
                    }))}
                />
            )}
        </ReviewCard>
    );
};

export default ActivityPanel;
