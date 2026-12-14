import { useEffect, useState } from 'react';

import { ConfigProvider, Flex, InputNumber, Select, Skeleton, Switch, Typography } from 'antd';
import type { TableProps } from 'antd';

import GenericTable from '@components/atomic/GenericTable';

import {
    approverFromValue,
    approverValue,
    copiesSummary,
    copyOptions,
    endorserOptions,
    lastSavedText,
    levelOptions,
    unavailableIn,
} from './approvalsText';
import { Approver, Endorser, LeaveApprovals } from '../../../api/leaveApprovals';
import { useLeaveApprovals } from '../../../hooks/leaveSettings/useLeaveApprovals';
import { LEAVE_SETTINGS_THEME } from '../leaveSettingsTheme';
import { InfoTip } from '../leaveTypes/LeaveTypeFields';
import { SettingsFooter, SettingsPanel } from '../SettingsPanel';

const UNAVAILABLE = 'This person is no longer available. Pick someone else.';

// Payroll settings › Leave Policies › Approvals: who approves leave. Saved now; the approval
// engine applies it (Level 1 → extra approval → Level 2, each step only after the one before).
const LeaveApprovalsTab = () => {
    const { data, loading, saving, save } = useLeaveApprovals();
    const [values, setValues] = useState<LeaveApprovals | null>(null);

    // Start from the saved settings (and again after each save / reload).
    useEffect(() => {
        if (data) setValues(data.approvals);
    }, [data]);

    if (!data || !values || (loading && !values))
        return <Skeleton active paragraph={{ rows: 10 }} className="pt-4" />;

    const { people, formerPeople } = data;
    const saved = data.approvals;
    const dirty = JSON.stringify(values) !== JSON.stringify(saved);

    const set = <K extends keyof LeaveApprovals>(key: K, value: LeaveApprovals[K]) =>
        setValues(prev => (prev ? { ...prev, [key]: value } : prev));

    const level1Value = approverValue(values.level1);
    const level2Value = approverValue(values.level2);
    const endorserValue = approverValue(values.endorsement.endorser);

    const columns: TableProps<{ key: string; label: string }>['columns'] = [
        { title: 'Request', key: 'request', dataIndex: 'label' },
        {
            title: 'Level 1',
            key: 'level1',
            width: 260,
            render: () => (
                <Flex vertical gap={4}>
                    <Select
                        className="w-full min-w-[200px]"
                        popupMatchSelectWidth={false}
                        showSearch
                        optionFilterProp="label"
                        aria-label="Level 1"
                        value={level1Value}
                        status={unavailableIn(level1Value, formerPeople) ? 'error' : undefined}
                        onChange={(value: string) =>
                            set('level1', approverFromValue<Approver>(value))
                        }
                        options={levelOptions(people, formerPeople, values.level1.employee, false)}
                    />
                    {unavailableIn(level1Value, formerPeople) && (
                        <Typography.Text type="danger" className="text-xs">
                            {UNAVAILABLE}
                        </Typography.Text>
                    )}
                </Flex>
            ),
        },
        {
            title: 'Level 2',
            key: 'level2',
            width: 260,
            render: () => (
                <Flex vertical gap={4}>
                    <Select
                        className="w-full min-w-[200px]"
                        popupMatchSelectWidth={false}
                        showSearch
                        optionFilterProp="label"
                        aria-label="Level 2"
                        value={level2Value}
                        status={unavailableIn(level2Value, formerPeople) ? 'error' : undefined}
                        onChange={(value: string) =>
                            set('level2', approverFromValue<Approver>(value))
                        }
                        options={levelOptions(people, formerPeople, values.level2.employee, true)}
                    />
                    {unavailableIn(level2Value, formerPeople) && (
                        <Typography.Text type="danger" className="text-xs">
                            {UNAVAILABLE}
                        </Typography.Text>
                    )}
                </Flex>
            ),
        },
    ];

    return (
        <ConfigProvider theme={LEAVE_SETTINGS_THEME}>
            <Flex vertical gap={16}>
                <Flex vertical gap={2}>
                    <Flex align="center" gap={6}>
                        <Typography.Text className="text-sm font-semibold text-textHeadings">
                            Leave approvals
                        </Typography.Text>
                        <InfoTip
                            label="About leave approvals"
                            title="Who approves leave. Leave cancellations and comp off requests use the same approvers."
                        />
                    </Flex>
                    <Typography.Text type="secondary" className="text-xs">
                        {lastSavedText(data.savedAt)}
                    </Typography.Text>
                </Flex>

                <SettingsPanel
                    title="Approvals"
                    tip="Pick who approves at each level: the employee's reporting manager, Admin / HR (approved in Payroll), or a specific person. Usually the reporting manager approves first, then it comes to Payroll for the final approval. Each level sees a request only after the level before has approved it. Anyone without a reporting manager skips the manager step. A change applies to new requests; anything already waiting stays where it is."
                >
                    <GenericTable
                        rowKey="key"
                        size="small"
                        columns={columns}
                        dataSource={[{ key: 'leave', label: 'Leave' }]}
                        pagination={false}
                        scroll={{ x: 600 }}
                    />
                </SettingsPanel>

                <SettingsPanel
                    title="Extra approval for longer leave"
                    tip="Longer leave gets an extra approval after Level 1 and before Level 2 (leave and leave changes). It reaches the endorser only after Level 1 approves, and Level 2 only after the endorser approves. Skipped when the endorser is the Level 1 approver or the employee."
                >
                    <Flex vertical gap={12}>
                        <Flex align="center" gap={8}>
                            <Switch
                                checked={values.endorsement.on}
                                aria-label="Extra approval for longer leave"
                                onChange={on => set('endorsement', { ...values.endorsement, on })}
                            />
                            <Typography.Text className="text-sm">
                                {values.endorsement.on ? 'On' : 'Off'}
                            </Typography.Text>
                        </Flex>
                        {values.endorsement.on && (
                            <Flex vertical gap={10}>
                                <Flex align="center" gap={8} wrap="wrap">
                                    <Typography.Text className="text-sm">
                                        When a request is longer than
                                    </Typography.Text>
                                    <InputNumber
                                        min={1}
                                        max={365}
                                        className="w-20"
                                        aria-label="Longer than (days)"
                                        value={values.endorsement.overDays}
                                        onChange={days =>
                                            set('endorsement', {
                                                ...values.endorsement,
                                                overDays: Math.round(days ?? 1),
                                            })
                                        }
                                    />
                                    <Typography.Text className="text-sm">days</Typography.Text>
                                </Flex>
                                <Flex align="center" gap={8} wrap="wrap">
                                    <Flex align="center" gap={6}>
                                        <Typography.Text className="text-sm">
                                            Endorsed by
                                        </Typography.Text>
                                        <InfoTip
                                            label="About the endorser"
                                            title="Skip level manager = the employee's reporting manager's own reporting manager. Example: Ravi reports to Ram and Ram reports to Shyam, so Ravi's longer leave goes Ram → Shyam → Level 2. Skipped if there's no such person."
                                        />
                                    </Flex>
                                    <Select
                                        className="min-w-[260px]"
                                        popupMatchSelectWidth={false}
                                        showSearch
                                        optionFilterProp="label"
                                        aria-label="Endorsed by"
                                        value={endorserValue}
                                        status={
                                            unavailableIn(endorserValue, formerPeople)
                                                ? 'error'
                                                : undefined
                                        }
                                        onChange={(value: string) =>
                                            set('endorsement', {
                                                ...values.endorsement,
                                                endorser: approverFromValue<Endorser>(value),
                                            })
                                        }
                                        options={endorserOptions(
                                            people,
                                            formerPeople,
                                            values.endorsement.endorser.employee
                                        )}
                                    />
                                </Flex>
                                {unavailableIn(endorserValue, formerPeople) && (
                                    <Typography.Text type="danger" className="text-xs">
                                        {UNAVAILABLE}
                                    </Typography.Text>
                                )}
                            </Flex>
                        )}
                    </Flex>
                </SettingsPanel>

                <SettingsPanel
                    title="Also email these people"
                    tip="Besides the approver at each step, up to 4 people get a copy of every leave email: when someone applies, at every step, and the final approval or rejection, with who has approved and who it's pending with. Each gets their own email, so no one sees the other recipients. They get the email only; they don't approve anything."
                >
                    <Flex vertical gap={12}>
                        <Flex align="center" gap={8}>
                            <Switch
                                checked={values.emailCopies.on}
                                aria-label="Also email these people"
                                onChange={on => set('emailCopies', { ...values.emailCopies, on })}
                            />
                            <Typography.Text className="text-sm">
                                {values.emailCopies.on ? 'On' : 'Off'}
                            </Typography.Text>
                        </Flex>
                        {values.emailCopies.on && (
                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
                                {[0, 1, 2, 3].map(slot => {
                                    const picked = values.emailCopies.people[slot];
                                    return (
                                        <Flex key={slot} vertical gap={4}>
                                            <Typography.Text className="text-[13px] font-medium">{`Person ${slot + 1}`}</Typography.Text>
                                            <Select
                                                className="w-full"
                                                popupMatchSelectWidth={false}
                                                showSearch
                                                optionFilterProp="label"
                                                aria-label={`Email copy, person ${slot + 1}`}
                                                value={picked ?? ''}
                                                status={
                                                    unavailableIn(picked, formerPeople)
                                                        ? 'error'
                                                        : undefined
                                                }
                                                onChange={(value: string) =>
                                                    set('emailCopies', {
                                                        ...values.emailCopies,
                                                        people: values.emailCopies.people.map(
                                                            (id, i) =>
                                                                i === slot ? value || null : id
                                                        ),
                                                    })
                                                }
                                                options={copyOptions(
                                                    people,
                                                    formerPeople,
                                                    values.emailCopies.people,
                                                    slot
                                                )}
                                            />
                                            {unavailableIn(picked, formerPeople) && (
                                                <Typography.Text type="danger" className="text-xs">
                                                    {UNAVAILABLE}
                                                </Typography.Text>
                                            )}
                                        </Flex>
                                    );
                                })}
                            </div>
                        )}
                        <Typography.Text type="secondary" className="text-xs">
                            {copiesSummary(
                                values.emailCopies.on,
                                values.emailCopies.people,
                                people
                            )}
                        </Typography.Text>
                    </Flex>
                </SettingsPanel>

                <SettingsFooter
                    dirty={dirty}
                    saving={saving}
                    onDiscard={() => setValues(saved)}
                    onSave={() => save(values)}
                />
            </Flex>
        </ConfigProvider>
    );
};

export default LeaveApprovalsTab;
