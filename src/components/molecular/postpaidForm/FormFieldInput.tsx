import { Typography } from 'antd';

import CheckboxInput from '@components/atomic/inputs/CheckboxInput';
import DatePickerInput from '@components/atomic/inputs/DatePickerInput';
import MultiSelectInput from '@components/atomic/inputs/MultiSelectInput';
import RadioGroupInput from '@components/atomic/inputs/RadioGroupInput';
import SelectInput from '@components/atomic/inputs/SelectInput';
import TextAreaInput from '@components/atomic/inputs/TextAreaInput';
import TextInput from '@components/atomic/inputs/TextInput';

import { FormFieldDefinition } from './types';

type FormFieldInputProps = {
    field: FormFieldDefinition;
    isDisabled?: boolean;
};

const FormFieldInput = ({ field, isDisabled = false }: FormFieldInputProps) => {
    const common = {
        name: field.key,
        label: field.label,
        isRequired: field.required,
        isDisabled,
        showToolTip: Boolean(field.help),
        tooltipText: field.help,
    };
    const options = field.options ?? [];

    switch (field.type) {
        case 'textarea':
            return (
                <TextAreaInput
                    name={field.key}
                    label={field.label}
                    placeholder={field.placeholder ?? ''}
                    isRequired={field.required}
                    isDisabled={isDisabled}
                />
            );
        case 'select':
            return (
                <SelectInput
                    {...common}
                    placeholder={field.placeholder ?? 'Select'}
                    options={options}
                    showSearch
                    optionFilterProp="children"
                />
            );
        case 'date':
            return (
                <DatePickerInput {...common} placeholder={field.placeholder ?? 'Select a date'} />
            );
        case 'amount':
            return (
                <TextInput
                    {...common}
                    type="text"
                    placeholder={field.placeholder ?? '0'}
                    prefix="₹"
                    allowDecimalsOnly
                />
            );
        case 'number':
            return (
                <TextInput
                    {...common}
                    type="text"
                    placeholder={field.placeholder ?? '0'}
                    allowNumbersOnly
                />
            );
        case 'radio':
            return (
                <RadioGroupInput
                    name={field.key}
                    label={field.label}
                    options={options}
                    isRequired={field.required}
                    isDisabled={isDisabled}
                />
            );
        case 'checkboxGroup':
            return (
                <MultiSelectInput
                    {...common}
                    placeholder={field.placeholder ?? 'Select'}
                    options={options}
                />
            );
        case 'consent':
            return (
                <CheckboxInput name={field.key} isRequired={field.required} disabled={isDisabled}>
                    <Typography.Text className="text-sm">
                        {field.label}
                        {field.link && (
                            <>
                                {' '}
                                <Typography.Link href={field.link.href ?? '#'} target="_blank">
                                    {field.link.text}
                                </Typography.Link>
                            </>
                        )}
                    </Typography.Text>
                </CheckboxInput>
            );
        case 'email':
            return <TextInput {...common} type="email" placeholder={field.placeholder ?? ''} />;
        case 'phone':
            return (
                <TextInput
                    {...common}
                    type="text"
                    placeholder={field.placeholder ?? ''}
                    addonBefore="+91"
                    allowNumbersOnly
                    maxLength={10}
                />
            );
        default:
            return <TextInput {...common} type="text" placeholder={field.placeholder ?? ''} />;
    }
};

export default FormFieldInput;
