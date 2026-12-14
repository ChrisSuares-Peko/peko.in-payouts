import { DeleteOutlined } from '@ant-design/icons';
import { Button, Col, Flex, Row, Typography } from 'antd';

import SelectInput from '@components/atomic/inputs/SelectInput';
import SwitchInput from '@components/atomic/inputs/SwitchInput';
import TextInput from '@components/atomic/inputs/TextInput';

import CheckValueInputs from './CheckValueInputs';
import FieldPicker from './FieldPicker';
import { linkedField } from './ScorecardItemCard';
import { EFFECT_ICONS } from './sectionIcons';
import { LinkableField, RuleFormValues } from '../../../types/postpaid/ruleEngines';
import {
    EFFECT_META,
    EFFECT_OPTIONS,
    OP_OPTIONS,
    compareHint,
} from '../../../utils/postpaid/ruleEngineForm';
import { DragHandle } from '../common/SortableList';

type RuleCardProps = {
    index: number;
    rule: RuleFormValues;
    fields: LinkableField[];
    isDisabled: boolean;
    onRemove: () => void;
};

const RuleCard = ({ index, rule, fields, isDisabled, onRemove }: RuleCardProps) => {
    const name = `rules[${index}]`;
    const effect = EFFECT_META[rule.effect];
    const effectIcon = EFFECT_ICONS[rule.effect];
    return (
        <Flex
            vertical
            gap={4}
            className={`rounded-xl border border-l-4 p-3 transition-all hover:shadow-sm ${
                rule.active
                    ? 'border-borderPrimaryLight border-l-brandColor bg-bgIconCard'
                    : 'border-borderCard border-l-borderCard bg-bgLightGray'
            }`}
        >
            <Flex align="center" gap={8}>
                <DragHandle />
                <Flex
                    align="center"
                    justify="center"
                    className="size-7 shrink-0 rounded-full bg-white text-xs font-semibold text-brandColor shadow-sm"
                >
                    {index + 1}
                </Flex>
                <Flex
                    align="center"
                    justify="center"
                    className={`size-7 shrink-0 rounded-lg text-sm ${effectIcon.classes}`}
                    title={effect.label}
                >
                    {effectIcon.icon}
                </Flex>
                <Typography.Text className="min-w-0 flex-1 text-xs text-textBody" ellipsis>
                    {rule.fieldType ? compareHint(rule.fieldType) : 'Pick the form field first.'}
                </Typography.Text>
                <SwitchInput name={`${name}.active`} label="Active" isDisabled={isDisabled} />
                <Button
                    type="text"
                    danger
                    icon={<DeleteOutlined />}
                    aria-label="Remove rule"
                    disabled={isDisabled}
                    onClick={onRemove}
                />
            </Flex>
            <Row gutter={8} align="top">
                <Col xs={24} md={12}>
                    <TextInput
                        name={`${name}.label`}
                        type="text"
                        label="Rule"
                        placeholder="For example: Younger than six months"
                        isRequired
                        isDisabled={isDisabled}
                        maxLength={100}
                        formItemClass="mb-1"
                    />
                </Col>
                <Col xs={24} md={12}>
                    <FieldPicker
                        name={name}
                        label="Checks the answer to"
                        fields={fields}
                        isDisabled={isDisabled}
                    />
                </Col>
            </Row>
            <Row gutter={8} align="top">
                <Col xs={12} md={5}>
                    <SelectInput
                        name={`${name}.op`}
                        label="When the answer"
                        placeholder="Check"
                        options={OP_OPTIONS}
                        isDisabled={isDisabled}
                        formItemClass="mb-1"
                    />
                </Col>
                <Col xs={12} md={7} className="md:pt-7">
                    <CheckValueInputs
                        name={name}
                        op={rule.op}
                        fieldType={rule.fieldType}
                        field={linkedField(fields, rule.fieldKey)}
                        isDisabled={isDisabled}
                    />
                </Col>
                <Col xs={12} md={5}>
                    <SelectInput
                        name={`${name}.effect`}
                        label="Then"
                        placeholder="Effect"
                        options={EFFECT_OPTIONS}
                        isDisabled={isDisabled}
                        formItemClass="mb-1"
                    />
                </Col>
                <Col xs={12} md={4}>
                    {effect.amountLabel ? (
                        <TextInput
                            name={`${name}.amount`}
                            type="text"
                            label={effect.amountLabel}
                            placeholder="Amount"
                            isDisabled={isDisabled}
                            allowDecimalsOnly
                            formItemClass="mb-1"
                        />
                    ) : (
                        <Typography.Text className="block pt-1 text-xs text-textGreyLight md:pt-8">
                            {effect.description}
                        </Typography.Text>
                    )}
                </Col>
                <Col xs={12} md={3}>
                    <TextInput
                        name={`${name}.priority`}
                        type="text"
                        label="Order"
                        placeholder="10"
                        isDisabled={isDisabled}
                        allowNumbersOnly
                        formItemClass="mb-1"
                    />
                </Col>
            </Row>
        </Flex>
    );
};

export default RuleCard;
