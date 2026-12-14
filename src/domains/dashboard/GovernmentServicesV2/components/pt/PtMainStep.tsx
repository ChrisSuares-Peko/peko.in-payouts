import { Col, Divider, Form, Row, Typography } from 'antd';

import MultiSelectInput from '@components/atomic/inputs/MultiSelectInput';
import SelectInput from '@components/atomic/inputs/SelectInput';
import TextInput from '@components/atomic/inputs/TextInput';

import PtChennaiFields from './PtChennaiFields';
import { PT_CERTIFICATE_TYPE_OPTIONS, PT_NATURE_OF_BUSINESS_ACTIVITY_OPTIONS } from '../../utils/ptForm';
import { SALUTATION_OPTIONS } from '../../utils/vendorDirector';
import VendorDirectorSelect from '../vendorDirector/VendorDirectorSelect';

const { Text } = Typography;

interface PtMainStepProps {
    directorOptions: { label: string; value: string }[];
    isLoadingDirectors: boolean;
    onSelectDirector: (directorId: string) => void;
    onAddDirector: () => void;
    isChennai: boolean;
}


const PtMainStep = ({
    directorOptions,
    isLoadingDirectors,
    onSelectDirector,
    onAddDirector,
    isChennai,
}: PtMainStepProps) => (
        <Form layout="vertical" className="[&_.ant-form-item]:!mb-3">
            <Row gutter={[16, 8]}>
                <Col xs={24}>
                    <SelectInput
                        name="certificateType"
                        label="Professional Tax Certificate Type"
                        placeholder="Select Professional Tax Certificate Type"
                        classes="h-10"
                        isRequired
                        options={PT_CERTIFICATE_TYPE_OPTIONS}
                    />
                </Col>
                <Col xs={24} sm={12}>
                    <SelectInput
                        name="salutation"
                        label="Salutation"
                        placeholder="Select"
                        classes="h-10"
                        isRequired
                        options={SALUTATION_OPTIONS}
                    />
                </Col>
                <Col xs={24} sm={12}>
                    <VendorDirectorSelect
                        name="selectedDirectorId"
                        label="Authorized Person"
                        placeholder={isLoadingDirectors ? 'Loading…' : 'Select the authorized person'}
                        isDisabled={isLoadingDirectors}
                        options={directorOptions}
                        onSelectDirector={onSelectDirector}
                        onAddDirector={onAddDirector}
                    />
                </Col>
                <Col xs={24}>
                    {/* §7 — "A value that is not in the list can be typed and confirmed with
                        Enter" describes antd's mode="tags" Select; the shared MultiSelectInput
                        only supports mode="multiple" (pick-from-list), same as
                        GstInformationStep's identical field — selecting from the configured list
                        is implemented, free-text entries are not. */}
                    <MultiSelectInput
                        name="natureOfBusinessActivity"
                        label="Nature of Business Activity"
                        placeholder="Select one or more"
                        isRequired
                        options={PT_NATURE_OF_BUSINESS_ACTIVITY_OPTIONS}
                    />
                </Col>
                <Col xs={24} sm={12}>
                    <TextInput
                        name="femaleEmployeesCount"
                        label="Female Employees Count"
                        type="text"
                        classes="h-10"
                        isRequired
                        allowNumbersOnly
                        placeholder="Enter the female employees count"
                    />
                </Col>
                <Col xs={24} sm={12}>
                    <TextInput
                        name="maleEmployeesCount"
                        label="Male Employees Count"
                        type="text"
                        classes="h-10"
                        isRequired
                        allowNumbersOnly
                        placeholder="Enter the male employees count"
                    />
                </Col>
            </Row>

            {isChennai && (
                <>
                    <Divider className="!my-4" />
                    <Text strong className="!text-[16px] !text-[#1e293b] !block !mb-3">
                        Chennai Assessment Details
                    </Text>
                    <PtChennaiFields />
                </>
            )}
        </Form>
    );

export default PtMainStep;
