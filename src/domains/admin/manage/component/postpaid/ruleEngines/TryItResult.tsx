import { ReactNode } from 'react';

import { Flex, Progress, Typography } from 'antd';

import { StatusTag } from '@components/molecular/statusTag';
import whitelabel from '@src/whitelabel';

import { RuleEngineStep, RuleEngineTestResult } from '../../../types/postpaid/ruleEngines';
import { formatMoney } from '../../../utils/postpaid/money';
import { DECISION_META, EFFECT_META, MAX_SCORE } from '../../../utils/postpaid/ruleEngineForm';

const { Text } = Typography;

const GUARDRAIL_TEXT: Record<string, string> = {
    maxLimit: 'Maximum limit',
    maxPctOfMonthlyVolume: 'Share of monthly spend',
    minLimit: 'Minimum limit',
};

export const ruleLine = (steps: RuleEngineStep[]) => {
    const rules = steps.filter(step => step.kind === 'rule');
    if (!rules.length) return 'None applied';
    return rules
        .map(step =>
            step.review
                ? `${step.label} (second approval)`
                : `${step.label} (${EFFECT_META[step.effect ?? 'cap'].label.toLowerCase()})`
        )
        .join(', ');
};

export const guardrailLine = (steps: RuleEngineStep[]) => {
    const guardrails = steps.filter(step => step.kind === 'guardrail');
    if (!guardrails.length) return 'None applied';
    return guardrails
        .map(
            step =>
                `${GUARDRAIL_TEXT[step.guardrail ?? ''] ?? step.guardrail} → ${formatMoney(step.limit)}`
        )
        .join(', ');
};

export const limitTagOf = (result: RuleEngineTestResult) => {
    if (result.decision === 'autoApproved')
        return { tone: 'success' as const, label: 'Within ops limit' };
    if (result.decision !== 'needsApproval') return null;
    const review = result.steps.some(step => step.kind === 'rule' && step.review);
    return review
        ? { tone: 'warning' as const, label: 'Second approval' }
        : { tone: 'warning' as const, label: 'Above ops limit' };
};

const Line = ({ label, value, tag }: { label: string; value: string; tag?: ReactNode }) => (
    <Flex
        justify="space-between"
        gap={12}
        className="border-t border-borderDivider py-2 first:border-t-0"
    >
        <Text className="text-sm text-textBody">{label}</Text>
        <Flex align="center" gap={8}>
            {tag}
            <Text className="text-right text-sm font-medium text-textHeadings">{value}</Text>
        </Flex>
    </Flex>
);

const TryItResult = ({ result }: { result: RuleEngineTestResult }) => {
    const decision = DECISION_META[result.decision];
    const tier = result.steps.find(step => step.kind === 'tier');
    const limitTag = limitTagOf(result);
    return (
        <Flex vertical gap={8} className="rounded-xl bg-bgLightGray p-3">
            <Flex align="center" gap={12}>
                <Progress
                    type="circle"
                    size={56}
                    percent={result.score}
                    strokeColor={whitelabel.colors.primary}
                    format={() => (
                        <Text className="text-sm font-semibold text-textHeadings">
                            {result.score}
                        </Text>
                    )}
                />
                <Flex vertical gap={2}>
                    <Text className="text-sm text-textBody">
                        Score {result.score} of {MAX_SCORE}
                    </Text>
                    <StatusTag tone={decision.tone} label={decision.label} className="w-fit" />
                </Flex>
            </Flex>
            <Flex vertical>
                <Line
                    label="Tier"
                    value={`${result.tier}${tier?.limit !== undefined ? ` · ${formatMoney(tier.limit)}` : ''}`}
                />
                <Line label="Rules" value={ruleLine(result.steps)} />
                <Line label="Guardrail" value={guardrailLine(result.steps)} />
                <Line
                    label="Limit"
                    value={formatMoney(result.limit)}
                    tag={
                        limitTag && (
                            <StatusTag
                                tone={limitTag.tone}
                                dot={false}
                                label={limitTag.label}
                                className="!h-5 !px-2"
                            />
                        )
                    }
                />
            </Flex>
        </Flex>
    );
};

export default TryItResult;
