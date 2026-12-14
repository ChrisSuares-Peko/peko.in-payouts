import { Col, Form, Row } from 'antd';
import { useFormikContext } from 'formik';

import DatePickerInput from '@components/atomic/inputs/DatePickerInput';
import RadioGroupInput from '@components/atomic/inputs/RadioGroupInput';
import SelectInput from '@components/atomic/inputs/SelectInput';
import TextInput from '@components/atomic/inputs/TextInput';

import { PtApplicationValues } from '../../types';
import { PT_CHENNAI_CATEGORY_TYPE_OPTIONS, PT_PROPERTY_TAX_AVAILABLE_OPTIONS } from '../../utils/ptForm';

// §6.1 — shown only while the loaded business district is Chennai. "Zone through street are a
// cascade: each child stays locked until the parent is chosen" describes real vendor master data
// (zone/ward/area lists) that isn't available from any confirmed endpoint yet, so those fields are
// plain text here rather than a fabricated cascading Select — same approach categorySubType takes
// below, where the doc confirms the field exists but not its option list.
const PtChennaiFields = () => {
    const { values } = useFormikContext<PtApplicationValues>();
    const hasPropertyTaxNumber = values.propertyTaxNumberAvailable === 'yes';
    const addressCascadeChosen = values.propertyTaxNumberAvailable === 'no';

    return (
        <Form layout="vertical" className="[&_.ant-form-item]:!mb-3">
            <Row gutter={[16, 8]}>
                <Col xs={24} sm={12}>
                    <RadioGroupInput
                        name="propertyTaxNumberAvailable"
                        label="Property Tax Number Available"
                        isRequired
                        options={PT_PROPERTY_TAX_AVAILABLE_OPTIONS}
                    />
                </Col>
                {hasPropertyTaxNumber && (
                    <Col xs={24} sm={12}>
                        <TextInput
                            name="propertyTaxNumber"
                            label="Property Tax Number"
                            type="text"
                            classes="h-10"
                            isRequired
                            placeholder="Enter the property tax number"
                        />
                    </Col>
                )}
                {addressCascadeChosen && (
                    <>
                        <Col xs={24} sm={12}>
                            <TextInput
                                name="doorNo"
                                label="Door No"
                                type="text"
                                classes="h-10"
                                isRequired
                                placeholder="Enter the door number"
                            />
                        </Col>
                        <Col xs={24} sm={12}>
                            <TextInput name="zone" label="Zone" type="text" classes="h-10" placeholder="Enter the zone" />
                        </Col>
                        <Col xs={24} sm={12}>
                            <TextInput
                                name="wardOrDivision"
                                label="Ward or Division"
                                type="text"
                                classes="h-10"
                                placeholder="Enter the ward or division"
                            />
                        </Col>
                        <Col xs={24} sm={12}>
                            <TextInput
                                name="area"
                                label="Area"
                                type="text"
                                classes="h-10"
                                isRequired
                                placeholder="Enter the area"
                            />
                        </Col>
                        <Col xs={24} sm={12}>
                            <TextInput
                                name="locality"
                                label="Locality"
                                type="text"
                                classes="h-10"
                                placeholder="Enter the locality"
                            />
                        </Col>
                        <Col xs={24} sm={12}>
                            <TextInput
                                name="street"
                                label="Street"
                                type="text"
                                classes="h-10"
                                placeholder="Enter the street"
                            />
                        </Col>
                        <Col xs={24} sm={12}>
                            <TextInput
                                name="chennaiPincode"
                                label="Pincode"
                                type="text"
                                classes="h-10"
                                isRequired
                                allowNumbersOnly
                                maxLength={6}
                                placeholder="Enter the 6-digit pincode"
                            />
                        </Col>
                    </>
                )}
                <Col xs={24} sm={12}>
                    <SelectInput
                        name="categoryType"
                        label="Category Type"
                        placeholder="Select the category type"
                        classes="h-10"
                        isRequired
                        options={PT_CHENNAI_CATEGORY_TYPE_OPTIONS}
                    />
                </Col>
                <Col xs={24} sm={12}>
                    <TextInput
                        name="categorySubType"
                        label="Category Sub Type"
                        type="text"
                        classes="h-10"
                        placeholder="Enter the category sub type"
                    />
                </Col>
                <Col xs={24} sm={12}>
                    <DatePickerInput
                        name="dateOfCommencement"
                        label="Date of Commencement"
                        placeholder="Select the date of commencement"
                        isRequired
                    />
                </Col>
                <Col xs={24} sm={12}>
                    <TextInput
                        name="halfYearlyGrossIncome"
                        label="Half-Yearly Gross Income"
                        type="text"
                        classes="h-10"
                        isRequired
                        allowNumbersOnly
                        placeholder="Enter the half-yearly gross income"
                    />
                </Col>
            </Row>
        </Form>
    );
};

export default PtChennaiFields;
