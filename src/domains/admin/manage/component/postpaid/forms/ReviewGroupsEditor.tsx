import { DeleteOutlined, PlusOutlined, ProfileOutlined } from '@ant-design/icons';
import { Button, Col, Flex, Popconfirm, Row } from 'antd';
import { FieldArray, useFormikContext } from 'formik';

import TextInput from '@components/atomic/inputs/TextInput';
import { FormDefinition } from '@components/molecular/postpaidForm/types';

import { emptyReviewGroup } from '../../../utils/postpaid/formBuilder';
import FieldArrayError from '../common/FieldArrayError';
import SectionCard from '../common/SectionCard';

type ReviewGroupsEditorProps = {
    isDisabled: boolean;
};

const ReviewGroupsEditor = ({ isDisabled }: ReviewGroupsEditorProps) => {
    const { values } = useFormikContext<FormDefinition>();
    const groups = values.layout.reviewGroups;

    return (
        <SectionCard
            title="Review groups"
            icon={<ProfileOutlined />}
            subtitle="Fields that share a group show as one row on the review step, built from the template, for example {addressLine}, {city}, {state} {pinCode}."
        >
            <FieldArray name="layout.reviewGroups">
                {({ push, remove }) => (
                    <Flex vertical gap={4}>
                        {groups.map((_, index) => (
                            <Row key={index} gutter={8} align="top">
                                <Col xs={8} md={6}>
                                    <TextInput
                                        name={`layout.reviewGroups[${index}].key`}
                                        type="text"
                                        placeholder="Key"
                                        isDisabled={isDisabled}
                                        formItemClass="mb-2"
                                    />
                                </Col>
                                <Col xs={8} md={6}>
                                    <TextInput
                                        name={`layout.reviewGroups[${index}].label`}
                                        type="text"
                                        placeholder="Label"
                                        isDisabled={isDisabled}
                                        formItemClass="mb-2"
                                    />
                                </Col>
                                <Col xs={6} md={10}>
                                    <TextInput
                                        name={`layout.reviewGroups[${index}].template`}
                                        type="text"
                                        placeholder="{addressLine}, {city} {pinCode}"
                                        isDisabled={isDisabled}
                                        formItemClass="mb-2"
                                    />
                                </Col>
                                <Col xs={2} md={2}>
                                    <Popconfirm
                                        title={`Delete ${groups[index].label || 'this group'}? This can’t be undone.`}
                                        okText="Delete"
                                        okButtonProps={{ danger: true }}
                                        disabled={isDisabled}
                                        onConfirm={() => remove(index)}
                                    >
                                        <Button
                                            type="text"
                                            danger
                                            icon={<DeleteOutlined />}
                                            aria-label="Remove group"
                                            disabled={isDisabled}
                                        />
                                    </Popconfirm>
                                </Col>
                            </Row>
                        ))}
                        <FieldArrayError name="layout.reviewGroups" />
                        <Button
                            type="dashed"
                            size="small"
                            icon={<PlusOutlined />}
                            disabled={isDisabled}
                            onClick={() => push(emptyReviewGroup())}
                            className="self-start"
                        >
                            Add group
                        </Button>
                    </Flex>
                )}
            </FieldArray>
        </SectionCard>
    );
};

export default ReviewGroupsEditor;
