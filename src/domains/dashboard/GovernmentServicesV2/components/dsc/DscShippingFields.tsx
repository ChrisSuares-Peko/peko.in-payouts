import { LoadingOutlined } from '@ant-design/icons';
import { Col, Form, Row, Typography } from 'antd';

import SelectInput from '@components/atomic/inputs/SelectInput';
import TextInput from '@components/atomic/inputs/TextInput';

import { FILING_TYPE_OPTIONS } from '../../utils/dscForm';

const { Text } = Typography;

interface DscShippingFieldsProps {
    countryOptions: { label: string; value: string }[];
    // Doc §9.1 — hidden on the non-Indian path, and hidden-field errors are ignored.
    showFilingType: boolean;
    // Individual's Indian path only.
    showAadhaar?: boolean;
    isLookingUpPincode: boolean;
    onPincodeChange: (value: string) => void;
    isDisabled?: boolean;
}

// Doc §9.2's token-delivery address plus §9.1's Filing Type — the whole left column of Figure 1.
// This is the shipping address, never the person's residential one. Fields bind to Formik through
// the shared atomic inputs' `name` prop, so no values/setFieldValue is needed here.
const DscShippingFields = ({
    countryOptions,
    showFilingType,
    showAadhaar = false,
    isLookingUpPincode,
    onPincodeChange,
    isDisabled = false,
}: DscShippingFieldsProps) => (
    <Form layout="vertical" className="[&_.ant-form-item]:!mb-3">
        <Row gutter={[16, 8]}>
            {showFilingType && (
                <Col xs={24} sm={12}>
                    <SelectInput
                        name="filingType"
                        label="Filing Type"
                        placeholder="Select the filing type"
                        classes="h-10"
                        isRequired
                        isDisabled={isDisabled}
                        options={FILING_TYPE_OPTIONS}
                    />
                </Col>
            )}
            {showAadhaar && (
                <Col xs={24} sm={12}>
                    <TextInput
                        name="aadhaarNumber"
                        label="Aadhaar Number"
                        type="text"
                        classes="h-10"
                        isRequired
                        isDisabled={isDisabled}
                        allowNumbersOnly
                        maxLength={12}
                        placeholder="Enter the 12-digit aadhaar number"
                    />
                </Col>
            )}

            {/* Where the DSC token is shipped; users otherwise tend to enter the registered address. */}
            <Col xs={24}>
                <Text strong className="!text-[16px]">
                    Delivery Address
                </Text>
            </Col>
            <Col xs={24} sm={12}>
                <TextInput
                    name="addressLine1"
                    label="Address Line 1"
                    type="text"
                    classes="h-10"
                    isRequired
                    isDisabled={isDisabled}
                    maxLength={100}
                    placeholder="Enter address line 1"
                />
            </Col>
            <Col xs={24} sm={12}>
                <TextInput
                    name="addressLine2"
                    label="Address Line 2"
                    type="text"
                    classes="h-10"
                    isRequired
                    isDisabled={isDisabled}
                    maxLength={100}
                    placeholder="Enter address line 2"
                />
            </Col>

            <Col xs={24} sm={12}>
                <TextInput
                    name="pincode"
                    label="Pincode"
                    type="text"
                    classes="h-10"
                    isRequired
                    isDisabled={isDisabled}
                    allowNumbersOnly
                    maxLength={6}
                    handleChange={onPincodeChange}
                    suffix={isLookingUpPincode ? <LoadingOutlined /> : undefined}
                    placeholder="5 or 6 digits"
                />
            </Col>
            <Col xs={24} sm={12}>
                <SelectInput
                    name="country"
                    label="Country"
                    placeholder="Select the delivery country"
                    classes="h-10"
                    isRequired
                    isDisabled={isDisabled}
                    options={countryOptions}
                    showSearch
                    optionFilterProp="label"
                />
            </Col>

            <Col xs={24} sm={12}>
                <TextInput
                    name="city"
                    label="City"
                    type="text"
                    classes="h-10"
                    isRequired
                    isDisabled={isDisabled}
                    placeholder="Fills from the pincode"
                />
            </Col>
            <Col xs={24} sm={12}>
                <TextInput
                    name="state"
                    label="State"
                    type="text"
                    classes="h-10"
                    isRequired
                    isDisabled={isDisabled}
                    placeholder="Fills from the pincode"
                />
            </Col>
        </Row>
    </Form>
);

export default DscShippingFields;
