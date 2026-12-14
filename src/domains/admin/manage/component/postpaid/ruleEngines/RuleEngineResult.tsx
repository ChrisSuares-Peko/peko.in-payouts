import { Col, Flex, Progress, Row, Statistic, Table, Typography } from 'antd';

import { StatusTag } from '@components/molecular/statusTag';
import whitelabel from '@src/whitelabel';

import { STEP_KIND_TONE } from './sectionIcons';
import { RuleEngineStep, RuleEngineTestResult } from '../../../types/postpaid/ruleEngines';
import { formatMoney } from '../../../utils/postpaid/money';
import { DECISION_META, EFFECT_META, MAX_SCORE } from '../../../utils/postpaid/ruleEngineForm';

type RuleEngineResultProps = {
    result: RuleEngineTestResult;
};

const valueText = (value: unknown) => {
    if (value === null || value === undefined || value === '') return 'no answer';
    if (Array.isArray(value)) return value.length ? value.join(', ') : 'none';
    return String(value);
};

export const describeStep = (step: RuleEngineStep) => {
    if (step.kind === 'score') {
        const matched = step.level
            ? `${step.level} · ${step.levelPoints}/${step.maxPoints} points`
            : 'no level matched';
        return `${step.label}: ${valueText(step.value)} → ${matched} → ${step.points} of ${step.itemMax}`;
    }
    if (step.kind === 'tier') return `Tier ${step.tier}`;
    if (step.kind === 'rule') {
        const effect = step.effect ? EFFECT_META[step.effect].label : '';
        return step.review
            ? `${step.label} · flagged for second approval`
            : `${step.label} · ${effect}`;
    }
    return `Guardrail: ${step.guardrail}`;
};

const KIND_LABEL: Record<RuleEngineStep['kind'], string> = {
    score: 'Score',
    tier: 'Tier',
    rule: 'Rule',
    guardrail: 'Guardrail',
};

const RuleEngineResult = ({ result }: RuleEngineResultProps) => {
    const decision = DECISION_META[result.decision];
    return (
        <Flex vertical gap={16} className="rounded-xl border border-borderCard bg-white p-4">
            <Row gutter={[16, 16]} align="middle">
                <Col xs={24} md={6}>
                    <Flex align="center" gap={12}>
                        <Progress
                            type="dashboard"
                            size={88}
                            percent={result.score}
                            strokeColor={whitelabel.colors.primary}
                            format={percent => (
                                <Typography.Text className="text-lg font-semibold text-textHeadings">
                                    {percent}
                                </Typography.Text>
                            )}
                        />
                        <Flex vertical gap={0}>
                            <Typography.Text className="text-sm text-textGreyLight">
                                Score
                            </Typography.Text>
                            <Typography.Text className="text-xs text-textGreyLight">
                                of {MAX_SCORE}
                            </Typography.Text>
                        </Flex>
                    </Flex>
                </Col>
                <Col xs={12} md={6}>
                    <Statistic title="Tier" value={result.tier} />
                </Col>
                <Col xs={12} md={6}>
                    <Statistic title="Limit" value={formatMoney(result.limit)} />
                </Col>
                <Col xs={24} md={6}>
                    <Flex vertical gap={8}>
                        <Typography.Text className="text-sm text-textGreyLight">
                            Decision
                        </Typography.Text>
                        <StatusTag tone={decision.tone} label={decision.label} className="w-fit" />
                        <Typography.Text className="text-xs text-textGreyLight">
                            {decision.hint}
                        </Typography.Text>
                    </Flex>
                </Col>
            </Row>
            <Table<RuleEngineStep>
                size="small"
                pagination={false}
                rowKey={(_, index) => String(index)}
                dataSource={result.steps}
                columns={[
                    {
                        title: 'Step',
                        dataIndex: 'kind',
                        key: 'kind',
                        width: 120,
                        render: (kind: RuleEngineStep['kind']) => (
                            <StatusTag
                                tone={STEP_KIND_TONE[kind]}
                                dot={false}
                                label={KIND_LABEL[kind]}
                            />
                        ),
                    },
                    {
                        title: 'Detail',
                        key: 'detail',
                        render: (_: unknown, step: RuleEngineStep) => describeStep(step),
                    },
                    {
                        title: 'Limit after',
                        dataIndex: 'limit',
                        key: 'limit',
                        width: 160,
                        align: 'right',
                        render: (limit?: number) => formatMoney(limit),
                    },
                ]}
            />
        </Flex>
    );
};

export default RuleEngineResult;
