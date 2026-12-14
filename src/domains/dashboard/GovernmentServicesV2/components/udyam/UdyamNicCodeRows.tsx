import { DeleteOutlined, PlusOutlined } from '@ant-design/icons';
import { Button, Col, Flex, Row, Typography } from 'antd';
import { FieldArray, useFormikContext } from 'formik';

import SelectInput from '@components/atomic/inputs/SelectInput';

import { UdyamValues } from '../../types';
import {
    NicTree,
    getNicActivityOptions,
    getNicFiveDigitOptions,
    getNicFourDigitOptions,
    getNicTwoDigitOptions,
} from '../../utils/nicCatalogue';
import { EMPTY_NIC_CODE } from '../../utils/udyamForm';

const { Text } = Typography;

interface UdyamNicCodeRowsProps {
    tree: NicTree | null;
    isLoading: boolean;
    isDisabled?: boolean;
}

// One row per NIC code, each its own activity -> 2 -> 4 -> 5-digit cascade, so every 5-digit code
// stays tied to the 4- and 2-digit codes above it (sent grouped by activity as nic_codes).
const UdyamNicCodeRows = ({ tree, isLoading, isDisabled = false }: UdyamNicCodeRowsProps) => {
    const { values, setFieldValue } = useFormikContext<UdyamValues>();

    return (
        <FieldArray name="nicCodes">
            {({ push, remove }) => (
                <Flex vertical gap={12}>
                    {values.nicCodes.map((row, i) => {
                        const at = (key: string) => `nicCodes.${i}.${key}`;
                        return (
                            <div key={i} className="rounded-[10px] border border-[#f0f0f0] p-4">
                                <Flex justify="space-between" align="center" className="mb-2">
                                    <Text strong className="!text-[14px]">NIC Code {i + 1}</Text>
                                    {values.nicCodes.length > 1 && !isDisabled && (
                                        <Button type="text" danger icon={<DeleteOutlined />} onClick={() => remove(i)}>
                                            Remove
                                        </Button>
                                    )}
                                </Flex>
                                <Row gutter={[16, 8]}>
                                    <Col xs={24}>
                                        <SelectInput
                                            name={at('activity')}
                                            label="NIC Activity"
                                            placeholder={isLoading ? 'Loading NIC codes…' : 'Select the NIC activity'}
                                            classes="h-10"
                                            isRequired
                                            isDisabled={isDisabled || isLoading}
                                            options={getNicActivityOptions(tree)}
                                            handleChange={() => {
                                                setFieldValue(at('nic2'), '');
                                                setFieldValue(at('nic4'), '');
                                                setFieldValue(at('nic5'), '');
                                            }}
                                        />
                                    </Col>
                                    <Col xs={24}>
                                        <SelectInput
                                            name={at('nic2')}
                                            label="NIC 2-digit Code"
                                            placeholder="Select the 2-digit code"
                                            classes="h-10"
                                            isRequired
                                            isDisabled={isDisabled || !row.activity}
                                            options={getNicTwoDigitOptions(tree, row.activity)}
                                            showSearch
                                            optionFilterProp="label"
                                            handleChange={() => {
                                                setFieldValue(at('nic4'), '');
                                                setFieldValue(at('nic5'), '');
                                            }}
                                        />
                                    </Col>
                                    <Col xs={24}>
                                        <SelectInput
                                            name={at('nic4')}
                                            label="NIC 4-digit Code"
                                            placeholder="Select the 4-digit code"
                                            classes="h-10"
                                            isRequired
                                            isDisabled={isDisabled || !row.nic2}
                                            options={getNicFourDigitOptions(tree, row.activity, row.nic2)}
                                            showSearch
                                            optionFilterProp="label"
                                            handleChange={() => setFieldValue(at('nic5'), '')}
                                        />
                                    </Col>
                                    <Col xs={24}>
                                        <SelectInput
                                            name={at('nic5')}
                                            label="NIC 5-digit Code"
                                            placeholder="Select the 5-digit code"
                                            classes="h-10"
                                            isRequired
                                            isDisabled={isDisabled || !row.nic4}
                                            options={getNicFiveDigitOptions(tree, row.activity, row.nic2, row.nic4)}
                                            showSearch
                                            optionFilterProp="label"
                                        />
                                    </Col>
                                </Row>
                            </div>
                        );
                    })}
                    {!isDisabled && (
                        <Button
                            danger
                            icon={<PlusOutlined />}
                            className="self-start"
                            onClick={() => push({ ...EMPTY_NIC_CODE })}
                        >
                            Add NIC Code
                        </Button>
                    )}
                </Flex>
            )}
        </FieldArray>
    );
};

export default UdyamNicCodeRows;
