import { useEffect, useMemo, useState } from 'react';

import { ArrowDownOutlined, ArrowUpOutlined, CloseOutlined } from '@ant-design/icons';
import { Button, Card, Divider, Flex, Radio, Select, Switch, Typography } from 'antd';

import ConfirmationModal from '@components/molecular/modals/ConfirmationModal';
import { useAppDispatch, useAppSelector } from '@src/hooks/store';
import { showToast } from '@src/slices/apiSlice';

import {
    AbsenceRuleMode,
    getAbsenceRule,
    LadderLeaveType,
    updateAbsenceRule,
} from '../../api/essSettings';

type Props = {
    /** Saved grace period; the late-day switch only works while it is above 0. */
    gracePeriodMinutes: number;
};

type RuleState = {
    mode: AbsenceRuleMode;
    leaveLadder: string[];
    lateCountsHalfDay: boolean;
};

const MODE_OPTIONS: { value: AbsenceRuleMode; label: string; description: string }[] = [
    {
        value: 'LEAVE_THEN_LOP',
        label: 'Deduct from leave balance, then Loss of Pay',
        description:
            'The day comes off the leave types below, in order. Once they are used up, it is Loss of Pay.',
    },
    {
        value: 'LOP_ONLY',
        label: 'Loss of Pay straight away',
        description: 'No leave is touched; every absent day is unpaid.',
    },
];

const sameRule = (a: RuleState, b: RuleState) =>
    a.mode === b.mode &&
    a.lateCountsHalfDay === b.lateCountsHalfDay &&
    a.leaveLadder.join() === b.leaveLadder.join();

const AbsenceRuleCard = ({ gracePeriodMinutes }: Props) => {
    const dispatch = useAppDispatch();
    const { id, role } = useAppSelector(state => state.reducer.auth);

    const [leaveTypes, setLeaveTypes] = useState<LadderLeaveType[]>([]);
    const [saved, setSaved] = useState<RuleState | null>(null);
    const [isConfigured, setIsConfigured] = useState(false);
    const [rule, setRule] = useState<RuleState>({
        mode: 'LEAVE_THEN_LOP',
        leaveLadder: [],
        lateCountsHalfDay: false,
    });
    const [confirmOpen, setConfirmOpen] = useState(false);
    const [saving, setSaving] = useState(false);

    const graceOn = gracePeriodMinutes > 0;

    useEffect(() => {
        (async () => {
            const res = await getAbsenceRule({ userId: id, userType: role });
            if (!res) return;
            const known = new Set(res.leaveTypes.map(t => t.id));
            const loaded: RuleState = {
                mode: res.absenceRule.mode,
                // A policy deleted since the rule was saved simply drops off the list.
                leaveLadder: res.absenceRule.leaveLadder.filter(ladderId => known.has(ladderId)),
                lateCountsHalfDay: res.absenceRule.lateCountsHalfDay,
            };
            setLeaveTypes(res.leaveTypes);
            setIsConfigured(res.absenceRule.isConfigured);
            setSaved(loaded);
            setRule(loaded);
        })();
    }, [id, role]);

    const leaveTypeById = useMemo(() => new Map(leaveTypes.map(t => [t.id, t])), [leaveTypes]);
    const addOptions = leaveTypes
        .filter(t => !rule.leaveLadder.includes(t.id))
        .map(t => ({ value: t.id, label: t.leaveType }));

    // The switch can't stay on once the grace period is turned off.
    const effectiveRule: RuleState = {
        ...rule,
        lateCountsHalfDay: graceOn && rule.lateCountsHalfDay,
    };
    const isDirty = !saved || !isConfigured || !sameRule(effectiveRule, saved);
    const ladderMissing = rule.mode === 'LEAVE_THEN_LOP' && rule.leaveLadder.length === 0;

    const move = (index: number, offset: number) => {
        setRule(prev => {
            const next = [...prev.leaveLadder];
            [next[index], next[index + offset]] = [next[index + offset], next[index]];
            return { ...prev, leaveLadder: next };
        });
    };

    const remove = (ladderId: string) =>
        setRule(prev => ({ ...prev, leaveLadder: prev.leaveLadder.filter(l => l !== ladderId) }));

    const add = (ladderId: string) =>
        setRule(prev => ({ ...prev, leaveLadder: [...prev.leaveLadder, ladderId] }));

    const handleSave = async () => {
        setSaving(true);
        const res = await updateAbsenceRule({ userId: id, userType: role, ...effectiveRule });
        setSaving(false);
        setConfirmOpen(false);
        if (res.ok) {
            setSaved(effectiveRule);
            setRule(effectiveRule);
            setIsConfigured(true);
            dispatch(
                showToast({ variant: 'success', description: 'Absent and late day rule saved' })
            );
        } else {
            dispatch(showToast({ variant: 'error', description: res.message }));
        }
    };

    return (
        <Card>
            <Flex vertical gap={4}>
                <Typography.Text className="text-base font-medium">
                    Absent and late days
                </Typography.Text>
                <Typography.Text type="secondary" className="text-xs">
                    An absent day is a working day with no check-in, no uploaded attendance and no
                    approved leave. Choose what it costs.
                </Typography.Text>
            </Flex>

            <Divider className="my-3" />

            <Flex vertical gap={12}>
                <Typography.Text className="text-sm font-medium">Absent day</Typography.Text>
                <Radio.Group
                    value={rule.mode}
                    onChange={e => setRule(prev => ({ ...prev, mode: e.target.value }))}
                >
                    <Flex vertical gap={12}>
                        {MODE_OPTIONS.map(option => (
                            <Radio key={option.value} value={option.value}>
                                <Flex vertical gap={2}>
                                    <Typography.Text className="text-sm">
                                        {option.label}
                                    </Typography.Text>
                                    <Typography.Text type="secondary" className="text-xs">
                                        {option.description}
                                    </Typography.Text>
                                </Flex>
                            </Radio>
                        ))}
                    </Flex>
                </Radio.Group>
            </Flex>

            {rule.mode === 'LEAVE_THEN_LOP' && (
                <>
                    <Divider className="my-3" />
                    <Flex vertical gap={8} style={{ maxWidth: 400 }}>
                        <Typography.Text className="text-sm font-medium">
                            Leave to deduct from, in order
                        </Typography.Text>
                        {rule.leaveLadder.map((ladderId, index) => {
                            const leaveType = leaveTypeById.get(ladderId);
                            return (
                                <Flex
                                    key={ladderId}
                                    align="center"
                                    gap={12}
                                    className="px-3 py-2 border border-borderGray rounded-lg"
                                >
                                    <Typography.Text type="secondary" className="text-xs">
                                        {index + 1}
                                    </Typography.Text>
                                    <Flex align="baseline" gap={8} className="flex-1 min-w-0">
                                        <Typography.Text className="text-sm" ellipsis>
                                            {leaveType?.leaveType}
                                        </Typography.Text>
                                        <Typography.Text
                                            type="secondary"
                                            className="text-xs whitespace-nowrap"
                                        >
                                            {leaveType?.maximumNumberOfLeaves ?? 0} days a year
                                        </Typography.Text>
                                    </Flex>
                                    <Button
                                        type="text"
                                        size="small"
                                        icon={<ArrowUpOutlined />}
                                        aria-label="Move up"
                                        disabled={index === 0}
                                        onClick={() => move(index, -1)}
                                    />
                                    <Button
                                        type="text"
                                        size="small"
                                        icon={<ArrowDownOutlined />}
                                        aria-label="Move down"
                                        disabled={index === rule.leaveLadder.length - 1}
                                        onClick={() => move(index, 1)}
                                    />
                                    <Button
                                        type="text"
                                        size="small"
                                        icon={<CloseOutlined />}
                                        aria-label="Remove"
                                        onClick={() => remove(ladderId)}
                                    />
                                </Flex>
                            );
                        })}
                        <Select
                            placeholder="Add a leave type"
                            value={null}
                            options={addOptions}
                            onChange={add}
                            disabled={addOptions.length === 0}
                            style={{ width: 240 }}
                        />
                        {ladderMissing && (
                            <Typography.Text type="danger" className="text-xs">
                                Add at least one leave type.
                            </Typography.Text>
                        )}
                        <Typography.Text type="secondary" className="text-xs">
                            When these are used up, the remaining days are Loss of Pay.
                        </Typography.Text>
                    </Flex>
                </>
            )}

            <Divider className="my-3" />

            <Flex justify="space-between" align="center" gap={16}>
                <Flex vertical gap={2}>
                    <Typography.Text className="text-sm font-medium">
                        Each late day deducts half a day
                    </Typography.Text>
                    <Typography.Text type="secondary" className="text-xs">
                        A late day is a first check-in after the grace period. The half day comes
                        off the same leave as an absent day.
                    </Typography.Text>
                    {!graceOn && (
                        <Typography.Text type="secondary" className="text-xs">
                            Turn on the Late Arrival Grace Period to use this.
                        </Typography.Text>
                    )}
                </Flex>
                <Switch
                    checked={effectiveRule.lateCountsHalfDay}
                    disabled={!graceOn}
                    onChange={checked => setRule(prev => ({ ...prev, lateCountsHalfDay: checked }))}
                />
            </Flex>

            <Flex justify="end" className="mt-4">
                <Button
                    type="primary"
                    danger
                    disabled={!saved || !isDirty || ladderMissing}
                    onClick={() => setConfirmOpen(true)}
                >
                    Save
                </Button>
            </Flex>

            <ConfirmationModal
                isOpen={confirmOpen}
                title="Apply this rule to every employee?"
                description="It applies from the next unpaid payroll month. Months already paid never change."
                isLoading={saving}
                handleSubmit={handleSave}
                handleCancel={() => setConfirmOpen(false)}
            />
        </Card>
    );
};

export default AbsenceRuleCard;
