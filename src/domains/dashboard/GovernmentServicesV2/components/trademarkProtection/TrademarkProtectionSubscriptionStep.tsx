import { LoadingOutlined, SearchOutlined } from '@ant-design/icons';
import { Col, DatePicker, Flex, Row, Typography } from 'antd';
import dayjs from 'dayjs';

import { TrademarkProtectionSubscriptionFields } from '../../utils/trademarkProtectionForm';
import ProfileField from '../ProfileField';

const { Text } = Typography;

interface TrademarkProtectionSubscriptionStepProps {
    fields: TrademarkProtectionSubscriptionFields;
    onFieldChange: (field: keyof TrademarkProtectionSubscriptionFields, value: string) => void;
    fieldErrors: Record<string, string>;
    isLookingUp: boolean;
    lookupError: string | null;
}

// Step 2 of Trademark Protection's subscription flow — Application Number is the driver field,
// same pattern as Trademark Objection's own Application Details step: Brand and Class are fetched
// from it (via lookupObjectionApplicationApi — a generic vendor trademark-info lookup despite its
// name, see TrademarkProtectionForm.tsx) and shown read-only, never typed manually. Plus the Start
// Month & Year picker (mirrors the vendor's own CustomerCentral UI).
const TrademarkProtectionSubscriptionStep = ({
    fields,
    onFieldChange,
    fieldErrors,
    isLookingUp,
    lookupError,
}: TrademarkProtectionSubscriptionStepProps) => (
    <Flex
        vertical
        gap={20}
        className="p-6"
        style={{
            border: '1px solid #F0F0F0',
            backgroundColor: '#FFFFFF',
            borderRadius: 20,
            boxShadow: '0 2px 12px rgba(0,0,0,0.08)',
        }}
    >
        <Row gutter={[16, 20]}>
            <Col xs={24} sm={12}>
                <ProfileField
                    label="Application Number"
                    value={fields.applicationNumber}
                    onChange={v => onFieldChange('applicationNumber', v)}
                    error={fieldErrors.applicationNumber}
                    placeholder="e.g., 1234567"
                    suffix={isLookingUp ? <LoadingOutlined /> : <SearchOutlined style={{ color: '#bfbfbf' }} />}
                />
                {lookupError && (
                    <Text className="text-sm" style={{ color: '#FF3A3A' }}>
                        {lookupError}
                    </Text>
                )}
            </Col>
            <Col xs={24} sm={12}>
                <ProfileField
                    label="Class"
                    value={fields.trademarkClass}
                    onChange={v => onFieldChange('trademarkClass', v)}
                    error={fieldErrors.trademarkClass}
                    isDisabled
                    placeholder="Fetched from the application number"
                />
            </Col>
        </Row>
        <Row gutter={[16, 20]}>
            <Col xs={24} sm={12}>
                <ProfileField
                    label="Brand"
                    value={fields.brand}
                    onChange={v => onFieldChange('brand', v)}
                    error={fieldErrors.brand}
                    isDisabled
                    placeholder="Fetched from the application number"
                />
            </Col>
            <Col xs={24} sm={12}>
                <Flex vertical gap={6}>
                    <Text className="text-sm" style={{ color: '#595959' }}>
                        Start Month & Year
                        <span style={{ color: '#FF3A3A' }}> *</span>
                    </Text>
                    <DatePicker
                        picker="month"
                        format="MMMM - YYYY"
                        value={fields.subscriptionStartMonth ? dayjs(fields.subscriptionStartMonth) : null}
                        onChange={date =>
                            onFieldChange(
                                'subscriptionStartMonth',
                                date ? date.startOf('month').format('YYYY-MM-DD') : ''
                            )
                        }
                        placeholder="Select start month"
                        disabledDate={current => !!current && current < dayjs().startOf('month')}
                        style={{ height: 40, width: '100%' }}
                        status={fieldErrors.subscriptionStartMonth ? 'error' : undefined}
                    />
                    {fieldErrors.subscriptionStartMonth && (
                        <Text className="text-sm" style={{ color: '#FF3A3A' }}>
                            {fieldErrors.subscriptionStartMonth}
                        </Text>
                    )}
                </Flex>
            </Col>
        </Row>
    </Flex>
);

export default TrademarkProtectionSubscriptionStep;
