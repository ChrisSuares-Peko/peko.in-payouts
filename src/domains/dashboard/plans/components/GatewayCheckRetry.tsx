import { Alert, Button } from 'antd';

type Props = {
    onRetry: () => void;
};

// Shown when the plans gateway lookup is slow or fails; paying stays blocked until it answers
const GatewayCheckRetry = ({ onRetry }: Props) => (
    <Alert
        type="warning"
        showIcon
        className="w-full"
        message="Couldn't load payment options."
        action={
            <Button size="small" onClick={onRetry}>
                Retry
            </Button>
        }
    />
);

export default GatewayCheckRetry;
