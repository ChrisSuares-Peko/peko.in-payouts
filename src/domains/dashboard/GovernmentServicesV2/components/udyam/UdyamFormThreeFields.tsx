import { Col, Form, Row, Typography } from 'antd';
import dayjs from 'dayjs';
import { useFormikContext } from 'formik';

import DatePickerInput from '@components/atomic/inputs/DatePickerInput';
import SelectInput from '@components/atomic/inputs/SelectInput';
import TextInput from '@components/atomic/inputs/TextInput';

import UdyamNicCodeRows from './UdyamNicCodeRows';
import useUdyamNicTree from '../../hooks/useUdyamNicTree';
import { UdyamValues } from '../../types';
import { MAJOR_ACTIVITY_OPTIONS } from '../../utils/nicCatalogue';
import { COMMENCED_OPERATIONS_OPTIONS } from '../../utils/udyamForm';

const { Text } = Typography;

interface UdyamFormThreeFieldsProps {
    userId: string | number;
    role: string;
    isDisabled?: boolean;
}

// Doc section 5 Step 4 — commencement, the NIC codes, and headcounts. The NIC tree comes from the
// vendor's dropdowns API; UdyamNicCodeRows handles one cascade per code.
const UdyamFormThreeFields = ({ userId, role, isDisabled = false }: UdyamFormThreeFieldsProps) => {
    const { tree, isLoading } = useUdyamNicTree(userId, role);
    const { values } = useFormikContext<UdyamValues>();

    return (
        <Form layout="vertical" className="[&_.ant-form-item]:!mb-3">
            <Row gutter={[16, 8]}>
                <Col xs={24} sm={12}>
                    <SelectInput
                        name="commencedOperations"
                        label="Commenced Operations"
                        placeholder="Select an option"
                        classes="h-10"
                        isRequired
                        isDisabled={isDisabled}
                        options={COMMENCED_OPERATIONS_OPTIONS}
                    />
                </Col>
                <Col xs={24} sm={12}>
                    {values.commencedOperations === 'Yes' && (
                        <DatePickerInput
                            name="commencementDate"
                            label="Commencement Date"
                            placeholder="DD-MM-YYYY"
                            maxDate={dayjs()}
                            classes="h-10 w-full"
                            isRequired
                            isDisabled={isDisabled}
                        />
                    )}
                </Col>

                <Col xs={24} sm={12}>
                    <SelectInput
                        name="majorActivity"
                        label="Major Activity"
                        placeholder="Select the major activity"
                        classes="h-10"
                        isRequired
                        isDisabled={isDisabled}
                        options={MAJOR_ACTIVITY_OPTIONS}
                    />
                </Col>
                <Col xs={24}>
                    <UdyamNicCodeRows tree={tree} isLoading={isLoading} isDisabled={isDisabled} />
                </Col>

                <Col xs={24}>
                    <Text strong className="!text-[15px] !text-[#1e293b]">
                        Employees
                    </Text>
                </Col>
                <Col xs={24} sm={8}>
                    <TextInput
                        name="maleEmployees"
                        label="Male Employees" placeholder="Enter the count"
                        type="text"
                        classes="h-10"
                        isRequired
                        isDisabled={isDisabled}
                        allowNumbersOnly
                    />
                </Col>
                <Col xs={24} sm={8}>
                    <TextInput
                        name="femaleEmployees"
                        label="Female Employees" placeholder="Enter the count"
                        type="text"
                        classes="h-10"
                        isRequired
                        isDisabled={isDisabled}
                        allowNumbersOnly
                    />
                </Col>
                <Col xs={24} sm={8}>
                    <TextInput
                        name="otherEmployees"
                        label="Others" placeholder="Enter the count"
                        type="text"
                        classes="h-10"
                        isRequired
                        isDisabled={isDisabled}
                        allowNumbersOnly
                    />
                </Col>
            </Row>
        </Form>
    );
};

export default UdyamFormThreeFields;
