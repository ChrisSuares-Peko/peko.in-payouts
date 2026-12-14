import { CheckCircleFilled, CloseCircleOutlined, InfoCircleOutlined } from '@ant-design/icons';
import { Flex, Typography } from 'antd';

export type ChecklistItem = {
    key: string;
    label: string;
    ok: boolean;
    hint?: string;
    hard?: boolean;
};

type PublishChecklistProps = {
    title: string;
    items: ChecklistItem[];
};

const Mark = ({ item }: { item: ChecklistItem }) => {
    if (item.ok) return <CheckCircleFilled className="mt-0.5 text-success" />;
    if (item.hard) return <CloseCircleOutlined className="mt-0.5 text-danger" />;
    return <InfoCircleOutlined className="mt-0.5 text-warning" />;
};

const PublishChecklist = ({ title, items }: PublishChecklistProps) => {
    const done = items.filter(item => item.ok).length;
    return (
        <Flex vertical gap={8} className="rounded-xl border border-borderCard bg-bgLightGray p-4">
            <Flex justify="space-between" align="center" gap={8}>
                <Typography.Text className="text-sm font-semibold text-textHeadings">
                    {title}
                </Typography.Text>
                <Typography.Text className="text-xs text-muted">
                    {done} of {items.length} ready
                </Typography.Text>
            </Flex>
            {items.map(item => (
                <Flex key={item.key} align="start" gap={8}>
                    <Mark item={item} />
                    <Flex vertical gap={0}>
                        <Typography.Text
                            className={`text-sm ${item.ok ? 'text-textBody' : 'text-textHeadings'}`}
                        >
                            {item.label}
                        </Typography.Text>
                        {!item.ok && item.hint && (
                            <Typography.Text className="text-xs text-muted">
                                {item.hint}
                            </Typography.Text>
                        )}
                    </Flex>
                </Flex>
            ))}
        </Flex>
    );
};

export default PublishChecklist;
