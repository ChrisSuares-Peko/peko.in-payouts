import { PlusOutlined, ThunderboltOutlined } from '@ant-design/icons';
import { Button, Empty } from 'antd';
import { useFormikContext } from 'formik';

import RuleCard from './RuleCard';
import {
    LinkableField,
    RuleEngineFormValues,
    RuleFormValues,
} from '../../../types/postpaid/ruleEngines';
import { emptyRule, renumberPriorities } from '../../../utils/postpaid/ruleEngineForm';
import FieldArrayError from '../common/FieldArrayError';
import SectionCard from '../common/SectionCard';
import SortableList from '../common/SortableList';

type RulesSectionProps = {
    fields: LinkableField[];
    isDisabled: boolean;
};

const nextPriority = (rules: { priority: string }[]) =>
    rules.reduce((max, rule) => Math.max(max, Number(rule.priority) || 0), 0) + 10;

const RulesSection = ({ fields, isDisabled }: RulesSectionProps) => {
    const { values, setFieldValue } = useFormikContext<RuleEngineFormValues>();
    const update = (next: RuleFormValues[]) => setFieldValue('rules', next);

    return (
        <SectionCard
            title="Rules"
            icon={<ThunderboltOutlined />}
            subtitle="Applied after the tier, top to bottom. Drag a rule to change the order. A rule checks one answer and declines, caps or multiplies the limit, or asks for a second approval."
            extra={
                <Button
                    type="primary"
                    icon={<PlusOutlined />}
                    disabled={isDisabled}
                    onClick={() => update([...values.rules, emptyRule(nextPriority(values.rules))])}
                >
                    Add rule
                </Button>
            }
        >
            {values.rules.length === 0 ? (
                <Empty
                    image={Empty.PRESENTED_IMAGE_SIMPLE}
                    description="No rules yet. The tier limit goes straight to the guardrails."
                />
            ) : (
                <SortableList
                    items={values.rules}
                    idOf={rule => rule.key || rule.label || 'rule'}
                    disabled={isDisabled}
                    gap={12}
                    onReorder={next => update(renumberPriorities(next))}
                >
                    {(rule, index) => (
                        <RuleCard
                            index={index}
                            rule={rule}
                            fields={fields}
                            isDisabled={isDisabled}
                            onRemove={() => update(values.rules.filter((item, i) => i !== index))}
                        />
                    )}
                </SortableList>
            )}
            <FieldArrayError name="rules" />
        </SectionCard>
    );
};

export default RulesSection;
