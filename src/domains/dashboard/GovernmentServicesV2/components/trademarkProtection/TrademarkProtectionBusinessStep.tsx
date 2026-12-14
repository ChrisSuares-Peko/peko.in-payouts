import { Col, Flex, Row, Skeleton, Typography } from 'antd';

import { VendorBusiness } from '../../apis';
import { ProfileValues } from '../../utils/serviceDetailForm';
import ProfileField from '../ProfileField';

const { Text } = Typography;

interface TrademarkProtectionBusinessStepProps {
    eligibleBusinesses: VendorBusiness[];
    isLoadingEligibleBusinesses: boolean;
    selectedBusinessId: string;
    onSelectBusiness: (applicationId: string) => void;
    profileValues: ProfileValues;
    error?: string;
}

const SummaryRow = ({ label, value }: { label: string; value: string }) => (
    <Flex vertical gap={2} className="min-w-0">
        <Text className="text-sm" style={{ color: '#8C8C8C' }}>
            {label}
        </Text>
        <Text className="text-sm" style={{ color: '#1e293b' }}>
            {value || '—'}
        </Text>
    </Flex>
);

// Step 1 of Trademark Protection's subscription flow — picking the EXISTING business the
// subscription applies to (doc §22's Business List) rather than registering a new one. Picking a
// business prefills profileValues (via useServiceDetailData's onSelectEligibleBusiness), shown
// here read-only as a confirmation before moving to Subscription Details.
const TrademarkProtectionBusinessStep = ({
    eligibleBusinesses,
    isLoadingEligibleBusinesses,
    selectedBusinessId,
    onSelectBusiness,
    profileValues,
    error,
}: TrademarkProtectionBusinessStepProps) => {
    const businessOptions = eligibleBusinesses.map(b => ({
        label: b.business_name,
        value: String(b.application_id),
    }));

    return (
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
            {isLoadingEligibleBusinesses ? (
                <Skeleton active title={false} paragraph={{ rows: 4 }} />
            ) : (
                <>
                    <Row gutter={[16, 20]}>
                        <Col xs={24}>
                            <ProfileField
                                label="Business"
                                value={selectedBusinessId}
                                onChange={onSelectBusiness}
                                isSelect
                                options={businessOptions}
                                placeholder={
                                    businessOptions.length
                                        ? 'Select the business to subscribe'
                                        : 'No business found'
                                }
                                error={error}
                            />
                            {!businessOptions.length && (
                                <Text className="text-sm" style={{ color: '#8C8C8C' }}>
                                    No business found — register one first from the Explore
                                    Services page.
                                </Text>
                            )}
                        </Col>
                    </Row>

                    {selectedBusinessId && (
                        <Row gutter={[16, 20]}>
                            <Col xs={24} sm={12}>
                                <SummaryRow label="Legal Business Name" value={profileValues.legalBusinessName} />
                            </Col>
                            <Col xs={24} sm={12}>
                                <SummaryRow label="PAN" value={profileValues.pan} />
                            </Col>
                            <Col xs={24} sm={12}>
                                <SummaryRow label="Entity Type" value={profileValues.entityType} />
                            </Col>
                            <Col xs={24} sm={12}>
                                <SummaryRow label="State of Registration" value={profileValues.stateOfRegistration} />
                            </Col>
                        </Row>
                    )}
                </>
            )}
        </Flex>
    );
};

export default TrademarkProtectionBusinessStep;
