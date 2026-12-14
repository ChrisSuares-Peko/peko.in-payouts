import React, { useEffect, useState } from 'react';

import { LeftOutlined, RightOutlined } from '@ant-design/icons';
import { Alert, Button, Flex, Input, Modal, Skeleton, Typography, theme } from 'antd';
import dayjs from 'dayjs';

import { useAppDispatch, useAppSelector } from '@src/hooks/store';
import { showToast } from '@src/slices/apiSlice';

import { InfoTip } from './LeaveOverviewCards';
import { daysText } from './leaveText';
import {
    claimCompOffApi,
    getCompOffCalendar,
    previewCompOffApi,
    resubmitCompOffApi,
} from '../../api/leaves';
import { CompOffCalendar, CompOffDay, LeaveRequestDetail } from '../../types';

const { Text } = Typography;

// ESS → Leave › Request comp off, as in the prototype: pick the weekly off or public holiday
// you worked on (working days are overtime, not comp off; future days, days past the expiry
// window and days already claimed can't be picked; a dot marks days you worked), see what it
// earns (half a shift → 0.5 day, a full shift → 1 day) or why it can't be claimed, and say
// what you worked on. Editing a waiting / sent-back claim can change the day and the reason.

type Props = {
    open: boolean;
    expiryDays: number;
    editing?: LeaveRequestDetail | null;
    onClose: () => void;
    onSent: () => void;
};

const WEEKDAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
const KIND_TEXT = { HOLIDAY: 'Public holiday', WEEKLY_OFF: 'Weekly off' };
const istMonth = () =>
    new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Kolkata',
        year: 'numeric',
        month: '2-digit',
    }).format(new Date());
const hoursText = (hours: number) => {
    const whole = Math.floor(hours);
    const minutes = Math.round((hours - whole) * 60);
    return minutes ? `${whole}h ${minutes}m` : `${whole}h`;
};

const CompOffRequestModal = ({ open, expiryDays, editing = null, onClose, onSent }: Props) => {
    const dispatch = useAppDispatch();
    const { token } = theme.useToken();
    const { role, id } = useAppSelector(state => state.reducer.auth);
    const scope = { userType: role, userId: id };
    const editingId = editing?.id || null;
    const editingDay = editing?.compOff?.workedOn
        ? String(editing.compOff.workedOn).slice(0, 10)
        : null;
    const [month, setMonth] = useState(editingDay ? editingDay.slice(0, 7) : istMonth());
    const [calendar, setCalendar] = useState<CompOffCalendar | null>(null);
    const [calendarFailed, setCalendarFailed] = useState(false);
    const [picked, setPicked] = useState<string | null>(editingDay);
    const [check, setCheck] = useState<CompOffDay | null>(null);
    const [checking, setChecking] = useState(false);
    const [reason, setReason] = useState(editing?.reason || '');
    const [error, setError] = useState<string | null>(null);
    const [sending, setSending] = useState(false);

    useEffect(() => {
        let live = true;
        setCalendarFailed(false);
        getCompOffCalendar(scope, month, editingId)
            .then(data => {
                if (live) setCalendar(data);
            })
            .catch(() => {
                if (live) setCalendarFailed(true);
            });
        return () => {
            live = false;
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [month, editingId, role, id]);

    useEffect(() => {
        if (!picked) {
            setCheck(null);
            return undefined;
        }
        let live = true;
        setChecking(true);
        previewCompOffApi(scope, picked, editingId)
            .then(day => {
                if (live) setCheck(day);
            })
            .catch((err: any) => {
                if (live)
                    setCheck({
                        date: picked,
                        claimable: false,
                        reason:
                            err?.response?.data?.message || 'This day can’t be checked right now.',
                    } as CompOffDay);
            })
            .finally(() => {
                if (live) setChecking(false);
            });
        return () => {
            live = false;
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [picked, editingId, role, id]);

    const shown = calendar && calendar.month === month ? calendar : null;
    const today = calendar?.today || dayjs().format('YYYY-MM-DD');
    const first = dayjs(`${month}-01`);
    const lead = (first.day() + 6) % 7;

    const send = async () => {
        if (!picked) return setError('Pick the day you worked.');
        if (!check?.claimable) return setError(check?.reason || 'This day can’t be claimed.');
        if (!reason.trim()) return setError('Add what you worked on.');
        setError(null);
        setSending(true);
        try {
            if (editingId)
                await resubmitCompOffApi(scope, editingId, { date: picked, reason: reason.trim() });
            else await claimCompOffApi(scope, { date: picked, reason: reason.trim() });
            dispatch(
                showToast({
                    description: editingId
                        ? 'Comp off request sent again'
                        : 'Comp off request sent for approval',
                    variant: 'success',
                })
            );
            onSent();
        } catch (err: any) {
            setError(err?.response?.data?.message || 'Something went wrong.');
        } finally {
            setSending(false);
        }
        return undefined;
    };

    const cellStyle = (day: CompOffDay, selected: boolean): React.CSSProperties => {
        let background = 'transparent';
        let color = token.colorTextTertiary;
        if (day.dayKind === 'HOLIDAY') {
            background = day.pickable ? token.colorWarningBg : token.colorFillQuaternary;
            color = day.pickable ? token.colorWarningText : token.colorTextTertiary;
        } else if (day.dayKind === 'WEEKLY_OFF') {
            background = day.pickable ? token.colorFillSecondary : token.colorFillQuaternary;
            color = day.pickable ? token.colorText : token.colorTextTertiary;
        }
        return {
            background,
            color,
            borderColor: selected ? token.colorPrimary : 'transparent',
            boxShadow: selected ? `0 0 0 1px ${token.colorPrimary}` : undefined,
            textDecoration: day.claimed ? 'line-through' : undefined,
        };
    };

    const updateRequest = editing?.updateRequest || null;
    return (
        <Modal
            open={open}
            width={520}
            title={editingId ? 'Update your comp off request' : 'Request comp off'}
            okText={editingId ? 'Resubmit' : 'Send request'}
            okButtonProps={{ loading: sending, disabled: checking || !check?.claimable }}
            onOk={send}
            onCancel={onClose}
            destroyOnClose
            maskClosable={false}
        >
            <Flex vertical gap={12}>
                {updateRequest && (
                    <Alert
                        type="warning"
                        showIcon
                        message={`${updateRequest.by} asked for an update`}
                        description={updateRequest.comment || undefined}
                    />
                )}
                <Flex align="center" gap={6}>
                    <Text className="text-sm">
                        Worked on a weekly off or a public holiday? Claim a day off for it.
                    </Text>
                    <InfoTip
                        label="Comp off rules"
                        title={`Half a shift or more earns half a day, a full shift earns a full day.${expiryDays ? ` Comp off expires ${expiryDays} days after the day you worked.` : ''} A day can be claimed as overtime or comp off, not both.`}
                    />
                </Flex>

                <Flex vertical gap={4}>
                    <Text className="text-sm">Day you worked</Text>
                    <div className="rounded-lg border border-solid border-borderGray p-2.5">
                        <Flex align="center" gap={8} className="mb-1.5">
                            <Button
                                size="small"
                                icon={<LeftOutlined />}
                                aria-label="Previous month"
                                onClick={() =>
                                    setMonth(first.subtract(1, 'month').format('YYYY-MM'))
                                }
                            />
                            <Text className="flex-1 text-center text-sm font-medium">
                                {first.format('MMMM YYYY')}
                            </Text>
                            <Button
                                size="small"
                                icon={<RightOutlined />}
                                aria-label="Next month"
                                disabled={month >= today.slice(0, 7)}
                                onClick={() => setMonth(first.add(1, 'month').format('YYYY-MM'))}
                            />
                        </Flex>
                        {!shown && !calendarFailed && (
                            <Skeleton active title={false} paragraph={{ rows: 4 }} />
                        )}
                        {calendarFailed && (
                            <Text type="danger" className="text-xs">
                                Couldn’t load the calendar. Try another month.
                            </Text>
                        )}
                        {shown && (
                            <div
                                className="grid grid-cols-7 gap-1"
                                role="grid"
                                aria-label={`Days in ${first.format('MMMM YYYY')}`}
                            >
                                {WEEKDAYS.map((name, index) => (
                                    <span
                                        key={`h${index}`}
                                        className="text-center text-[11px] text-titleText"
                                    >
                                        {name}
                                    </span>
                                ))}
                                {Array.from({ length: lead }, (_, index) => (
                                    <span key={`b${index}`} />
                                ))}
                                {shown.days.map(day => {
                                    const selected = picked === day.date;
                                    let why = '';
                                    if (!day.pickable)
                                        why = day.dayKind
                                            ? day.reason || 'not available'
                                            : 'working day (extra hours are overtime)';
                                    const label = [
                                        dayjs(day.date).format('ddd D MMM'),
                                        day.holidayName ||
                                            (day.dayKind ? KIND_TEXT[day.dayKind] : ''),
                                        day.worked && day.dayKind ? 'you worked' : '',
                                        why,
                                    ]
                                        .filter(Boolean)
                                        .join(', ');
                                    return (
                                        <button
                                            key={day.date}
                                            type="button"
                                            className={`relative h-[34px] rounded-lg border border-solid text-[13px] transition-colors ${day.pickable ? 'cursor-pointer' : 'cursor-not-allowed'}`}
                                            style={cellStyle(day, selected)}
                                            disabled={!day.pickable}
                                            title={label}
                                            aria-label={label}
                                            aria-pressed={selected}
                                            onClick={() => {
                                                setPicked(day.date);
                                                setError(null);
                                            }}
                                        >
                                            {Number(day.date.slice(8))}
                                            {day.worked && day.dayKind && (
                                                <i
                                                    className="absolute bottom-[3px] left-1/2 -ml-[3px] h-1.5 w-1.5 rounded-full"
                                                    style={{ background: token.colorSuccess }}
                                                    aria-hidden
                                                />
                                            )}
                                        </button>
                                    );
                                })}
                            </div>
                        )}
                        <Flex wrap gap={12} className="mt-2 text-[11px]">
                            <Flex align="center" gap={6}>
                                <i
                                    className="inline-block h-3 w-3 rounded-[3px]"
                                    style={{
                                        background: token.colorWarningBg,
                                        boxShadow: `inset 0 0 0 1px ${token.colorWarningBorder}`,
                                    }}
                                />
                                Public holiday
                            </Flex>
                            <Flex align="center" gap={6}>
                                <i
                                    className="inline-block h-3 w-3 rounded-[3px]"
                                    style={{
                                        background: token.colorFillSecondary,
                                        boxShadow: `inset 0 0 0 1px ${token.colorBorder}`,
                                    }}
                                />
                                Weekly off
                            </Flex>
                            <Flex align="center" gap={6}>
                                <i
                                    className="inline-block h-1.5 w-1.5 rounded-full"
                                    style={{ background: token.colorSuccess }}
                                />
                                You worked
                            </Flex>
                            <Flex align="center" gap={6}>
                                <i
                                    className="inline-block h-3 w-3 rounded-[3px]"
                                    style={{
                                        boxShadow: `inset 0 0 0 1px ${token.colorBorderSecondary}`,
                                    }}
                                />
                                Not available
                            </Flex>
                        </Flex>
                        <Text type="secondary" className="mt-1 block text-xs">
                            Only weekly offs and public holidays can be picked. Extra hours on a
                            working day are overtime.
                        </Text>
                    </div>
                </Flex>

                {check && check.claimable && (
                    <div
                        className="rounded-lg px-3 py-2 text-sm"
                        style={{ background: token.colorSuccessBg }}
                    >
                        <b className="font-medium">{daysText(check.days)} of comp off</b>
                        <Text type="secondary">
                            {' · '}
                            {dayjs(check.date).format('dddd')}, {hoursText(check.hours)} worked of
                            your {hoursText(check.shiftHours)} shift
                            {expiryDays
                                ? ` · use by ${dayjs(check.date).add(expiryDays, 'day').format('D MMM YYYY')}`
                                : ''}
                        </Text>
                    </div>
                )}
                {check && !check.claimable && check.reason && (
                    <Alert type="warning" showIcon message={check.reason} />
                )}

                <Flex vertical gap={4}>
                    <Text className="text-sm">
                        What did you work on? <span className="text-brandPrimary">*</span>
                    </Text>
                    <Input.TextArea
                        rows={3}
                        maxLength={300}
                        value={reason}
                        placeholder="A short note for your approver"
                        onChange={event => setReason(event.target.value)}
                    />
                </Flex>
                {error && (
                    <Text type="danger" className="text-sm">
                        {error}
                    </Text>
                )}
            </Flex>
        </Modal>
    );
};

export default CompOffRequestModal;
