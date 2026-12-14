import { Flex, Progress, Typography } from 'antd';

import { formatNumberWithLocalString } from '@src/utils/priceFormat';

import { AccessInfo } from '../../types';

const { Text } = Typography;

interface UsageMeterProps {
    access: AccessInfo;
    className?: string;
}

const UsageMeter = ({ access, className = '' }: UsageMeterProps) => {
    if (access.limit === null) return null;
    const exhausted = access.remaining === 0;
    const tone = (() => {
        if (exhausted) return '#FF4F4F';
        return access.limit > 0 && access.used / access.limit >= 0.8 ? '#F59E0B' : '#43B75D';
    })();
    const percent =
        access.limit > 0 ? Math.min(100, Math.round((access.used / access.limit) * 100)) : 100;
    return (
        <Flex vertical gap={2} className={`w-full max-w-[320px] ${className}`}>
            <Text className={`text-sm ${exhausted ? 'text-danger' : 'text-textBody'}`}>
                {formatNumberWithLocalString(access.used)} of{' '}
                {formatNumberWithLocalString(access.limit)} exports used this period
                {exhausted ? ' · limit reached' : ''}
            </Text>
            <Progress
                percent={percent}
                size={['100%', 6]}
                showInfo={false}
                strokeColor={tone}
                trailColor="#E6EAF0"
                aria-label={`${access.used} of ${access.limit} exports used`}
            />
        </Flex>
    );
};

export default UsageMeter;
