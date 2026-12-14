import { Col, Flex, Typography } from 'antd';

import { formatDurationToHourMinute } from '../../utils/formatDateCode';

interface Props {
    duration: number;
}
const FlightDurationBadgeSmall = ({ duration }: Props) => (
    <Flex className="w-full" align="center" justify="center">
        <Col className="h-2 w-4 rounded-full bg-brandPrimary text-transparent" />
        <Col className="text-brandPrimary w-2/5" style={{ borderTop: '.5px dashed' }} />
        <Flex className="bg-brandSurface w-fit rounded-full" align="center" justify="center">
            <Typography.Text className="text-brandPrimary font-medium w-20 text-center text-[12px] ">
                {formatDurationToHourMinute(duration)}
            </Typography.Text>
        </Flex>
        <Col className="text-brandPrimary w-2/5" style={{ borderTop: '.5px dashed' }} />
        <Col className="h-2 w-4 rounded-full bg-brandPrimary text-transparent" />
    </Flex>
);

export default FlightDurationBadgeSmall;
