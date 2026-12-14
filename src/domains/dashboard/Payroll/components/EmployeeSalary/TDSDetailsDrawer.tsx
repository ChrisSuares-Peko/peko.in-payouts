import React from 'react';

import { InfoCircleOutlined } from '@ant-design/icons';
import { Card, Col, Divider, Popover, Row, Skeleton, Space, Typography } from 'antd';
import dayjs from 'dayjs';

import DrawerModal from '@components/atomic/DrawerModal';
import { formatNumberWithLocalStringWithoutDecimalPoint, roundMoney } from '@utils/priceFormat';

import PreviousEmployerCard from './PreviousEmployerCard';
import { SalaryProfileTdsDetails, TdsPlan } from '../../types/salaryProfileTypes/employeeSalaryTable';
import {
    MONTH_NAMES,
    incomeRoundingSection,
    rebateSectionShort,
    salaryTdsSection,
    taxRoundingSection,
} from '../../utils/tds/tdsSchedule';

const { Title, Text } = Typography;

const fmt = (amount: number) => `₹${formatNumberWithLocalStringWithoutDecimalPoint(roundMoney(amount || 0))}`;

// "400000 -> 4L", "969000 -> 9.7L" — matches how the tax engine's own slab labels read
// elsewhere (e.g. "up to ₹12L").
const formatLakh = (amount: number) => {
    if (amount < 100000) return fmt(amount);
    const lakh = Math.round((amount / 100000) * 10) / 10;
    return `₹${lakh % 1 === 0 ? lakh.toFixed(0) : lakh.toFixed(1)}L`;
};

// Old regime has no marginal-relief messaging in this drawer — its rebate is a flat
// ₹12,500 cap, not the "capped at income over the threshold" mechanic new regime has.
// From Tax Year 2026-27 the rebate reads "rebate (Sec 156 · 87A)" (Income-tax Act, 2025).
const rebateRowLabel = (taxRegime: string, marginalRelief: number, fy?: string | null) => {
    const section = rebateSectionShort(fy);
    if (fy && section !== 'Section 87A') {
        if (taxRegime === 'Old Tax Regime') return `Less: rebate (${section})`;
        if (marginalRelief > 0) return `Less: marginal relief (${section})`;
        return `Less: rebate (${section}) / marginal relief`;
    }
    if (taxRegime === 'Old Tax Regime') return 'Less: Section 87A rebate';
    if (marginalRelief > 0) return 'Less: Section 87A marginal relief';
    return 'Less: Section 87A rebate / marginal relief';
};

const rebateInfoStyle: React.CSSProperties = { padding: 16, borderRadius: 16, width: 380 };

const MUTED = '#94A3B8';
const BODY = '#535862';

// One lettered input of a tooltip's worked calculation — "A  Tax on the slabs … ₹10,87,500".
// The letters let the explanatory lines below refer back to each figure ("lower of A and B").
const LetterRow = ({ letter, label, value }: { letter: string; label: React.ReactNode; value: number }) => (
    <DetailRow
        label={
            <>
                <span style={{ color: MUTED, marginRight: 8 }}>{letter}</span>
                <span style={{ color: BODY }}>{label}</span>
            </>
        }
        value={<span style={{ color: BODY }}>{fmt(value)}</span>}
    />
);

// A subtotal built from the lettered rows ("A + B", "Tax = lower of A and B") — bold and
// indented under the letters so it reads as the result of the rows above it.
const ResultRow = ({ label, value }: { label: React.ReactNode; value: number }) => (
    <DetailRow label={<span style={{ paddingLeft: 20 }}>{label}</span>} value={fmt(value)} strong />
);

const TooltipNote = ({ children }: { children: React.ReactNode }) => (
    <Text className="text-xs" style={{ color: BODY }}>
        {children}
    </Text>
);

const TooltipFootnote = ({ children }: { children: React.ReactNode }) => (
    <Text className="text-xs" style={{ color: MUTED }}>
        {children}
    </Text>
);

// Explains whichever of the three mutually-exclusive 87A outcomes actually applied this
// month — matches rebateRowLabel's own branching so the icon's explanation always agrees
// with the label/value it sits beside. Laid out as a worked calculation (A, B, lower of the
// two) so the rebate can be checked by hand from the figures shown.
const RebateTooltipContent = ({ details }: { details: SalaryProfileTdsDetails }) => {
    if (details.taxRegime === 'Old Tax Regime') {
        return (
            <TooltipNote>
                Under the Old Tax Regime, Section 87A gives a rebate on tax — capped at ₹12,500 — when taxable
                income is within the regime&apos;s exemption threshold.
            </TooltipNote>
        );
    }

    // rebateLimit comes straight from the tax engine (services/salary.js) — the actual
    // FY/regime-specific threshold (₹5L old regime; ₹7L or ₹12L new regime depending on
    // FY), not a frontend guess, so this stays correct for a historical/already-paid month
    // too, not just the current one.
    const { rebateLimit } = details;
    const limitLabel = formatLakh(rebateLimit);
    const footnote = (
        <TooltipFootnote>
            No tax is payable up to {limitLabel} of taxable income. Just above it, the tax cannot be more than the
            amount by which income exceeds {limitLabel}.
        </TooltipFootnote>
    );

    // Taxable income within the limit — the whole slab tax is rebated.
    if (details.totalRebate > 0 && details.marginalRelief <= 0) {
        return (
            <Space direction="vertical" size={6} className="w-full">
                <Text strong>Section 87A — no tax payable</Text>
                <LetterRow letter="A" label="Tax on the slabs, before any rebate" value={details.taxBeforeRebate} />
                <TooltipNote>
                    Taxable income of {fmt(details.taxableIncome)} is within the {limitLabel} limit, so the whole of A
                    is rebated.
                </TooltipNote>
                <Divider className="my-1" />
                <DetailRow label="Rebate = A" value={fmt(details.totalRebate)} strong />
                {footnote}
            </Space>
        );
    }

    // Above the limit — tax is capped at the income above it (A vs B). With marginal relief
    // the cap bites (B below A) and the difference is rebated; otherwise A is already below B.
    const incomeAboveLimit = Math.max(0, details.taxableIncome - rebateLimit);
    const taxAfterCap = Math.min(details.taxBeforeRebate, incomeAboveLimit);
    const reliefApplies = details.marginalRelief > 0;

    return (
        <Space direction="vertical" size={6} className="w-full">
            <Text strong>{reliefApplies ? 'Section 87A — marginal relief' : 'Section 87A — no rebate'}</Text>
            <LetterRow letter="A" label="Tax on the slabs, before any rebate" value={details.taxBeforeRebate} />
            <LetterRow letter="B" label={`Income above the ${limitLabel} limit`} value={incomeAboveLimit} />
            <TooltipNote>
                Tax can never be more than the income above the limit, so tax = the lower of A and B.
            </TooltipNote>
            <ResultRow label="Tax = lower of A and B" value={taxAfterCap} />
            <Divider className="my-1" />
            {reliefApplies ? (
                <DetailRow label="B is below A, so marginal relief = A − B" value={fmt(details.totalRebate)} strong />
            ) : (
                <DetailRow label="A is already below B, so no rebate" value={fmt(0)} strong />
            )}
            {footnote}
        </Space>
    );
};

const RebateInfoIcon = ({ details }: { details: SalaryProfileTdsDetails }) => (
    <Popover
        content={<RebateTooltipContent details={details} />}
        trigger="hover"
        placement="left"
        overlayInnerStyle={rebateInfoStyle}
    >
        <InfoCircleOutlined
            data-testid="rebate-info"
            aria-label="Section 87A rebate — how it is worked out"
            style={{ fontSize: 13, color: '#535862', cursor: 'help' }}
        />
    </Popover>
);

// "5000000 -> ₹50L", "10000000 -> ₹1 Crore" — the four surcharge boundaries are the only
// values this ever sees, so a plain lakh/crore split (unlike formatLakh's rounding) is
// exact and reads the way the surcharge row's own label already does ("above ₹50L").
const formatThreshold = (amount: number) =>
    amount >= 10000000 ? `₹${amount / 10000000} Crore` : formatLakh(amount);

// Explains whichever of the three mutually-exclusive surcharge outcomes actually applied
// this month — no surcharge below ₹50L, a flat rate away from any boundary, or a rate
// capped down by marginal relief right after crossing one. surchargeRate/Threshold/
// BeforeRelief all come straight from the tax engine (services/salary.js), same reasoning
// as rebateLimit above — never re-derived from slab tables on the frontend.
const SurchargeTooltipContent = ({ details }: { details: SalaryProfileTdsDetails }) => {
    const { surchargeRate, surchargeThreshold, surchargeBeforeRelief, surcharge } = details;
    const taxAfterRebate = details.taxBeforeRebate - details.totalRebate;

    // Gated on `surcharge` itself, not `surchargeRate` — `surcharge` has existed since this
    // feature first shipped, so it's always a real number; the rate/threshold/before-relief
    // fields were added afterwards and can be missing on a record computed just before that
    // (or a stale API response), even though `surcharge` itself is already correct.
    if (!surcharge) {
        // The first surcharge band always starts at ₹50L (both regimes), so this is the
        // one boundary worth comparing against when nothing is charged.
        const surchargeStartsAbove = 5000000;
        const shortBy = surchargeStartsAbove - details.taxableIncome;
        return (
            <Space direction="vertical" size={6} className="w-full">
                <Text strong>Surcharge — not applicable</Text>
                <LetterRow letter="A" label="Taxable income for the year" value={details.taxableIncome} />
                <LetterRow letter="B" label="Surcharge starts above" value={surchargeStartsAbove} />
                <TooltipNote>
                    {shortBy > 0
                        ? `A is ${fmt(shortBy)} short of B, so there is nothing to charge.`
                        : 'A is not above B, so there is nothing to charge.'}
                </TooltipNote>
                <Divider className="my-1" />
                <DetailRow label="Surcharge" value={fmt(0)} strong />
                <TooltipFootnote>
                    Surcharge is an extra charge on the tax, not on income. It starts only once taxable income crosses
                    ₹50L.
                </TooltipFootnote>
            </Space>
        );
    }

    // A non-zero surcharge with no valid rate/threshold to explain it with — show the
    // amount plainly rather than risk NaN/undefined from missing fields.
    if (!Number.isFinite(surchargeRate) || surchargeRate <= 0 || !Number.isFinite(surchargeThreshold)) {
        return (
            <Space direction="vertical" size={6} className="w-full">
                <Text strong>Surcharge</Text>
                <LetterRow letter="A" label="Tax after the Section 87A rebate" value={taxAfterRebate} />
                <Divider className="my-1" />
                <DetailRow label="Surcharge" value={fmt(surcharge)} strong />
                <TooltipFootnote>
                    Applies once taxable income exceeds ₹50L, at 10–37% of tax depending on how far above.
                </TooltipFootnote>
            </Space>
        );
    }

    const ratePercent = Math.round(surchargeRate * 100);
    const thresholdLabel = formatThreshold(surchargeThreshold);
    const normalSurcharge = Number.isFinite(surchargeBeforeRelief) ? surchargeBeforeRelief : surcharge;
    const reliefApplied = normalSurcharge > surcharge;
    const header = (
        <>
            <Text strong>
                Surcharge — {ratePercent}% band (above {thresholdLabel})
            </Text>
            <TooltipNote>
                Taxable income {fmt(details.taxableIncome)} crosses {thresholdLabel}, so the rate is {ratePercent}% of
                the tax.
            </TooltipNote>
            <LetterRow letter="A" label="Tax after the Section 87A rebate" value={taxAfterRebate} />
            <LetterRow letter="B" label={`Surcharge = ${ratePercent}% of A`} value={normalSurcharge} />
            <ResultRow label="A + B" value={taxAfterRebate + normalSurcharge} />
        </>
    );

    if (reliefApplied) {
        // The engine caps tax + surcharge at (tax at exactly the threshold) + (income above
        // it), and sets surcharge = that cap − A. So the tax at the threshold (C) is exactly
        // recoverable from the engine's own figures: C = surcharge + A − D — no slab maths
        // re-done on the frontend. For a band above ₹50L, C includes the lower band's own
        // surcharge, which is what "tax at exactly ₹1 Crore" means for the cap.
        const incomeAboveThreshold = Math.max(0, details.taxableIncome - surchargeThreshold);
        const taxAtThreshold = surcharge + taxAfterRebate - incomeAboveThreshold;
        const cap = taxAtThreshold + incomeAboveThreshold;
        return (
            <Space direction="vertical" size={6} className="w-full">
                {header}
                <Text strong className="mt-1">
                    Marginal relief cap for the {thresholdLabel} band
                </Text>
                <LetterRow letter="C" label={`Tax at exactly ${thresholdLabel}`} value={taxAtThreshold} />
                <LetterRow letter="D" label={`Income earned above ${thresholdLabel}`} value={incomeAboveThreshold} />
                <ResultRow label="C + D" value={cap} />
                <TooltipNote>A + B is more than C + D, so the surcharge is trimmed to fit the cap.</TooltipNote>
                <Divider className="my-1" />
                <DetailRow label="Surcharge = (C + D) − A" value={fmt(surcharge)} strong />
                <TooltipFootnote>
                    Marginal relief saved {fmt(normalSurcharge - surcharge)}. Crossing {thresholdLabel} must never cost
                    more in extra tax than the extra income earned.
                </TooltipFootnote>
            </Space>
        );
    }

    return (
        <Space direction="vertical" size={6} className="w-full">
            {header}
            <Divider className="my-1" />
            <DetailRow label="Surcharge = B" value={fmt(surcharge)} strong />
            <TooltipFootnote>
                Income is far enough above {thresholdLabel} that the full {ratePercent}% applies — marginal relief only
                trims the surcharge just after crossing a band.
            </TooltipFootnote>
        </Space>
    );
};

const SurchargeInfoIcon = ({ details }: { details: SalaryProfileTdsDetails }) => (
    <Popover
        content={<SurchargeTooltipContent details={details} />}
        trigger="hover"
        placement="left"
        overlayInnerStyle={rebateInfoStyle}
    >
        <InfoCircleOutlined
            data-testid="surcharge-info"
            aria-label="Surcharge — how it is worked out and whether marginal relief applies"
            style={{ fontSize: 13, color: '#535862', cursor: 'help' }}
        />
    </Popover>
);

interface DetailRowProps {
    label: React.ReactNode;
    value: React.ReactNode;
    strong?: boolean;
    muted?: boolean;
    // For a label too long to sit beside its value without an ugly mid-wrap (e.g. one
    // naming a full date range) — label takes the full row, value sits right-aligned below.
    stacked?: boolean;
}

const DetailRow = ({ label, value, strong, muted, stacked }: DetailRowProps) => {
    const textStyle = muted ? { color: '#94A3B8' } : undefined;

    if (stacked) {
        return (
            <div style={{ width: '100%' }}>
                <Text style={textStyle} strong={strong}>
                    {label}
                </Text>
                <div style={{ width: '100%', textAlign: 'right' }}>
                    <Text style={textStyle} strong={strong}>
                        {value}
                    </Text>
                </div>
            </div>
        );
    }

    return (
        // columnGap keeps a long label (e.g. "Rebate = ₹60,750 − ₹5,000") from running
        // straight into its amount.
        <Row justify="space-between" wrap={false} style={{ columnGap: 16 }}>
            <Col flex="auto" style={{ minWidth: 0 }}>
                <Text style={textStyle} strong={strong}>
                    {label}
                </Text>
            </Col>
            <Col>
                <Text style={{ whiteSpace: 'nowrap', ...textStyle }} strong={strong}>
                    {value}
                </Text>
            </Col>
        </Row>
    );
};

const StepCard = ({ title, children }: { title: string; children: React.ReactNode }) => (
    <Card size="small" bordered className="rounded-2xl">
        <Space direction="vertical" className="w-full" size={8}>
            <Text strong>{title}</Text>
            {children}
        </Space>
    </Card>
);

interface TDSDetailsDrawerProps {
    open: boolean;
    onClose: () => void;
    details: SalaryProfileTdsDetails | null;
    loading?: boolean;
    // Needed for the "Previous employer this tax year" card's Add / Edit / confirm actions.
    employeeId?: string;
    month?: number;
    year?: number;
    // Reload the drawer (and whatever lists the page shows) after the card saves.
    onPreviousEmployerChanged?: () => void | Promise<void>;
}

const monthsLabel = (count: number) => `${count} month${count === 1 ? '' : 's'}`;

// "Nov 2026 – Mar 2027", or "Mar 2027" for a single month. month is 1-based, may overflow.
const monthRange = (month: number, year: number, count: number) => {
    const start = dayjs(new Date(year, month - 1, 1));
    if (count <= 1) return start.format('MMM YYYY');
    return `${start.format('MMM YYYY')} – ${start.add(count - 1, 'month').format('MMM YYYY')}`;
};

// Step 5's working line for the monthly rule the month was calculated under.
const step5WorkingLabel = ({
    plan,
    taxLeft,
    monthsLeft,
    leftPeriod,
    adjustLabel,
}: {
    plan: TdsPlan | null;
    taxLeft: number;
    monthsLeft: number;
    leftPeriod: string;
    adjustLabel: string;
}) => {
    const split = `Left to deduct ${fmt(taxLeft)} ÷ ${monthsLabel(monthsLeft)} (${leftPeriod})`;
    if (!plan || plan.rule !== 'MONTH') return split;
    if (monthsLeft <= 1) return `Left to deduct ${fmt(taxLeft)} — March closes the year`;
    if (plan.isAdjustMonth) {
        return `Left to deduct ${fmt(taxLeft)} − ${fmt(plan.figure)} × ${monthsLabel(monthsLeft - 1)} after this one (${adjustLabel} takes the difference)`;
    }
    return plan.recalculated
        ? `${split}, rounded to the rupee — this amount repeats until ${adjustLabel}`
        : `Same monthly amount as last month (${fmt(plan.figure)}); ${adjustLabel} takes the difference`;
};

// Stored as UTC midnight of the Indian date — read in UTC so no timezone shifts the day.
const utcDayLabel = (value: string | null | undefined) => {
    if (!value) return '';
    const d = new Date(value);
    return dayjs(new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate())).format('D MMM YYYY');
};

const TDSDetailsDrawer = ({
    open,
    onClose,
    details,
    loading,
    employeeId,
    month,
    year,
    onPreviousEmployerChanged,
}: TDSDetailsDrawerProps) => {
    // fy reads "2026-27". A New Tax Regime employee who joined in May or later of the tax
    // year is taxed from the joining month to March (joinerWindow); everyone else across
    // the full Apr–Mar year.
    const fyStartYear = details?.fy ? parseInt(details.fy.slice(0, 4), 10) : null;
    // Since the TDS calculation settings everyone else's month is also worked from the tax
    // still to deduct (yearWindow, April to March) — Steps 3 and 5 read both the same way;
    // only the joiner wording below is joiner-only.
    const isJoiner = !!details?.joinerWindow;
    const joiner = details?.joinerWindow || details?.yearWindow || null;
    const plan = details?.tdsPlan || null;
    // Step 4: Total Tax Payable to the paisa (tax + surcharge + cess), then the year's tax
    // as a rounding line under both settings — "Round to the nearest ₹10" drops the paise
    // first (Section 516, earlier 288B); "Exact amount" (and the Old regime) rounds to the
    // rupee. Rows saved before totalTaxBeforeRounding existed fall back to totalTax.
    const yearToTen = plan?.yearRounding === 'TEN';
    const totalTaxBeforeRounding = details?.totalTaxBeforeRounding || details?.totalTax || 0;
    const yearRoundingLabel = yearToTen
        ? `Paise dropped, then rounded to the nearest ₹10 (${taxRoundingSection(details?.fy)})`
        : 'Rounded to the nearest rupee';
    // Step 3: taxable income to the nearest ₹10 (Section 516, earlier 288A) — shown when the
    // rounding moved the figure.
    const incomeBeforeRounding = details?.taxableIncomeBeforeRounding;
    // Only under "Round to the nearest ₹10" (or the Old regime) — "Exact amount" keeps the
    // income with its paise, so the two figures match and no line shows.
    const incomeIsRounded =
        incomeBeforeRounding != null && Math.abs(incomeBeforeRounding - (details?.taxableIncome || 0)) >= 0.005;
    const assumedTds = joiner?.assumedTds || 0;
    const projectionPeriod = fyStartYear
        ? `Apr ${fyStartYear} – Mar ${fyStartYear + 1}`
        : '';
    const windowPeriod = joiner ? monthRange(joiner.fromMonth, joiner.fromYear, joiner.months) : '';
    // The month this working is for, and the months from it to March.
    const currentMonthIndex = joiner ? joiner.fromMonth + joiner.paidMonths : 0;
    const leftPeriod = joiner ? monthRange(currentMonthIndex, joiner.fromYear, joiner.monthsLeft) : '';
    const afterPeriod = joiner ? monthRange(currentMonthIndex + 1, joiner.fromYear, joiner.monthsAfter) : '';
    const previous = joiner?.previousEmployer || null;
    const previousName = previous?.employerName || 'the previous employer';
    const previousPeriod = previous ? `${utcDayLabel(previous.periodFrom)} – ${utcDayLabel(previous.periodTo)}` : '';
    const showsThisMonthApart = joiner ? Math.round(joiner.thisMonthSalary) !== Math.round(joiner.monthlySalary) : false;
    // "Less: TDS for the months before this month (4 months)" — those months may be worked
    // out but not yet marked as Paid, so the wording never says "paid" or "deducted".
    // In the joining month there is no earlier month: "(no earlier month)". With a previous
    // employer recorded it reads "TDS here for the months before this month (…) and by …".
    const monthsBeforeCount =
        joiner && joiner.paidMonths > 0 ? monthsLabel(joiner.paidMonths) : 'no earlier month';
    const monthsBeforeText = `TDS ${previous ? 'here ' : ''}for the months before this month (${monthsBeforeCount})`;
    const tdsSection = salaryTdsSection(details?.fy);
    // "Oct 2026 – Mar 2027 (6 months)" for a joiner, otherwise the full year.
    let calculatedFor = '';
    if (isJoiner && joiner) calculatedFor = `${windowPeriod} (${monthsLabel(joiner.months)})`;
    else if (projectionPeriod) calculatedFor = `${projectionPeriod} (12 months)`;
    let totalTaxLabel = 'Total Tax Payable';
    if (isJoiner) totalTaxLabel = `Total Tax Payable (FY ${details?.fy})`;
    else if (projectionPeriod) totalTaxLabel = `Total Tax Payable (${projectionPeriod})`;
    // Step 5 states the monthly rule in use.
    const adjustLabel =
        plan?.adjustKey != null
            ? `${MONTH_NAMES[((plan.adjustKey - 1) % 12 + 12) % 12]} ${Math.floor((plan.adjustKey - 1) / 12)}`
            : '';
    let monthlyRuleText = '';
    if (plan?.rule === 'AUTO') {
        monthlyRuleText = 'Monthly TDS: adjusted automatically — tax still to deduct ÷ months left, rounded to the rupee. March takes what is left.';
    } else if (plan?.rule === 'MONTH') {
        monthlyRuleText = `Monthly TDS: rounded to the nearest rupee — the same amount each month, with ${adjustLabel} taking the difference. March closes anything that arises after it.`;
    }
    const card = details?.previousEmployer || null;

    return (
        <DrawerModal
            open={open}
            handleCancel={onClose}
            modalTitle="TDS Details"
            closeIcon
        >
            {loading || !details ? (
                <Skeleton active paragraph={{ rows: 10 }} />
            ) : (
                <Space direction="vertical" className="w-full" size={20}>
                    <Space direction="vertical" className="w-full" size={12}>
                        <Title level={5}>Employee Details</Title>
                        <DetailRow label="Name" value={details.employeeName} />
                        <DetailRow label="Email" value={details.employeeEmail} />
                        <DetailRow label="Tax Regime" value={details.taxRegime} />
                        <DetailRow label="TDS Frequency" value={details.tdsFrequency} />
                        {details.dateOfJoin ? (
                            <DetailRow label="Date of Joining" value={dayjs(details.dateOfJoin).format('D MMM YYYY')} />
                        ) : null}
                        {calculatedFor ? <DetailRow label="TDS calculated for" value={calculatedFor} strong /> : null}
                        {isJoiner && joiner && (
                            <Text className="text-sm" style={{ color: MUTED }} data-testid="joiner-note">
                                {previous
                                    ? "Joined during this financial year. The previous employer's salary below is counted in the year's tax, and the TDS deducted there is credited."
                                    : `Joined during this financial year — TDS here covers only the salary this company pays, from ${dayjs(new Date(joiner.fromYear, joiner.fromMonth - 1, 1)).format('MMM YYYY')} to Mar ${fyStartYear !== null ? fyStartYear + 1 : ''}.`}
                            </Text>
                        )}
                    </Space>

                    {card && employeeId && month && year ? (
                        <PreviousEmployerCard
                            card={card}
                            employeeId={employeeId}
                            employeeName={details.employeeName}
                            month={month}
                            year={year}
                            onChanged={async () => {
                                await onPreviousEmployerChanged?.();
                            }}
                        />
                    ) : null}

                    <StepCard title="Step 1 — This month's earnings">
                        <DetailRow label="Monthly salary (from the salary structure)" value={fmt(details.monthlySalary)} />
                        {/* Already inside the figures above and below: one-time pay of the month under its own name (a bonus or incentive
                            shows its Name, or its type when the Name is blank); taxed this month. */}
                        {(details.oneTimeEarnings || []).map((line, index) => (
                            <DetailRow
                                key={`${line.componentName}-${index}`}
                                label={`Includes ${line.componentName} (one-time, taxed this month)`}
                                value={fmt(line.amount)}
                            />
                        ))}
                        <DetailRow label="Gross paid this month" value={fmt(details.grossThisMonth)} strong />
                    </StepCard>

                    <StepCard title="Step 2 — Yearly exemptions">
                        <DetailRow label="Standard deduction" value={fmt(details.standardDeduction)} />
                        <DetailRow
                            label={
                                isJoiner && joiner
                                    ? `Total exemptions (about ${fmt(details.exemptions / joiner.months)} a month over ${monthsLabel(joiner.months)})`
                                    : `Total exemptions (${fmt(details.exemptions / 12)} per month)`
                            }
                            value={fmt(details.exemptions)}
                            strong
                        />
                    </StepCard>

                    <StepCard title="Step 3 — Taxable income">
                        {/* Period intentionally omitted here (unlike Step 4/5's totals) — it's
                            already stated once, right above, in "TDS calculated for", and
                            repeating it made this label too long to fit beside its value
                            without wrapping mid-sentence.
                            NOTE: shows monthlySalary × 12 literally, per explicit request — for a
                            month with a one-time payment (arrears/bonus/etc.) folded into
                            monthlySalary, this will overstate the true annual figure and will not
                            match "Annual taxable income" below, which is correctly derived from
                            the real grossAnnual regardless. */}
                        {joiner ? (
                            // Joiner: salary already paid here + this month + the months left
                            // to March (+ the previous employer's salary), as the engine summed it.
                            <>
                                {joiner.paidMonths > 0 && (
                                    // Not "paid" — the earlier months may not be marked as Paid yet.
                                    <DetailRow label="Salary before this month" value={fmt(joiner.priorGross)} />
                                )}
                                {showsThisMonthApart ? (
                                    <>
                                        <DetailRow
                                            label={`This month (${monthRange(currentMonthIndex, joiner.fromYear, 1)})`}
                                            value={fmt(joiner.thisMonthSalary)}
                                        />
                                        {joiner.monthsAfter > 0 && (
                                            <DetailRow
                                                label={`The months after: ${fmt(joiner.monthlySalary)} × ${monthsLabel(joiner.monthsAfter)} (${afterPeriod})`}
                                                // The rest of salaryHere, so Step 3 adds up to the paisa.
                                                value={fmt(joiner.salaryHere - joiner.priorGross - joiner.thisMonthSalary)}
                                            />
                                        )}
                                    </>
                                ) : (
                                    <DetailRow
                                        label={`This month and the months after: ${fmt(joiner.monthlySalary)} × ${monthsLabel(joiner.monthsLeft)} (${leftPeriod})`}
                                        // The rest of salaryHere, so Step 3 adds up to the paisa.
                                        value={fmt(joiner.salaryHere - joiner.priorGross)}
                                    />
                                )}
                                {previous && (
                                    <>
                                        <DetailRow label="Salary here" value={fmt(joiner.salaryHere)} />
                                        <DetailRow
                                            label={`Salary at ${previousName} (${previousPeriod}, Form 12B)`}
                                            value={`+ ${fmt(previous.salary)}`}
                                        />
                                    </>
                                )}
                                <DetailRow label="Salary for the year" value={fmt(details.grossAnnual)} />
                            </>
                        ) : (
                            <DetailRow
                                label={`Salary for the year: ${fmt(details.monthlySalary)} × 12 months`}
                                // Rounded to the rupee — ₹1,06,666.67 × 12 is ₹12,80,000.04, and the
                                // engine's taxable income below is already whole rupees, so an
                                // unrounded figure here made the subtraction look off by paise.
                                value={fmt(Math.round(details.monthlySalary * 12))}
                            />
                        )}
                        <DetailRow label="Less: yearly exemptions" value={`− ${fmt(details.exemptions)}`} />
                        {incomeIsRounded ? (
                            <>
                                <DetailRow label="Annual taxable income" value={fmt(incomeBeforeRounding || 0)} />
                                <DetailRow
                                    label={`Rounded to the nearest ₹10 (${incomeRoundingSection(details.fy)})`}
                                    value={fmt(details.taxableIncome)}
                                    strong
                                />
                            </>
                        ) : (
                            <DetailRow label="Annual taxable income" value={fmt(details.taxableIncome)} strong />
                        )}
                    </StepCard>

                    <StepCard title="Step 4 — Tax on that income (slab by slab)">
                        <Card size="small" bordered className="rounded-xl bg-[#F8FAFC]">
                            <Space direction="vertical" className="w-full" size={6}>
                                {details.slabBreakdown.map(slab => (
                                    <DetailRow
                                        key={`${slab.from}-${slab.to}-${slab.rate}`}
                                        label={
                                            slab.to != null
                                                ? `${formatLakh(slab.from)}–${formatLakh(slab.to)} @${slab.rate}%`
                                                : `Above ${formatLakh(slab.from)} @${slab.rate}%`
                                        }
                                        value={`= ${fmt(slab.tax)}`}
                                    />
                                ))}
                            </Space>
                        </Card>
                        <DetailRow label="Total slab tax" value={`= ${fmt(details.taxBeforeRebate)}`} strong />
                        <DetailRow
                            label={
                                <Space size={4}>
                                    <span>{rebateRowLabel(details.taxRegime, details.marginalRelief, details.fy)}</span>
                                    <RebateInfoIcon details={details} />
                                </Space>
                            }
                            value={`− ${fmt(details.totalRebate)}`}
                            muted={details.totalRebate === 0}
                        />
                        <DetailRow
                            label={
                                <Space size={4}>
                                    <span>Add: Surcharge (taxable income above ₹50L)</span>
                                    <SurchargeInfoIcon details={details} />
                                </Space>
                            }
                            value={`+ ${fmt(details.surcharge)}`}
                            muted={details.surcharge === 0}
                        />
                        <DetailRow
                            label={`Add: Health & Education Cess — 4% of ${fmt(details.taxBeforeRebate - details.totalRebate + details.surcharge)}`}
                            value={`+ ${fmt(details.cess)}`}
                        />
                        <DetailRow label={totalTaxLabel} value={fmt(totalTaxBeforeRounding)} />
                        <DetailRow label={yearRoundingLabel} value={fmt(details.totalTax)} strong />
                    </StepCard>

                    <StepCard title="Step 5 — This month's TDS">
                        {joiner ? (
                            // Joiner: the year's tax less what was already deducted (here and by
                            // the previous employer), spread over this month and the rest to March.
                            <>
                                <DetailRow label="Tax for the year" value={fmt(details.totalTax)} />
                                <DetailRow
                                    label={
                                        previous
                                            ? `Less: ${monthsBeforeText} and by ${previousName} (₹ ${formatNumberWithLocalStringWithoutDecimalPoint(previous.tds)})`
                                            : `Less: ${monthsBeforeText}`
                                    }
                                    value={`− ${fmt(joiner.priorTds + (previous?.tds || 0))}`}
                                    muted={joiner.priorTds + (previous?.tds || 0) === 0}
                                />
                                {assumedTds > 0 ? (
                                    <DetailRow
                                        label={`Less: ${monthsLabel(joiner.missingMonths || 0)} not run on this payroll, counted at the year's tax ÷ 12`}
                                        value={`− ${fmt(assumedTds)}`}
                                    />
                                ) : null}
                                <DetailRow
                                    label={step5WorkingLabel({ plan, taxLeft: joiner.taxLeft, monthsLeft: joiner.monthsLeft, leftPeriod, adjustLabel })}
                                    value={fmt(joiner.tdsBeforeNetPayLimit ?? details.tdsMonthly)}
                                />
                                {joiner.notDeductedThisMonth ? (
                                    <>
                                        <DetailRow
                                            label="Limited to this month's net pay"
                                            value={`− ${fmt(joiner.notDeductedThisMonth)}`}
                                        />
                                        <Text className="text-xs" style={{ color: MUTED }} data-testid="tds-net-pay-limit">
                                            {joiner.monthsAfter > 0
                                                ? `TDS under ${tdsSection} cannot take net pay below ₹0. The ${fmt(joiner.notDeductedThisMonth)} not deducted this month is spread over the months after.`
                                                : `TDS under ${tdsSection} cannot take net pay below ₹0. The ${fmt(joiner.notDeductedThisMonth)} not deducted is left for the employee to pay with their tax return.`}
                                        </Text>
                                    </>
                                ) : null}
                            </>
                        ) : (
                            // No special case for a month with a one-off (arrears/bonus/etc.) — it's
                            // already folded into the complete projected annual income Step 3/4
                            // worked from, so the annual tax above already reflects it, and this is
                            // always simply that annual tax spread evenly across the year.
                            <DetailRow
                                label={
                                    projectionPeriod
                                        ? `Tax on salary ${fmt(details.totalTax)} ÷ 12 months (${projectionPeriod})`
                                        : `Tax on salary ${fmt(details.totalTax)} ÷ 12 months`
                                }
                                value={fmt(details.tdsMonthly)}
                            />
                        )}
                        <DetailRow label="Monthly TDS Deduction" value={fmt(details.tdsMonthly)} strong />
                        {monthlyRuleText ? (
                            <Text className="text-xs" style={{ color: MUTED }} data-testid="tds-monthly-rule-note">
                                {monthlyRuleText}
                            </Text>
                        ) : null}
                    </StepCard>
                </Space>
            )}
        </DrawerModal>
    );
};

export default TDSDetailsDrawer;
