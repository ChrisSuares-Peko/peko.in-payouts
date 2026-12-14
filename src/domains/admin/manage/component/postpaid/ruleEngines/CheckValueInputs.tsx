import { Col, Row } from 'antd';

import SelectInput from '@components/atomic/inputs/SelectInput';
import TextInput from '@components/atomic/inputs/TextInput';
import { FormFieldType } from '@components/molecular/postpaidForm/types';

import { LevelOp, LinkableField } from '../../../types/postpaid/ruleEngines';
import { NUMERIC_FIELD_TYPES } from '../../../utils/postpaid/ruleEngineForm';

type CheckValueInputsProps = {
    name: string;
    op: LevelOp;
    fieldType: FormFieldType | '';
    field: LinkableField | null;
    isDisabled: boolean;
};

const CONSENT_OPTIONS = [
    { value: 'true', label: 'Ticked' },
    { value: 'false', label: 'Not ticked' },
];

const CheckValueInputs = ({ name, op, fieldType, field, isDisabled }: CheckValueInputsProps) => {
    if (op === 'between') {
        return (
            <Row gutter={8}>
                <Col span={12}>
                    <TextInput
                        name={`${name}.min`}
                        type="text"
                        placeholder="At least"
                        isDisabled={isDisabled}
                        allowDecimalsOnly
                        formItemClass="mb-1"
                    />
                </Col>
                <Col span={12}>
                    <TextInput
                        name={`${name}.max`}
                        type="text"
                        placeholder="Below"
                        isDisabled={isDisabled}
                        allowDecimalsOnly
                        formItemClass="mb-1"
                    />
                </Col>
            </Row>
        );
    }
    const options = fieldType === 'consent' ? CONSENT_OPTIONS : (field?.options ?? []);
    if (options.length) {
        return (
            <SelectInput
                name={`${name}.value`}
                placeholder="Pick the option"
                options={options}
                isDisabled={isDisabled}
                showSearch
                optionFilterProp="children"
                formItemClass="mb-1"
            />
        );
    }
    return (
        <TextInput
            name={`${name}.value`}
            type="text"
            placeholder={fieldType === 'date' ? 'YYYY-MM-DD' : 'Value to match'}
            isDisabled={isDisabled}
            allowDecimalsOnly={NUMERIC_FIELD_TYPES.includes(fieldType as FormFieldType)}
            formItemClass="mb-1"
        />
    );
};

export default CheckValueInputs;
