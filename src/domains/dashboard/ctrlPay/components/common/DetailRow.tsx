import { Typography } from 'antd';

const { Text } = Typography;

interface DetailRowProps {
    label: string;
    value: string;
    hint?: string;
    copyable?: boolean;
}

const DetailRow = ({ label, value, hint, copyable = false }: DetailRowProps) => (
    <div className="flex min-w-0 flex-col gap-0.5">
        <Text className="text-xs text-textGreyLight">{label}</Text>
        <Text
            className="break-words text-sm font-medium text-textHeadings"
            copyable={copyable ? { text: value } : false}
        >
            {value}
        </Text>
        {hint && <Text className="text-xs text-textGreyLight">{hint}</Text>}
    </div>
);

export default DetailRow;
