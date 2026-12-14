import { Col } from 'antd';
import dayjs from 'dayjs';
import { useFormikContext } from 'formik';

import DatePickerInput from '@components/atomic/inputs/DatePickerInput';
import SelectInput from '@components/atomic/inputs/SelectInput';
import TextInput from '@components/atomic/inputs/TextInput';

import { UdyamValues } from '../../types';
import { GSTIN_OPTIONS, PREVIOUS_REGISTRATION_OPTIONS } from '../../utils/udyamForm';

// PAN, incorporation date, GSTIN and previous EM-II / UAM — Form 1 columns, split out for the
// 200-line cap. Renders inside UdyamFormOneFields' <Row>.
const UdyamRegistrationFields = ({ isDisabled = false }: { isDisabled?: boolean }) => {
    const { values } = useFormikContext<UdyamValues>();
    const needsPreviousNumber = Boolean(values.previousRegistration) && values.previousRegistration !== 'N/A';

    return (
        <>
            <Col xs={24} sm={12}>
                <TextInput
                    name="pan"
                    label="PAN Number"
                    placeholder="Enter the PAN"
                    type="text"
                    classes="h-10"
                    isRequired
                    isDisabled={isDisabled}
                    maxLength={10}
                    convertToUppercase
                />
            </Col>
            <Col xs={24} sm={12}>
                <DatePickerInput
                    name="incorporationDate"
                    label="Incorporation Date"
                    placeholder="DD-MM-YYYY"
                    maxDate={dayjs()}
                    classes="h-10 w-full"
                    isRequired
                    isDisabled={isDisabled}
                />
            </Col>

            <Col xs={24} sm={12}>
                <SelectInput
                    name="gstin"
                    label="Do you have GSTIN?"
                    placeholder="Select an option"
                    classes="h-10"
                    isRequired
                    isDisabled={isDisabled}
                    options={GSTIN_OPTIONS}
                />
            </Col>
            <Col xs={24} sm={12}>
                <SelectInput
                    name="previousRegistration"
                    label="Previous EM-II / UAM"
                    placeholder="Select an option"
                    classes="h-10"
                    isRequired
                    isDisabled={isDisabled}
                    options={PREVIOUS_REGISTRATION_OPTIONS}
                />
            </Col>
            {needsPreviousNumber && (
                <Col xs={24}>
                    <TextInput
                        name="previousRegistrationNumber"
                        label="Previous EM / UAM Number"
                        placeholder="Enter the previous EM / UAM number"
                        type="text"
                        classes="h-10"
                        isRequired
                        isDisabled={isDisabled}
                        convertToUppercase
                    />
                </Col>
            )}
        </>
    );
};

export default UdyamRegistrationFields;
