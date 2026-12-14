import React, { useMemo, useState } from 'react';

import { Alert, Button, DatePicker, Flex, Input, Modal, Select, Typography } from 'antd';
import dayjs, { Dayjs } from 'dayjs';

import { formatNumberWithLocalStringWithoutDecimalPoint, roundMoney } from '@utils/priceFormat';

import {
    ReviseSalaryResult,
    SalaryRevisionHistoryEntry,
} from '../../../api/organizationSettings/index';
import { calculateCtcBreakdown } from '../../../utils/ctcCalculator/calculateCtcBreakdown';
import { stripPfEarningsLine } from '../../../utils/ctcCalculator/pfEarningsLine';
import { CtcBreakdown, CtcEsi } from '../../../utils/ctcCalculator/types';
import {
    REVISE_CTC_REASON_OPTIONS,
    REVISION_DATE_FORMAT,
} from '../../../utils/reviseCtc/reviseCtc';
import CtcBreakdownCard from '../../ctcCalculator/CtcBreakdownCard';

const { Text } = Typography;

const fmtRupees = (amount: number) =>
    `₹ ${formatNumberWithLocalStringWithoutDecimalPoint(roundMoney(amount))}`;

// Same reasons and date format as the bulk Revise CTC page.
const REASON_OPTIONS = REVISE_CTC_REASON_OPTIONS;
const QUICK_RAISE_PERCENTAGES = [5, 10, 15, 20];
// Mirrors reviseSalary.js's CTC_UNCHANGED_TOLERANCE — an annual CTC move under ₹1/month is
// rounding drift, not a revision.
const CTC_UNCHANGED_TOLERANCE = 12;

// New Annual CTC is typed as text and validated, never silently cleaned up: stripping a "." kept
// the paise digits (₹12,50,000.75 became ₹12,50,00,075), a "-" vanished, and past 16 digits
// the browser can't hold the number exactly. Typing stops at 11 digits; ₹100 crore is the cap.
const MAX_CTC_DIGITS = 11;
const MAX_ANNUAL_CTC = 1_000_000_000;
const ctcDigitsOf = (text: string) => text.replace(/[^0-9]/g, '');
const validateCtcText = (text: string): string | null => {
    const trimmed = text.trim();
    if (trimmed === '') return null;
    if (trimmed.includes('-')) return "CTC can't be negative.";
    if (trimmed.includes('.')) return 'Enter the CTC in whole rupees.';
    // Grouping commas/spaces as typed (12,00,000) are fine; anything else isn't.
    if (/[^0-9,\s]/.test(trimmed)) return 'Enter the CTC in numbers only.';
    const value = Number(ctcDigitsOf(trimmed));
    if (!(value > 0)) return 'Enter a CTC greater than ₹0.';
    if (value > MAX_ANNUAL_CTC) return "CTC can't be more than ₹100 crore.";
    return null;
};
// Increase %: an optional minus, up to 7 digits, up to 2 decimals. 7 digits leaves room for the
// % an over-cap CTC fills in (e.g. 71566.7), so that figure can still be edited.
const PCT_PATTERN = /^-?\d{0,7}(\.\d{0,2})?$/;

// Mirrors the backend's ESI rates/ceiling (models/use-cases/ctcCalculator.js).
const ESI_WAGE_CEILING = 21000;
const ESI_EMPLOYER_RATE = 0.0325;
const ESI_EMPLOYEE_RATE = 0.0075;

// End of the ESI contribution period (Apr–Sep or Oct–Mar) containing today — same as the
// backend's getContributionPeriodBounds(new Date()).end.
const esiPeriodEnd = () => {
    const now = new Date();
    const month = now.getMonth(); // 0-11
    if (month >= 3 && month <= 8) return { month: 9, year: now.getFullYear() };
    return { month: 3, year: month >= 9 ? now.getFullYear() + 1 : now.getFullYear() };
};

// ESI on the revised gross. An employee covered today stays covered for the rest of the
// current contribution period even if the raise takes gross above the ceiling (backend
// resolveEsi's continuation rule); one not covered today stays not covered (opted out,
// switched off for the company, or already above the ceiling).
const previewEsi = (currentEsi: CtcEsi | undefined, grossSalary: number): CtcEsi | undefined => {
    if (!currentEsi?.eligible) return currentEsi;
    const continuingAboveCeiling = grossSalary > ESI_WAGE_CEILING;
    const periodEnd = esiPeriodEnd();
    return {
        eligible: true,
        employerContribution: Math.ceil(grossSalary * ESI_EMPLOYER_RATE),
        employeeContribution: Math.ceil(grossSalary * ESI_EMPLOYEE_RATE),
        continuingAboveCeiling,
        coverageUntilMonth: continuingAboveCeiling ? periodEnd.month : null,
        coverageUntilYear: continuingAboveCeiling ? periodEnd.year : null,
    };
};

const WHAT_CHANGES_ACCENT = '#FF4F4F';

const WhatChangesRow = ({
    label,
    from,
    to,
    delta,
}: {
    label: string;
    from: string;
    to: string;
    delta: string;
}) => (
    <Flex wrap="wrap" align="center" justify="space-between">
        <Text style={{ fontSize: 15 }}>{label}</Text>
        <Text className="font-semibold" style={{ fontSize: 15 }}>
            {from} → {to} <span style={{ color: WHAT_CHANGES_ACCENT }}>{delta}</span>
        </Text>
    </Flex>
);

interface ReviseSalaryModalProps {
    open: boolean;
    employeeName: string;
    breakdown: CtcBreakdown;
    // Newest-first, matching RevisionHistorySection's ordering — entries[0] is the latest
    // revision, the only one Undo can act on. Used here to block picking an effective
    // date that's already covered by it, before the user even submits.
    revisionHistory?: SalaryRevisionHistoryEntry[];
    // The employee's joining date — a revision can't be dated before it.
    dateOfJoin?: string | null;
    onCancel: () => void;
    // Returns `true` on success (modal closes) or an error message string to show inline.
    onSave: (payload: {
        newAnnualCTC: number;
        effectiveMonth: number;
        effectiveYear: number;
        effectiveDate: string;
        reason: string;
    }) => Promise<ReviseSalaryResult | string>;
}

const ReviseSalaryModal = ({
    open,
    employeeName,
    breakdown,
    revisionHistory,
    dateOfJoin,
    onCancel,
    onSave,
}: ReviseSalaryModalProps) => {
    const currentAnnualCTC = breakdown.annualCTC;

    // Exactly what was typed; ctcInput is its whole-rupee value, '' while empty or invalid.
    const [ctcText, setCtcText] = useState('');
    const ctcError = validateCtcText(ctcText);
    const ctcInput = ctcText.trim() && !ctcError ? String(Number(ctcDigitsOf(ctcText))) : '';
    const [pctInput, setPctInput] = useState('0');
    const [effectiveDate, setEffectiveDate] = useState<Dayjs | null>(dayjs());
    const [reason, setReason] = useState('Annual Appraisal');
    const [customReason, setCustomReason] = useState('');
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const applyCtc = (text: string) => {
        // Letters and special characters aren't accepted — the keystroke (or a whole paste
        // containing one) is ignored, never stripped, so nothing changes silently. Digits,
        // grouping commas/spaces and "." only; "." stays so "1250000.75" shows the whole-rupees
        // error instead of becoming ₹12,50,00,075.
        if (/[^0-9,.\s]/.test(text)) return;
        // Stop at 11 digits — the keystroke is ignored, nothing past it is kept.
        if (ctcDigitsOf(text).length > MAX_CTC_DIGITS) return;
        setCtcText(text);
        setError(null);
        // The increase is shown for any whole-rupee amount above ₹0 — over ₹100 crore too (the
        // CTC field carries that error), so the % always matches the figure on screen.
        const isWholeRupees = /^[0-9,\s]+$/.test(text);
        const ctc = isWholeRupees ? Number(ctcDigitsOf(text)) : 0;
        if (ctc > 0 && currentAnnualCTC > 0) {
            setPctInput((((ctc - currentAnnualCTC) / currentAnnualCTC) * 100).toFixed(1));
        } else if (text.trim() === '') {
            setPctInput('0');
        } else {
            // ₹0 or a decimal amount has no meaningful increase — blank rather than "0",
            // which would read as "no change".
            setPctInput('');
        }
    };

    const applyPct = (value: string) => {
        // Anything that isn't a percentage is ignored as typed (no "1-2.3", no letters).
        if (!PCT_PATTERN.test(value)) return;
        setPctInput(value);
        setError(null);
        const pct = Number(value) || 0;
        // A % that takes the CTC to ₹0 or below / past ₹100 crore shows the CTC field's error.
        setCtcText(String(Math.round(currentAnnualCTC * (1 + pct / 100))));
    };

    // Any digits-only amount is shown with Indian grouping (12,00,00,00,000) — over the cap too,
    // so commas typed against an earlier grouping never end up misplaced. Text with a "." (or a
    // "-" from the % field) is shown as typed, so the user sees what's wrong. ≤ 11 digits, so
    // Number() holds it exactly.
    const ctcDisplay =
        /^[0-9,\s]+$/.test(ctcText) && ctcDigitsOf(ctcText)
            ? Number(ctcDigitsOf(ctcText)).toLocaleString('en-IN')
            : ctcText;

    const previewBreakdown: CtcBreakdown | null = useMemo(() => {
        const ctc = Number(ctcInput);
        if (!ctc || !breakdown.epfPolicy) return null;
        // calculateCtcBreakdown re-solves each earning from its globalRule (the org's
        // current template — e.g. "Basic = 50% of Gross") when the earning carries one,
        // rather than the frozen rupee amount stored on the employee's own override.
        const solved = calculateCtcBreakdown({
            annualCTC: ctc,
            epfPolicy: breakdown.epfPolicy,
            epfApplicable: breakdown.epfApplicable,
            showPfInEarnings: breakdown.showPfInEarnings,
            // The display-only PF Earnings line is stripped (Special Allowance gets its
            // amount back) before re-solving, so it's never counted twice.
            earnings: stripPfEarningsLine(breakdown.earnings),
            deductions: breakdown.deductions,
        });
        // LWF schedule/config doesn't change from a CTC solve — carried over as-is.
        // ESI amounts DO change with gross, so they're re-worked on the new gross and
        // counted in the totals, exactly like the backend's View CTC (ctcCalculator.js):
        // employer ESI in costToCompany, employee ESI in totalDeductions.
        const esi = previewEsi(breakdown.esi, solved.grossSalary);
        if (!esi?.eligible) return { ...solved, esi, lwf: breakdown.lwf };
        const totalDeductions = solved.totalDeductions + esi.employeeContribution;
        return {
            ...solved,
            esi,
            lwf: breakdown.lwf,
            costToCompany: solved.costToCompany + esi.employerContribution,
            totalDeductions,
            netTakeHome: solved.grossSalary - totalDeductions,
        };
    }, [ctcInput, breakdown]);

    // A revision can't land at/before the latest existing REAL revision — Undo only ever
    // restores the single latest revision, so anything earlier would leave that Undo path
    // unable to cleanly unwind. Block it here, before the user even submits.
    //
    // The initial-hire entry (previousAnnualCTC: null) is deliberately excluded from this
    // check — same filter RevisionHistorySection uses (SalaryStructureTab's
    // displayRevisionHistory) — it isn't a revision to protect an Undo chain around, it's
    // just where the employee's salary started. Without this filter, an employee whose
    // hire month equals "now" could never revise their salary at all: the guard would
    // treat their own initial hire as an unrelated prior revision blocking this month, and
    // undoLatestRevision refuses to undo an initial-hire entry (nothing to revert to),
    // making that suggested fix a dead end. Revising into an already-paid month is exactly
    // what arrears exist for (see reviseSalary.js's findAlreadyPaidCoveredMonths) — the
    // backend settles the difference in the next payroll cycle rather than needing this
    // guard to prevent it.
    //
    // Entries that kept the CTC as-is (a company rule change — "Counts as PF wages", Basic
    // rule — shown as "CTC unchanged") aren't revisions either — same rule as reviseSalary.js's
    // CTC_CHANGED_FILTER, including its under-₹1/month rounding tolerance. They don't block a
    // revision dated before them: the backend splits the new CTC on the rules before each
    // change and moves the change onto the new CTC.
    const isCtcChanged = (entry: SalaryRevisionHistoryEntry) =>
        Math.abs(entry.annualCTC - (entry.previousAnnualCTC as number)) >= CTC_UNCHANGED_TOLERANCE;
    const realRevisionHistory =
        revisionHistory?.filter(entry => entry.previousAnnualCTC != null) ?? [];
    const latestRevision = realRevisionHistory.find(isCtcChanged) ?? null;
    // The salary starts from the initial-hire entry (the joining month) — a revision dated
    // before it would never take effect. Used only when there's no joining date. Same rule
    // as reviseSalary.js.
    const initialHireEntry =
        revisionHistory?.find(
            entry => entry.previousAnnualCTC == null && entry.reason === 'Initial hire'
        ) ?? null;
    const conflictError = useMemo(() => {
        if (!effectiveDate) return null;
        // Not before the joining date itself — the hire entry below starts on the 1st of the
        // joining month, so it alone would still allow the days before joining.
        const joinDate = dateOfJoin ? dayjs(dateOfJoin) : null;
        if (joinDate?.isValid()) {
            if (effectiveDate.isBefore(joinDate, 'day')) {
                const joined = joinDate.format(REVISION_DATE_FORMAT);
                return `${employeeName} joined on ${joined}. Choose ${joined} or later.`;
            }
            // With a joining date, the hire entry is not a limit — if the joining date was
            // moved earlier after hire, the backend moves the hire entry back with it.
        } else if (
            initialHireEntry &&
            effectiveDate.isBefore(dayjs(initialHireEntry.effectiveFrom), 'day')
        ) {
            const from = dayjs(initialHireEntry.effectiveFrom).format(REVISION_DATE_FORMAT);
            return `${employeeName}'s salary starts from ${from}. Choose ${from} or later.`;
        }
        if (latestRevision) {
            const latestEffective = dayjs(latestRevision.effectiveFrom);
            if (!effectiveDate.isAfter(latestEffective, 'day')) {
                return `${employeeName}'s CTC was already revised from ${latestEffective.format(
                    REVISION_DATE_FORMAT
                )}. Choose a later date, or undo that revision first.`;
            }
        }
        return null;
    }, [dateOfJoin, initialHireEntry, latestRevision, effectiveDate, employeeName]);

    const pct = Number(pctInput) || 0;
    const grossDelta = previewBreakdown
        ? previewBreakdown.grossSalary - breakdown.grossSalary
        : null;
    const takeHomeDelta = previewBreakdown
        ? previewBreakdown.netTakeHome - breakdown.netTakeHome
        : null;

    const handleClose = () => {
        setCtcText('');
        setPctInput('0');
        setEffectiveDate(dayjs());
        setReason('Annual Appraisal');
        setCustomReason('');
        setError(null);
        onCancel();
    };

    const handleSave = async () => {
        if (!ctcInput || !effectiveDate) return;
        setSaving(true);
        const response = await onSave({
            newAnnualCTC: Number(ctcInput),
            effectiveMonth: effectiveDate.month() + 1,
            effectiveYear: effectiveDate.year(),
            effectiveDate: effectiveDate.format('YYYY-MM-DD'),
            reason: reason === 'Other' ? customReason : reason,
        });
        setSaving(false);
        if (typeof response === 'string') {
            setError(response);
        } else {
            // Success is communicated via the toast onSave already fires — no in-modal
            // confirmation screen, just close straight back to the (now-updated) tab.
            handleClose();
        }
    };

    let previewSection;
    if (conflictError) {
        // A blocked date can't be revised at all, so there's nothing valid
        // to preview — showing the full structure card here would just be a
        // long scroll of numbers the user can't act on. Keep the modal short.
        previewSection = <Alert type="error" showIcon message={conflictError} />;
    } else if (previewBreakdown) {
        previewSection = (
            <Flex vertical gap={6}>
                <Flex vertical>
                    <Text className="text-sm font-semibold">New salary structure</Text>
                    <Text className="text-xs" style={{ color: '#94A3B8' }}>
                        The break-up below follows this employee&apos;s existing salary rules — only
                        the amounts change with the new CTC. To change amounts, rules or deductions,
                        use the Salary Structure tab — changes there carry into revisions
                        automatically.
                    </Text>
                </Flex>
                <CtcBreakdownCard breakdown={previewBreakdown} lockStatutoryDeductions hideNote />
            </Flex>
        );
    } else {
        previewSection = (
            <Text className="text-xs" style={{ color: '#94A3B8' }}>
                Enter a new CTC (or use a quick-raise chip) to continue.
            </Text>
        );
    }

    return (
        <Modal
            title={`Revise CTC — ${employeeName}`}
            open={open}
            onCancel={handleClose}
            width={860}
            footer={[
                <Button key="cancel" onClick={handleClose}>
                    Cancel
                </Button>,
                <Button
                    key="submit"
                    type="primary"
                    loading={saving}
                    disabled={!ctcInput || !effectiveDate || !!conflictError}
                    onClick={handleSave}
                >
                    Revise CTC
                </Button>,
            ]}
        >
            <Flex
                vertical
                gap={14}
                className="py-2"
                style={{ maxHeight: '72vh', overflowY: 'auto', paddingRight: 8 }}
            >
                <Text className="text-xs" style={{ color: '#535862' }}>
                    Current: {fmtRupees(currentAnnualCTC)} annual CTC ·{' '}
                    {fmtRupees(breakdown.grossSalary)} gross / month
                </Text>

                <Flex wrap="wrap" gap={12}>
                    <Flex vertical gap={6} className="flex-1" style={{ minWidth: 220 }}>
                        <Text className="text-sm font-medium">New Annual CTC</Text>
                        <Input
                            className="w-full"
                            prefix={<span className="text-textGreyColor text-sm pr-1">₹</span>}
                            placeholder="e.g. 12,00,000"
                            inputMode="numeric"
                            status={ctcError ? 'error' : undefined}
                            value={ctcDisplay}
                            onChange={e => applyCtc(e.target.value)}
                        />
                        {ctcError && (
                            <Text type="danger" className="text-xs">
                                {ctcError}
                            </Text>
                        )}
                    </Flex>
                    <Flex vertical gap={6} style={{ width: 140 }}>
                        <Text className="text-sm font-medium">Increase %</Text>
                        <Input
                            addonAfter="%"
                            value={pctInput}
                            onChange={e => applyPct(e.target.value.trim())}
                        />
                    </Flex>
                    <Flex vertical gap={6} className="flex-1" style={{ minWidth: 180 }}>
                        <Text className="text-sm font-medium">Effective date</Text>
                        <DatePicker
                            className="w-full"
                            format={REVISION_DATE_FORMAT}
                            placeholder="Select date"
                            value={effectiveDate}
                            onChange={value => {
                                setEffectiveDate(value);
                                setError(null);
                            }}
                        />
                    </Flex>
                    <Flex vertical gap={6} className="flex-1" style={{ minWidth: 180 }}>
                        <Text className="text-sm font-medium">Reason</Text>
                        <Select
                            className="w-full"
                            options={REASON_OPTIONS}
                            value={reason}
                            onChange={setReason}
                        />
                    </Flex>
                </Flex>

                {reason === 'Other' && (
                    <Input
                        placeholder="Describe the reason"
                        value={customReason}
                        onChange={e => setCustomReason(e.target.value)}
                    />
                )}

                <Flex align="center" gap={8}>
                    <Text className="text-xs" style={{ color: '#94A3B8' }}>
                        Quick raise:
                    </Text>
                    {QUICK_RAISE_PERCENTAGES.map(quickRaisePct => (
                        <Button
                            key={quickRaisePct}
                            size="small"
                            onClick={() => applyPct(String(quickRaisePct))}
                        >
                            +{quickRaisePct}%
                        </Button>
                    ))}
                </Flex>

                {ctcInput && Number(ctcInput) > 0 && (
                    <Text className="text-sm" style={{ color: '#535862' }}>
                        {fmtRupees(currentAnnualCTC)} → {fmtRupees(Number(ctcInput))} / year{' '}
                        <Text style={{ color: pct < 0 ? '#DC2626' : '#05BE63', fontWeight: 600 }}>
                            ({pct >= 0 ? '+' : ''}
                            {pctInput}%)
                        </Text>
                        {grossDelta !== null && (
                            <>
                                {' '}
                                · Gross{' '}
                                <Text
                                    style={{
                                        color: grossDelta < 0 ? '#DC2626' : '#05BE63',
                                        fontWeight: 600,
                                    }}
                                >
                                    {grossDelta >= 0 ? '+' : '-'}
                                    {fmtRupees(Math.abs(grossDelta))} / month
                                </Text>
                            </>
                        )}
                    </Text>
                )}

                {previewSection}

                {!conflictError &&
                    previewBreakdown &&
                    grossDelta !== null &&
                    takeHomeDelta !== null && (
                        <Flex
                            vertical
                            gap={10}
                            className="mt-2 px-4 py-4"
                            style={{
                                background: '#FFF2F2',
                                border: '1px solid #FFD9D9',
                                borderRadius: 12,
                            }}
                        >
                            <Text
                                className="font-semibold"
                                style={{ fontSize: 16, color: '#181D27' }}
                            >
                                What changes
                            </Text>
                            <WhatChangesRow
                                label="Annual CTC"
                                from={fmtRupees(currentAnnualCTC)}
                                to={fmtRupees(Number(ctcInput))}
                                delta={`${pct >= 0 ? '+' : ''}${pctInput}%`}
                            />
                            <WhatChangesRow
                                label="Monthly gross"
                                from={fmtRupees(breakdown.grossSalary)}
                                to={fmtRupees(previewBreakdown.grossSalary)}
                                delta={`(${grossDelta >= 0 ? '+' : '-'}${fmtRupees(Math.abs(grossDelta))}/month)`}
                            />
                            <WhatChangesRow
                                label="Take-home (before income tax)"
                                from={fmtRupees(breakdown.netTakeHome)}
                                to={fmtRupees(previewBreakdown.netTakeHome)}
                                delta={`(${takeHomeDelta >= 0 ? '+' : '-'}${fmtRupees(Math.abs(takeHomeDelta))}/month)`}
                            />
                        </Flex>
                    )}

                {error && <Alert type="error" showIcon message={error} />}
            </Flex>
        </Modal>
    );
};

export default ReviseSalaryModal;
