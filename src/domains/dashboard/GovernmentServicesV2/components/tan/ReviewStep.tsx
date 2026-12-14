import { useState } from 'react';

import { Button, Checkbox, Col, Flex, Row, Typography } from 'antd';

import { TanBusinessContext } from '../../hooks/useTanApplicationData';
import { TanFormValues } from '../../types';

const { Text } = Typography;

const CONFIRM_TEXT = 'I have reviewed and confirm that all the above details are accurate.';

interface ReviewFieldProps {
    label: string;
    value?: string;
}

const ReviewField = ({ label, value }: ReviewFieldProps) => (
    <Col xs={24} sm={12}>
        <Flex vertical gap={2}>
            <Text style={{ color: '#8C8C8C', fontSize: 12 }}>{label}</Text>
            <Text style={{ fontWeight: 500 }}>{value || '—'}</Text>
        </Flex>
    </Col>
);

interface ReviewStepProps {
    values: TanFormValues;
    businessContext: TanBusinessContext;
    isConfirmed: boolean;
    onConfirmChange: (checked: boolean) => void;
    onEdit: () => void;
    onBack: () => void;
    onSubmit: () => void;
    isSubmitting: boolean;
}

const CARD_STYLE = {
    border: '1px solid #F0F0F0',
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    boxShadow: '0 2px 12px rgba(0,0,0,0.08)',
} as const;

const ReviewStep = ({
    values,
    businessContext,
    isConfirmed,
    onConfirmChange,
    onEdit,
    onBack,
    onSubmit,
    isSubmitting,
}: ReviewStepProps) => {
    const [showConfirmError, setShowConfirmError] = useState(false);

    const handleConfirmChange = (checked: boolean) => {
        onConfirmChange(checked);
        if (checked) setShowConfirmError(false);
    };

    const handleSubmit = () => {
        if (!isConfirmed) {
            setShowConfirmError(true);
            return;
        }
        onSubmit();
    };

    return (
        <div className="flex flex-col gap-5 max-w-4xl mx-auto w-full">
            <Flex vertical gap={16} className="p-6" style={CARD_STYLE}>
                <Flex justify="space-between" align="center">
                    <Text strong>Application Details</Text>
                    <Button type="link" size="small" onClick={onEdit} style={{ color: '#ff4f4f', padding: 0 }}>
                        Edit
                    </Button>
                </Flex>
                <Row gutter={[16, 16]}>
                    {businessContext.businessName && (
                        <ReviewField label="Business Name" value={businessContext.businessName} />
                    )}
                    {businessContext.entityType && (
                        <ReviewField label="Entity Type" value={businessContext.entityType} />
                    )}
                    <ReviewField label="Salutation" value={values.salutation} />
                    <ReviewField label="Authorized Person" value={values.authorizedPerson} />
                    <ReviewField label="DSC Available" value={values.dscAvailable} />
                </Row>
            </Flex>

            <Flex vertical gap={4}>
                <Checkbox checked={isConfirmed} onChange={(e) => handleConfirmChange(e.target.checked)}>
                    {CONFIRM_TEXT}
                </Checkbox>
                {showConfirmError && (
                    <Text type="danger" className="!text-xs">
                        Please confirm the details before submitting.
                    </Text>
                )}
            </Flex>

            <Flex justify="space-between" gap={12}>
                <Button danger size="large" className="!min-w-[140px]" onClick={onBack}>
                    Back
                </Button>
                <Button
                    type="primary"
                    danger
                    size="large"
                    className="!min-w-[140px]"
                    loading={isSubmitting}
                    onClick={handleSubmit}
                >
                    Submit
                </Button>
            </Flex>
        </div>
    );
};

export default ReviewStep;
