import { DeleteOutlined } from '@ant-design/icons';
import { Button, Col, Row, Tooltip } from 'antd';

import SelectInput from '@components/atomic/inputs/SelectInput';
import TextInput from '@components/atomic/inputs/TextInput';

type ServiceLimitRowFieldsProps = {
    index: number;
    options: { label: string; value: string }[];
    isDisabled: boolean;
    onRemove: () => void;
};

const ServiceLimitRowFields = ({
    index,
    options,
    isDisabled,
    onRemove,
}: ServiceLimitRowFieldsProps) => {
    const name = (field: string) => `serviceLimits.${index}.${field}`;
    return (
        <Row gutter={[12, 0]} align="top" className="border-b border-borderDivider pt-2">
            <Col xs={24} lg={8}>
                <SelectInput
                    name={name('service')}
                    label="Service"
                    placeholder="Choose an eligible service"
                    options={options}
                    isDisabled={isDisabled}
                    showSearch
                    optionFilterProp="label"
                />
            </Col>
            <Col xs={12} lg={5}>
                <TextInput
                    name={name('perTransaction')}
                    type="text"
                    label="Per purchase"
                    placeholder="No cap"
                    prefix="₹"
                    isDisabled={isDisabled}
                    allowTwoDecimalsOnly
                    maxLength={13}
                />
            </Col>
            <Col xs={12} lg={5}>
                <TextInput
                    name={name('perDay')}
                    type="text"
                    label="Per day"
                    placeholder="No cap"
                    prefix="₹"
                    isDisabled={isDisabled}
                    allowTwoDecimalsOnly
                    maxLength={13}
                />
            </Col>
            <Col xs={20} lg={4}>
                <TextInput
                    name={name('shareOfLimit')}
                    type="text"
                    label="Monthly share"
                    placeholder="No cap"
                    suffix="%"
                    isDisabled={isDisabled}
                    allowNumbersOnly
                    maxLength={3}
                />
            </Col>
            <Col xs={4} lg={2} className="flex justify-end pt-[30px]">
                <Tooltip title="Remove this limit">
                    <Button
                        type="text"
                        danger
                        aria-label={`Remove service limit ${index + 1}`}
                        icon={<DeleteOutlined />}
                        disabled={isDisabled}
                        onClick={onRemove}
                    />
                </Tooltip>
            </Col>
        </Row>
    );
};

export default ServiceLimitRowFields;
