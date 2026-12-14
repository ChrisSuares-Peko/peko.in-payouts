import { PlusOutlined } from '@ant-design/icons';
import { Button, Col, Flex, Row, Typography } from 'antd';
import { FieldArray, useFormikContext } from 'formik';

import TextInput from '@components/atomic/inputs/TextInput';

import ServiceLimitRowFields from './ServiceLimitRowFields';
import { Help, Label } from './SettingsFieldParts';
import { PostpaidSettingsFormValues } from '../../../types/postpaid/settings';
import { EMPTY_SERVICE_LIMIT } from '../../../utils/postpaid/serviceLimits';
import { ELIGIBLE_SERVICE_OPTIONS } from '../../../utils/postpaid/settingsForm';
import ReviewCard from '../applications/ReviewCard';

const { Text } = Typography;

const optionsFor = (values: PostpaidSettingsFormValues) => {
    const keys = new Set([
        ...values.eligibleServices,
        ...values.serviceLimits.map(row => row.service).filter(Boolean),
    ]);
    return Array.from(keys).map(
        key =>
            ELIGIBLE_SERVICE_OPTIONS.find(option => option.value === key) ?? {
                label: key,
                value: key,
            }
    );
};

const ServiceLimitsCard = ({ isDisabled }: { isDisabled: boolean }) => {
    const { values, errors } = useFormikContext<PostpaidSettingsFormValues>();
    const listError = typeof errors.serviceLimits === 'string' ? errors.serviceLimits : null;
    const options = optionsFor(values);

    return (
        <ReviewCard title="Service limits">
            <Flex vertical gap={4}>
                <Text className="text-sm text-textHeadings">
                    <Label name="serviceLimits" />
                </Text>
                <FieldArray name="serviceLimits">
                    {({ push, remove }) => (
                        <Flex vertical gap={4}>
                            {values.serviceLimits.map((row, index) => (
                                <ServiceLimitRowFields
                                    key={`${row.service || 'new'}-${index}`}
                                    index={index}
                                    options={options}
                                    isDisabled={isDisabled}
                                    onRemove={() => remove(index)}
                                />
                            ))}
                            {listError && (
                                <Text className="text-xs text-errorTextRed">{listError}</Text>
                            )}
                            <Button
                                icon={<PlusOutlined />}
                                className="mb-4 mt-2 self-start"
                                disabled={isDisabled}
                                onClick={() => push({ ...EMPTY_SERVICE_LIMIT })}
                            >
                                Add a service limit
                            </Button>
                        </Flex>
                    )}
                </FieldArray>
                <Help>
                    Caps for cash-like services such as gift cards, recharges and wallet loads. A
                    purchase above any cap is refused at checkout with the reason. The monthly share
                    counts what the service used since the last bill.
                </Help>
                <Row gutter={[16, 0]}>
                    <Col xs={24} md={12}>
                        <TextInput
                            name="newAccountDays"
                            type="text"
                            label={<Label name="newAccountDays" />}
                            placeholder="Leave empty for no ramp"
                            suffix="days"
                            isDisabled={isDisabled}
                            allowNumbersOnly
                            maxLength={3}
                        />
                    </Col>
                    <Col xs={24} md={12}>
                        <TextInput
                            name="newAccountShare"
                            type="text"
                            label={<Label name="newAccountShare" />}
                            placeholder="Share of the limit"
                            suffix="%"
                            isDisabled={isDisabled}
                            allowNumbersOnly
                            maxLength={3}
                        />
                    </Col>
                </Row>
                <Help>
                    A new account can use only this share of its limit for its first days, on every
                    service. Leave both empty for no ramp.
                </Help>
            </Flex>
        </ReviewCard>
    );
};

export default ServiceLimitsCard;
