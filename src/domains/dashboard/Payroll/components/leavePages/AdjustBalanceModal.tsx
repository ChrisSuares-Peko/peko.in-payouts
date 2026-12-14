import React, { useState } from 'react';

import { Button, Flex, Input, InputNumber, Modal, Radio, Select, Typography } from 'antd';

import { useAppDispatch, useAppSelector } from '@src/hooks/store';
import { showToast } from '@src/slices/apiSlice';

import { adjustLeaveBalanceApi } from '../../api/leaveApis/hrLeaveBalances';

const { Text } = Typography;

// Payroll → Leave → Balances › Adjust balance, as in the prototype: leave type (with what's
// available now), Add / Deduct days, days, reason (required; the employee sees it), and the
// "24 → 26 days available after this" line. The server refuses deducting past the company's
// negative-balance limit.

type Props = {
    employee: { id: string; name: string };
    types: { id: string; name: string; available: number }[];
    presetTypeId?: string | null;
    onClose: () => void;
    onSaved: () => void;
};

const fmt = (value: number) => String(Math.round(value * 100) / 100);

const AdjustBalanceModal = ({ employee, types, presetTypeId = null, onClose, onSaved }: Props) => {
    const dispatch = useAppDispatch();
    const { role, id } = useAppSelector(state => state.reducer.auth);
    const [typeId, setTypeId] = useState<string | null>(presetTypeId ?? types[0]?.id ?? null);
    const [direction, setDirection] = useState<'ADD' | 'DEDUCT'>('ADD');
    const [days, setDays] = useState<number | null>(null);
    const [reason, setReason] = useState('');
    const [error, setError] = useState<string | null>(null);
    const [saving, setSaving] = useState(false);

    const first = employee.name.split(' ')[0];
    const type = types.find(t => t.id === typeId) || null;
    const after = type && days ? type.available + (direction === 'ADD' ? days : -days) : null;

    const save = async () => {
        if (!type) return setError('Pick a leave type.');
        if (!days || days <= 0) return setError('Enter the number of days.');
        if (!reason.trim()) return setError('Add a short note.');
        setError(null);
        setSaving(true);
        try {
            const message = await adjustLeaveBalanceApi(
                { userType: role, userId: id },
                employee.id,
                {
                    typeId: type.id,
                    direction,
                    days,
                    reason: reason.trim(),
                }
            );
            dispatch(showToast({ description: message, variant: 'success' }));
            onSaved();
        } catch (err: any) {
            setError(err?.response?.data?.message || 'The balance couldn’t be adjusted.');
        } finally {
            setSaving(false);
        }
        return undefined;
    };

    return (
        <Modal
            open
            width={480}
            title={`Adjust ${first}’s balance`}
            onCancel={onClose}
            destroyOnClose
            footer={[
                <Button key="cancel" onClick={onClose}>
                    Cancel
                </Button>,
                <Button key="save" type="primary" loading={saving} onClick={save}>
                    Save adjustment
                </Button>,
            ]}
        >
            <Flex vertical gap={14}>
                <Flex vertical gap={6}>
                    <Text className="text-sm text-valueText">Leave type</Text>
                    <Select
                        value={typeId ?? undefined}
                        onChange={setTypeId}
                        options={types.map(t => ({
                            value: t.id,
                            label: `${t.name} · ${fmt(t.available)} available`,
                        }))}
                        aria-label="Leave type"
                    />
                </Flex>
                <Flex vertical gap={6}>
                    <Text className="text-sm text-valueText">Add or deduct</Text>
                    <Flex gap={12} align="center" wrap>
                        <Radio.Group
                            optionType="button"
                            value={direction}
                            onChange={event => setDirection(event.target.value)}
                            options={[
                                { label: 'Add days', value: 'ADD' },
                                { label: 'Deduct days', value: 'DEDUCT' },
                            ]}
                        />
                        <InputNumber
                            min={0.5}
                            max={365}
                            step={0.5}
                            value={days}
                            onChange={value => setDays(typeof value === 'number' ? value : null)}
                            placeholder="Days"
                            aria-label="Days"
                        />
                    </Flex>
                </Flex>
                <Flex vertical gap={6}>
                    <Text className="text-sm text-valueText">
                        Reason <span className="text-brandPrimary">*</span>
                    </Text>
                    <Input.TextArea
                        rows={3}
                        maxLength={300}
                        value={reason}
                        placeholder={`Shown in ${first}’s leave log`}
                        onChange={event => setReason(event.target.value)}
                    />
                </Flex>
                {type && after !== null && (
                    <Text type={after < 0 ? 'warning' : 'secondary'} className="text-sm">
                        {fmt(type.available)} → {fmt(after)} days available after this
                    </Text>
                )}
                {error && (
                    <Text type="danger" className="text-sm">
                        {error}
                    </Text>
                )}
            </Flex>
        </Modal>
    );
};

export default AdjustBalanceModal;
