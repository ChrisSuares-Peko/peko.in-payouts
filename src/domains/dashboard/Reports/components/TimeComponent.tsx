import { memo } from 'react';

import { Flex, Select, TimePicker, Typography } from 'antd';
import dayjs from 'dayjs';
import customParseFormat from 'dayjs/plugin/customParseFormat';

import { weekDay } from '../utils/data';

dayjs.extend(customParseFormat);

const { Text } = Typography;
type Props = {
    timeVal: string | false | undefined;
    handleTimeChange: (time: any, timeStrings: any) => void;
    week?: boolean;
    handleWeekChange: (selectedOption: string) => void;
    WeekVal: string | false | undefined;
};

const TimeComponent = ({ timeVal, handleTimeChange, week, handleWeekChange, WeekVal }: Props) => (
    <Flex gap={12} className="flex-col sm:flex-row">
        {week && (
            <Flex vertical gap={6} className="sm:flex-1">
                <Text className="text-xs text-textGray">Day of the week</Text>
                <Select
                    defaultValue={WeekVal || weekDay[0].value}
                    options={weekDay}
                    className="w-full"
                    onChange={handleWeekChange}
                    aria-label="Day of the week"
                />
            </Flex>
        )}
        <Flex vertical gap={6} className="sm:flex-1">
            <Text className="text-xs text-textGray">Time (IST)</Text>
            <TimePicker
                value={timeVal ? dayjs(timeVal, 'HH:mm') : undefined}
                className="w-full"
                format="HH:mm"
                placeholder="Pick a time"
                aria-label="Send time"
                onChange={handleTimeChange}
            />
        </Flex>
    </Flex>
);

export default memo(TimeComponent);
