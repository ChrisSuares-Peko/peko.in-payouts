import { Col, Form, Row } from 'antd';
import { useFormikContext } from 'formik';

import SelectInput from '@components/atomic/inputs/SelectInput';
import TextAreaInput from '@components/atomic/inputs/TextAreaInput';
import TextInput from '@components/atomic/inputs/TextInput';

import StartupIndiaCategoriesSelect from './StartupIndiaCategoriesSelect';
import { VendorBusiness } from '../../apis';
import { StartupIndiaFormValues } from '../../types/startupIndia';
import { STAGE_OPTIONS, industryOptions, sectorOptions } from '../../utils/startupIndiaForm';
import { SALUTATION_OPTIONS } from '../../utils/vendorDirector';
import VendorDirectorSelect from '../vendorDirector/VendorDirectorSelect';

interface StartupIndiaForm1StepProps {
    businesses: VendorBusiness[];
    isLoadingBusinesses: boolean;
    directorOptions: { label: string; value: string }[];
    isLoadingDirectors: boolean;
    onSelectBusiness: (business: VendorBusiness | undefined) => void;
    onSelectDirector: (directorId: string) => void;
    onAddDirector: () => void;
    // Locks Form 1 while Continue drafts Form 2.
    isGenerating: boolean;
}

const stripSpaces = (value: string) => value.replace(/\s/g, '');
// A pasted +91 / leading-0 number drops its prefix; otherwise extra typed digits are ignored, so the
// number never shifts under the user.
const toMobileNumber = (value: string) => {
    const digits = value.replace(/\D/g, '');
    if (digits.length === 12 && digits.startsWith('91')) return digits.slice(2);
    if (digits.length === 11 && digits.startsWith('0')) return digits.slice(1);
    return digits.slice(0, 10);
};

const authorizedPersonPlaceholder = (hasBusiness: boolean, isLoading: boolean) => {
    if (!hasBusiness) return 'Select a business first';
    if (isLoading) return 'Loading people…';
    return 'Search the authorized person';
};

const StartupIndiaForm1Step = ({
    businesses,
    isLoadingBusinesses,
    directorOptions,
    isLoadingDirectors,
    onSelectBusiness,
    onSelectDirector,
    onAddDirector,
    isGenerating,
}: StartupIndiaForm1StepProps) => {
    const { values, setFieldValue } = useFormikContext<StartupIndiaFormValues>();
    const businessOptions = businesses.map((b) => ({ label: b.business_name, value: String(b.application_id) }));

    return (
        <Form layout="vertical" className="[&_.ant-form-item]:!mb-3" disabled={isGenerating}>
            <Row gutter={[16, 8]}>
                <Col xs={24}>
                    <SelectInput
                        name="businessApplicationId"
                        label="Business"
                        placeholder={isLoadingBusinesses ? 'Loading businesses…' : 'Select the business'}
                        classes="h-10"
                        isRequired
                        isDisabled={isLoadingBusinesses}
                        showSearch
                        options={businessOptions}
                        handleChange={(value) => onSelectBusiness(businesses.find((b) => String(b.application_id) === value))}
                    />
                </Col>
                <Col xs={24} sm={8}>
                    <SelectInput name="salutation" label="Salutation" placeholder="Select" classes="h-10" isRequired options={SALUTATION_OPTIONS} />
                </Col>
                <Col xs={24} sm={16}>
                    <VendorDirectorSelect
                        name="authorizedPersonId"
                        label="Authorized Person"
                        placeholder={authorizedPersonPlaceholder(Boolean(values.businessApplicationId), isLoadingDirectors)}
                        isDisabled={!values.businessApplicationId || isLoadingDirectors}
                        options={directorOptions}
                        onSelectDirector={onSelectDirector}
                        onAddDirector={onAddDirector}
                    />
                </Col>
                <Col xs={24} sm={12}>
                    <TextInput name="emailId" label="Email ID" type="text" placeholder="Enter email" isRequired allowedInputKeys={stripSpaces} />
                </Col>
                <Col xs={24} sm={12}>
                    <TextInput
                        name="mobileNumber"
                        label="Mobile Number"
                        type="text"
                        placeholder="Enter mobile number"
                        isRequired
                        allowedInputKeys={toMobileNumber}
                    />
                </Col>
                <Col xs={24} sm={12}>
                    <SelectInput name="stage" label="Stage" placeholder="Select the stage" classes="h-10" isRequired options={STAGE_OPTIONS} />
                </Col>
                <Col xs={24} sm={12}>
                    <TextInput
                        name="numberOfEmployees"
                        label="Number of Employees"
                        type="text"
                        placeholder="Enter headcount"
                        isRequired
                        allowNumbersOnly
                        maxLength={7}
                    />
                </Col>
                <Col xs={24} sm={12}>
                    <SelectInput
                        name="industry"
                        label="Industry"
                        placeholder="Select the industry"
                        classes="h-10"
                        isRequired
                        showSearch
                        options={industryOptions(values.industry)}
                        handleChange={() => setFieldValue('sector', '')}
                    />
                </Col>
                <Col xs={24} sm={12}>
                    <SelectInput
                        name="sector"
                        label="Sector"
                        placeholder={values.industry ? 'Select the sector' : 'Select an industry first'}
                        classes="h-10"
                        isRequired
                        showSearch
                        isDisabled={!values.industry}
                        options={sectorOptions(values.industry, values.sector)}
                    />
                </Col>
                <Col xs={24}>
                    <StartupIndiaCategoriesSelect />
                </Col>
                <Col xs={24}>
                    <TextAreaInput name="aboutCompany" label="About Company" placeholder="Describe the company in a few lines" isRequired minRows={3} />
                </Col>
                <Col xs={24}>
                    <TextInput name="websiteLink" label="Website Link" type="text" placeholder="https://www.example.com" allowedInputKeys={stripSpaces} />
                </Col>
            </Row>
        </Form>
    );
};

export default StartupIndiaForm1Step;
