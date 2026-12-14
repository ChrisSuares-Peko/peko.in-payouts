import { Col, Form, Row } from 'antd';

import SelectInput from '@components/atomic/inputs/SelectInput';

import { DSC_AVAILABLE_OPTIONS, PAN_SALUTATION_OPTIONS } from '../../utils/panForm';
import VendorDirectorSelect from '../vendorDirector/VendorDirectorSelect';

interface PanApplicationDetailsStepProps {
    directorOptions: { label: string; value: string }[];
    isLoadingDirectors: boolean;
    onSelectDirector: (directorId: string) => void;
    onAddDirector: () => void;
}

const PanApplicationDetailsStep = ({
    directorOptions,
    isLoadingDirectors,
    onSelectDirector,
    onAddDirector,
}: PanApplicationDetailsStepProps) => (
    <Form layout="vertical" className="[&_.ant-form-item]:!mb-3">
        <Row gutter={[16, 8]}>
            <Col xs={24} sm={12}>
                <SelectInput
                    name="salutation"
                    label="Salutation"
                    placeholder="Select"
                    classes="h-10"
                    isRequired
                    options={PAN_SALUTATION_OPTIONS}
                />
            </Col>
            <Col xs={24} sm={12}>
                <VendorDirectorSelect
                    name="authorizedPersonId"
                    label="Authorized Person"
                    placeholder={isLoadingDirectors ? 'Loading…' : 'Select the authorized person'}
                    isDisabled={isLoadingDirectors}
                    options={directorOptions}
                    onSelectDirector={onSelectDirector}
                    onAddDirector={onAddDirector}
                />
            </Col>
            <Col xs={24} sm={12}>
                <SelectInput
                    name="dscAvailable"
                    label="DSC Available"
                    placeholder="Select"
                    classes="h-10"
                    isRequired
                    options={DSC_AVAILABLE_OPTIONS}
                />
            </Col>
        </Row>
    </Form>
);

export default PanApplicationDetailsStep;
