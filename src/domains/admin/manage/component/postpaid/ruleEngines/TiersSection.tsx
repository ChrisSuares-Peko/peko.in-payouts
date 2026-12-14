import { DeleteOutlined, PlusOutlined, TrophyOutlined } from '@ant-design/icons';
import { Button, Col, Flex, Row } from 'antd';
import { FieldArray, useFormikContext } from 'formik';

import TextInput from '@components/atomic/inputs/TextInput';

import TierLadder from './TierLadder';
import { RuleEngineFormValues } from '../../../types/postpaid/ruleEngines';
import { emptyTier } from '../../../utils/postpaid/ruleEngineForm';
import FieldArrayError from '../common/FieldArrayError';
import SectionCard from '../common/SectionCard';

type TiersSectionProps = {
    isDisabled: boolean;
};

const TiersSection = ({ isDisabled }: TiersSectionProps) => {
    const { values } = useFormikContext<RuleEngineFormValues>();

    return (
        <SectionCard
            title="Tiers"
            icon={<TrophyOutlined />}
            subtitle="The highest tier whose minimum score is reached sets the base limit. The lowest tier must start at 0."
        >
            <TierLadder tiers={values.tiers} />
            <FieldArray name="tiers">
                {({ push, remove }) => (
                    <Flex vertical gap={4}>
                        {values.tiers.map((_, index) => (
                            <Row key={index} gutter={8} align="top">
                                <Col xs={10} md={9}>
                                    <TextInput
                                        name={`tiers[${index}].name`}
                                        type="text"
                                        placeholder="Tier name"
                                        isDisabled={isDisabled}
                                        maxLength={50}
                                        formItemClass="mb-2"
                                    />
                                </Col>
                                <Col xs={6} md={5}>
                                    <TextInput
                                        name={`tiers[${index}].minScore`}
                                        type="text"
                                        placeholder="Min score"
                                        isDisabled={isDisabled}
                                        allowNumbersOnly
                                        formItemClass="mb-2"
                                    />
                                </Col>
                                <Col xs={6} md={7}>
                                    <TextInput
                                        name={`tiers[${index}].baseLimit`}
                                        type="text"
                                        placeholder="Base limit"
                                        prefix="₹"
                                        isDisabled={isDisabled}
                                        allowDecimalsOnly
                                        formItemClass="mb-2"
                                    />
                                </Col>
                                <Col xs={2} md={3}>
                                    <Button
                                        type="text"
                                        danger
                                        icon={<DeleteOutlined />}
                                        aria-label="Remove tier"
                                        disabled={isDisabled}
                                        onClick={() => remove(index)}
                                    />
                                </Col>
                            </Row>
                        ))}
                        <FieldArrayError name="tiers" />
                        <Button
                            type="dashed"
                            size="small"
                            icon={<PlusOutlined />}
                            disabled={isDisabled}
                            onClick={() => push(emptyTier())}
                            className="self-start"
                        >
                            Add tier
                        </Button>
                    </Flex>
                )}
            </FieldArray>
        </SectionCard>
    );
};

export default TiersSection;
