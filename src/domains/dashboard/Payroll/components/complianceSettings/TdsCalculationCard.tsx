import React, { useEffect, useMemo, useState } from 'react';

import { Button, Col, Flex, Modal, Radio, Row, Select, Skeleton, Typography } from 'antd';

import { formatNumberWithLocalStringWithoutDecimalPoint } from '@utils/priceFormat';

import useTdsCalculationApi from '../../hooks/complianceSettings/useTdsCalculationApi';
import { TdsCalculationPayload } from '../../types/complianceSettings/complianceSettingsType';
import { MONTH_NAMES, SAMPLE_YEAR_TAX, sampleSchedule } from '../../utils/tds/tdsSchedule';

const { Text } = Typography;

const BORDER = '1px solid rgb(226, 232, 240)';
const HEADING = 'rgb(24, 29, 39)';
const MUTED = 'rgb(83, 88, 98)';
const ADJUSTED = 'rgb(180, 35, 24)';

const fmt = (amount: number) => `₹${formatNumberWithLocalStringWithoutDecimalPoint(Math.round(amount || 0))}`;

const cell: React.CSSProperties = {
    padding: '6px 10px',
    textAlign: 'right',
    whiteSpace: 'nowrap',
    fontVariantNumeric: 'tabular-nums',
};
const headCell: React.CSSProperties = {
    ...cell,
    whiteSpace: 'normal',
    verticalAlign: 'bottom',
    fontWeight: 500,
    color: MUTED,
    background: 'rgb(248, 250, 252)',
    borderBottom: BORDER,
};

type Explanation = { about: string; options: { name: string; text: string }[] };

const YEAR_EXPLANATION: Explanation = {
    about: "The total income tax worked out on an employee's salary for the tax year. The monthly TDS is deducted from this amount.",
    options: [
        {
            name: 'Exact amount',
            text: 'Nothing is rounded to ₹10. The tax is rounded to the nearest rupee: ₹1,30,894.40 becomes ₹1,30,894.',
        },
        {
            name: 'Round to the nearest ₹10',
            text: 'Taxable income and the tax are both rounded to the nearest ₹10 (Section 516 of the Income-tax Act): ₹1,30,894.40 becomes ₹1,30,890.',
        },
    ],
};

const MONTHLY_EXPLANATION: Explanation = {
    about: 'How the tax for the year is spread over the salary months. The total deducted in the year is the same either way.',
    options: [
        {
            name: 'Adjust automatically',
            text: 'Every month, the tax still to deduct is divided by the months left. The TDS can differ by ₹1 from one month to the next.',
        },
        {
            name: 'Round to nearest rupee, adjust in a month you choose',
            text: 'The same TDS every month. The month you choose takes the small difference left by rounding.',
        },
    ],
};

// Options on the left, explanation panel on the right. Both boxes use the same column sizes so
// the two panels line up; when the box is too narrow, the panel wraps below at full width.
const Question: React.FC<{ title: string; explanation: Explanation; testId: string; children: React.ReactNode }> = ({
    title,
    explanation,
    testId,
    children,
}) => (
    <Flex wrap gap={16} style={{ border: BORDER, borderRadius: 10, padding: '14px 16px' }}>
        <div style={{ flex: '0 1 400px', minWidth: 0 }}>
            <Text className="text-sm font-medium mb-3 block" style={{ color: HEADING }}>
                {title}
            </Text>
            {children}
        </div>
        <Flex
            vertical
            gap={8}
            data-testid={testId}
            style={{
                flex: '1 1 260px',
                minWidth: 0,
                background: 'rgb(248, 250, 252)',
                borderRadius: 8,
                padding: '10px 12px',
            }}
        >
            <Text className="text-xs" style={{ color: MUTED }}>
                {explanation.about}
            </Text>
            {explanation.options.map(option => (
                <div key={option.name}>
                    <Text strong className="text-xs block" style={{ color: HEADING }}>
                        {option.name}
                    </Text>
                    <Text className="text-xs" style={{ color: MUTED }}>
                        {option.text}
                    </Text>
                </div>
            ))}
        </Flex>
    </Flex>
);

// Compliance Settings > TDS > TDS calculation — how the year's tax is rounded and how the
// monthly TDS adds up to it. The sample on the right follows the selection before saving.
const TdsCalculationCard: React.FC = () => {
    const { calculation, loading, saving, saveCalculation } = useTdsCalculationApi();
    const [draft, setDraft] = useState<TdsCalculationPayload>({
        yearRounding: 'EXACT',
        monthlyRule: 'AUTO',
        adjustMonth: 3,
    });

    useEffect(() => {
        if (calculation) {
            setDraft({
                yearRounding: calculation.yearRounding,
                monthlyRule: calculation.monthlyRule,
                adjustMonth: calculation.adjustMonth,
            });
        }
    }, [calculation]);

    const isDirty =
        !!calculation &&
        (draft.yearRounding !== calculation.yearRounding ||
            draft.monthlyRule !== calculation.monthlyRule ||
            (draft.monthlyRule === 'MONTH' && draft.adjustMonth !== calculation.adjustMonth));

    const monthOptions = useMemo(() => {
        const options = (calculation?.adjustMonthOptions || []).map(o => ({ value: o.month, label: o.label }));
        // A saved month that can no longer be chosen (e.g. already paid) still shows as selected.
        if (calculation && !options.some(o => o.value === calculation.adjustMonth)) {
            options.unshift({ value: calculation.adjustMonth, label: calculation.adjustMonthLabel, disabled: true } as any);
        }
        return options;
    }, [calculation]);

    const sample = useMemo(() => sampleSchedule(SAMPLE_YEAR_TAX, draft), [draft]);
    const usualTds = sample.rows[0]?.tds;

    const ruleText =
        draft.monthlyRule === 'AUTO'
            ? 'Each month: tax still to deduct ÷ months left, rounded to the rupee.'
            : `April: tax for the year ÷ 12, rounded to the rupee. The same figure repeats, and ${MONTH_NAMES[draft.adjustMonth - 1]} takes ${draft.adjustMonth === 3 ? 'what is left' : 'the difference'}.`;

    const onSave = () => {
        const yearText =
            draft.yearRounding === 'TEN'
                ? "taxable income and the year's tax rounded to the nearest ₹10"
                : "the year's exact tax, with no ₹10 rounding";
        const monthlyText =
            draft.monthlyRule === 'AUTO'
                ? 'monthly TDS adjusted automatically'
                : `monthly TDS rounded to the nearest rupee and adjusted in ${MONTH_NAMES[draft.adjustMonth - 1]}`;
        Modal.confirm({
            title: 'Save TDS calculation?',
            content: `TDS will use ${yearText}, with ${monthlyText}. This applies to every salary not yet marked as Paid. Paid salaries do not change.`,
            okText: 'Save',
            okButtonProps: { danger: true },
            cancelText: 'Cancel',
            onOk: () => saveCalculation(draft),
        });
    };

    if (loading && !calculation) return <Skeleton active />;

    return (
        <div
            className="mt-2"
            data-testid="tds-calculation-card"
            style={{ border: BORDER, borderRadius: 12, background: '#fff', overflow: 'hidden' }}
        >
            <Flex vertical gap={2} className="px-5 py-3" style={{ background: 'rgb(248, 250, 252)', borderBottom: BORDER }}>
                <Text className="text-sm font-medium" style={{ color: HEADING }}>
                    TDS calculation
                </Text>
                <Text className="text-xs" data-testid="tds-calculation-intro" style={{ color: MUTED }}>
                    How an employee&apos;s income tax for the year is rounded, and how it is deducted from the monthly
                    salaries. The sample calculation follows your choices.
                </Text>
            </Flex>
            <Row gutter={24} className="px-5 py-4" style={{ rowGap: 20 }}>
                <Col xs={24} md={16}>
                    <Flex vertical gap={16}>
                        <Question
                            title="Tax for the year"
                            explanation={YEAR_EXPLANATION}
                            testId="tds-year-rounding-help"
                        >
                            <Radio.Group
                                data-testid="tds-year-rounding"
                                name="tdsYearRounding"
                                value={draft.yearRounding}
                                onChange={e => setDraft(d => ({ ...d, yearRounding: e.target.value }))}
                            >
                                <Flex vertical gap={10}>
                                    <Radio value="EXACT">Exact amount</Radio>
                                    <Radio value="TEN">Round to the nearest ₹10</Radio>
                                </Flex>
                            </Radio.Group>
                        </Question>

                        <Question
                            title="Monthly TDS"
                            explanation={MONTHLY_EXPLANATION}
                            testId="tds-monthly-rule-help"
                        >
                            <Radio.Group
                                data-testid="tds-monthly-rule"
                                name="tdsMonthlyRule"
                                value={draft.monthlyRule}
                                onChange={e => setDraft(d => ({ ...d, monthlyRule: e.target.value }))}
                            >
                                <Flex vertical gap={10}>
                                    <Radio value="AUTO">Adjust automatically</Radio>
                                    <Flex wrap align="center" gap={4}>
                                        <Radio value="MONTH">Round to nearest rupee, adjust in</Radio>
                                        <Select
                                            size="small"
                                            aria-label="Month the difference is adjusted in"
                                            data-testid="tds-adjust-month"
                                            style={{ minWidth: 150 }}
                                            disabled={draft.monthlyRule !== 'MONTH'}
                                            value={draft.adjustMonth}
                                            options={monthOptions}
                                            onChange={value => setDraft(d => ({ ...d, adjustMonth: value }))}
                                        />
                                    </Flex>
                                </Flex>
                            </Radio.Group>
                        </Question>

                        <Flex>
                            <Button
                                data-testid="tds-calculation-save"
                                type="primary"
                                danger
                                className="px-4"
                                disabled={!isDirty}
                                loading={saving}
                                onClick={onSave}
                            >
                                Save
                            </Button>
                        </Flex>
                    </Flex>
                </Col>

                <Col xs={24} md={8}>
                    <div
                        data-testid="tds-sample"
                        style={{ border: BORDER, borderRadius: 10, background: '#fff', overflow: 'hidden' }}
                    >
                        <Flex vertical gap={4} className="px-4 py-3" style={{ borderBottom: BORDER }}>
                            <Text className="text-sm font-medium" style={{ color: HEADING }}>
                                Sample calculation
                            </Text>
                            <Flex justify="space-between" gap={12}>
                                <Text className="text-xs" style={{ color: MUTED }}>
                                    Example tax for the year
                                </Text>
                                <Text className="text-xs" style={{ fontVariantNumeric: 'tabular-nums' }}>
                                    {fmt(sample.yearTax)}
                                </Text>
                            </Flex>
                            <Text className="text-xs" data-testid="tds-sample-rule" style={{ color: MUTED }}>
                                {ruleText}
                            </Text>
                        </Flex>
                        <div style={{ overflowX: 'auto' }}>
                            <table
                                data-testid="tds-sample-table"
                                style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}
                            >
                                <thead>
                                    <tr>
                                        <th style={{ ...headCell, textAlign: 'left' }}>Month</th>
                                        <th style={headCell}>Tax still to deduct</th>
                                        <th style={headCell}>Months left</th>
                                        <th style={headCell}>TDS</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {sample.rows.map(row => {
                                        const adjusted = row.tds !== usualTds;
                                        return (
                                            <tr key={row.month} style={{ borderBottom: '1px solid rgb(241, 245, 249)' }}>
                                                <td style={{ ...cell, textAlign: 'left' }}>{MONTH_NAMES[row.month - 1]}</td>
                                                <td style={cell}>{fmt(row.taxLeft)}</td>
                                                <td style={cell}>{row.monthsLeft}</td>
                                                <td
                                                    style={{
                                                        ...cell,
                                                        fontWeight: adjusted ? 600 : 400,
                                                        color: adjusted ? ADJUSTED : HEADING,
                                                    }}
                                                >
                                                    {fmt(row.tds)}
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                                <tfoot>
                                    <tr style={{ background: 'rgb(248, 250, 252)' }}>
                                        <td style={{ ...cell, textAlign: 'left', fontWeight: 600 }}>Total</td>
                                        <td style={cell} />
                                        <td style={cell} />
                                        <td data-testid="tds-sample-total" style={{ ...cell, fontWeight: 600 }}>
                                            {fmt(sample.total)}
                                        </td>
                                    </tr>
                                </tfoot>
                            </table>
                        </div>
                    </div>
                </Col>
            </Row>
        </div>
    );
};

export default TdsCalculationCard;
