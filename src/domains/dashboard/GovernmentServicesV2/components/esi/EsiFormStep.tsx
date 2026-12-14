import { Col, Form, Row, Select, Typography } from 'antd';
import { useField } from 'formik';

import TextAreaInput from '@components/atomic/inputs/TextAreaInput';
import TextInput from '@components/atomic/inputs/TextInput';

import { EsiBusinessActivity } from '../../apis/esi';
import { usesEsiActivityList } from '../../utils/esiForm';

const { Text } = Typography;

const ACTIVITY_SEPARATOR = ' | ';

const BusinessActivitiesSelect = ({ options, isLoading }: { options: EsiBusinessActivity[]; isLoading: boolean }) => {
    const [field, , helpers] = useField<string>('businessActivities');
    const selectedLabels = field.value
        ? field.value.split(ACTIVITY_SEPARATOR).map((value) => value.trim()).filter(Boolean)
        : [];
    const selectOptions = options.map((activity) => ({
        value: `${activity.code} - ${activity.label}`,
        label: `${activity.code} - ${activity.label}`,
    }));

    return (
        <Select
            mode="multiple"
            allowClear
            showSearch
            filterOption={(input, option) => (option?.label ?? '').toLowerCase().includes(input.toLowerCase())}
            placeholder="Search and select business activities"
            style={{ width: '100%' }}
            loading={isLoading}
            value={selectedLabels}
            options={selectOptions}
            maxTagCount="responsive"
            onChange={(values: string[]) => helpers.setValue(values.join(ACTIVITY_SEPARATOR))}
        />
    );
};

interface EsiFormStepProps {
    entityType?: string;
    businessActivityOptions: EsiBusinessActivity[];
    isLoadingBusinessActivities: boolean;
}

const EsiFormStep = ({
    entityType,
    businessActivityOptions,
    isLoadingBusinessActivities,
}: EsiFormStepProps) => {
    const showActivityList = usesEsiActivityList(entityType);

    return (
        <Form layout="vertical" className="[&_.ant-form-item]:!mb-3">
            <Row gutter={[16, 8]}>
                <Col xs={24} sm={12}>
                    <TextInput name="totalEmployeeCount" label="Total Employee Count" type="text" classes="h-10" isRequired allowNumbersOnly placeholder="Enter total employee count" />
                </Col>
                <Col xs={24} sm={12}>
                    <TextInput name="maleEmployeeCount" label="Male Employee Count" type="text" classes="h-10" isRequired allowNumbersOnly placeholder="Enter male employee count" />
                </Col>
                <Col xs={24} sm={12}>
                    <TextInput name="femaleEmployeeCount" label="Female Employee Count" type="text" classes="h-10" isRequired allowNumbersOnly placeholder="Enter female employee count" />
                </Col>
                <Col xs={24} sm={12}>
                    <TextInput name="primaryEmail" label="Primary Email ID" type="text" classes="h-10" placeholder="Enter primary email" />
                </Col>
                <Col xs={24} sm={12}>
                    <TextInput name="secondaryEmail" label="Secondary Email ID" type="text" classes="h-10" placeholder="Enter secondary email" />
                </Col>
                <Col xs={24} sm={12}>
                    <TextInput name="primaryMobile" label="Primary Mobile Number" type="text" classes="h-10" maxLength={10} allowNumbersOnly placeholder="Enter primary mobile number" />
                </Col>
                <Col xs={24} sm={12}>
                    <TextInput name="secondaryMobile" label="Secondary Mobile Number" type="text" classes="h-10" maxLength={10} allowNumbersOnly placeholder="Enter secondary mobile number" />
                </Col>
                <Col xs={24}>
                    <TextAreaInput name="natureOfBusiness" label="Nature of Business" isRequired minRows={3} placeholder="Describe the nature of business" />
                </Col>
                <Col xs={24}>
                    {showActivityList ? (
                        <>
                            <Text className="text-sm" style={{ color: '#595959' }}>
                                Business Activities
                            </Text>
                            <BusinessActivitiesSelect options={businessActivityOptions} isLoading={isLoadingBusinessActivities} />
                        </>
                    ) : (
                        <TextAreaInput name="businessActivities" label="Business Activities" minRows={3} placeholder="Enter business activities and codes" />
                    )}
                </Col>
            </Row>
        </Form>
    );
};

export default EsiFormStep;
