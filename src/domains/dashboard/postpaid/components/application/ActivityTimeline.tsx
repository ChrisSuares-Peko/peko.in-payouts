import { Flex, Timeline, Typography } from 'antd';

import { SectionCard } from '@components/molecular/postpaidUi';
import whitelabel from '@src/whitelabel';

import { TimelineEntry } from '../../types';
import { formatDateTime } from '../../utils/applicationMeta';

const DONE_COLOR = '#52C41A';

const ActivityTimeline = ({ timeline }: { timeline: TimelineEntry[] }) => (
    <SectionCard title="Activity">
        {timeline.length ? (
            <Timeline
                className="pt-1"
                items={timeline.map((entry, index) => ({
                    key: `${entry.at}-${index}`,
                    color: index === timeline.length - 1 ? whitelabel.colors.primary : DONE_COLOR,
                    children: (
                        <Flex vertical>
                            <Typography.Text className="text-sm leading-[22px] text-ink">
                                {entry.label}
                            </Typography.Text>
                            <Typography.Text className="text-sm leading-[22px] text-inkMuted">
                                {formatDateTime(entry.at)}
                            </Typography.Text>
                        </Flex>
                    ),
                }))}
            />
        ) : (
            <Typography.Text className="text-sm text-inkMuted">No activity yet</Typography.Text>
        )}
    </SectionCard>
);

export default ActivityTimeline;
