import { DeleteOutlined, EditOutlined } from '@ant-design/icons';
import { Button, Flex, Popconfirm, Typography } from 'antd';

import { FormFieldDefinition } from '@components/molecular/postpaidForm/types';
import { StatusTag, TONE_CLASSES } from '@components/molecular/statusTag';

import { FIELD_TYPE_META } from './fieldTypeMeta';
import { FIELD_TYPE_OPTIONS } from '../../../utils/postpaid/formBuilder';
import { DragHandle } from '../common/SortableList';

type FieldRowProps = {
    field: FormFieldDefinition;
    isScored: boolean;
    isDisabled: boolean;
    onEdit: () => void;
    onRemove: () => void;
};

export const typeLabel = (type: string) =>
    FIELD_TYPE_OPTIONS.find(option => option.value === type)?.label ?? type;

const FieldRow = ({ field, isScored, isDisabled, onEdit, onRemove }: FieldRowProps) => {
    const meta = FIELD_TYPE_META[field.type] ?? FIELD_TYPE_META.text;
    return (
        <Flex
            align="center"
            gap={12}
            className="rounded-xl border border-borderCard bg-white px-3 py-2 transition-all hover:border-borderPrimaryLight hover:shadow-sm"
        >
            <DragHandle />
            <Flex
                align="center"
                justify="center"
                className={`size-9 shrink-0 rounded-lg text-base ${TONE_CLASSES[meta.tone]}`}
                title={typeLabel(field.type)}
            >
                {meta.icon}
            </Flex>
            <Flex vertical gap={2} className="min-w-0 flex-1">
                <Flex align="center" gap={6} wrap>
                    <Typography.Text
                        ellipsis={{ tooltip: field.label }}
                        className="text-sm font-medium text-textHeadings"
                    >
                        {field.label || 'New question'}
                    </Typography.Text>
                    {isScored && (
                        <StatusTag tone="info" dot={false} label="Scored" className="!h-5 !px-2" />
                    )}
                </Flex>
                {field.showIf && (
                    <Typography.Text className="text-xs text-muted">
                        Shown only when another answer is {String(field.showIf.equals)}
                    </Typography.Text>
                )}
            </Flex>
            <Flex align="center" gap={6} wrap className="justify-end">
                <StatusTag tone="muted" dot={false} label={typeLabel(field.type)} />
                <StatusTag
                    tone={field.required ? 'success' : 'neutral'}
                    dot={false}
                    label={field.required ? 'Required' : 'Optional'}
                />
            </Flex>
            <Flex gap={0}>
                <Button
                    type="text"
                    icon={<EditOutlined />}
                    aria-label={`Edit ${field.label || field.key}`}
                    disabled={isDisabled}
                    onClick={onEdit}
                />
                <Popconfirm
                    title={`Delete ${field.label || 'this question'}? This can’t be undone.`}
                    okText="Delete"
                    okButtonProps={{ danger: true }}
                    disabled={isDisabled}
                    onConfirm={onRemove}
                >
                    <Button
                        type="text"
                        danger
                        icon={<DeleteOutlined />}
                        aria-label={`Remove ${field.label || field.key}`}
                        disabled={isDisabled}
                    />
                </Popconfirm>
            </Flex>
        </Flex>
    );
};

export default FieldRow;
