import { DeleteOutlined, FileProtectOutlined } from '@ant-design/icons';
import { Button, Col, Flex, Popconfirm, Row, Typography } from 'antd';

import SelectInput from '@components/atomic/inputs/SelectInput';
import SwitchInput from '@components/atomic/inputs/SwitchInput';
import TextInput from '@components/atomic/inputs/TextInput';
import { FormDocumentDefinition } from '@components/molecular/postpaidForm/types';
import { StatusTag, TONE_CLASSES } from '@components/molecular/statusTag';

import { STEP_TONE } from './fieldTypeMeta';
import { DOCUMENT_STEP_OPTIONS, PERIOD_OPTIONS } from '../../../utils/postpaid/formBuilder';
import { DragHandle } from '../common/SortableList';

type DocumentSlotCardProps = {
    index: number;
    document: FormDocumentDefinition;
    isDisabled: boolean;
    onRemove: () => void;
};

const DocumentSlotCard = ({ index, document, isDisabled, onRemove }: DocumentSlotCardProps) => {
    const name = `requiredDocuments[${index}]`;
    return (
        <Flex
            vertical
            gap={8}
            className="rounded-xl border border-borderCard bg-white p-3 transition-all hover:border-borderPrimaryLight hover:shadow-sm"
        >
            <Flex align="center" gap={10}>
                <DragHandle />
                <Flex
                    align="center"
                    justify="center"
                    className={`size-9 shrink-0 rounded-lg text-base ${TONE_CLASSES[STEP_TONE[document.step] ?? 'neutral']}`}
                >
                    <FileProtectOutlined />
                </Flex>
                <Flex vertical gap={0} className="min-w-0 flex-1">
                    <Typography.Text className="text-sm font-medium text-textHeadings">
                        {document.label || 'New document slot'}
                    </Typography.Text>
                    <Typography.Text className="font-mono text-xs text-textGreyLight">
                        {document.documentType || 'key not set'}
                    </Typography.Text>
                </Flex>
                <Flex gap={6} wrap className="justify-end">
                    <StatusTag
                        tone={document.required ? 'success' : 'neutral'}
                        dot={false}
                        label={document.required ? 'Required' : 'Optional'}
                    />
                    {document.multiple && (
                        <StatusTag tone="info" dot={false} label="Several files" />
                    )}
                </Flex>
                <Popconfirm
                    title={`Delete ${document.label || 'this document slot'}? This can’t be undone.`}
                    okText="Delete"
                    okButtonProps={{ danger: true }}
                    disabled={isDisabled}
                    onConfirm={onRemove}
                >
                    <Button
                        type="text"
                        danger
                        icon={<DeleteOutlined />}
                        aria-label="Remove document"
                        disabled={isDisabled}
                    />
                </Popconfirm>
            </Flex>
            <Row gutter={8} align="top">
                <Col xs={12} md={6}>
                    <TextInput
                        name={`${name}.documentType`}
                        type="text"
                        label="Key"
                        placeholder="gstCertificate"
                        isDisabled={isDisabled}
                        formItemClass="mb-2"
                    />
                </Col>
                <Col xs={12} md={6}>
                    <SelectInput
                        name={`${name}.step`}
                        label="Step"
                        placeholder="Step"
                        options={DOCUMENT_STEP_OPTIONS}
                        isDisabled={isDisabled}
                        formItemClass="mb-2"
                    />
                </Col>
                <Col xs={24} md={12}>
                    <TextInput
                        name={`${name}.label`}
                        type="text"
                        label="Label"
                        placeholder="GST registration certificate"
                        isDisabled={isDisabled}
                        formItemClass="mb-2"
                    />
                </Col>
                <Col xs={24} md={12}>
                    <TextInput
                        name={`${name}.description`}
                        type="text"
                        label="Description"
                        placeholder="What the file must show"
                        isDisabled={isDisabled}
                        formItemClass="mb-2"
                    />
                </Col>
                <Col xs={12} md={6}>
                    <SelectInput
                        name={`${name}.period`}
                        label="Period"
                        placeholder="No period"
                        options={PERIOD_OPTIONS}
                        isDisabled={isDisabled}
                        formItemClass="mb-2"
                    />
                </Col>
                <Col xs={12} md={6}>
                    <TextInput
                        name={`${name}.hint`}
                        type="text"
                        label="Hint"
                        placeholder="Shown under the upload"
                        isDisabled={isDisabled}
                        formItemClass="mb-2"
                    />
                </Col>
                <Col xs={12} md={6}>
                    <SwitchInput
                        name={`${name}.required`}
                        label="Required"
                        isDisabled={isDisabled}
                    />
                </Col>
                <Col xs={12} md={6}>
                    <SwitchInput
                        name={`${name}.multiple`}
                        label="Several files"
                        isDisabled={isDisabled}
                    />
                </Col>
            </Row>
        </Flex>
    );
};

export default DocumentSlotCard;
