import { useState } from 'react';

import { PlusOutlined, StarOutlined } from '@ant-design/icons';
import { Button, Flex, Typography } from 'antd';
import { FieldArray, useFormikContext } from 'formik';

import ScorecardItemCard from './ScorecardItemCard';
import { LinkableField, RuleEngineFormValues } from '../../../types/postpaid/ruleEngines';
import { MAX_SCORE, emptyItem, itemMaxOf } from '../../../utils/postpaid/ruleEngineForm';
import FieldArrayError from '../common/FieldArrayError';
import SectionCard from '../common/SectionCard';

type ScorecardSectionProps = {
    fields: LinkableField[];
    isDisabled: boolean;
};

const ScorecardSection = ({ fields, isDisabled }: ScorecardSectionProps) => {
    const { values } = useFormikContext<RuleEngineFormValues>();
    const [open, setOpen] = useState<number | null>(0);
    const itemMax = itemMaxOf(values.scorecard);
    const active = values.scorecard.filter(item => item.active).length;

    return (
        <SectionCard
            title="Scorecard"
            icon={<StarOutlined />}
            subtitle={
                active
                    ? `${active} active ${active === 1 ? 'item shares' : 'items share'} ${MAX_SCORE} points, so each is worth up to ${itemMax}.`
                    : `No active items yet. Active items share ${MAX_SCORE} points.`
            }
        >
            <FieldArray name="scorecard">
                {({ push, remove }) => (
                    <Flex vertical gap={12}>
                        {values.scorecard.map((item, index) => (
                            <ScorecardItemCard
                                key={index}
                                index={index}
                                item={item}
                                fields={fields}
                                itemMax={itemMax}
                                isDisabled={isDisabled}
                                expanded={open === index}
                                onToggle={() => setOpen(open === index ? null : index)}
                                onRemove={() => {
                                    remove(index);
                                    setOpen(null);
                                }}
                            />
                        ))}
                        <FieldArrayError name="scorecard" />
                        <Flex align="center" justify="space-between" gap={8} wrap>
                            <Button
                                type="primary"
                                ghost
                                icon={<PlusOutlined />}
                                disabled={isDisabled}
                                onClick={() => {
                                    push(emptyItem());
                                    setOpen(values.scorecard.length);
                                }}
                            >
                                Add item
                            </Button>
                            <Typography.Text className="text-xs text-muted">
                                Every item scores one answer of the application form.
                            </Typography.Text>
                        </Flex>
                    </Flex>
                )}
            </FieldArray>
        </SectionCard>
    );
};

export default ScorecardSection;
