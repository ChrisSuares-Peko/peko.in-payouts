import { memo, useState } from 'react';

import { CalendarOutlined, ClockCircleOutlined, ScheduleOutlined } from '@ant-design/icons';
import { Button, Flex, Switch, Typography } from 'antd';
import { useDispatch } from 'react-redux';

import { showToast } from '@src/slices/apiSlice';

import ListTagsAndEmailInput from './ListTagsAndEmailInput';
import TimeComponent from './TimeComponent';
import StatusPill from '../accountingExport/components/common/StatusPill';
import UseShedulerData from '../hooks/UseShedulerData';
import { AllShedulerTypes } from '../types/index';
import { ScheduleKind, scheduleMetaOf, scheduleSummary } from '../utils/schedulingCopy';

const { Text } = Typography;

const ICONS: Record<ScheduleKind, JSX.Element> = {
    daily: <ClockCircleOutlined />,
    weekly: <CalendarOutlined />,
    monthly: <ScheduleOutlined />,
};

const footerHintOf = (active: boolean | undefined, timeVal: string | false | undefined) => {
    if (active) return 'Saved changes apply from the next send.';
    if (timeVal) return 'This schedule is off. Switch it on to start sending.';
    return 'Pick a send time, then switch the schedule on. Recipients can be added once it is on.';
};

const SchedulerCard = ({
    email,
    isActive,
    scheduledTime,
    title,
    scheduledDay,
    handleUpdateBtn,
}: AllShedulerTypes) => {
    const [error, setError] = useState('');
    const {
        validateAddEmail,
        validateAndAddEmail,
        handleInputChange,
        handleSwitchChange,
        isValidEmail,
        handleTagClose,
        handleTimeChange,
        active,
        timeVal,
        inputValue,
        values,
        handleWeekChange,
        WeekVal,
    } = UseShedulerData({ email, handleUpdateBtn, isActive, scheduledTime, title, scheduledDay });
    const dispatch = useDispatch();
    const meta = scheduleMetaOf(title);
    const recipients = Array.isArray(values) ? values.length : 0;
    const summary = scheduleSummary({ title, time: timeVal, day: WeekVal, recipients });

    return (
        <Flex
            vertical
            className="h-full rounded-2xl bg-white p-6 shadow-[0px_1.68px_16.79px_1.55px_#0000000F]"
            justify="space-between"
            gap={20}
        >
            <Flex vertical gap={20}>
                <Flex justify="space-between" align="start" gap={12}>
                    <Flex gap={12} align="start" className="min-w-0">
                        <Flex
                            align="center"
                            justify="center"
                            className="h-10 w-10 flex-shrink-0 rounded-lg bg-bgLightGray text-lg text-textBody"
                            aria-hidden="true"
                        >
                            {ICONS[meta.kind]}
                        </Flex>
                        <Flex vertical gap={2} className="min-w-0">
                            <Text className="text-base font-medium text-textHeadings">
                                {meta.label}
                            </Text>
                            <Text className="text-xs text-textGray">
                                {meta.sendsOn}, with {meta.covers}.
                            </Text>
                        </Flex>
                    </Flex>
                    <Flex align="center" gap={8} className="flex-shrink-0">
                        <StatusPill
                            label={active ? 'On' : 'Off'}
                            tone={active ? 'success' : 'neutral'}
                            size="sm"
                        />
                        <Switch
                            size="small"
                            onChange={handleSwitchChange}
                            checked={active}
                            aria-label={`Turn the ${meta.label.toLowerCase()} on or off`}
                        />
                    </Flex>
                </Flex>

                <Text className="text-sm text-textBody">{summary}</Text>

                <Flex vertical gap={8}>
                    <Text className="text-sm font-medium text-textHeadings">When to send</Text>
                    <TimeComponent
                        WeekVal={WeekVal}
                        handleTimeChange={handleTimeChange}
                        timeVal={timeVal}
                        handleWeekChange={handleWeekChange}
                        week={meta.kind === 'weekly'}
                    />
                </Flex>

                <Flex vertical gap={8}>
                    <ListTagsAndEmailInput
                        error={error}
                        setError={setError}
                        email={email}
                        handleInputChange={handleInputChange}
                        handleTagClose={handleTagClose}
                        validateAddEmail={validateAddEmail}
                        inputValue={inputValue}
                        values={values}
                        isValidEmail={isValidEmail}
                        disabled={!active}
                    />
                </Flex>
            </Flex>

            <Flex justify="space-between" align="center" gap={12} wrap="wrap">
                <Text className="text-xs text-textGray">{footerHintOf(active, timeVal)}</Text>
                <Button
                    danger
                    type="primary"
                    onClick={() => {
                        const trimmedInput = inputValue.trim();
                        if (email?.length <= 0 && !trimmedInput)
                            dispatch(
                                showToast({
                                    description: 'Add at least one recipient before saving',
                                    variant: 'error',
                                })
                            );
                        else if (trimmedInput.includes(',') || trimmedInput.split(' ').length > 1) {
                            dispatch(
                                showToast({
                                    description: 'Add one email address at a time',
                                    variant: 'error',
                                })
                            );
                        } else if (error === '') {
                            validateAndAddEmail(setError);
                        }
                    }}
                    disabled={!isActive}
                >
                    Save changes
                </Button>
            </Flex>
        </Flex>
    );
};
export default memo(SchedulerCard);
