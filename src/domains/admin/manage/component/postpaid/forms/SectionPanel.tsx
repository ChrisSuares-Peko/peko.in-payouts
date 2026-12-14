import { useState } from 'react';

import { DeleteOutlined, PlusOutlined } from '@ant-design/icons';
import { Button, Col, Empty, Flex, Popconfirm, Row, Typography } from 'antd';
import { useFormikContext } from 'formik';

import SelectInput from '@components/atomic/inputs/SelectInput';
import TextInput from '@components/atomic/inputs/TextInput';
import {
    FormDefinition,
    FormFieldDefinition,
    FormSection,
} from '@components/molecular/postpaidForm/types';
import { StatusTag } from '@components/molecular/statusTag';

import FieldEditorForm from './FieldEditorForm';
import FieldRow from './FieldRow';
import { STEP_TONE } from './fieldTypeMeta';
import { UsageByField } from '../../../hooks/postpaid/useFormUsage';
import {
    SECTION_STEP_OPTIONS,
    questionsOfSection,
    reorderWithin,
} from '../../../utils/postpaid/formBuilder';
import SortableList, { DragHandle } from '../common/SortableList';

const { Text } = Typography;

type SectionPanelProps = {
    index: number;
    section: FormSection;
    usage: UsageByField;
    isDisabled: boolean;
    onRemove: () => void;
};

type Editing = { index: number | null };

const SectionPanel = ({ index, section, usage, isDisabled, onRemove }: SectionPanelProps) => {
    const { values, setFieldValue } = useFormikContext<FormDefinition>();
    const [editing, setEditing] = useState<Editing | null>(null);
    const questions = questionsOfSection(values, section.key);
    const stepLabel =
        SECTION_STEP_OPTIONS.find(option => option.value === section.step)?.label ?? section.step;
    const name = `layout.sections[${index}]`;

    const saveField = (field: FormFieldDefinition) => {
        if (editing?.index === null || editing?.index === undefined) {
            setFieldValue('fields', [...values.fields, field]);
        } else {
            setFieldValue(
                'fields',
                values.fields.map((item, i) => (i === editing.index ? field : item))
            );
        }
        setEditing(null);
    };

    return (
        <Flex vertical gap={12} className="rounded-xl border border-borderCard bg-white p-4">
            <Row gutter={[8, 0]} align="top">
                <Col xs={2} md={1}>
                    <DragHandle />
                </Col>
                <Col xs={22} md={8}>
                    <TextInput
                        name={`${name}.title`}
                        type="text"
                        placeholder="Section title"
                        isDisabled={isDisabled}
                        formItemClass="mb-2"
                    />
                </Col>
                <Col xs={12} md={6}>
                    <SelectInput
                        name={`${name}.step`}
                        placeholder="Step"
                        options={SECTION_STEP_OPTIONS}
                        isDisabled={isDisabled}
                        formItemClass="mb-2"
                    />
                </Col>
                <Col xs={12} md={9}>
                    <TextInput
                        name={`${name}.description`}
                        type="text"
                        placeholder="Description (optional)"
                        isDisabled={isDisabled}
                        formItemClass="mb-2"
                    />
                </Col>
            </Row>
            <Flex justify="space-between" align="center" gap={8} wrap>
                <Flex align="center" gap={6} wrap>
                    <StatusTag
                        tone={STEP_TONE[section.step] ?? 'neutral'}
                        dot={false}
                        label={stepLabel}
                    />
                    <Text className="text-xs text-muted">
                        {questions.length} {questions.length === 1 ? 'question' : 'questions'}
                    </Text>
                </Flex>
                <Flex gap={6}>
                    <Button
                        size="small"
                        icon={<PlusOutlined />}
                        disabled={isDisabled || editing !== null}
                        onClick={() => setEditing({ index: null })}
                    >
                        Add question
                    </Button>
                    <Popconfirm
                        title={`Delete ${section.title || 'this section'}? ${
                            questions.length
                                ? `Its ${questions.length} ${questions.length === 1 ? 'question is' : 'questions are'} deleted too. `
                                : ''
                        }This can’t be undone.`}
                        okText="Delete"
                        okButtonProps={{ danger: true }}
                        disabled={isDisabled}
                        onConfirm={onRemove}
                    >
                        <Button
                            size="small"
                            danger
                            icon={<DeleteOutlined />}
                            aria-label={`Remove section ${section.title || section.key}`}
                            disabled={isDisabled}
                        />
                    </Popconfirm>
                </Flex>
            </Flex>
            {questions.length === 0 && editing === null && (
                <Empty
                    image={Empty.PRESENTED_IMAGE_SIMPLE}
                    description="No questions in this section yet."
                />
            )}
            <SortableList
                items={questions}
                idOf={item => item.field.key || `question-${item.index}`}
                disabled={isDisabled}
                onReorder={next =>
                    setFieldValue(
                        'fields',
                        reorderWithin(
                            values.fields,
                            questions.map(item => item.index),
                            next.map(item => item.field)
                        )
                    )
                }
            >
                {item => (
                    <Flex vertical gap={8}>
                        <FieldRow
                            field={item.field}
                            isScored={usage.has(item.field.key)}
                            isDisabled={isDisabled}
                            onEdit={() => setEditing({ index: item.index })}
                            onRemove={() =>
                                setFieldValue(
                                    'fields',
                                    values.fields.filter((_, i) => i !== item.index)
                                )
                            }
                        />
                        {editing?.index === item.index && (
                            <FieldEditorForm
                                field={item.field}
                                sectionKey={section.key}
                                definition={values}
                                usedBy={usage.get(item.field.key) ?? []}
                                onCancel={() => setEditing(null)}
                                onSave={saveField}
                            />
                        )}
                    </Flex>
                )}
            </SortableList>
            {editing?.index === null && (
                <FieldEditorForm
                    field={null}
                    sectionKey={section.key}
                    definition={values}
                    usedBy={[]}
                    onCancel={() => setEditing(null)}
                    onSave={saveField}
                />
            )}
        </Flex>
    );
};

export default SectionPanel;
