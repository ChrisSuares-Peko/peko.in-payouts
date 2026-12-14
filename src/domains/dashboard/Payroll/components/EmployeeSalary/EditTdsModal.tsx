import React, { useEffect, useState } from 'react';

import { InfoCircleOutlined } from '@ant-design/icons';
import { DatePicker, Flex, Input, Modal, Radio, Tooltip, Typography } from 'antd';
import dayjs, { Dayjs } from 'dayjs';

import { formatNumberWithLocalStringWithoutDecimalPoint } from '@utils/priceFormat';

import { monthNames } from '../../utils/salaryTable/data';
import { fyForMonth, salaryTdsSection } from '../../utils/tds/tdsSchedule';

const { Text } = Typography;

const NOTE_MAX_LENGTH = 120;
const LABEL_COLOR = '#414651';
const HELP_COLOR = '#717680';
const WHOLE_RUPEES_ERROR = 'Amount must be in whole rupees';

// Digits and a single decimal point only — minus signs and letters are refused. The point
// is kept (not stripped) so a decimal amount shows the whole-rupees error instead of
// being silently rounded.
const keepAmountChars = (value: string) => {
    const next = value.replace(/[^\d.]/g, '');
    const dot = next.indexOf('.');
    return dot === -1 ? next : next.slice(0, dot + 1) + next.slice(dot + 1).replace(/\./g, '');
};

// Indian digit grouping (1,00,000) on the typed text, so no digit is lost or added.
const formatAmountText = (raw: string) => {
    if (!raw) return '';
    const [intPart, decPart] = raw.split('.');
    const digits = intPart.replace(/^0+(?=\d)/, '');
    const lastThree = digits.slice(-3);
    const rest = digits.slice(0, -3);
    const grouped = rest ? `${rest.replace(/\B(?=(\d{2})+(?!\d))/g, ',')},${lastThree}` : lastThree;
    return decPart !== undefined ? `${grouped}.${decPart}` : grouped;
};

const amountTextFor = (value: number | null | undefined) => (value == null ? '' : String(value));

interface EditTdsModalProps {
    open: boolean;
    month: number;
    year: number;
    currentAmount: number;
    // Shows an "Apply from" month picker (defaulting to month/year) — for screens not tied
    // to one payroll month, like the Salary Structure tab. Off on the Salary Profile, where
    // the amount applies from the month being viewed.
    allowMonthChange?: boolean;
    // Initial "Applies to" choice: true = "This month and later". The saved choice when this
    // month already has its own entry, "This month only" otherwise.
    defaultApplyToFutureMonths?: boolean;
    // The saved note, when this month already has its own entry.
    defaultNote?: string;
    // Where the amount in force came from, e.g. "Set by HR from Oct 2026, As per CA working." —
    // shown under the form.
    currentEntryLabel?: string;
    // The "This month and later" figure the other months keep when "This month only" is
    // chosen — passed only when that's actually what saving will do (an earlier month's
    // standing entry is in force), e.g. { amount: 2100, fromLabel: 'Oct 2026' }.
    standingFigure?: { amount: number; fromLabel: string };
    // The most TDS the month can take (net pay after PF and other deductions, before TDS),
    // so net pay never goes below zero. The API checks the same limit.
    maxAmount?: number;
    // Help text under the amount, shown while it has no error.
    amountHint?: string;
    onCancel: () => void;
    onSave: (amount: number, month: number, year: number, applyToFutureMonths: boolean, note: string) => Promise<boolean>;
}

// Old Tax Regime employees only: the platform doesn't compute old-regime TDS yet, so HR
// enters the monthly amount worked out outside the platform — for the chosen month only,
// or ("This month and later") for it and every later month until changed again.
const EditTdsModal = ({
    open,
    month,
    year,
    currentAmount,
    allowMonthChange,
    defaultApplyToFutureMonths = false,
    defaultNote = '',
    currentEntryLabel,
    standingFigure,
    maxAmount,
    amountHint,
    onCancel,
    onSave,
}: EditTdsModalProps) => {
    // Exactly what was typed (digits and at most one point); empty stays empty.
    const [amountText, setAmountText] = useState(amountTextFor(currentAmount));
    const [applyToFutureMonths, setApplyToFutureMonths] = useState(defaultApplyToFutureMonths);
    const [note, setNote] = useState(defaultNote);
    const [applyFrom, setApplyFrom] = useState<Dayjs>(dayjs(new Date(year, month - 1, 1)));
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        if (open) {
            setAmountText(amountTextFor(currentAmount));
            setApplyFrom(dayjs(new Date(year, month - 1, 1)));
            setApplyToFutureMonths(defaultApplyToFutureMonths);
            setNote(defaultNote);
        }
    }, [open, currentAmount, month, year, defaultApplyToFutureMonths, defaultNote]);

    const fromMonth = applyFrom.month() + 1;
    const fromYear = applyFrom.year();
    const monthLabel = `${monthNames[fromMonth - 1] || ''} ${fromYear}`;

    const amountError = (() => {
        if (amountText.includes('.')) return WHOLE_RUPEES_ERROR;
        if (amountText !== '' && maxAmount != null && Number(amountText) > maxAmount) {
            return `TDS under ${salaryTdsSection(fyForMonth(fromMonth, fromYear))} can't be more than ₹${formatAmountText(String(maxAmount))}, the net pay for ${monthLabel} after PF and other statutory deductions.`;
        }
        return null;
    })();
    // null while empty or invalid — Save stays disabled.
    const amount = amountText === '' || amountError ? null : Number(amountText);

    const handleSave = async () => {
        if (amount == null) return;
        setSaving(true);
        const saved = await onSave(amount, fromMonth, fromYear, applyToFutureMonths, note.trim());
        setSaving(false);
        if (saved) onCancel();
    };

    return (
        <Modal
            open={open}
            title={`TDS for ${allowMonthChange ? 'Old Tax Regime' : monthLabel}`}
            okText="Save"
            onOk={handleSave}
            onCancel={onCancel}
            confirmLoading={saving}
            okButtonProps={{ danger: true, type: 'primary', disabled: amount == null }}
            width={420}
            destroyOnClose
        >
            <Flex vertical gap={14} className="pt-2">
                <Flex vertical gap={4}>
                    <Flex align="center" gap={6}>
                        <Text className="text-xs font-medium" style={{ color: LABEL_COLOR }}>
                            TDS to deduct {allowMonthChange ? 'per month' : 'this month'}
                        </Text>
                        <Tooltip
                            title={`Worked out offline and entered here. "This month and later" is the standing figure for later months; "This month only" changes ${monthLabel} and leaves the other months on the standing figure. Months already paid do not change.`}
                        >
                            <InfoCircleOutlined style={{ color: '#98A2B3', cursor: 'help' }} />
                        </Tooltip>
                    </Flex>
                    <Input
                        data-testid="tds-amount-input"
                        className="w-full"
                        prefix="₹"
                        inputMode="numeric"
                        status={amountError ? 'error' : undefined}
                        value={formatAmountText(amountText)}
                        onChange={event => setAmountText(keepAmountChars(event.target.value))}
                        autoFocus
                    />
                    {amountError ? (
                        <Text type="danger" className="text-xs">
                            {amountError}
                        </Text>
                    ) : (
                        amountHint && (
                            <Text className="text-xs" style={{ color: HELP_COLOR }}>
                                {amountHint}
                            </Text>
                        )
                    )}
                </Flex>
                {allowMonthChange && (
                    <Flex vertical gap={4}>
                        <Text className="text-xs font-medium" style={{ color: LABEL_COLOR }}>
                            Apply from
                        </Text>
                        <DatePicker
                            data-testid="tds-apply-from"
                            picker="month"
                            format="MMMM YYYY"
                            allowClear={false}
                            className="w-full"
                            value={applyFrom}
                            onChange={value => value && setApplyFrom(value)}
                        />
                    </Flex>
                )}
                <Flex vertical gap={6}>
                    <Text className="text-xs font-medium" style={{ color: LABEL_COLOR }}>
                        Applies to
                    </Text>
                    <Radio.Group
                        value={applyToFutureMonths}
                        onChange={e => setApplyToFutureMonths(e.target.value)}
                    >
                        <Radio data-testid="tds-apply-this-month" value={false}>
                            This month only
                        </Radio>
                        <Radio data-testid="tds-apply-future" value>
                            This month and later
                        </Radio>
                    </Radio.Group>
                    {!applyToFutureMonths && standingFigure && (
                        <Text className="text-xs" style={{ color: HELP_COLOR }}>
                            Other months stay on ₹ {formatNumberWithLocalStringWithoutDecimalPoint(standingFigure.amount)}, set
                            from {standingFigure.fromLabel}.
                        </Text>
                    )}
                </Flex>
                <Flex vertical gap={4}>
                    <Text className="text-xs font-medium" style={{ color: LABEL_COLOR }}>
                        Note (optional)
                    </Text>
                    <Input
                        data-testid="tds-note-input"
                        placeholder="e.g. As per CA working"
                        maxLength={NOTE_MAX_LENGTH}
                        value={note}
                        onChange={e => setNote(e.target.value)}
                    />
                </Flex>
                <Text className="text-xs" style={{ color: HELP_COLOR }}>
                    {currentEntryLabel ||
                        (applyToFutureMonths
                            ? `Applies to ${monthLabel} and every month after it, until changed for a later month.`
                            : `Applies to ${monthLabel} only.`)}
                </Text>
            </Flex>
        </Modal>
    );
};

export default EditTdsModal;
