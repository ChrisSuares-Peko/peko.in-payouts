import React, { useState } from 'react';

import { Button, DatePicker, Flex, Input, Modal, Radio, Typography } from 'antd';
import dayjs, { Dayjs } from 'dayjs';

import { useAppDispatch, useAppSelector } from '@src/hooks/store';
import { showToast } from '@src/slices/apiSlice';

import { durationText, leaveDatesText } from './leaveTableText';
import { ApprovedLeaveRow, hrCancelLeaveApi } from '../../api/leaveApis/hrApprovedLeave';

const { Text } = Typography;

// Payroll → Leave → Leaves › Cancel: HR cancels approved leave straight away — the whole leave
// or from a day on (past days allowed for HR) — with a reason the employee sees.

type Props = {
    row: ApprovedLeaveRow | null;
    onClose: () => void;
    onDone: () => void;
};

const HrCancelLeaveModal = ({ row, onClose, onDone }: Props) => {
    const dispatch = useAppDispatch();
    const { role, id } = useAppSelector(state => state.reducer.auth);
    const multiDay = !!row && row.start !== row.end;
    const [scope, setScope] = useState<'WHOLE' | 'FROM'>('WHOLE');
    const [from, setFrom] = useState<Dayjs | null>(() => {
        if (!row) return null;
        // Leave that has started: from today by default; otherwise its second day.
        const today = dayjs().format('YYYY-MM-DD');
        return dayjs(
            row.state === 'now' && today > row.start
                ? today
                : dayjs(row.start).add(1, 'day').format('YYYY-MM-DD')
        );
    });
    const [reason, setReason] = useState('');
    const [reasonError, setReasonError] = useState(false);
    const [busy, setBusy] = useState(false);

    if (!row) return null;
    const firstName = row.employee.name.split(' ')[0];

    const submit = async () => {
        if (!reason.trim()) {
            setReasonError(true);
            return;
        }
        setBusy(true);
        try {
            const message = await hrCancelLeaveApi({ userType: role, userId: id }, row.id, {
                reason: reason.trim(),
                cancelFrom: scope === 'FROM' && from ? from.format('YYYY-MM-DD') : null,
            });
            dispatch(showToast({ description: message, variant: 'success' }));
            onDone();
        } catch (error: any) {
            dispatch(
                showToast({
                    description:
                        error?.response?.data?.message || 'The leave couldn’t be cancelled.',
                    variant: 'error',
                })
            );
            if (error?.response?.status === 409) onDone();
        } finally {
            setBusy(false);
        }
    };

    return (
        <Modal
            open
            width={520}
            title={`Cancel ${firstName}’s leave?`}
            onCancel={onClose}
            destroyOnClose
            footer={[
                <Button key="keep" onClick={onClose}>
                    Keep leave
                </Button>,
                <Button key="cancel" type="primary" danger loading={busy} onClick={submit}>
                    Cancel leave
                </Button>,
            ]}
        >
            <Flex vertical gap={12}>
                <Text>
                    <span className="font-medium">{row.employee.name}</span>
                    {' · '}
                    {row.typeName} · {leaveDatesText(row.start, row.end)} · {durationText(row)}
                </Text>
                {multiDay && (
                    <Flex vertical gap={8}>
                        <Radio.Group
                            optionType="button"
                            value={scope}
                            onChange={event => setScope(event.target.value)}
                            options={[
                                { label: 'Whole leave', value: 'WHOLE' },
                                { label: 'From a date', value: 'FROM' },
                            ]}
                        />
                        {scope === 'FROM' && (
                            <DatePicker
                                value={from}
                                format="D MMM YYYY"
                                allowClear={false}
                                onChange={value => setFrom(value)}
                                disabledDate={day =>
                                    day.format('YYYY-MM-DD') < row.start ||
                                    day.format('YYYY-MM-DD') > row.end
                                }
                                aria-label="Cancel from"
                            />
                        )}
                    </Flex>
                )}
                <Input.TextArea
                    rows={3}
                    maxLength={500}
                    value={reason}
                    status={reasonError ? 'error' : undefined}
                    placeholder="Reason (required, the employee sees it)"
                    aria-label="Reason"
                    onChange={event => {
                        setReason(event.target.value);
                        if (event.target.value.trim()) setReasonError(false);
                    }}
                />
                {reasonError && (
                    <Text type="danger" className="text-sm">
                        Add a reason.
                    </Text>
                )}
                <Text type="secondary" className="text-xs">
                    It applies straight away: the days go back to {firstName}’s balance, attendance
                    and pay update, and {firstName} gets an email.
                </Text>
            </Flex>
        </Modal>
    );
};

export default HrCancelLeaveModal;
