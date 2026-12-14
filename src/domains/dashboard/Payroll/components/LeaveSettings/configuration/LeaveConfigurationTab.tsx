import { ReactNode, useEffect, useState } from 'react';

import {
    Checkbox,
    ConfigProvider,
    Flex,
    InputNumber,
    Radio,
    Select,
    Skeleton,
    Switch,
    TimePicker,
    Typography,
} from 'antd';
import dayjs from 'dayjs';

import ConfirmationModal from '@components/molecular/modals/ConfirmationModal';

import {
    CREDIT_DATE_OPTIONS,
    creditCards,
    CycleGroup,
    cycleNote,
    cycleSettingsChanged,
    DAYS_IN_MONTH,
    LOP_OPTIONS,
    MONTHS,
    nextLeaveYearText,
    rollForwardText,
    ROUNDING_OPTIONS,
    sandwichExample,
} from './configText';
import { LeaveConfig } from '../../../api/leaveConfig';
import { useLeaveConfig } from '../../../hooks/leaveSettings/useLeaveConfig';
import { LEAVE_SETTINGS_THEME } from '../leaveSettingsTheme';
import { InfoTip } from '../leaveTypes/LeaveTypeFields';
import { SettingsFooter, SettingsPanel } from '../SettingsPanel';

const Label = ({ children, tip }: { children: ReactNode; tip?: ReactNode }) => (
    <Flex align="center" gap={6}>
        <Typography.Text className="text-sm">{children}</Typography.Text>
        {tip && <InfoTip title={tip} label="More about this" />}
    </Flex>
);

// Payroll settings › Leave Policies › Configuration: rules that apply to every leave type.
// Leave year, credit date and rounding changes take effect from the next leave year; the rest
// apply straight away (to new requests).
const LeaveConfigurationTab = () => {
    const { data, loading, saving, save } = useLeaveConfig();
    const [values, setValues] = useState<LeaveConfig | null>(null);
    const [confirmCycle, setConfirmCycle] = useState(false);

    // Start from the saved rules (and again after each save / reload).
    useEffect(() => {
        if (data) setValues(data.config);
    }, [data]);

    if (!values || (loading && !data))
        return <Skeleton active paragraph={{ rows: 12 }} className="pt-4" />;

    const saved = data?.config;
    const dirty = !!saved && JSON.stringify(values) !== JSON.stringify(saved);
    const cycleChanged = !!saved && cycleSettingsChanged(values, saved);
    // "Takes effect from 1 Jan 2028. Until then: …" under a panel whose change starts later.
    const note = (group: CycleGroup) => {
        const text = data ? cycleNote(group, values, data) : null;
        return text ? (
            <Typography.Text type="warning" className="mt-2 block text-xs">
                {text}
            </Typography.Text>
        ) : null;
    };

    const set = <K extends keyof LeaveConfig>(key: K, value: LeaveConfig[K]) =>
        setValues(prev => (prev ? { ...prev, [key]: value } : prev));
    const setSandwich = (patch: Partial<LeaveConfig['sandwich']>) =>
        set('sandwich', { ...values.sandwich, ...patch });

    const cards = creditCards(values);
    const example = sandwichExample(values);
    const rollForward = rollForwardText(data?.nextRollForward ?? null);
    const maxStartDay = DAYS_IN_MONTH[values.leaveYear.startMonth - 1];

    const doSave = async () => {
        await save(values);
        setConfirmCycle(false);
    };

    return (
        <ConfigProvider theme={LEAVE_SETTINGS_THEME}>
            <Flex vertical gap={16}>
                <Flex align="center" gap={6}>
                    <Typography.Text className="text-sm font-semibold text-textHeadings">
                        These rules apply to every leave type
                    </Typography.Text>
                    <InfoTip
                        label="About this page"
                        title="Rules for one leave type (credits, probation, year end, half days, documents) are set on that type in Leave types."
                    />
                </Flex>

                <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
                    <SettingsPanel
                        title="Credit date"
                        tip="When monthly and daily credits land. Types credited all at once aren't affected. Joiners follow the same schedule from their joining date."
                    >
                        <Flex vertical gap={12}>
                            <Radio.Group
                                optionType="button"
                                value={values.creditDate}
                                onChange={event => set('creditDate', event.target.value)}
                                options={CREDIT_DATE_OPTIONS}
                            />
                            {values.creditDate === 'CUSTOM' && (
                                <Flex align="center" gap={16} wrap="wrap">
                                    <Flex align="center" gap={8}>
                                        <Label tip="The day of the month monthly credits land (1–28, so every month has it).">
                                            Day
                                        </Label>
                                        <InputNumber
                                            min={1}
                                            max={28}
                                            className="w-20"
                                            aria-label="Credit day"
                                            value={values.creditDay}
                                            onChange={day => set('creditDay', Math.round(day ?? 1))}
                                        />
                                    </Flex>
                                    <Flex align="center" gap={8}>
                                        <Label tip="Daily credits count each day from this time.">
                                            Time
                                        </Label>
                                        <TimePicker
                                            format="h:mm A"
                                            use12Hours
                                            minuteStep={15}
                                            allowClear={false}
                                            needConfirm={false}
                                            aria-label="Credit time"
                                            value={dayjs(`2000-01-01T${values.creditTime}`)}
                                            onChange={time =>
                                                time && set('creditTime', time.format('HH:mm'))
                                            }
                                        />
                                    </Flex>
                                </Flex>
                            )}
                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                <div className="rounded-lg border border-solid border-brandBorder px-3 py-2">
                                    <Typography.Text className="block text-[13px] font-medium">
                                        Monthly credits
                                    </Typography.Text>
                                    <Typography.Text type="secondary" className="text-sm">
                                        {cards.monthly}
                                    </Typography.Text>
                                </div>
                                <div className="rounded-lg border border-solid border-brandBorder px-3 py-2">
                                    <Typography.Text className="block text-[13px] font-medium">
                                        Daily credits
                                    </Typography.Text>
                                    <Typography.Text type="secondary" className="text-sm">
                                        {cards.daily}
                                    </Typography.Text>
                                </div>
                            </div>
                        </Flex>
                        {note('creditDate')}
                    </SettingsPanel>

                    <SettingsPanel
                        title="Rounding"
                        tip="Applied to credited-so-far and the year's total. Example: 14 days a year is 1.167 a month; with “Nearest half day” the balance reads 1, 2.5, 3.5 …"
                    >
                        <Radio.Group
                            optionType="button"
                            value={values.rounding}
                            onChange={event => set('rounding', event.target.value)}
                            options={ROUNDING_OPTIONS}
                        />
                        {note('rounding')}
                    </SettingsPanel>

                    <SettingsPanel
                        title="Leave year"
                        tip={`When balances reset. Balances roll forward automatically on the last working day of each leave cycle${
                            rollForward && values.leaveYear.basis === 'COMPANY'
                                ? ` (next: ${rollForward})`
                                : ''
                        }: unused days follow each type's end-of-cycle rule. Nothing to run by hand.`}
                    >
                        <Flex vertical gap={12}>
                            <Radio.Group
                                value={values.leaveYear.basis}
                                onChange={event =>
                                    set('leaveYear', {
                                        ...values.leaveYear,
                                        basis: event.target.value,
                                    })
                                }
                            >
                                <Flex vertical gap={8}>
                                    <Radio value="COMPANY">Company leave cycle</Radio>
                                    <Radio value="JOINING">Each employee&apos;s joining date</Radio>
                                </Flex>
                            </Radio.Group>
                            {values.leaveYear.basis === 'COMPANY' && (
                                <Flex align="center" gap={8} wrap="wrap">
                                    <Label tip="Everyone's leave resets on this day; the cycle ends the day before.">
                                        Starts on
                                    </Label>
                                    <InputNumber
                                        min={1}
                                        max={maxStartDay}
                                        className="w-20"
                                        aria-label="Start day"
                                        value={values.leaveYear.startDay}
                                        onChange={day =>
                                            set('leaveYear', {
                                                ...values.leaveYear,
                                                startDay: Math.round(day ?? 1),
                                            })
                                        }
                                    />
                                    <Select
                                        className="w-40"
                                        aria-label="Start month"
                                        value={values.leaveYear.startMonth}
                                        onChange={(month: number) =>
                                            set('leaveYear', {
                                                ...values.leaveYear,
                                                startMonth: month,
                                                // Keep the day valid for the new month (no 30 February).
                                                startDay: Math.min(
                                                    values.leaveYear.startDay,
                                                    DAYS_IN_MONTH[month - 1]
                                                ),
                                            })
                                        }
                                        options={MONTHS.map((label, index) => ({
                                            value: index + 1,
                                            label,
                                        }))}
                                    />
                                </Flex>
                            )}
                        </Flex>
                        {note('leaveYear')}
                    </SettingsPanel>

                    <SettingsPanel
                        title="Loss of pay (unpaid leave)"
                        tip="When employees can request loss of pay (ESS › Leave › Request LOP). “Used up” means every yearly balance and comp off is at 0; per-event leave doesn't count. Loss of pay has no limit and follows the leave approvers."
                    >
                        <Radio.Group
                            value={values.lopRule}
                            onChange={event => set('lopRule', event.target.value)}
                        >
                            <Flex vertical gap={8}>
                                {LOP_OPTIONS.map(option => (
                                    <Radio key={option.value} value={option.value}>
                                        {option.label}
                                    </Radio>
                                ))}
                            </Flex>
                        </Radio.Group>
                    </SettingsPanel>

                    <SettingsPanel
                        title="Negative balance"
                        tip="If allowed, employees (and HR adding leave) can take more leave than they have. The balance goes below zero and is recovered from the next credits; anything still negative when someone leaves is recovered in the full & final settlement. Applies to yearly balance types, not per-event leave or comp off."
                    >
                        <Flex vertical gap={10}>
                            <Flex align="center" gap={8}>
                                <Switch
                                    checked={values.negativeBalance.on}
                                    aria-label="Negative balance"
                                    onChange={on =>
                                        set('negativeBalance', { ...values.negativeBalance, on })
                                    }
                                />
                                <Typography.Text className="text-sm">
                                    {values.negativeBalance.on ? 'On' : 'Off'}
                                </Typography.Text>
                            </Flex>
                            {values.negativeBalance.on ? (
                                <Flex align="center" gap={8} wrap="wrap">
                                    <Typography.Text className="text-sm">Up to</Typography.Text>
                                    <InputNumber
                                        min={0}
                                        max={365}
                                        step={0.5}
                                        placeholder="No limit"
                                        className="w-24"
                                        aria-label="Days below zero"
                                        value={values.negativeBalance.maxDays}
                                        onChange={maxDays =>
                                            set('negativeBalance', {
                                                ...values.negativeBalance,
                                                maxDays:
                                                    maxDays === null
                                                        ? null
                                                        : Math.round(Number(maxDays) * 2) / 2,
                                            })
                                        }
                                    />
                                    <Label tip="Leave it empty for no limit.">
                                        days below zero per leave type
                                    </Label>
                                </Flex>
                            ) : (
                                <Typography.Text type="secondary" className="text-sm">
                                    Employees can&apos;t take more than their available balance.
                                </Typography.Text>
                            )}
                        </Flex>
                    </SettingsPanel>

                    <SettingsPanel
                        title="Sandwich rule"
                        tip="Whether days off between two leave days in the same request count as leave. Only days off between the first and the last working day count; half-day requests aren't affected. Applies to new requests."
                    >
                        <Flex vertical gap={12}>
                            <Flex align="center" gap={8}>
                                <Switch
                                    checked={values.sandwich.on}
                                    aria-label="Sandwich rule"
                                    onChange={on => setSandwich({ on })}
                                />
                                <Typography.Text className="text-sm">
                                    {values.sandwich.on ? 'On' : 'Off'}
                                </Typography.Text>
                            </Flex>
                            {values.sandwich.on && (
                                <>
                                    <Flex vertical gap={6}>
                                        <Label tip="Only for longer leave: when a request covers more than this many days in total, from the first to the last day.">
                                            When it applies
                                        </Label>
                                        <Radio.Group
                                            value={values.sandwich.when}
                                            onChange={event =>
                                                setSandwich({ when: event.target.value })
                                            }
                                        >
                                            <Flex vertical gap={8}>
                                                <Radio value="ALWAYS">Always</Radio>
                                                <Radio value="LONGER">
                                                    <Flex align="center" gap={8} wrap="wrap">
                                                        <span>
                                                            Only for longer leave: more than
                                                        </span>
                                                        <InputNumber
                                                            min={1}
                                                            max={60}
                                                            className="w-20"
                                                            aria-label="More than N days"
                                                            disabled={
                                                                values.sandwich.when !== 'LONGER'
                                                            }
                                                            value={values.sandwich.overDays}
                                                            onChange={days =>
                                                                setSandwich({
                                                                    overDays: Math.round(days ?? 1),
                                                                })
                                                            }
                                                        />
                                                        <span>days</span>
                                                    </Flex>
                                                </Radio>
                                            </Flex>
                                        </Radio.Group>
                                    </Flex>
                                    <Flex vertical gap={6}>
                                        <Label>What counts as leave</Label>
                                        <Flex gap={16} wrap="wrap">
                                            <Checkbox
                                                checked={values.sandwich.weeklyOffs}
                                                onChange={event =>
                                                    setSandwich({
                                                        weeklyOffs: event.target.checked,
                                                    })
                                                }
                                            >
                                                Weekly offs
                                            </Checkbox>
                                            <Checkbox
                                                checked={values.sandwich.holidays}
                                                onChange={event =>
                                                    setSandwich({ holidays: event.target.checked })
                                                }
                                            >
                                                Public holidays
                                            </Checkbox>
                                        </Flex>
                                    </Flex>
                                    <Flex align="center" gap={6}>
                                        <Typography.Text className="text-sm">
                                            {`Example: 1st–9th counts ${example.with} days (${example.without} without the rule)`}
                                        </Typography.Text>
                                        <InfoTip
                                            label="Sandwich rule example"
                                            title="Leave from the 1st to the 9th, where the 6th and 7th are weekly offs and the 4th is a public holiday."
                                        />
                                    </Flex>
                                </>
                            )}
                        </Flex>
                    </SettingsPanel>

                    <SettingsPanel
                        title="Comp off"
                        tip="Employees who work on a weekly off or public holiday can claim a day off for it. Half a shift or more earns half a day, a full shift a full day. Requests follow the leave approvers. A day can be claimed as overtime or comp off, not both."
                    >
                        <Flex vertical gap={10}>
                            <Flex align="center" gap={8}>
                                <Switch
                                    checked={values.compOff.on}
                                    aria-label="Comp off"
                                    onChange={on => set('compOff', { ...values.compOff, on })}
                                />
                                <Typography.Text className="text-sm">
                                    {values.compOff.on ? 'On' : 'Off'}
                                </Typography.Text>
                            </Flex>
                            {values.compOff.on && (
                                <Flex align="center" gap={8} wrap="wrap">
                                    <Label tip="0 = never expires.">Expires after</Label>
                                    <InputNumber
                                        min={0}
                                        max={365}
                                        className="w-24"
                                        aria-label="Comp off expires after"
                                        value={values.compOff.expiryDays}
                                        onChange={days =>
                                            set('compOff', {
                                                ...values.compOff,
                                                expiryDays: Math.round(days ?? 0),
                                            })
                                        }
                                    />
                                    <Typography.Text className="text-sm">days</Typography.Text>
                                </Flex>
                            )}
                        </Flex>
                    </SettingsPanel>
                </div>

                <SettingsFooter
                    dirty={dirty}
                    saving={saving && !confirmCycle}
                    onDiscard={() => saved && setValues(saved)}
                    onSave={() => (cycleChanged ? setConfirmCycle(true) : doSave())}
                />
            </Flex>

            <ConfirmationModal
                isOpen={confirmCycle}
                handleCancel={() => setConfirmCycle(false)}
                title="Save these settings?"
                description={`Leave year, credit date and rounding changes take effect ${data ? nextLeaveYearText(data) : 'from the next leave year'}, so the current leave year finishes as it is and leave already credited doesn't change. Any other changes apply now, to new requests.`}
                handleSubmit={doSave}
                isLoading={saving}
                okText="Save"
            />
        </ConfigProvider>
    );
};

export default LeaveConfigurationTab;
