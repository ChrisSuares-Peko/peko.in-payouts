import { Col, Form, Row } from 'antd';

import SelectInput from '@components/atomic/inputs/SelectInput';
import TextInput from '@components/atomic/inputs/TextInput';

import { FssaiLocationOption } from '../../apis/fssai';

interface FssaiAddressInfoStepProps {
    stateId: string;
    stateOptions: FssaiLocationOption[];
    isLoadingStates: boolean;
    onSelectState: (stateId: string) => void;
    districtId: string;
    districtOptions: FssaiLocationOption[];
    isLoadingDistricts: boolean;
    onSelectDistrict: (districtId: string) => void;
    subDivisionId: string;
    subDivisionOptions: FssaiLocationOption[];
    isLoadingSubDivisions: boolean;
    onSelectSubDivision: (subDivisionId: string) => void;
    villageId: string;
    villageOptions: FssaiLocationOption[];
    isLoadingVillages: boolean;
    onSelectVillage: (villageId: string) => void;
}

const toOptions = (rows: FssaiLocationOption[]) => rows.map((row) => ({ label: row.name, value: row.id }));

// Doc §6 Step 6 (Figure 3) — premises address. State/District/Sub Division/Village cascade
// sequentially from the FSSAI location API: each dropdown is disabled until its parent is picked.
const FssaiAddressInfoStep = ({
    stateId,
    stateOptions,
    isLoadingStates,
    onSelectState,
    districtId,
    districtOptions,
    isLoadingDistricts,
    onSelectDistrict,
    subDivisionId,
    subDivisionOptions,
    isLoadingSubDivisions,
    onSelectSubDivision,
    villageId,
    villageOptions,
    isLoadingVillages,
    onSelectVillage,
}: FssaiAddressInfoStepProps) => (
    <Form layout="vertical" className="[&_.ant-form-item]:!mb-3">
        <Row gutter={[16, 8]}>
            <Col xs={24}>
                <TextInput name="address" label="Address" type="text" classes="h-10" isRequired placeholder="Full premises line" />
            </Col>

            <Col xs={24} sm={12}>
                <SelectInput
                    name="stateId"
                    label="State"
                    placeholder="Select state"
                    classes="h-10"
                    isRequired
                    isDisabled={isLoadingStates}
                    loading={isLoadingStates}
                    showSearch
                    options={toOptions(stateOptions)}
                    handleChange={onSelectState}
                />
            </Col>
            <Col xs={24} sm={12}>
                <TextInput
                    name="pincode"
                    label="Pincode"
                    type="text"
                    classes="h-10"
                    isRequired
                    maxLength={6}
                    allowNumbersOnly
                    placeholder="Enter pincode"
                />
            </Col>

            <Col xs={24} sm={12}>
                <SelectInput
                    name="districtId"
                    label="District"
                    placeholder={!stateId ? 'Select state first' : 'Select district'}
                    classes="h-10"
                    isRequired
                    isDisabled={!stateId || isLoadingDistricts}
                    loading={isLoadingDistricts}
                    showSearch
                    options={toOptions(districtOptions)}
                    handleChange={onSelectDistrict}
                />
            </Col>
            <Col xs={24} sm={12}>
                <SelectInput
                    name="subDivisionId"
                    label="Sub Division"
                    placeholder={!districtId ? 'Select district first' : 'Select sub division'}
                    classes="h-10"
                    isRequired
                    isDisabled={!districtId || isLoadingSubDivisions}
                    loading={isLoadingSubDivisions}
                    showSearch
                    options={toOptions(subDivisionOptions)}
                    handleChange={onSelectSubDivision}
                />
            </Col>
            <Col xs={24} sm={12}>
                <SelectInput
                    name="villageId"
                    label="Village"
                    placeholder={!subDivisionId ? 'Select sub division first' : 'Select village'}
                    classes="h-10"
                    isRequired
                    isDisabled={!subDivisionId || isLoadingVillages}
                    loading={isLoadingVillages}
                    showSearch
                    options={toOptions(villageOptions)}
                    handleChange={onSelectVillage}
                />
            </Col>
        </Row>
    </Form>
);

export default FssaiAddressInfoStep;
