import { DeleteOutlined, PlusOutlined } from '@ant-design/icons';
import { Button, Col, Flex, Row, Typography } from 'antd';
import { FieldArray } from 'formik';

import SelectInput from '@components/atomic/inputs/SelectInput';
import TextInput from '@components/atomic/inputs/TextInput';

import { REQUESTS_MAX } from './statusMeta';
import { InfoRequestInput } from '../../../types/postpaid/applications';
import FieldArrayError from '../common/FieldArrayError';

type RequestInfoRowsProps = {
    rows: InfoRequestInput[];
    slotOptions: { value: string; label: string }[];
};

const RequestInfoRows = ({ rows, slotOptions }: RequestInfoRowsProps) => (
    <FieldArray name="requests">
        {({ push, remove }) => (
            <Flex vertical gap={4} className="rounded-xl border border-borderCard p-3">
                <Typography.Text className="text-sm font-semibold text-textHeadings">
                    Documents to request
                </Typography.Text>
                {rows.map((_, index) => (
                    <Row key={index} gutter={8} align="top">
                        <Col xs={24} sm={7}>
                            <SelectInput
                                name={`requests[${index}].documentType`}
                                placeholder="Document"
                                options={slotOptions}
                                classes="mb-2"
                            />
                        </Col>
                        <Col xs={24} sm={7}>
                            <TextInput
                                name={`requests[${index}].title`}
                                type="text"
                                placeholder="What you need, e.g. March 2026 statement"
                                formItemClass="mb-2"
                            />
                        </Col>
                        <Col xs={20} sm={8}>
                            <TextInput
                                name={`requests[${index}].description`}
                                type="text"
                                placeholder="Details for the corporate (optional)"
                                formItemClass="mb-2"
                            />
                        </Col>
                        <Col xs={4} sm={2}>
                            <Button
                                type="text"
                                danger
                                icon={<DeleteOutlined />}
                                aria-label="Remove request"
                                disabled={rows.length === 1}
                                onClick={() => remove(index)}
                            />
                        </Col>
                    </Row>
                ))}
                <FieldArrayError name="requests" />
                <Button
                    type="dashed"
                    size="small"
                    icon={<PlusOutlined />}
                    disabled={rows.length >= REQUESTS_MAX}
                    onClick={() =>
                        push({
                            documentType: slotOptions[0]?.value ?? '',
                            title: '',
                            description: '',
                        })
                    }
                    className="self-start"
                >
                    Add request
                </Button>
            </Flex>
        )}
    </FieldArray>
);

export default RequestInfoRows;
