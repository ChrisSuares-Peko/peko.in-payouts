import { Col, Form, Row } from 'antd';

import SelectInput from '@components/atomic/inputs/SelectInput';

import { VendorBusiness } from '../../apis';
import { PersonSlot } from '../../hooks/useVirtualOfficePeople';
import { SALUTATION_OPTIONS } from '../../utils/vendorDirector';
import { VIRTUAL_OFFICE_STATE_OPTIONS } from '../../utils/virtualOfficeForm';
import VendorDirectorSelect from '../vendorDirector/VendorDirectorSelect';

interface VirtualOfficeFormStepProps {
    businesses: VendorBusiness[];
    isLoadingBusinesses: boolean;
    hasBusiness: boolean;
    directorOptions: { label: string; value: string }[];
    isLoadingDirectors: boolean;
    // Set when the paid plan names the state; the field is then fixed.
    planState: string;
    onSelectBusiness: (business: VendorBusiness | undefined) => void;
    onSelectPerson: (slot: PersonSlot, peopleId: string) => void;
    onAddDirector: (slot: PersonSlot) => void;
}

const PERSON_ROWS: { slot: PersonSlot; salutation: string; person: string; label: string }[] = [
    { slot: 'authorized', salutation: 'salutation', person: 'authorizedPersonId', label: 'Authorized Person' },
    { slot: 'witness1', salutation: 'witness1Salutation', person: 'witness1Id', label: 'Witness 1' },
    { slot: 'witness2', salutation: 'witness2Salutation', person: 'witness2Id', label: 'Witness 2' },
];

// Doc §5 Steps 2–3: three salutation + person pairs and the Virtual Office State.
const VirtualOfficeFormStep = ({
    businesses,
    isLoadingBusinesses,
    hasBusiness,
    directorOptions,
    isLoadingDirectors,
    planState,
    onSelectBusiness,
    onSelectPerson,
    onAddDirector,
}: VirtualOfficeFormStepProps) => {
    const businessOptions = businesses.map((b) => ({ label: b.business_name, value: String(b.application_id) }));
    const personPlaceholder = (label: string) => {
        if (!hasBusiness) return 'Select a business first';
        return isLoadingDirectors ? 'Loading people…' : `Search ${label.toLowerCase()}`;
    };

    return (
        <Form layout="vertical" className="[&_.ant-form-item]:!mb-3">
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
                {PERSON_ROWS.map(({ slot, salutation, person, label }) => [
                    <Col key={`${slot}-salutation`} xs={24} sm={8}>
                        <SelectInput name={salutation} label="Salutation" placeholder="Select" classes="h-10" isRequired options={SALUTATION_OPTIONS} />
                    </Col>,
                    <Col key={`${slot}-person`} xs={24} sm={16}>
                        <VendorDirectorSelect
                            name={person}
                            label={label}
                            placeholder={personPlaceholder(label)}
                            isDisabled={!hasBusiness || isLoadingDirectors}
                            options={directorOptions}
                            onSelectDirector={(peopleId) => onSelectPerson(slot, peopleId)}
                            onAddDirector={() => onAddDirector(slot)}
                        />
                    </Col>,
                ])}
                <Col xs={24}>
                    <SelectInput
                        name="virtualOfficeState"
                        label="Virtual Office State"
                        placeholder="Select the state"
                        classes="h-10"
                        isRequired
                        isDisabled={Boolean(planState)}
                        showSearch
                        options={VIRTUAL_OFFICE_STATE_OPTIONS}
                    />
                </Col>
            </Row>
        </Form>
    );
};

export default VirtualOfficeFormStep;
