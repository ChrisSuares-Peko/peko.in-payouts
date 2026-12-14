import { LoadingOutlined } from '@ant-design/icons';
import { Col, Row } from 'antd';

import SelectInput from '@components/atomic/inputs/SelectInput';
import TextInput from '@components/atomic/inputs/TextInput';

interface UdyamAddressFieldsProps {
    // Formik path this block binds to — 'businessAddress' or 'unitAddress'.
    prefix: string;
    statesList: { label: string; value: string }[];
    districtOptions: { label: string; value: string }[];
    onStateChange: (state: string) => void;
    // Fills City / State / District from a valid 6-digit PIN.
    onPincodeChange: (value: string) => void;
    isLookingUpPin?: boolean;
    // Figure 2's unit block has no Block field; only the business address shows one.
    showBlock?: boolean;
    isDisabled?: boolean;
}

// One address block, used twice on Form 2. The shared atomic inputs resolve dotted names through
// Formik's getIn, so the nested paths bind without any extra plumbing.
const UdyamAddressFields = ({
    prefix,
    statesList,
    districtOptions,
    onStateChange,
    onPincodeChange,
    isLookingUpPin = false,
    showBlock = false,
    isDisabled = false,
}: UdyamAddressFieldsProps) => (
    <Row gutter={[16, 8]}>
        <Col xs={24} sm={12}>
            <TextInput name={`${prefix}.flatDoorNo`} label="Flat / Door No." placeholder="Enter the flat / door no." type="text" classes="h-10" isRequired isDisabled={isDisabled} />
        </Col>
        <Col xs={24} sm={12}>
            <TextInput name={`${prefix}.buildingName`} label="Building Name" placeholder="Enter the building name" type="text" classes="h-10" isRequired isDisabled={isDisabled} />
        </Col>

        <Col xs={24} sm={12}>
            <TextInput name={`${prefix}.villageTown`} label="Village / Town" placeholder="Enter the village / town" type="text" classes="h-10" isRequired isDisabled={isDisabled} />
        </Col>
        {showBlock && (
            <Col xs={24} sm={12}>
                <TextInput name={`${prefix}.block`} label="Block" placeholder="Enter the block" type="text" classes="h-10" isRequired isDisabled={isDisabled} />
            </Col>
        )}

        <Col xs={24} sm={12}>
            <TextInput name={`${prefix}.roadStreet`} label="Road / Street" placeholder="Enter the road / street" type="text" classes="h-10" isRequired isDisabled={isDisabled} />
        </Col>
        <Col xs={24} sm={12}>
            <TextInput name={`${prefix}.city`} label="City" placeholder="Enter the city" type="text" classes="h-10" isRequired isDisabled={isDisabled} />
        </Col>

        <Col xs={24} sm={12}>
            <SelectInput
                name={`${prefix}.state`}
                label="State"
                placeholder="Select the state"
                classes="h-10"
                isRequired
                isDisabled={isDisabled}
                options={statesList}
                showSearch
                optionFilterProp="label"
                allowClear
                handleChange={onStateChange}
            />
        </Col>
        <Col xs={24} sm={12}>
            <SelectInput
                name={`${prefix}.district`}
                label="District"
                placeholder="Select the district"
                classes="h-10"
                isRequired
                isDisabled={isDisabled}
                options={districtOptions}
                showSearch
                optionFilterProp="label"
                allowClear
            />
        </Col>

        <Col xs={24} sm={12}>
            <TextInput
                name={`${prefix}.pinCode`}
                label="PIN Code" placeholder="Enter the PIN code"
                type="text"
                classes="h-10"
                isRequired
                isDisabled={isDisabled}
                allowNumbersOnly
                maxLength={6}
                handleChange={onPincodeChange}
                suffix={isLookingUpPin ? <LoadingOutlined /> : undefined}
            />
        </Col>
    </Row>
);

export default UdyamAddressFields;
