import { DeleteOutlined, DownOutlined, UpOutlined } from '@ant-design/icons';
import { Button, Col, Flex, Popconfirm, Row, Typography } from 'antd';

import SwitchInput from '@components/atomic/inputs/SwitchInput';
import TextInput from '@components/atomic/inputs/TextInput';
import { StatusTag } from '@components/molecular/statusTag';

import FieldPicker from './FieldPicker';
import LevelsTable from './LevelsTable';
import { LinkableField, ScorecardItemFormValues } from '../../../types/postpaid/ruleEngines';
import {
    FIELD_TYPE_LABELS,
    NUMERIC_FIELD_TYPES,
    compareHint,
} from '../../../utils/postpaid/ruleEngineForm';

const { Text } = Typography;

type ScorecardItemCardProps = {
    index: number;
    item: ScorecardItemFormValues;
    fields: LinkableField[];
    itemMax: number;
    isDisabled: boolean;
    expanded: boolean;
    onToggle: () => void;
    onRemove: () => void;
};

export const linkedField = (fields: LinkableField[], fieldKey: string) =>
    fields.find(field => field.key === fieldKey) ?? null;

const isRangeType = (type: string) =>
    type === 'date' || type === 'checkboxGroup' || NUMERIC_FIELD_TYPES.includes(type as never);

const levelsText = (count: number, isRange: boolean) => {
    if (isRange) return `${count} ${count === 1 ? 'range' : 'ranges'}`;
    return `${count} ${count === 1 ? 'answer' : 'answers'}`;
};

export const itemSummary = (item: ScorecardItemFormValues) =>
    [
        item.fieldLabel || 'No field yet',
        item.fieldType ? FIELD_TYPE_LABELS[item.fieldType] : null,
        levelsText(item.levels.length, isRangeType(item.fieldType)),
    ]
        .filter(Boolean)
        .join(' · ');

const ScorecardItemCard = ({
    index,
    item,
    fields,
    itemMax,
    isDisabled,
    expanded,
    onToggle,
    onRemove,
}: ScorecardItemCardProps) => {
    const name = `scorecard[${index}]`;
    return (
        <Flex
            vertical
            gap={8}
            className={`rounded-xl border border-l-4 p-3 transition-all ${
                item.active
                    ? 'border-borderPrimaryLight border-l-brandColor bg-white'
                    : 'border-borderCard border-l-borderCard bg-bgLightGray'
            }`}
        >
            <Flex align="center" gap={10} wrap>
                <Flex
                    align="center"
                    justify="center"
                    className="size-7 shrink-0 rounded-full bg-bgIconCard text-xs font-semibold text-brandColor"
                >
                    {index + 1}
                </Flex>
                <Flex vertical gap={0} className="min-w-0 flex-1">
                    <Text className="text-sm font-medium text-textHeadings">
                        {item.label || 'New item'}
                    </Text>
                    {!expanded && <Text className="text-xs text-muted">{itemSummary(item)}</Text>}
                </Flex>
                <StatusTag
                    tone="muted"
                    dot={false}
                    label={item.active ? `up to ${itemMax} points` : 'switched off'}
                />
                <SwitchInput name={`${name}.active`} label="Active" isDisabled={isDisabled} />
                <Button
                    type="text"
                    icon={expanded ? <UpOutlined /> : <DownOutlined />}
                    aria-label={expanded ? `Collapse item ${index + 1}` : `Edit item ${index + 1}`}
                    onClick={onToggle}
                />
                <Popconfirm
                    title={`Delete ${item.label || 'this item'}? This can’t be undone.`}
                    okText="Delete"
                    okButtonProps={{ danger: true }}
                    disabled={isDisabled}
                    onConfirm={onRemove}
                >
                    <Button
                        type="text"
                        danger
                        icon={<DeleteOutlined />}
                        aria-label={`Remove item ${index + 1}`}
                        disabled={isDisabled}
                    />
                </Popconfirm>
            </Flex>
            {expanded && (
                <>
                    <Row gutter={8} align="top">
                        <Col xs={24} md={12}>
                            <TextInput
                                name={`${name}.label`}
                                type="text"
                                label="Item name"
                                placeholder="For example: Annual net profit"
                                isRequired
                                isDisabled={isDisabled}
                                maxLength={100}
                                formItemClass="mb-1"
                            />
                        </Col>
                        <Col xs={24} md={12}>
                            <FieldPicker
                                name={name}
                                label="Scores the answer to"
                                fields={fields}
                                isDisabled={isDisabled}
                            />
                        </Col>
                    </Row>
                    <Text className="text-xs text-textBody">
                        {item.fieldType
                            ? compareHint(item.fieldType)
                            : 'Pick the form field first, then describe its answers.'}
                    </Text>
                    <LevelsTable
                        name={`${name}.levels`}
                        rows={item.levels}
                        fieldType={item.fieldType}
                        field={linkedField(fields, item.fieldKey)}
                        itemMax={item.active ? itemMax : 0}
                        isDisabled={isDisabled}
                    />
                </>
            )}
        </Flex>
    );
};

export default ScorecardItemCard;
