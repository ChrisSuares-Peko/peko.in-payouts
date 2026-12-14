import { Flex, Form, Typography } from 'antd';

import CheckboxInput from '@components/atomic/inputs/CheckboxInput';
import TextInput from '@components/atomic/inputs/TextInput';

import UdyamAddressFields from './UdyamAddressFields';

const { Text } = Typography;

interface UdyamFormTwoFieldsProps {
    statesList: { label: string; value: string }[];
    businessDistrictOptions: { label: string; value: string }[];
    unitDistrictOptions: { label: string; value: string }[];
    onBusinessStateChange: (state: string) => void;
    onUnitStateChange: (state: string) => void;
    onBusinessPincodeChange: (value: string) => void;
    onUnitPincodeChange: (value: string) => void;
    lookingUpPin: 'businessAddress' | 'unitAddress' | null;
    plantSameAsBusinessAddress: boolean;
    isDisabled?: boolean;
}

// Doc section 5 Step 3 — the business address, then the Plant / Unit block. The checkbox only
// governs whether the unit block is asked for: the document is explicit that it must not be
// assumed to copy the business address into those fields.
const UdyamFormTwoFields = ({
    statesList,
    businessDistrictOptions,
    unitDistrictOptions,
    onBusinessStateChange,
    onUnitStateChange,
    onBusinessPincodeChange,
    onUnitPincodeChange,
    lookingUpPin,
    plantSameAsBusinessAddress,
    isDisabled = false,
}: UdyamFormTwoFieldsProps) => (
    <Form layout="vertical" className="[&_.ant-form-item]:!mb-3">
        <Flex vertical gap={16}>
            <Text strong className="!text-[15px] !text-[#1e293b]">
                Business Address
            </Text>
            <UdyamAddressFields
                prefix="businessAddress"
                statesList={statesList}
                districtOptions={businessDistrictOptions}
                onStateChange={onBusinessStateChange}
                onPincodeChange={onBusinessPincodeChange}
                isLookingUpPin={lookingUpPin === 'businessAddress'}
                showBlock
                isDisabled={isDisabled}
            />

            <Text strong className="!text-[15px] !text-[#1e293b]">
                Plant / Unit
            </Text>
            <TextInput
                name="unitName"
                label="Unit Name" placeholder="Enter the unit name"
                type="text"
                classes="h-10"
                isRequired
                isDisabled={isDisabled}
            />
            <CheckboxInput name="plantSameAsBusinessAddress" disabled={isDisabled}>
                Plant / Unit Location Same as Business Address
            </CheckboxInput>

            {!plantSameAsBusinessAddress && (
                <>
                    <Text strong className="!text-[15px] !text-[#1e293b]">
                        Plant / Unit Address
                    </Text>
                    <UdyamAddressFields
                        prefix="unitAddress"
                        statesList={statesList}
                        districtOptions={unitDistrictOptions}
                        onStateChange={onUnitStateChange}
                        onPincodeChange={onUnitPincodeChange}
                        isLookingUpPin={lookingUpPin === 'unitAddress'}
                        isDisabled={isDisabled}
                    />
                </>
            )}
        </Flex>
    </Form>
);

export default UdyamFormTwoFields;
