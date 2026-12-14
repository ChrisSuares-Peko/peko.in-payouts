import { Typography } from 'antd';
import dayjs, { Dayjs } from 'dayjs';

import DatePickerInput from '@components/atomic/inputs/DatePickerInput';
import SelectInput from '@components/atomic/inputs/SelectInput';
import TextAreaInput from '@components/atomic/inputs/TextAreaInput';
import TextInput from '@components/atomic/inputs/TextInput';

import { KYB_DATE_FORMAT } from '../../schema/kybSchema';
import type { KybFormField } from '../../types/kybTypes';

interface KybFieldProps {
    field: KybFormField;
    disabled: boolean;
}

const SEARCHABLE_OPTION_COUNT = 6;

const isFutureDate = (current: Dayjs) => current.isAfter(dayjs(), 'day');

const KybField = ({ field, disabled }: KybFieldProps) => {
    const label = (
        <span>
            {field.label}
            {field.hint && (
                <Typography.Text className="ml-1 !text-[11px] !text-[#98A2B3]">
                    ({field.hint})
                </Typography.Text>
            )}
        </span>
    );

    if (field.type === 'textarea') {
        return (
            <TextAreaInput
                name={field.name}
                label={field.label}
                placeholder={`Enter ${field.label}`}
                isRequired={field.required}
                isDisabled={disabled}
                maxLength={field.maxLength ?? undefined}
            />
        );
    }

    if (field.type === 'select') {
        const searchable = field.options.length > SEARCHABLE_OPTION_COUNT;
        return (
            <SelectInput
                name={field.name}
                label={label}
                placeholder={`Select ${field.label}`}
                options={field.options}
                isRequired={field.required}
                isDisabled={disabled}
                showSearch={searchable}
                optionFilterProp={searchable ? 'children' : undefined}
                allowClear={!field.required}
            />
        );
    }

    if (field.type === 'date') {
        return (
            <DatePickerInput
                name={field.name}
                label={label}
                placeholder="Select date"
                format={KYB_DATE_FORMAT}
                isRequired={field.required}
                isDisabled={disabled}
                needConfirm={false}
                disabledDate={field.notAfterToday ? isFutureDate : undefined}
            />
        );
    }

    return (
        <TextInput
            name={field.name}
            type="text"
            label={label}
            placeholder={`Enter ${field.label}`}
            isRequired={field.required}
            isDisabled={disabled}
            maxLength={field.maxLength ?? undefined}
            convertToUppercase={field.uppercase}
            allowNumbersOnly={field.input === 'digits'}
            allowTwoDecimalsOnly={field.input === 'decimal'}
            inputMode={field.input === 'digits' ? 'numeric' : (field.input ?? undefined)}
        />
    );
};

export default KybField;
