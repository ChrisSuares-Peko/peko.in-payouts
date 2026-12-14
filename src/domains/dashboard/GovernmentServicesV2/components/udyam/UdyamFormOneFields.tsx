import { Col, Form, Row, Typography } from 'antd';

import SelectInput from '@components/atomic/inputs/SelectInput';
import TextInput from '@components/atomic/inputs/TextInput';

import UdyamAuthorisedPersonField from './UdyamAuthorisedPersonField';
import UdyamRegistrationFields from './UdyamRegistrationFields';
import { VendorDirector } from '../../apis';
import { UdyamDirectorKit } from '../../hooks/useUdyamApplicationData';
import {
    ACCOUNT_TYPE_OPTIONS,
    DIVYANG_OPTIONS,
    GENDER_OPTIONS,
    ORGANISATION_TYPE_OPTIONS,
    SOCIAL_CATEGORY_OPTIONS,
    UDYAM_SALUTATION_OPTIONS,
} from '../../utils/udyamForm';

const { Text } = Typography;

interface UdyamFormOneFieldsProps {
    onNameChange: (value: string) => void;
    // People on the vendor business (doc §6.1), via the shared director flow.
    directorKit: UdyamDirectorKit;
    userId: number;
    role: string;
    onPersonChange: (directorId: string) => void;
    onDirectorAdded: (director: VendorDirector, directorId: string) => void;
    // True while View Business reports no bank account for this business (doc §6.4 says these
    // are loaded, never typed — but the vendor supplies none, so the form has to ask).
    askForBank: boolean;
    isDisabled?: boolean;
}

// Doc §5 Step 2 / §6.1 — enterprise and person. Company Name arrives prefilled from the
// business; Authorized Person uses the shared director picker and its Add flow.
const UdyamFormOneFields = ({
    onNameChange,
    directorKit,
    userId,
    role,
    onPersonChange,
    onDirectorAdded,
    askForBank,
    isDisabled = false,
}: UdyamFormOneFieldsProps) => (
    <Form layout="vertical" className="[&_.ant-form-item]:!mb-3">
        <Row gutter={[16, 8]}>
            <Col xs={24}>
                <TextInput name="companyName" label="Company Name" placeholder="Enter the company name" type="text" classes="h-10" isRequired isDisabled={isDisabled} />
            </Col>

            <Col xs={24} sm={8}>
                <SelectInput
                    name="salutation"
                    label="Salutation"
                    placeholder="Select"
                    classes="h-10"
                    isRequired
                    isDisabled={isDisabled}
                    options={UDYAM_SALUTATION_OPTIONS}
                />
            </Col>
            <Col xs={24} sm={16}>
                <UdyamAuthorisedPersonField
                    kit={directorKit}
                    userId={userId}
                    role={role}
                    onSelect={onPersonChange}
                    onAdded={onDirectorAdded}
                    isDisabled={isDisabled}
                />
            </Col>

            <Col xs={24}>
                <TextInput
                    name="nameAsPerAadhaar"
                    label="Name (as per aadhaar card)"
                    type="text"
                    classes="h-10"
                    isRequired
                    isDisabled={isDisabled}
                    handleChange={onNameChange}
                    placeholder="Letters and spaces only"
                />
            </Col>
            <Col xs={24}>
                <TextInput name="businessActivity" label="Business Activity" placeholder="Enter the business activity" type="text" classes="h-10" isRequired isDisabled={isDisabled} />
            </Col>

            {/* Three independent figures — never summed, and no MSME class is derived. */}
            <Col xs={24} sm={8}>
                <TextInput name="wdv" label="WDV (Written Down Value)" placeholder="Enter the WDV" type="text" classes="h-10" isRequired isDisabled={isDisabled} allowDecimalsOnly />
            </Col>
            <Col xs={24} sm={8}>
                <TextInput name="exclusionCost" label="Exclusion Cost" placeholder="Enter the exclusion cost" type="text" classes="h-10" isRequired isDisabled={isDisabled} allowDecimalsOnly />
            </Col>
            <Col xs={24} sm={8}>
                <TextInput name="totalTurnover" label="Total Turnover" placeholder="Enter the total turnover" type="text" classes="h-10" isRequired isDisabled={isDisabled} allowDecimalsOnly />
            </Col>

            <Col xs={24}>
                <SelectInput
                    name="organisationType"
                    label="Organisation Type"
                    placeholder="Select the organisation type"
                    classes="h-10"
                    isRequired
                    isDisabled={isDisabled}
                    options={ORGANISATION_TYPE_OPTIONS}
                    showSearch
                    optionFilterProp="label"
                />
            </Col>

            <UdyamRegistrationFields isDisabled={isDisabled} />

            <Col xs={24} sm={12}>
                <TextInput name="mobile" label="Mobile" placeholder="Enter the mobile number" type="text" classes="h-10" isRequired isDisabled={isDisabled} allowNumbersOnly maxLength={10} />
            </Col>
            <Col xs={24} sm={12}>
                <TextInput name="email" label="Email" placeholder="Enter the email address" type="text" classes="h-10" isRequired isDisabled={isDisabled} />
            </Col>

            <Col xs={24} sm={8}>
                <SelectInput name="gender" label="Gender" placeholder="Select the gender" classes="h-10" isRequired isDisabled={isDisabled} options={GENDER_OPTIONS} />
            </Col>
            <Col xs={24} sm={8}>
                <SelectInput name="socialCategory" label="Social Category" placeholder="Select the category" classes="h-10" isRequired isDisabled={isDisabled} options={SOCIAL_CATEGORY_OPTIONS} />
            </Col>
            <Col xs={24} sm={8}>
                <SelectInput
                    name="divyang"
                    label="Divyang (Specially Abled)"
                    placeholder="Select an option"
                    classes="h-10"
                    isRequired
                    isDisabled={isDisabled}
                    options={DIVYANG_OPTIONS}
                />
            </Col>

            {askForBank && (
                <>
                    <Col xs={24}>
                        <Text className="!text-[14px] !font-semibold !text-[#1e293b]">Bank Details</Text>
                        <Text className="!block !text-[12px] !text-[#94a3b8]">
                            Not on file for this business yet — saved to it when you continue.
                        </Text>
                    </Col>
                    <Col xs={24} sm={12}>
                        <TextInput name="bank.accountName" label="Account Holder Name" placeholder="Enter the account holder name" type="text" classes="h-10" isRequired isDisabled={isDisabled} />
                    </Col>
                    <Col xs={24} sm={12}>
                        <SelectInput name="bank.accountType" label="Account Type" placeholder="Select the account type" classes="h-10" isRequired isDisabled={isDisabled} options={ACCOUNT_TYPE_OPTIONS} />
                    </Col>
                    <Col xs={24} sm={8}>
                        <TextInput name="bank.bankName" label="Bank Name" placeholder="Enter the bank name" type="text" classes="h-10" isRequired isDisabled={isDisabled} />
                    </Col>
                    <Col xs={24} sm={8}>
                        <TextInput name="bank.bankAccountNumber" label="Bank Account Number" placeholder="Enter the account number" type="text" classes="h-10" isRequired isDisabled={isDisabled} allowNumbersOnly maxLength={18} />
                    </Col>
                    <Col xs={24} sm={8}>
                        <TextInput name="bank.ifscCode" label="IFSC Code" placeholder="Enter the IFSC code" type="text" classes="h-10" isRequired isDisabled={isDisabled} maxLength={11} convertToUppercase />
                    </Col>
                </>
            )}
        </Row>
    </Form>
);

export default UdyamFormOneFields;
