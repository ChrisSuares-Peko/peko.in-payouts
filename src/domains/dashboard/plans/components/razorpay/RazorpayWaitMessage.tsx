import { ClockCircleOutlined, LoadingOutlined } from '@ant-design/icons';
import { Button, Flex, Spin, Typography } from 'antd';
import { useNavigate } from 'react-router-dom';

import { paths } from '@src/routes/paths';

type Props = {
    title: string;
    description?: string;
    // Waiting = spinner; settled-but-unknown = clock icon and a way back
    waiting: boolean;
};

const RazorpayWaitMessage = ({ title, description, waiting }: Props) => {
    const navigate = useNavigate();
    return (
        <Flex
            vertical
            justify="center"
            align="center"
            gap={20}
            className="min-h-[60vh] px-4 text-center"
        >
            {waiting ? (
                <Spin indicator={<LoadingOutlined style={{ fontSize: 48 }} spin />} />
            ) : (
                <ClockCircleOutlined className="text-5xl text-textGray" />
            )}
            <Typography.Text className="text-lg font-medium">{title}</Typography.Text>
            {description && (
                <Typography.Text type="secondary" className="max-w-md">
                    {description}
                </Typography.Text>
            )}
            {!waiting && (
                <Button type="primary" danger onClick={() => navigate(`/${paths.plans.index}`)}>
                    Back to Plans
                </Button>
            )}
        </Flex>
    );
};

export default RazorpayWaitMessage;
