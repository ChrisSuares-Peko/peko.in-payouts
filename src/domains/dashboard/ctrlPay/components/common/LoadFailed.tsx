import { Button, Flex, Typography } from 'antd';

const { Text } = Typography;

interface LoadFailedProps {
    message: string;
    onRetry: () => void;
}

const LoadFailed = ({ message, onRetry }: LoadFailedProps) => (
    <Flex vertical align="center" justify="center" gap={12} className="flex-1 py-6 text-center">
        <Text className="text-sm text-textBody">{message}</Text>
        <Button onClick={onRetry} className="font-medium">
            Try again
        </Button>
    </Flex>
);

export default LoadFailed;
