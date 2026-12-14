import { ClockCircleFilled, CloseCircleFilled, LoadingOutlined } from '@ant-design/icons';
import { Button, Flex, Typography } from 'antd';
import { useNavigate } from 'react-router-dom';

import { paths } from '@src/routes/paths';

import useVendorCheckoutReturn from '../hooks/useVendorCheckoutReturn';

const { Title, Text } = Typography;

const COPY = {
    checking: {
        title: 'Confirming your payment',
        body: 'Please wait while we confirm your payment with our partner. This usually takes a few seconds.',
    },
    failed: {
        title: 'Payment not completed',
        body: 'Your payment was not completed, so nothing has been charged for this application. You can try again.',
    },
    waiting: {
        title: 'Still confirming your payment',
        body: 'We have not received the confirmation yet. If you completed the payment, your application will move forward under My Applications in a few minutes.',
    },
    unknown: {
        title: 'Check your application',
        body: 'We could not find this payment on your account. You can see the status of your application under My Applications.',
    },
};

// IndiaFilings' static return URL lands here after their checkout (DSC, Virtual Office).
const VendorCheckoutReturn = () => {
    const navigate = useNavigate();
    const { state, pending, checkAgain } = useVendorCheckoutReturn();
    const copy = COPY[state];
    const goToApplications = () =>
        navigate(`${paths.dashboard.governmentServices}/${paths.governmentServices.applications}`, { replace: true });

    let icon = <LoadingOutlined style={{ fontSize: 48, color: '#FF3A3A' }} />;
    if (state === 'failed') icon = <CloseCircleFilled style={{ fontSize: 56, color: '#FF3A3A' }} />;
    if (state === 'waiting' || state === 'unknown') icon = <ClockCircleFilled style={{ fontSize: 56, color: '#FAAD14' }} />;

    return (
        <Flex vertical align="center" justify="center" gap={24} className="p-10" style={{ minHeight: '80vh' }}>
            <Flex vertical align="center" gap={12} style={{ maxWidth: 480 }}>
                {icon}
                <Flex vertical align="center" gap={6}>
                    <Title level={4} className="!mb-0 text-center">
                        {copy.title}
                    </Title>
                    {pending?.serviceName && (
                        <Text strong className="text-sm">
                            {pending.serviceName}
                        </Text>
                    )}
                    <Text className="text-sm text-center" style={{ color: '#8C8C8C' }}>
                        {copy.body}
                    </Text>
                </Flex>
            </Flex>

            {state !== 'checking' && (
                <Flex gap={12} style={{ width: '100%', maxWidth: 480 }}>
                    <Button block onClick={goToApplications}>
                        My Applications
                    </Button>
                    {state === 'failed' && pending && (
                        <Button
                            type="primary"
                            block
                            onClick={() =>
                                navigate(pending.servicePath, {
                                    replace: true,
                                    state: { resumeExisting: true, applicationRowId: pending.applicationRowId },
                                })
                            }
                        >
                            Try again
                        </Button>
                    )}
                    {state === 'waiting' && (
                        <Button type="primary" block onClick={checkAgain}>
                            Check again
                        </Button>
                    )}
                </Flex>
            )}
        </Flex>
    );
};

export default VendorCheckoutReturn;
