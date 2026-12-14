import { Typography } from 'antd';
import { getIn, useFormikContext } from 'formik';

import SelectInput from '@components/atomic/inputs/SelectInput';

import { LinkableField } from '../../../types/postpaid/ruleEngines';
import { FIELD_TYPE_LABELS } from '../../../utils/postpaid/ruleEngineForm';

type FieldPickerProps = {
    name: string;
    label: string;
    fields: LinkableField[];
    isDisabled: boolean;
};

export const fieldOptionLabel = (field: LinkableField) =>
    `${field.label} · ${FIELD_TYPE_LABELS[field.type]}`;

const FieldPicker = ({ name, label, fields, isDisabled }: FieldPickerProps) => {
    const { values, setFieldValue } = useFormikContext();
    const fieldKey: string = getIn(values, `${name}.fieldKey`) ?? '';
    const fieldLabel: string = getIn(values, `${name}.fieldLabel`) ?? '';
    const known = fields.some(field => field.key === fieldKey);
    const options = [
        ...fields.map(field => ({ value: field.key, label: fieldOptionLabel(field) })),
        ...(fieldKey && !known
            ? [{ value: fieldKey, label: `${fieldLabel || fieldKey} · not in the current form` }]
            : []),
    ];

    return (
        <>
            <SelectInput
                name={`${name}.fieldKey`}
                label={label}
                placeholder="Pick a form field"
                options={options}
                isDisabled={isDisabled}
                isRequired
                showSearch
                optionFilterProp="children"
                formItemClass="mb-1"
                handleChange={value => {
                    const picked = fields.find(field => field.key === value);
                    setFieldValue(`${name}.fieldLabel`, picked?.label ?? '');
                    setFieldValue(`${name}.fieldType`, picked?.type ?? '');
                }}
            />
            {fieldKey && !known && (
                <Typography.Text className="text-xs text-statusWarningText">
                    This field is not in the current form, so it scores 0 until the form has it
                    again.
                </Typography.Text>
            )}
        </>
    );
};

export default FieldPicker;
