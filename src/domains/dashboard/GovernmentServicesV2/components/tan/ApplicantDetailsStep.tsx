import { Col, Form, Row } from 'antd';

import SelectInput from '@components/atomic/inputs/SelectInput';

import VendorDirectorSelect from '../vendorDirector/VendorDirectorSelect';

const SALUTATION_OPTIONS = [
    { label: 'Mr.', value: 'Mr.' },
    { label: 'Mrs.', value: 'Mrs.' },
    { label: 'Ms.', value: 'Ms.' },
    { label: 'Dr.', value: 'Dr.' },
    { label: 'Miss.', value: 'Miss.' },
    { label: 'Prof.', value: 'Prof.' },
];

const DSC_OPTIONS = [
    { label: 'Yes', value: 'Yes' },
    { label: 'No', value: 'No' },
];

export interface ApplicantDetailsStepProps {
    personOptions: { label: string; value: string }[];
    isLoadingPeople: boolean;
    onSelectPerson: (name: string) => void;
    onAddPerson: () => void;
}

const ApplicantDetailsStep = ({ personOptions, isLoadingPeople, onSelectPerson, onAddPerson }: ApplicantDetailsStepProps) => (
    <Form layout="vertical" className="[&_.ant-form-item]:!mb-4">
        <Row gutter={[12, 0]}>
            <Col span={8}>
                <SelectInput
                    name="salutation"
                    label="Salutation"
                    placeholder="Mr."
                    classes="h-10"
                    isRequired
                    options={SALUTATION_OPTIONS}
                />
            </Col>
            <Col span={16}>
                <VendorDirectorSelect
                    name="authorizedPerson"
                    label="Authorized Person"
                    options={personOptions}
                    placeholder={isLoadingPeople ? 'Loading…' : 'Select or add a person'}
                    isDisabled={isLoadingPeople}
                    onSelectDirector={onSelectPerson}
                    onAddDirector={onAddPerson}
                />
            </Col>
            <Col span={24}>
                <SelectInput
                    name="dscAvailable"
                    label="DSC Available"
                    classes="h-10"
                    isRequired
                    options={DSC_OPTIONS}
                    placeholder='Enter DSC'
                />
            </Col>
        </Row>
    </Form>
);

export default ApplicantDetailsStep;
