import { Space, Typography } from 'antd';

type StatusStyle = {
    text: string;
    background: string;
    border: string;
};

const STATUS_STYLES: Record<string, StatusStyle> = {
    PENDING: {
        text: 'text-yellow-700',
        background: 'bg-yellow-100',
        border: 'border-yellow-300',
    },
    RESOLVED: {
        text: 'text-green-700',
        background: 'bg-green-100',
        border: 'border-green-300',
    },
    REJECTED: {
        text: 'text-red-700',
        background: 'bg-red-100',
        border: 'border-red-300',
    },
    HOLD: {
        text: 'text-blue-700',
        background: 'bg-blue-100',
        border: 'border-blue-300',
    },
};

const DEFAULT_STATUS_STYLE: StatusStyle = {
    text: 'text-gray-700',
    background: 'bg-gray-100',
    border: 'border-gray-300',
};

const TicketStatusPill = ({ status }: { status: string }) => {
    const style = STATUS_STYLES[status] ?? DEFAULT_STATUS_STYLE;
    return (
        <Space
            className={`px-4 justify-center items-center text-nowrap font-medium py-1 rounded-full border ${style.background} ${style.border}`}
        >
            <Typography.Text className={`text-xs font-normal leading-none ${style.text}`}>
                {status}
            </Typography.Text>
        </Space>
    );
};

export default TicketStatusPill;
