import { Typography } from 'antd';

const { Text } = Typography;

const EmptyState = ({ title, body }: { title: string; body: string }) => (
    <div className="flex flex-1 flex-col items-center justify-center gap-2 py-10 text-center">
        <Text className="text-sm font-semibold text-textHeadings">{title}</Text>
        <Text className="max-w-[240px] text-xs text-textBody">{body}</Text>
    </div>
);

export default EmptyState;
