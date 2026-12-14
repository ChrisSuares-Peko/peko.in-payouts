import React from 'react';

import { Empty, Flex, Typography } from 'antd';
import dayjs from 'dayjs';

import { formatNumberWithLocalStringWithoutDecimalPoint, roundMoney } from '@utils/priceFormat';

import { SalaryRevisionHistoryEntry } from '../../../api/organizationSettings/index';

const { Text } = Typography;

const BORDER = '#E2E8F0';
const SECTION_BG = '#F8FAFC';

const fmtRupees = (amount: number) =>
    `₹ ${formatNumberWithLocalStringWithoutDecimalPoint(roundMoney(amount))}`;

// Arrears status comes from the backend as a plain enum string (e.g. "PENDING") — display
// only, never re-used as a value, so title-casing it here doesn't affect any comparison
// logic elsewhere.
const titleCase = (value: string) => value.charAt(0).toUpperCase() + value.slice(1).toLowerCase();

const percentChange = (previous: number | null, current: number) => {
    if (!previous) return null;
    const pct = ((current - previous) / previous) * 100;
    const sign = pct >= 0 ? '+' : '';
    // Number() drops a trailing ".0" (15.0 → 15) but keeps a real decimal (15.3 → 15.3).
    return `${sign}${Number(pct.toFixed(1))}%`;
};

interface RevisionHistorySectionProps {
    entries: SalaryRevisionHistoryEntry[];
    isLoading?: boolean;
    // versionId: Undo on a CTC revision listed under company rule changes; omitted for the latest entry.
    onUndoLatest?: (versionId?: string) => void;
    undoLoading?: boolean;
}

// Mirrors reviseSalary.js's isRuleChangeEntry — a company rule change kept the CTC (within
// ₹1/month), e.g. "DA added: 10% of Basic" or a company Basic rule change.
const CTC_UNCHANGED_TOLERANCE = 12;
const isRuleChangeEntry = (entry: SalaryRevisionHistoryEntry) =>
    entry.previousAnnualCTC != null &&
    Math.abs(entry.annualCTC - entry.previousAnnualCTC) < CTC_UNCHANGED_TOLERANCE;

// The CTC revision right under company rule changes (they're listed first, being dated
// later) — Undo there reverts that revision and the rule changes stay. -1 when there is none.
const revisionUnderRuleChangesIndex = (entries: SalaryRevisionHistoryEntry[]) => {
    const firstNonRuleChange = entries.findIndex(entry => !isRuleChangeEntry(entry));
    return firstNonRuleChange > 0 ? firstNonRuleChange : -1;
};

const RevisionHistorySection = ({
    entries,
    isLoading,
    onUndoLatest,
    undoLoading,
}: RevisionHistorySectionProps) => {
    if (isLoading) return null;
    const underRuleChangesIndex = revisionUnderRuleChangesIndex(entries);

    return (
        <div
            className="mt-6"
            style={{ border: `1px solid ${BORDER}`, borderRadius: 12, overflow: 'hidden' }}
        >
            <Flex
                align="center"
                justify="space-between"
                className="px-4"
                style={{
                    background: SECTION_BG,
                    borderBottom: `1px solid ${BORDER}`,
                    paddingTop: 8,
                    paddingBottom: 8,
                    minHeight: 44,
                }}
            >
                <Text className="font-medium text-sm" style={{ color: '#181D27' }}>
                    Revision History
                </Text>
            </Flex>
            {entries.length === 0 ? (
                <Flex justify="center" className="py-6">
                    <Empty description="No revisions yet" image={Empty.PRESENTED_IMAGE_SIMPLE} />
                </Flex>
            ) : (
                <div className="divide-y divide-[#F1F5F9]">
                    {entries.map((entry, index) => {
                        // Same CTC before and after, e.g. a company Basic rule change.
                        const ctcUnchanged = entry.previousAnnualCTC === entry.annualCTC;
                        const pct = ctcUnchanged
                            ? null
                            : percentChange(entry.previousAnnualCTC, entry.annualCTC);
                        const subtitleParts = [
                            `From ${dayjs(entry.effectiveFrom).format('D MMM YYYY')}`,
                            entry.reason,
                        ].filter(Boolean);

                        return (
                            <Flex
                                key={entry.id}
                                justify="space-between"
                                align="center"
                                className="px-4 py-3"
                            >
                                <Flex vertical style={{ gap: 2 }}>
                                    <Text className="text-sm font-medium">
                                        {entry.previousAnnualCTC && !ctcUnchanged
                                            ? `${fmtRupees(entry.previousAnnualCTC)} → `
                                            : ''}
                                        {fmtRupees(entry.annualCTC)}
                                        {ctcUnchanged && (
                                            <span style={{ color: '#535862' }}>
                                                &nbsp;&nbsp;(CTC unchanged)
                                            </span>
                                        )}
                                        {pct && (
                                            <span style={{ color: '#535862' }}>
                                                &nbsp;&nbsp;({pct})
                                            </span>
                                        )}
                                    </Text>
                                    <Text className="text-xs" style={{ color: '#535862' }}>
                                        {subtitleParts.join(' · ')}
                                    </Text>
                                    {entry.arrears && (
                                        <Text className="text-xs" style={{ color: '#D97706' }}>
                                            Arrears: {fmtRupees(entry.arrears.amount)} paid with{' '}
                                            {entry.arrears.payoutMonth}/{entry.arrears.payoutYear} (
                                            {titleCase(entry.arrears.status)})
                                        </Text>
                                    )}
                                </Flex>
                                <Flex vertical align="flex-end" style={{ gap: 2 }}>
                                    <Text className="text-xs" style={{ color: '#94A3B8' }}>
                                        {dayjs(entry.createdAt).format('D/M/YYYY')}
                                    </Text>
                                    {/* An initial-hire entry (no previousAnnualCTC) has nothing to undo
                                    back to — the backend refuses it outright, so don't offer it here.
                                    A company Basic rule change is read-only too: HR reverses it by
                                    changing the rule again in HR Settings. */}
                                    {((index === 0 &&
                                        entry.previousAnnualCTC != null &&
                                        !entry.previousBasicRule) ||
                                        index === underRuleChangesIndex) &&
                                        onUndoLatest && (
                                            <Text
                                                className="text-xs"
                                                style={{
                                                    color: '#FF4F4F',
                                                    cursor: 'pointer',
                                                    opacity: undoLoading ? 0.5 : 1,
                                                }}
                                                onClick={() =>
                                                    !undoLoading &&
                                                    onUndoLatest(index === 0 ? undefined : entry.id)
                                                }
                                            >
                                                Undo
                                            </Text>
                                        )}
                                </Flex>
                            </Flex>
                        );
                    })}
                </div>
            )}
        </div>
    );
};

export default RevisionHistorySection;
