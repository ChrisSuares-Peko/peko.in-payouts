import { useEffect, useMemo, useState } from 'react';

import { InfoCircleOutlined } from '@ant-design/icons';
import { Button, Flex, Input, Modal, Table, Tag, Tooltip, Typography } from 'antd';
import type { ColumnsType } from 'antd/es/table';

import { formatNumberWithLocalString } from '@src/utils/priceFormat';

import { useLossOfPaySheet } from '../../hooks/employeeSalaryHooks/LossOfPayHooks/useLossOfPaySheet';
import { LossOfPaySheetRow } from '../../types/salaryProfileTypes/lossOfPayTypes';
import { getMonthName } from '../../utils/general/formatter';
import {
    absenceLedgerDayLine,
    absenceLedgerSummary,
} from '../../utils/lossOfPay/absenceLedgerText';

interface LossOfPayModalProps {
    open: boolean;
    month: number;
    year: number;
    handleCancel: () => void;
    reloadTable?: React.Dispatch<React.SetStateAction<boolean>>;
}

interface DraftEntry {
    days: number;
    amount: number;
    isAmountOverridden: boolean;
    /** Exactly what was typed in LOP days / Amount, until it is a valid value. */
    daysText?: string;
    amountText?: string;
}

const roundToPaise = (value: number) => Math.round((value + Number.EPSILON) * 100) / 100;
// Gross × LOP days ÷ days in month, rounded once to the paisa — the payroll run's own rule, so
// the amount shown while typing is the one saved and shown on the Salary list and profile.
// (The per-day rate column is rounded for display; multiplying it drifts by a paisa or two.)
const lossOfPayAmount = (row: LossOfPaySheetRow, days: number) =>
    row.daysInMonth > 0 ? roundToPaise((row.grossBeforeLop * days) / row.daysInMonth) : 0;
// Half-day steps, never more than the days the employee is on payroll this month.
// Used by "Use attendance for everyone shown" (attendance figures are always valid).
const clampDays = (value: number, max: number) =>
    Math.min(Math.max(Math.round((value || 0) * 2) / 2, 0), max);
// Whole rupees show no decimals; anything else shows two (₹ 610.30, never ₹ 610.3).
const formatRupees = (value: number) => {
    const paise = roundToPaise(Number(value) || 0);
    const decimals = Number.isInteger(paise) ? 0 : 2;
    return `₹ ${formatNumberWithLocalString(paise, decimals, decimals)}`;
};

const DAYS_FORMAT_ERROR = 'Please enter digits and .5 only.';
// Whole or half days: 3, 3.0, 3.5.
const DAYS_PATTERN = /^\d+(\.[05])?$/;

// Keeps digits and a single decimal point; letters, minus signs and the rest are refused.
const keepNumeric = (value: string, maxDecimals?: number) => {
    let next = value.replace(/[^\d.]/g, '');
    const dot = next.indexOf('.');
    if (dot !== -1) {
        next = next.slice(0, dot + 1) + next.slice(dot + 1).replace(/\./g, '');
        if (maxDecimals !== undefined) next = next.slice(0, dot + 1 + maxDecimals);
    }
    return next;
};

// Indian digit grouping (1,00,000.50) on the typed text, so no digit is ever dropped.
const formatIndianGrouping = (raw: string) => {
    if (!raw) return '';
    const [intPart, decPart] = raw.split('.');
    const digits = intPart.replace(/^0+(?=\d)/, '');
    const lastThree = digits.slice(-3);
    const rest = digits.slice(0, -3);
    const grouped = rest ? `${rest.replace(/\B(?=(\d{2})+(?!\d))/g, ',')},${lastThree}` : lastThree;
    return decPart !== undefined ? `${grouped}.${decPart}` : grouped;
};

const daysTextOf = (draft?: DraftEntry) => draft?.daysText ?? String(draft?.days ?? 0);
const amountTextOf = (draft?: DraftEntry) => draft?.amountText ?? String(draft?.amount ?? 0);

// Empty or a valid half-day step; returns the number of days, or null when not valid.
const parseDays = (text: string) => {
    if (text === '') return 0;
    return DAYS_PATTERN.test(text) ? Number(text) : null;
};

const headerWithTip = (label: string, tip: string) => (
    <span>
        {label}{' '}
        <Tooltip title={tip}>
            <InfoCircleOutlined style={{ color: '#98a2b3', cursor: 'help' }} />
        </Tooltip>
    </span>
);

function LossOfPayModal({ open, month, year, handleCancel, reloadTable }: LossOfPayModalProps) {
    const { sheet, isLoading, isSaving, save } = useLossOfPaySheet(month, year, open);
    const [drafts, setDrafts] = useState<Record<string, DraftEntry>>({});
    // Employees HR changed in this sheet (typed, or set via the "for everyone shown" actions).
    // Only these are saved — the rest of the month is left as it is.
    const [editedIds, setEditedIds] = useState<Set<string>>(new Set());
    const markEdited = (employeeIds: string[]) =>
        setEditedIds(prev => new Set([...Array.from(prev), ...employeeIds]));
    const [searchText, setSearchText] = useState('');
    const [bulkDaysText, setBulkDaysText] = useState('');
    const bulkDays = parseDays(bulkDaysText);
    const bulkDaysError = bulkDaysText !== '' && bulkDays === null ? DAYS_FORMAT_ERROR : null;

    useEffect(() => {
        if (!sheet) return;
        setEditedIds(new Set());
        setDrafts(
            Object.fromEntries(
                sheet.rows.map(row => [
                    row.employeeId,
                    {
                        days: row.days,
                        amount: row.amount,
                        isAmountOverridden: row.isAmountOverridden,
                    },
                ])
            )
        );
    }, [sheet]);

    const filteredRows = useMemo(() => {
        const rows = sheet?.rows ?? [];
        const query = searchText.trim().toLowerCase();
        if (!query) return rows;
        return rows.filter(row =>
            [row.employeeName, row.employeeCode, row.department].some(value =>
                String(value ?? '')
                    .toLowerCase()
                    .includes(query)
            )
        );
    }, [sheet, searchText]);

    const employeesWithLop = useMemo(
        () => Object.values(drafts).filter(entry => entry.days > 0).length,
        [drafts]
    );

    const monthLabel = `${getMonthName(month)} ${year}`;

    // The row's draft after typing `text` into LOP days. A valid entry within the month brings
    // the calculated amount back (even if it was typed over); anything else is kept as typed
    // and shown as an error — never corrected silently.
    const draftForDaysText = (row: LossOfPaySheetRow, prev: DraftEntry | undefined, text: string): DraftEntry => {
        const days = parseDays(text);
        if (days === null || days > row.eligibleDays) {
            return { ...(prev ?? { days: 0, amount: 0, isAmountOverridden: false }), daysText: text };
        }
        return { days, amount: lossOfPayAmount(row, days), isAmountOverridden: false, daysText: text };
    };

    const setDaysText = (row: LossOfPaySheetRow, raw: string) => {
        const text = keepNumeric(raw);
        markEdited([row.employeeId]);
        setDrafts(prev => ({ ...prev, [row.employeeId]: draftForDaysText(row, prev[row.employeeId], text) }));
    };

    const setAmountText = (row: LossOfPaySheetRow, raw: string) => {
        const text = keepNumeric(raw, 2);
        markEdited([row.employeeId]);
        setDrafts(prev => ({
            ...prev,
            [row.employeeId]: {
                ...prev[row.employeeId],
                amount: roundToPaise(Number(text) || 0),
                isAmountOverridden: true,
                amountText: text,
            },
        }));
    };

    // Errors for one row — shown in red under the field; Save stays disabled while any exist.
    const rowErrors = (row: LossOfPaySheetRow) => {
        const draft = drafts[row.employeeId];
        if (row.isLocked || !draft) return {};
        const days = parseDays(daysTextOf(draft));
        if (days === null) return { days: DAYS_FORMAT_ERROR };
        if (days > row.eligibleDays) return { days: `Max ${row.eligibleDays} days in ${monthLabel}` };
        if (days > 0 && draft.isAmountOverridden) {
            const amountText = amountTextOf(draft);
            if (amountText === '' || amountText === '.') return { amount: 'Please enter an amount' };
            if (Number(amountText) > row.grossBeforeLop) {
                return { amount: `Cannot exceed the month's gross of ${formatRupees(row.grossBeforeLop)}` };
            }
        }
        return {};
    };

    const hasErrors = (sheet?.rows ?? []).some(row => Object.keys(rowErrors(row)).length > 0);

    const applyToShown = () => {
        if (bulkDays === null || bulkDaysText === '') return;
        markEdited(filteredRows.filter(row => !row.isLocked).map(row => row.employeeId));
        setDrafts(prev => {
            const next = { ...prev };
            filteredRows
                .filter(row => !row.isLocked)
                .forEach(row => {
                    next[row.employeeId] = draftForDaysText(row, prev[row.employeeId], bulkDaysText);
                });
            return next;
        });
    };

    // Puts the ledger's Loss of Pay days back on every open row shown, dropping typed values.
    const applyAttendanceToShown = () => {
        markEdited(filteredRows.filter(row => !row.isLocked).map(row => row.employeeId));
        setDrafts(prev => {
            const next = { ...prev };
            filteredRows
                .filter(row => !row.isLocked)
                .forEach(row => {
                    const days = clampDays(row.attendanceLopDays, row.eligibleDays);
                    next[row.employeeId] = {
                        days,
                        amount: lossOfPayAmount(row, days),
                        isAmountOverridden: false,
                    };
                });
            return next;
        });
    };

    const handleSave = async () => {
        if (!sheet || hasErrors) return;
        const entries = sheet.rows
            .filter(row => !row.isLocked && drafts[row.employeeId] && editedIds.has(row.employeeId))
            .map(row => {
                const { days, amount, isAmountOverridden } = drafts[row.employeeId];
                return { employeeId: row.employeeId, days, amount, isAmountOverridden };
            });
        // Nothing changed — nothing to save or recalculate.
        if (!entries.length) {
            handleCancel();
            return;
        }
        const saved = await save(entries);
        if (saved) {
            if (reloadTable) reloadTable(prev => !prev);
            handleCancel();
        }
    };

    const columns: ColumnsType<LossOfPaySheetRow> = [
        {
            title: 'Employee',
            dataIndex: 'employeeName',
            render: (_: string, row) => (
                <Flex vertical>
                    <Typography.Text className="text-sm font-medium">
                        {row.employeeName ?? 'N/A'}
                    </Typography.Text>
                    <Typography.Text className="text-xs" style={{ color: '#94a3b8' }}>
                        {[row.employeeCode, row.department].filter(Boolean).join(', ')}
                    </Typography.Text>
                </Flex>
            ),
        },
        {
            title: headerWithTip(
                `Gross salary (${sheet?.daysInMonth ?? 0} days)`,
                `${sheet?.daysBasis === 'WORKING_DAYS' ? 'Company working days' : 'Calendar days'} in ${monthLabel}, per the Payroll Cycle setting. A joiner or leaver shows the days they are paid for.`
            ),
            dataIndex: 'grossBeforeLop',
            align: 'right',
            width: 170,
            render: (value: number, row) => (
                <Flex vertical align="end">
                    <Typography.Text className="text-sm">{formatRupees(value)}</Typography.Text>
                    {row.eligibleDays < row.daysInMonth && (
                        <Typography.Text type="secondary" className="text-xs">
                            {row.eligibleDays} of {row.daysInMonth} days paid
                        </Typography.Text>
                    )}
                </Flex>
            ),
        },
        {
            title: headerWithTip('Per-day rate', 'Gross salary ÷ the days in its column header.'),
            dataIndex: 'perDayRate',
            align: 'right',
            width: 140,
            render: (value: number) => formatRupees(value),
        },
        {
            title: headerWithTip(
                'From attendance',
                'Absent and late days this month and what they cost under ESS Settings › Absent and late days: leave first, then Loss of Pay. Saving the sheet takes the leave. Hover for the days.'
            ),
            key: 'ledger',
            width: 260,
            render: (_: unknown, row) => {
                if (!row.ledger) {
                    return <Typography.Text type="secondary">—</Typography.Text>;
                }
                const summary = (
                    <Typography.Text className="text-xs">
                        {absenceLedgerSummary(row.ledger)}
                    </Typography.Text>
                );
                if (!row.ledger.days.length) return summary;
                return (
                    <Tooltip
                        overlayStyle={{ maxWidth: 360 }}
                        title={
                            <Flex vertical gap={2}>
                                {row.ledger.days.map(day => (
                                    <span key={`${day.date}-${day.kind}`}>
                                        {absenceLedgerDayLine(day)}
                                    </span>
                                ))}
                            </Flex>
                        }
                    >
                        <span className="cursor-help">{summary}</span>
                    </Tooltip>
                );
            },
        },
        {
            title: headerWithTip(
                'LOP days',
                'Unpaid days, in half-day steps. Editable until the month is paid.'
            ),
            dataIndex: 'days',
            align: 'right',
            width: 140,
            render: (_: number, row) => {
                const error = rowErrors(row).days;
                // Error sits directly under the input, same width, left-aligned.
                return (
                    <div style={{ display: 'inline-flex', flexDirection: 'column', width: 100, textAlign: 'left' }}>
                        <Input
                            data-testid={`lop-days-${row.employeeCode ?? row.employeeId}`}
                            style={{ width: '100%' }}
                            inputMode="decimal"
                            status={error ? 'error' : undefined}
                            disabled={row.isLocked}
                            value={daysTextOf(drafts[row.employeeId])}
                            onChange={event => setDaysText(row, event.target.value)}
                        />
                        {error && (
                            <Typography.Text type="danger" className="text-xs" style={{ marginTop: 2 }}>
                                {error}
                            </Typography.Text>
                        )}
                    </div>
                );
            },
        },
        {
            title: headerWithTip(
                'Amount',
                'LOP days × per-day rate. You can type a different amount; changing the days brings this back.'
            ),
            dataIndex: 'amount',
            align: 'right',
            width: 180,
            render: (_: number, row) => {
                const draft = drafts[row.employeeId];
                const error = rowErrors(row).amount;
                return (
                    <div style={{ display: 'inline-flex', flexDirection: 'column', width: 150, textAlign: 'left' }}>
                        <Input
                            data-testid={`lop-amount-${row.employeeCode ?? row.employeeId}`}
                            style={{ width: '100%' }}
                            prefix="₹"
                            inputMode="decimal"
                            status={error ? 'error' : undefined}
                            disabled={row.isLocked || !(draft?.days > 0)}
                            value={formatIndianGrouping(amountTextOf(draft))}
                            onChange={event => setAmountText(row, event.target.value)}
                        />
                        {error && (
                            <Typography.Text type="danger" className="text-xs" style={{ marginTop: 2 }}>
                                {error}
                            </Typography.Text>
                        )}
                    </div>
                );
            },
        },
        {
            title: '',
            key: 'status',
            width: 90,
            render: (_: unknown, row) => (row.isLocked ? <Tag color="success">Paid</Tag> : null),
        },
    ];

    return (
        <Modal
            open={open}
            onCancel={handleCancel}
            width={1280}
            title={`Loss of Pay for ${monthLabel}`}
            destroyOnClose
            footer={
                <Flex justify="space-between" align="center" wrap="wrap" gap={12}>
                    <Flex align="center" gap={8}>
                        <Typography.Text>Set</Typography.Text>
                        {/* The error hangs from the input's left edge, so the footer row doesn't shift. */}
                        <div style={{ position: 'relative' }}>
                            <Input
                                data-testid="lop-bulk-days"
                                style={{ width: 70 }}
                                inputMode="decimal"
                                status={bulkDaysError ? 'error' : undefined}
                                value={bulkDaysText}
                                onChange={event => setBulkDaysText(keepNumeric(event.target.value))}
                            />
                            {bulkDaysError && (
                                <Typography.Text
                                    type="danger"
                                    className="text-xs"
                                    style={{ position: 'absolute', top: '100%', left: 0, marginTop: 2, whiteSpace: 'nowrap', textAlign: 'left' }}
                                >
                                    {bulkDaysError}
                                </Typography.Text>
                            )}
                        </div>
                        <Typography.Text>days for everyone shown</Typography.Text>
                        <Button
                            disabled={bulkDaysText === '' || !!bulkDaysError || sheet?.isMonthPaid}
                            onClick={applyToShown}
                        >
                            Apply
                        </Button>
                        <Button
                            disabled={!sheet || sheet.isMonthPaid}
                            onClick={applyAttendanceToShown}
                        >
                            Use attendance for everyone shown
                        </Button>
                    </Flex>
                    <Flex gap={8}>
                        <Button onClick={handleCancel}>Cancel</Button>
                        <Button
                            danger
                            type="primary"
                            loading={isSaving}
                            disabled={isLoading || !sheet || sheet.isMonthPaid || hasErrors}
                            onClick={handleSave}
                        >
                            Save for {monthLabel}
                        </Button>
                    </Flex>
                </Flex>
            }
        >
            <Flex vertical gap={14} className="pt-2">
                <Flex justify="space-between" align="center" wrap="wrap" gap={12}>
                    <Input
                        data-testid="lop-search"
                        allowClear
                        style={{ width: 340 }}
                        placeholder="Search by name, employee ID or department"
                        value={searchText}
                        onChange={event => setSearchText(event.target.value)}
                    />
                    <Typography.Text
                        data-testid="lop-totals"
                        className="text-sm"
                        style={{ color: '#535862' }}
                    >
                        {employeesWithLop} employee{employeesWithLop === 1 ? '' : 's'} with Loss of
                        Pay
                    </Typography.Text>
                </Flex>
                <Table<LossOfPaySheetRow>
                    rowKey="employeeId"
                    size="middle"
                    loading={isLoading}
                    columns={columns}
                    dataSource={filteredRows}
                    pagination={false}
                    scroll={{ y: 420 }}
                />
            </Flex>
        </Modal>
    );
}

export default LossOfPayModal;
