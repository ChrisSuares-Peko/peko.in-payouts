import { Col, Flex, Typography } from 'antd';

import { formatDurationToHourMinute } from '../../../utils/formatDateCode';

interface Props {
    duration: number;
}
const FlightDurationBadge = ({ duration }: Props) => (
    <Flex className="md:w-full sm:w-auto xs:w-auto" align="center" justify="center">
        <Col className="h-2 w-4 rounded-full bg-brandPrimary text-transparent" />
        <Col className="text-brandPrimary w-2/5" style={{ borderTop: '.5px dashed' }} />
        <Flex className="bg-brandSurface md:w-fit sm:w-10 rounded-full" align="center" justify="center">
            <Typography.Text className="text-brandPrimary font-medium w-28  text-center ">
                {formatDurationToHourMinute(duration)}
            </Typography.Text>
        </Flex>
        <Col className="text-brandPrimary w-2/5" style={{ borderTop: '.5px dashed' }} />
        <Col className="h-2 w-4 rounded-full bg-brandPrimary text-transparent" />
    </Flex>
);

export default FlightDurationBadge;
