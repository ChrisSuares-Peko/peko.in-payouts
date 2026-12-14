import { DeleteOutlined, PlusOutlined } from '@ant-design/icons';
import { Button, Col, Flex, Popconfirm, Row, Typography } from 'antd';
import { useFormikContext } from 'formik';

import TextInput from '@components/atomic/inputs/TextInput';
import { FormFieldOption } from '@components/molecular/postpaidForm/types';

import FieldArrayError from '../common/FieldArrayError';
import SortableList, { DragHandle } from '../common/SortableList';

type FieldOptionsRowsProps = {
    rows: FormFieldOption[];
};

const FieldOptionsRows = ({ rows }: FieldOptionsRowsProps) => {
    const { setFieldValue } = useFormikContext();
    const update = (next: FormFieldOption[]) => setFieldValue('options', next);
    return (
        <Flex vertical gap={4} className="rounded-xl border border-borderCard p-3">
            <Typography.Text className="text-sm font-semibold text-textHeadings">
                Options
            </Typography.Text>
            <SortableList items={rows} idOf={(_, index) => `option-${index}`} onReorder={update}>
                {(_, index) => (
                    <Row gutter={8} align="top">
                        <Col xs={2}>
                            <DragHandle />
                        </Col>
                        <Col xs={9}>
                            <TextInput
                                name={`options[${index}].value`}
                                type="text"
                                placeholder="Value, e.g. llp"
                                formItemClass="mb-2"
                            />
                        </Col>
                        <Col xs={11}>
                            <TextInput
                                name={`options[${index}].label`}
                                type="text"
                                placeholder="Label shown to the corporate"
                                formItemClass="mb-2"
                            />
                        </Col>
                        <Col xs={2}>
                            <Popconfirm
                                title={`Delete ${rows[index].label || 'this option'}? This can’t be undone.`}
                                okText="Delete"
                                okButtonProps={{ danger: true }}
                                onConfirm={() => update(rows.filter((item, i) => i !== index))}
                            >
                                <Button
                                    type="text"
                                    danger
                                    icon={<DeleteOutlined />}
                                    aria-label="Remove option"
                                />
                            </Popconfirm>
                        </Col>
                    </Row>
                )}
            </SortableList>
            <FieldArrayError name="options" />
            <Button
                type="dashed"
                size="small"
                icon={<PlusOutlined />}
                onClick={() => update([...rows, { value: '', label: '' }])}
                className="self-start"
            >
                Add option
            </Button>
        </Flex>
    );
};

export default FieldOptionsRows;
