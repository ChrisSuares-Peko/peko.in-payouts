import { Col, Form, Row } from 'antd';

import SelectInput from '@components/atomic/inputs/SelectInput';

import { SALUTATION_OPTIONS } from '../../utils/vendorDirector';
import VendorDirectorSelect from '../vendorDirector/VendorDirectorSelect';

interface DscCompanyFieldsProps {
    directorOptions: { label: string; value: string }[];
    isLoadingDirectors: boolean;
    onSelectPerson: (peopleId: string) => void;
    onAddPerson: () => void;
}

// DSC Company doc §5 Step 2 — salutation and the authorised person, picked from the people on the
// business (shared picker with Add Director, same as the other govt services).
const DscCompanyFields = ({ directorOptions, isLoadingDirectors, onSelectPerson, onAddPerson }: DscCompanyFieldsProps) => (
    <Form layout="vertical" className="[&_.ant-form-item]:!mb-3">
        <Row gutter={[16, 8]}>
            <Col xs={24} sm={8}>
                <SelectInput name="salutation" label="Salutation" placeholder="Select" classes="h-10" isRequired options={SALUTATION_OPTIONS} />
            </Col>
            <Col xs={24} sm={16}>
                <VendorDirectorSelect
                    name="authorisedPersonId"
                    label="Authorized Person"
                    placeholder={isLoadingDirectors ? 'Loading people…' : 'Please select the authorised person for Digital Signature - Company'}
                    isDisabled={isLoadingDirectors}
                    options={directorOptions}
                    onSelectDirector={onSelectPerson}
                    onAddDirector={onAddPerson}
                />
            </Col>
        </Row>
    </Form>
);

export default DscCompanyFields;
