import React, { useEffect, useState } from 'react';

import { Alert, Button, Card, Flex, Tag, Typography } from 'antd';
import dayjs from 'dayjs';

import GenericTable, { GenericColumns } from '@components/atomic/GenericTable';
import { useAppSelector } from '@src/hooks/store';

import { InfoTip } from './LeaveOverviewCards';
import { getHolidayYear } from '../../api/leaves';
import { HolidayDay, HolidayYear } from '../../types';

const { Text } = Typography;

// ESS → Leave → Public holidays, as in the prototype: this calendar year's holidays (one row
// per day), how many fall on working days, and a tag — Next, Weekly off, or Past (faded).

const TIP =
    'Office-wide days off: you don’t need to apply for these. A holiday on your weekly off doesn’t give an extra day.';

// This year in Indian time (the company calendar), whatever the browser's time zone.
const currentYear = () =>
    Number(
        new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric' }).format(
            new Date()
        )
    );

const PublicHolidaysTab = () => {
    const { role, id } = useAppSelector(state => state.reducer.auth);
    const [data, setData] = useState<HolidayYear | null>(null);
    const [loading, setLoading] = useState(true);
    const [failed, setFailed] = useState(false);

    const load = React.useCallback(async () => {
        setLoading(true);
        setFailed(false);
        try {
            setData(await getHolidayYear({ userType: role, userId: id }, currentYear()));
        } catch {
            setFailed(true);
        } finally {
            setLoading(false);
        }
    }, [role, id]);

    useEffect(() => {
        load();
    }, [load]);

    if (failed) {
        return (
            <Alert
                type="error"
                message="Public holidays couldn’t be loaded."
                action={
                    <Button size="small" onClick={load}>
                        Try again
                    </Button>
                }
            />
        );
    }

    const today = data?.today || '';
    const next = data?.holidays.find(day => day.date >= today) || null;

    const columns: GenericColumns<HolidayDay> = [
        {
            title: 'Date',
            dataIndex: 'date',
            key: 'date',
            width: 140,
            neverFold: true,
            render: (date: string) => (
                <Text className="whitespace-nowrap">{dayjs(date).format('D MMM')}</Text>
            ),
        },
        {
            title: 'Day',
            dataIndex: 'date',
            key: 'day',
            width: 160,
            render: (date: string) => (
                <Text className="whitespace-nowrap">{dayjs(date).format('dddd')}</Text>
            ),
        },
        {
            title: 'Holiday',
            dataIndex: 'title',
            key: 'title',
            neverFold: true,
            render: (title: string) => <Text className="font-medium">{title}</Text>,
        },
        {
            title: '',
            dataIndex: 'weeklyOff',
            key: 'tag',
            width: 140,
            render: (_: boolean, day: HolidayDay) => {
                if (next && day.id === next.id)
                    return (
                        <Tag color="blue" bordered={false} className="m-0">
                            Next
                        </Tag>
                    );
                if (day.weeklyOff)
                    return (
                        <Tag color="purple" bordered={false} className="m-0">
                            Weekly off
                        </Tag>
                    );
                if (day.date < today) return <Text type="secondary">Past</Text>;
                return null;
            },
        },
    ];

    return (
        <Card className="shadow-sm">
            <Flex vertical gap={4} className="mb-3">
                <h3 className="m-0 text-base font-medium text-valueText">
                    Public holidays {data?.year ?? currentYear()}
                </h3>
                {data && (
                    <Flex align="center" gap={6}>
                        <Text type="secondary" className="text-xs">
                            {data.total} {data.total === 1 ? 'holiday' : 'holidays'} ·{' '}
                            {data.onWorkingDays} on your working days
                        </Text>
                        <InfoTip title={TIP} label="About public holidays" />
                    </Flex>
                )}
            </Flex>
            <GenericTable
                columns={columns}
                dataSource={(data?.holidays || []).map(day => ({ ...day, key: day.id }))}
                loading={loading}
                size="middle"
                rowClassName={(day: HolidayDay) =>
                    day.date < today && day.id !== next?.id ? 'opacity-60' : ''
                }
                locale={{ emptyText: `No public holidays in ${data?.year ?? currentYear()}.` }}
            />
        </Card>
    );
};

export default PublicHolidaysTab;
