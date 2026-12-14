import React, { useState } from 'react';

import { CloseOutlined, EditOutlined, InfoCircleOutlined } from '@ant-design/icons';
import { Badge, Button, Col, Flex, Select, Skeleton, Tooltip, Typography } from 'antd';
import dayjs from 'dayjs';

import ConfirmationModal from '@components/molecular/modals/ConfirmationModal';
import { formatNumberWithLocalString, formatNumberWithLocalStringWithoutDecimalPoint, roundMoney } from '@utils/priceFormat';

import EditTdsModal from './EditTdsModal';
import TDSDetailsDrawer from './TDSDetailsDrawer';
import { useDeleteDeduction } from '../../hooks/employeeSalaryHooks/DeductionHooks/useDeleteDeductionApi';
import { deductionTableType } from '../../types/salaryProfileTypes/deductionTypes';
import {
    SalaryProfileLineItem,
    SalaryProfilePaidDaysView,
    SalaryProfileTabProps,
} from '../../types/salaryProfileTypes/employeeSalaryTable';
import { monthNames, monthsArray, yearsArray } from '../../utils/salaryTable/data';
import { ActionSlot } from '../ctcCalculator/CtcBreakdownCard';
import DeductionModal from '../modals/DeductionModal';
import LossOfPayModal from '../modals/LossOfPayModal';

const { Title, Text } = Typography;

const TEXT_DARK = '#181D27';
const TEXT_MUTED = '#535862';
const VALUE_MUTED = '#94A3B8';
const BORDER = '#E2E8F0';
const SECTION_BG = '#F8FAFC';
const LOP_TEXT = '#B45309';
// Reduction lines (Loss of Pay, part month) — the same red as the Loss of Pay sheet link.
const REDUCTION_TEXT = '#F04438';

const formatLopDays = (days: number) => (Number.isInteger(days) ? String(days) : days.toFixed(1));

export const LOP_TOOLTIP =
    'Unpaid days reduce every earning in proportion. PF, ESI and tax are computed on the amount paid.';

// Paid-days wording for a Loss of Pay / joining / leaving month. The unit follows Payroll
// Settings > Payroll Cycle as the month was calculated: "working days" or calendar "days".
const dayUnit = (view: SalaryProfilePaidDaysView) => (view.dayUnit === 'WORKING_DAYS' ? 'working days' : 'days');
const daysOf = (view: SalaryProfilePaidDaysView, days: number) =>
    `${formatLopDays(days)} of ${formatLopDays(view.daysInMonth)} ${dayUnit(view)}`;
const pluralDays = (days: number) => `${formatLopDays(days)} day${days === 1 ? '' : 's'}`;
const partMonthReason = (partMonth: NonNullable<SalaryProfilePaidDaysView['partMonth']>) => {
    const reasons = [
        partMonth.joinedOn ? `joined ${dayjs(partMonth.joinedOn).format('D MMM')}` : '',
        partMonth.lastWorkingDay ? `last working day ${dayjs(partMonth.lastWorkingDay).format('D MMM')}` : '',
    ].filter(Boolean);
    return reasons.length ? ` (${reasons.join(', ')})` : '';
};
// "29 of 30 days paid, Loss of Pay 1 day, CTC revised from 16 Nov" — under Paid this month.
const paidDaysNote = (view: SalaryProfilePaidDaysView) =>
    `${daysOf(view, view.paidDays)} paid${view.lossOfPay ? `, Loss of Pay ${pluralDays(view.lossOfPay.days)}` : ''}${
        view.ctcRevision ? `, CTC revised from ${dayjs(view.ctcRevision.effectiveFrom).format('D MMM')}` : ''
    }`;
// "1 to 15 Nov at the earlier CTC" (or "25 Oct to 15 Nov …" across months).
const earlierCtcLabel = (revision: NonNullable<SalaryProfilePaidDaysView['ctcRevision']>) => {
    const from = dayjs(revision.earlierFrom);
    const to = dayjs(revision.earlierTo);
    const fromText = from.isSame(to, 'month') ? from.format('D') : from.format('D MMM');
    const range = from.isSame(to, 'day') ? to.format('D MMM') : `${fromText} to ${to.format('D MMM')}`;
    return `${range} at the earlier CTC`;
};
const EARLIER_CTC_TOOLTIP =
    'Days before the CTC revision are paid at the earlier monthly salary; days from the revision date at the new one.';
const fmtReduction = (amount: number) => (amount < 0 ? `+ ${fmt(Math.abs(amount))}` : `− ${fmt(amount)}`);

const fmt = (amount: number) => `₹ ${formatNumberWithLocalStringWithoutDecimalPoint(roundMoney(amount))}`;
const fmtMonthly = (amount: number) => `${fmt(amount)} / month`;
// A genuinely one-time amount (arrears, paid & taxed in this specific month) shouldn't
// read as "/ month" — that implies it recurs. Derived from the badge text so the backend
// only needs to own the badge copy, not a separately-formatted currency string.
const fmtOneTime = (amount: number) =>
    amount < 0 ? `− ${fmt(Math.abs(amount))} · this month` : `${fmt(amount)} · this month`;
// Display-only relabel — the backend's stored/returned component name stays "Provident
// Fund (PF)" (it's the exact-match identifier the calculation engine relies on), only what
// the employee sees changes, to avoid confusion with the separate employer PF row.
const displayComponentName = (componentName: string) =>
    componentName === 'Provident Fund (PF)' ? "PF Employee's Contribution" : componentName;

const MONTH_NAMES_SHORT = [
    'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

const STATUS_STYLES: Record<string, { bg: string; color: string; badgeStatus: 'success' | 'warning' | 'error' | 'default' }> = {
    approved: { bg: '#ECFDF3', color: '#12B76A', badgeStatus: 'success' },
    paid: { bg: '#ECFDF3', color: '#12B76A', badgeStatus: 'success' },
    completed: { bg: '#ECFDF3', color: '#12B76A', badgeStatus: 'success' },
    pending: { bg: '#FFF6EA', color: '#D48806', badgeStatus: 'warning' },
    upcoming: { bg: '#FFF6EA', color: '#D48806', badgeStatus: 'warning' },
    failed: { bg: '#FFF1F0', color: '#FF4D4F', badgeStatus: 'error' },
};

const statusLabel = (status: string) => (status ? status.charAt(0).toUpperCase() + status.slice(1).toLowerCase() : '');

const SummaryCard = ({ label, value, note, testId }: { label: string; value: string; note?: string; testId?: string }) => (
    <Flex vertical style={{ flex: 1, minWidth: 160 }} data-testid={testId}>
        <Text className="text-xs" style={{ color: TEXT_MUTED }}>
            {label}
        </Text>
        <Text className="font-semibold" style={{ fontSize: 16 }}>
            {value}
        </Text>
        {note && (
            <Text className="text-xs" style={{ color: TEXT_MUTED }}>
                {note}
            </Text>
        )}
    </Flex>
);

const RowBadge = ({ children, muted }: { children: React.ReactNode; muted?: boolean }) => (
    <span
        style={{
            background: SECTION_BG,
            border: `1px solid ${BORDER}`,
            color: muted ? VALUE_MUTED : TEXT_MUTED,
            fontSize: 12,
            lineHeight: '16px',
            padding: '2px 8px',
            borderRadius: 6,
        }}
    >
        {children}
    </span>
);

interface RowProps {
    label: string;
    badge?: string;
    value: number;
    valueLabel?: string;
    valueColor?: string;
    muted?: boolean;
    /** Shown beside the label — e.g. the Loss of Pay info tooltip. */
    labelExtra?: React.ReactNode;
    footnote?: React.ReactNode;
    testId?: string;
    // Pencil / cross beside the amount, same as the Salary Structure tab (CtcBreakdownCard).
    // Used for one-time recoveries (edit + remove) and Old Tax Regime TDS (edit only).
    onEdit?: () => void;
    onRemove?: () => void;
    editTestId?: string;
}

// The pencil / cross appear on hover just left of the amount, overlaid rather than taking
// a column of their own — so every amount stays flush right and nothing shifts.
const Row = ({
    label,
    badge,
    value,
    valueLabel,
    valueColor,
    muted,
    labelExtra,
    footnote,
    testId,
    onEdit,
    onRemove,
    editTestId,
}: RowProps) => (
    <div className="py-3 px-4 group transition-colors duration-150 ease-in-out hover:bg-[#F8FAFC]" data-testid={testId}>
        <Flex vertical gap={4}>
            <Flex justify="space-between" align="center" gap={10}>
                <Flex wrap align="center" gap={10} className="min-w-0">
                    <Text className="text-sm" style={{ color: muted ? VALUE_MUTED : TEXT_DARK }}>
                        {label}
                    </Text>
                    {badge && <RowBadge muted={muted}>{badge}</RowBadge>}
                    {labelExtra}
                </Flex>
                <div style={{ position: 'relative', flexShrink: 0 }}>
                    <Text
                        className="text-sm"
                        style={{ color: muted ? VALUE_MUTED : valueColor || TEXT_DARK, whiteSpace: 'nowrap' }}
                    >
                        {valueLabel ?? fmtMonthly(value)}
                    </Text>
                    {(onEdit || onRemove) && (
                        <Flex
                            align="center"
                            gap={4}
                            style={{ position: 'absolute', right: '100%', top: '50%', transform: 'translateY(-50%)', paddingRight: 8 }}
                        >
                            <ActionSlot
                                onClick={onEdit}
                                testId={editTestId}
                                ariaLabel={`Edit ${label}`}
                                icon={<EditOutlined style={{ fontSize: 12 }} />}
                            />
                            <ActionSlot
                                onClick={onRemove}
                                ariaLabel={`Remove ${label}`}
                                icon={<CloseOutlined style={{ fontSize: 11 }} />}
                            />
                        </Flex>
                    )}
                </div>
            </Flex>
            {footnote && (
                <Text className="text-xs mt-1" style={{ color: VALUE_MUTED }}>
                    {footnote}
                </Text>
            )}
        </Flex>
    </div>
);

type FooterProps = { label: string; value: number; valueLabel?: string; testId?: string };

const FooterBar = ({ label, value, valueLabel, testId }: FooterProps) => (
    <Flex
        justify="space-between"
        align="center"
        className="py-3 px-4"
        style={{ background: SECTION_BG, borderTop: `1px solid ${BORDER}` }}
        data-testid={testId}
    >
        <Text className="text-sm font-semibold" style={{ color: TEXT_DARK }}>
            {label}
        </Text>
        <Text className="text-sm font-semibold" style={{ color: TEXT_DARK }}>
            {valueLabel ?? fmtMonthly(value)}
        </Text>
    </Flex>
);

// A bold total inside the section (Gross Salary before the reductions, or Gross Salary Paid
// when one-time pay follows it).
const SubtotalRow = ({ label, valueLabel, testId }: { label: string; valueLabel: string; testId?: string }) => (
    <Flex justify="space-between" align="center" className="py-3 px-4" data-testid={testId}>
        <Text className="text-sm font-semibold" style={{ color: TEXT_DARK }}>
            {label}
        </Text>
        <Text className="text-sm font-semibold" style={{ color: TEXT_DARK, whiteSpace: 'nowrap' }}>
            {valueLabel}
        </Text>
    </Flex>
);

const SectionHeader = ({ title }: { title: string }) => (
    <Flex
        justify="space-between"
        align="center"
        className="px-4"
        style={{ background: SECTION_BG, borderBottom: `1px solid ${BORDER}`, paddingTop: 8, paddingBottom: 8, minHeight: 44 }}
    >
        <Text className="font-medium text-sm" style={{ color: TEXT_DARK }}>
            {title}
        </Text>
    </Flex>
);

const Section = ({
    title,
    footer,
    children,
}: {
    title: string;
    footer?: FooterProps;
    children: React.ReactNode;
}) => (
    <div style={{ border: `1px solid ${BORDER}`, borderRadius: 12, overflow: 'hidden' }}>
        <SectionHeader title={title} />
        <div className="divide-y divide-[#F1F5F9]">{children}</div>
        {footer && <FooterBar {...footer} />}
    </div>
);

// Mounted only while a delete is being confirmed, so the profile itself needs no store
// access (the delete hook reads the signed-in user from it).
const DeleteOneTimeDeductionModal = ({
    deductionId,
    employeeId,
    onClose,
    onDeleted,
}: {
    deductionId: string;
    employeeId: string;
    onClose: () => void;
    onDeleted: () => void;
}) => {
    const { deductionDelete, isLoading } = useDeleteDeduction({ handleCancel: onClose });
    return (
        <ConfirmationModal
            isOpen
            handleCancel={onClose}
            title="Are you sure you want to delete this deduction?"
            isLoading={isLoading}
            handleSubmit={async () => {
                await deductionDelete(deductionId, employeeId);
                onDeleted();
            }}
        />
    );
};

export default function SalaryProfileTab({
    salaryRows,
    totals,
    tableLoading,
    month,
    year,
    status = 'UPCOMING',
    monthlyGrossSalary,
    monthlyCTC,
    annualCTC,
    earnings = [],
    oneTimeEarningCount = 0,
    deductions = [],
    employerContributions = [],
    lwf,
    netSalary,
    tdsDetails,
    ctcRevision,
    paidDaysView,
    tdsEdit,
    onSaveTds,
    lossOfPay,
    notRecorded,
    employeeId,
    onDeductionsChanged,
    onTdsChanged,
    onMonthChange,
    onYearChange,
}: SalaryProfileTabProps) {
    const monthTitle = month ? monthNames[month - 1] || '' : '';
    const statusKey = status.toLowerCase();
    const statusStyle = STATUS_STYLES[statusKey] || STATUS_STYLES.pending;
    const isRecorded = ['paid', 'approved', 'completed'].includes(statusKey);
    const [tdsDrawerOpen, setTdsDrawerOpen] = useState(false);
    const [tdsEditOpen, setTdsEditOpen] = useState(false);
    const canEditTds = Boolean(tdsEdit?.allowed && onSaveTds && month && year);
    const tdsAmount = deductions.find(d => d.componentName === 'Income Tax (TDS)')?.amount ?? 0;
    const tdsEntryIsThisMonth =
        tdsEdit?.effectiveFrom?.month === month && tdsEdit?.effectiveFrom?.year === year;
    const tdsEntryLabel = tdsEdit?.effectiveFrom
        ? `${MONTH_NAMES_SHORT[tdsEdit.effectiveFrom.month - 1]} ${tdsEdit.effectiveFrom.year}`
        : '';
    // Shown in the edit modal, e.g. "Set by HR from Oct 2026, As per CA working."; the row's
    // badge ("Set by HR from Oct 2026") says the same without the note.
    const tdsEntryText = tdsEdit?.effectiveFrom
        ? `${tdsEdit.applyToFutureMonths === false ? `Set by HR for ${tdsEntryLabel} only` : `Set by HR from ${tdsEntryLabel}`}${
              tdsEdit.note ? `, ${tdsEdit.note}` : ''
          }.`
        : undefined;
    // "This month only" leaves other months on the standing figure only when that figure
    // comes from an earlier month's entry. Saving this month's own standing entry as
    // "this month only" replaces it, so later months would NOT keep it — no hint then.
    const tdsStandingFigure =
        tdsEdit?.effectiveFrom && !tdsEntryIsThisMonth && tdsEdit.applyToFutureMonths !== false
            ? { amount: tdsAmount, fromLabel: tdsEntryLabel }
            : undefined;

    // TDS row footnote: the engine's working (New Tax Regime). An HR-entered Old Tax
    // Regime amount has no working; editing it is the row's pencil.
    const tdsFootnote = tdsDetails && (
        <Button type="link" danger className="px-0 h-auto text-xs" onClick={() => setTdsDrawerOpen(true)}>
            How is this calculated?
        </Button>
    );

    const hasLossOfPay = !!lossOfPay && lossOfPay.days > 0;
    const hasCtcRevision = !!ctcRevision && ctcRevision.oldDays > 0 && ctcRevision.newDays > 0;
    // One-time recoveries can be changed until the month is paid (approved is still open).
    const canChangeOneTime = !!employeeId && !['paid', 'completed', 'initiated'].includes(statusKey);
    // A Loss of Pay / joining / leaving month: earnings at their full monthly rate, the Gross
    // Salary, each reduction, then the Gross Salary Paid. Every figure is the saved payroll
    // record's (paidDaysView) — nothing is worked out here. A full month has no view and the
    // profile renders exactly as before.
    const view = paidDaysView && earnings.some(e => e.fullAmount != null) ? paidDaysView : null;
    const structuralEarnings = view ? earnings.filter(e => e.fullAmount != null) : [];
    const oneTimeEarnings = view ? earnings.filter(e => e.fullAmount == null) : [];
    // A full month (no view): the backend lists one-time pay as the last
    // oneTimeEarningCount rows of `earnings`.
    const fullMonthOneTimeCount = view ? 0 : Math.min(Math.max(oneTimeEarningCount, 0), earnings.length);
    const fullMonthFirstOneTime = earnings.length - fullMonthOneTimeCount;
    // Paid this month = everything paid for the month (the payslip's Gross Earnings): the
    // Gross Salary Paid plus any one-time pay (incentives, overtime, arrears). Without one-time
    // pay the two are the same figure.
    const paidThisMonth = oneTimeEarnings.length > 0 ? totals.totalEarnings : view?.grossPaid ?? 0;
    // Same lock as the Loss of Pay sheet (services/lossOfPay.js LOCKED_STATUSES): editable until paid.
    const canEditLossOfPay = !!month && !!year && !['paid', 'completed', 'initiated'].includes(statusKey);
    const [lopSheetOpen, setLopSheetOpen] = useState(false);
    // Paid once this month (incentive, overtime…) — shown without "/ month".
    // Arrears / flagged one-time rows keep their "· this month" wording.
    const renderOneTimeEarningRow = (earning: SalaryProfileLineItem) =>
        earning.oneTime || earning.componentName === 'Arrears' ? (
            renderEarningRow(earning, false)
        ) : (
            <Row
                key={earning.componentName}
                label={earning.componentName}
                badge={earning.badge}
                value={earning.amount}
                valueLabel={fmt(earning.amount)}
            />
        );
    const renderEarningRow = (earning: SalaryProfileLineItem, full: boolean) => (
        <Row
            key={earning.componentName}
            label={earning.componentName}
            badge={earning.badge}
            value={full && earning.fullAmount != null ? earning.fullAmount : earning.amount}
            valueLabel={
                earning.oneTime || earning.componentName === 'Arrears' ? fmtOneTime(earning.amount) : undefined
            }
        />
    );
    const [editingDeduction, setEditingDeduction] = useState<deductionTableType | null>(null);
    const [deletingDeductionId, setDeletingDeductionId] = useState<string | null>(null);
    const toEditRecord = (item: NonNullable<SalaryProfileLineItem['oneTimeDeduction']>): deductionTableType => ({
        id: item.deductionId || '',
        employeeId: employeeId || '',
        employeeName: '',
        deductionDate: '',
        deductionType: item.deductionFor,
        deductionFor: item.deductionFor,
        note: item.note,
        deductionAmount: item.fullAmount,
        deductionStatus: '',
    });
    const oneTimeFootnote = (deduction: SalaryProfileLineItem) => {
        const item = deduction.oneTimeDeduction;
        if (!item) return undefined;
        const lines: string[] = [];
        // A carried-in balance can only be changed in the month it was added for — say which.
        if (item.isCarriedIn && item.month && item.year) {
            const origin = `${monthNames[item.month - 1] || ''} ${item.year}`;
            lines.push(
                `Balance of ₹ ${formatNumberWithLocalStringWithoutDecimalPoint(item.fullAmount)} added in ${origin} — edit or remove it in ${origin}.`
            );
        }
        if (item.carriedForward > 0) {
            lines.push(
                `₹ ${formatNumberWithLocalStringWithoutDecimalPoint(item.carriedForward)} carries to next month (50% limit).`
            );
        }
        return lines.length ? lines.join(' ') : undefined;
    };
    // A balance carried in belongs to an earlier month's deduction — it is changed there.
    const editableOneTime = (deduction: SalaryProfileLineItem) => {
        const item = deduction.oneTimeDeduction;
        return item && canChangeOneTime && item.deductionId && !item.isCarriedIn ? item : null;
    };
    const deductionFootnote = (deduction: SalaryProfileLineItem) => {
        if (deduction.oneTimeDeduction) return oneTimeFootnote(deduction);
        if (deduction.componentName === 'Income Tax (TDS)') return tdsFootnote || undefined;
        return undefined;
    };
    // Row actions: the TDS pencil (Old Tax Regime, HR-entered TDS) or a one-time
    // recovery's pencil / cross.
    const deductionEdit = (deduction: SalaryProfileLineItem) => {
        if (deduction.componentName === 'Income Tax (TDS)') return canEditTds ? () => setTdsEditOpen(true) : undefined;
        const item = editableOneTime(deduction);
        return item ? () => setEditingDeduction(toEditRecord(item)) : undefined;
    };
    const deductionRemove = (deduction: SalaryProfileLineItem) => {
        const item = editableOneTime(deduction);
        return item ? () => setDeletingDeductionId(item.deductionId) : undefined;
    };

    if (tableLoading) {
        return (
            <Col>
                <Skeleton active paragraph={{ rows: 8 }} />
            </Col>
        );
    }

    // A month whose whole pay went to Loss of Pay has no paid rows but still has its earnings
    // (at ₹0 paid) — only a month with no salary at all shows the message below.
    if (notRecorded || (!salaryRows.length && !earnings.length)) {
        return (
            <Col>
                <Flex align="center" justify="space-between" wrap="wrap" gap={12}>
                    <Title level={4} style={{ margin: 0, fontWeight: 700 }}>
                        {monthTitle} {year} Salary Info
                    </Title>
                    <Flex gap={8}>
                        <Select
                            style={{ width: 130 }}
                            value={String(month)}
                            options={monthsArray}
                            onChange={value => onMonthChange?.(Number(value))}
                        />
                        <Select
                            style={{ width: 100 }}
                            value={String(year)}
                            options={yearsArray}
                            onChange={value => onYearChange?.(Number(value))}
                        />
                    </Flex>
                </Flex>
                <Text className="text-sm block mt-4" style={{ color: TEXT_MUTED }}>
                    No payroll has been generated for {monthTitle} {year} yet.
                </Text>
            </Col>
        );
    }

    return (
        <Col style={{ maxWidth: 900 }}>
            <Flex align="center" justify="space-between" wrap="wrap" gap={12}>
                <Flex align="center" gap={12}>
                    <Title level={4} style={{ margin: 0, fontWeight: 700 }}>
                        {monthTitle} {year} Salary Info
                    </Title>
                    <Badge
                        status={statusStyle.badgeStatus}
                        text={statusLabel(status)}
                        style={{ backgroundColor: statusStyle.bg, color: statusStyle.color, padding: '4px 10px', borderRadius: 10 }}
                    />
                </Flex>
                <Flex gap={8}>
                    <Select
                        style={{ width: 130 }}
                        value={String(month)}
                        options={monthsArray}
                        onChange={value => onMonthChange?.(Number(value))}
                    />
                    <Select
                        style={{ width: 100 }}
                        value={String(year)}
                        options={yearsArray}
                        onChange={value => onYearChange?.(Number(value))}
                    />
                </Flex>
            </Flex>
            <Text className="text-xs block mt-1" style={{ color: TEXT_MUTED }}>
                {isRecorded
                    ? `Payroll for ${monthTitle} ${year} has been recorded.`
                    : `Payroll for ${monthTitle} ${year} hasn't been recorded yet — amounts show what will be paid.`}
            </Text>

            {(monthlyGrossSalary != null || monthlyCTC != null || annualCTC != null || hasLossOfPay || hasCtcRevision) && (
                <Flex
                    className="mt-6 px-4 py-3"
                    wrap="wrap"
                    gap={16}
                    style={{ border: `1px solid ${BORDER}`, borderRadius: 12 }}
                >
                    {view ? (
                        <>
                            <SummaryCard label="Gross salary" value={fmt(view.fullGross)} testId="salary-profile-gross" />
                            <SummaryCard
                                label="Paid this month"
                                value={fmt(paidThisMonth)}
                                note={paidDaysNote(view)}
                                testId="salary-profile-paid-this-month"
                            />
                        </>
                    ) : (
                        monthlyGrossSalary != null && (
                            <SummaryCard label="Monthly Gross Salary" value={fmt(monthlyGrossSalary)} />
                        )
                    )}
                    {monthlyCTC != null && <SummaryCard label="Monthly CTC" value={fmt(monthlyCTC)} />}
                    {annualCTC != null && <SummaryCard label="Annual CTC" value={fmt(annualCTC)} />}
                    {/* With the paid-days view the revision is its own earnings line instead. */}
                    {hasCtcRevision && ctcRevision && !view && (
                        <Text
                            className="text-xs"
                            style={{ color: TEXT_MUTED, width: '100%' }}
                            data-testid="salary-profile-ctc-revision"
                        >
                            CTC revised from {dayjs(ctcRevision.effectiveFrom).format('D MMM YYYY')}:{' '}
                            {ctcRevision.oldDays} day{ctcRevision.oldDays === 1 ? '' : 's'} paid on the earlier{' '}
                            {fmt(ctcRevision.previousGross)} a month and {ctcRevision.newDays} day
                            {ctcRevision.newDays === 1 ? '' : 's'} on the new {fmt(ctcRevision.newGross)} a month, so each
                            earning this month is a mix of the two.
                        </Text>
                    )}
                    {/* With the paid-days view the Loss of Pay is its own earnings line instead. */}
                    {hasLossOfPay && !view && (
                        <Text
                            className="text-xs"
                            style={{ color: LOP_TEXT, width: '100%' }}
                            data-testid="salary-profile-lop"
                        >
                            Loss of Pay: {formatLopDays(lossOfPay.days)} day{lossOfPay.days === 1 ? '' : 's'}, ₹
                            {formatNumberWithLocalString(
                                lossOfPay.amount,
                                Number.isInteger(lossOfPay.amount) ? 0 : 2,
                                Number.isInteger(lossOfPay.amount) ? 0 : 2
                            )}{' '}
                            off the month&apos;s pay
                            {lossOfPay.isAmountOverridden ? ' (amount set by HR)' : ''}.
                        </Text>
                    )}
                </Flex>
            )}

            {earnings.length > 0 && !view && (
                <div className="mt-6">
                    <Section
                        title="Earnings"
                        footer={{
                            label: 'Gross Salary (Total Earnings)',
                            value: totals.totalEarnings,
                            // With one-time pay in it, the total is this month's figure, not a
                            // monthly rate — no "/ month".
                            ...(fullMonthOneTimeCount > 0
                                ? { valueLabel: fmt(totals.totalEarnings), testId: 'salary-profile-total-earnings' }
                                : {}),
                        }}
                    >
                        {earnings.map((earning, index) =>
                            index >= fullMonthFirstOneTime
                                ? renderOneTimeEarningRow(earning)
                                : renderEarningRow(earning, false)
                        )}
                    </Section>
                </div>
            )}

            {view && (
                <div className="mt-6">
                    <Section
                        title="Earnings"
                        // One-time pay follows the Gross Salary Paid, so the section then
                        // closes on the month's total earnings as before.
                        footer={
                            oneTimeEarnings.length > 0
                                ? {
                                      // This month's figure, not a monthly rate — no "/ month".
                                      label: 'Gross Salary (Total Earnings)',
                                      value: totals.totalEarnings,
                                      valueLabel: fmt(totals.totalEarnings),
                                      testId: 'salary-profile-total-earnings',
                                  }
                                : {
                                      label: `Gross salary paid, ${daysOf(view, view.paidDays)}`,
                                      value: view.grossPaid,
                                      valueLabel: fmt(view.grossPaid),
                                      testId: 'salary-profile-gross-paid',
                                  }
                        }
                    >
                        {structuralEarnings.map(earning => renderEarningRow(earning, true))}
                        <SubtotalRow
                            label="Gross salary"
                            valueLabel={fmtMonthly(view.fullGross)}
                            testId="salary-profile-gross-subtotal"
                        />
                        {view.ctcRevision && (
                            <Row
                                label={earlierCtcLabel(view.ctcRevision)}
                                badge={`₹${formatNumberWithLocalStringWithoutDecimalPoint(view.ctcRevision.previousGross)} a month`}
                                value={-view.ctcRevision.amount}
                                valueLabel={fmtReduction(view.ctcRevision.amount)}
                                valueColor={REDUCTION_TEXT}
                                testId="salary-profile-earlier-ctc"
                                labelExtra={
                                    <Tooltip title={EARLIER_CTC_TOOLTIP}>
                                        <InfoCircleOutlined
                                            aria-label="About the earlier CTC"
                                            style={{ color: VALUE_MUTED, fontSize: 12 }}
                                        />
                                    </Tooltip>
                                }
                            />
                        )}
                        {view.partMonth && (
                            <Row
                                label={`Paid for ${daysOf(view, view.partMonth.eligibleDays)}${partMonthReason(view.partMonth)}`}
                                value={-view.partMonth.amount}
                                valueLabel={fmtReduction(view.partMonth.amount)}
                                valueColor={REDUCTION_TEXT}
                                testId="salary-profile-part-month"
                            />
                        )}
                        {view.lossOfPay && (
                            <Row
                                label="Loss of Pay"
                                badge={`${pluralDays(view.lossOfPay.days)}${
                                    view.lossOfPay.isAmountOverridden ? ', amount set by HR' : ''
                                }`}
                                value={-view.lossOfPay.amount}
                                valueLabel={fmtReduction(view.lossOfPay.amount)}
                                valueColor={REDUCTION_TEXT}
                                testId="salary-profile-lop-line"
                                labelExtra={
                                    <Tooltip title={LOP_TOOLTIP}>
                                        <InfoCircleOutlined
                                            aria-label="About Loss of Pay"
                                            data-testid="salary-profile-lop-info"
                                            style={{ color: VALUE_MUTED, fontSize: 12 }}
                                        />
                                    </Tooltip>
                                }
                                footnote={
                                    canEditLossOfPay ? (
                                        <Button
                                            type="link"
                                            danger
                                            className="px-0 h-auto text-xs"
                                            data-testid="salary-profile-lop-sheet-link"
                                            onClick={() => setLopSheetOpen(true)}
                                        >
                                            Edit on the Loss of Pay sheet
                                        </Button>
                                    ) : undefined
                                }
                            />
                        )}
                        {oneTimeEarnings.length > 0 && (
                            <SubtotalRow
                                label={`Gross salary paid, ${daysOf(view, view.paidDays)}`}
                                valueLabel={fmt(view.grossPaid)}
                                testId="salary-profile-gross-paid"
                            />
                        )}
                        {oneTimeEarnings.map(renderOneTimeEarningRow)}
                    </Section>
                </div>
            )}

            {(deductions.length > 0 || lwf) && (
                <div className="mt-6">
                    <Section title="Deductions" footer={{ label: 'Total Deductions', value: totals.totalDeductions }}>
                        {deductions.map((deduction, index) => (
                            <Row
                                key={`${deduction.componentName}-${index}`}
                                label={displayComponentName(deduction.componentName)}
                                badge={deduction.badge}
                                value={deduction.amount}
                                valueLabel={deduction.oneTimeDeduction ? fmtOneTime(deduction.amount) : undefined}
                                footnote={deductionFootnote(deduction)}
                                onEdit={deductionEdit(deduction)}
                                onRemove={deductionRemove(deduction)}
                                editTestId={deduction.componentName === 'Income Tax (TDS)' ? 'edit-tds-button' : undefined}
                            />
                        ))}
                        {lwf && (
                            <Row
                                label="Labour Welfare Fund"
                                badge={
                                    lwf.scheduleLabel
                                        ? `Statutory — ${lwf.scheduleLabel}${lwf.workState ? ` (${lwf.workState})` : ''}`
                                        : 'Statutory'
                                }
                                value={lwf.amount}
                                muted={lwf.fires === false}
                                valueLabel={
                                    lwf.fires === false && lwf.nextFireMonth != null && lwf.nextFireYear != null
                                        ? `${fmt(lwf.amount)} · in ${MONTH_NAMES_SHORT[lwf.nextFireMonth - 1]} ${lwf.nextFireYear}`
                                        : undefined
                                }
                                footnote={
                                    lwf.fires === false
                                        ? "Not part of this month's total — deducts with the scheduled payroll."
                                        : undefined
                                }
                            />
                        )}
                    </Section>
                </div>
            )}

            <Flex
                className="mt-6 px-4 py-4"
                align="center"
                justify="space-between"
                style={{ background: '#FFF6EA', border: '1px solid #FFE3C1', borderRadius: 12 }}
            >
                <Text className="font-semibold" style={{ fontSize: 18, color: TEXT_DARK }}>
                    Net Salary Payable
                </Text>
                <Text className="font-semibold" style={{ fontSize: 20, color: '#D48806' }}>
                    {fmt(netSalary ?? totals.netSalary)}
                </Text>
            </Flex>

            {employerContributions.length > 0 && (
                <Text className="text-xs block mt-3" style={{ color: VALUE_MUTED }}>
                    Employer contributions — {employerContributions.map(c => `${c.label.replace("'s Contribution", '')} ${fmt(c.amount)} / month`).join(', ')}{' '}
                    — are part of the CTC and are not deducted from pay.
                </Text>
            )}

            {editingDeduction && month && year && (
                <DeductionModal
                    open
                    month={month}
                    year={year}
                    employeeIdFromProfile={employeeId}
                    selectedRecordData={editingDeduction}
                    handleCancel={() => {
                        setEditingDeduction(null);
                        onDeductionsChanged?.();
                    }}
                />
            )}
            {deletingDeductionId && employeeId && (
                <DeleteOneTimeDeductionModal
                    deductionId={deletingDeductionId}
                    employeeId={employeeId}
                    onClose={() => setDeletingDeductionId(null)}
                    onDeleted={() => onDeductionsChanged?.()}
                />
            )}
            {/* The same Loss of Pay sheet as Salary Details > Loss of Pay, for this month;
                the profile reloads when it closes so a saved change shows straight away. */}
            {lopSheetOpen && month && year && (
                <LossOfPayModal
                    open
                    month={month}
                    year={year}
                    handleCancel={() => {
                        setLopSheetOpen(false);
                        onDeductionsChanged?.();
                    }}
                />
            )}
            <TDSDetailsDrawer
                open={tdsDrawerOpen}
                onClose={() => setTdsDrawerOpen(false)}
                details={tdsDetails || null}
                employeeId={employeeId}
                month={month}
                year={year}
                // A previous employer save recalculates the month's TDS — reload the profile
                // without the skeleton, so the drawer stays open on the new figures.
                onPreviousEmployerChanged={onTdsChanged || onDeductionsChanged}
            />
            {canEditTds && onSaveTds && month && year && (
                <EditTdsModal
                    open={tdsEditOpen}
                    month={month}
                    year={year}
                    currentAmount={tdsAmount}
                    defaultApplyToFutureMonths={tdsEntryIsThisMonth ? tdsEdit?.applyToFutureMonths !== false : false}
                    defaultNote={tdsEntryIsThisMonth ? tdsEdit?.note || '' : ''}
                    currentEntryLabel={tdsEntryText}
                    standingFigure={tdsStandingFigure}
                    maxAmount={tdsEdit?.maxAmount ?? undefined}
                    onCancel={() => setTdsEditOpen(false)}
                    onSave={(amount, _month, _year, applyToFutureMonths, note) =>
                        onSaveTds(amount, applyToFutureMonths, note)
                    }
                />
            )}
        </Col>
    );
}
