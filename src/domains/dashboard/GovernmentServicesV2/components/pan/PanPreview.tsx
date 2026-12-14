import { Button, Flex, Typography } from 'antd';

import { PanApplicantDetailsValues } from '../../types';

const { Text } = Typography;

interface PanPreviewProps {
    values: PanApplicantDetailsValues;
    businessName: string;
    entityType: string;
    businessAddress: string;
    onEdit: (step: number) => void;
}

const PreviewRow = ({
    label,
    value,
    valueClassName = '!text-[#1e293b]',
    className = '',
}: {
    label: string;
    value?: string | null;
    valueClassName?: string;
    className?: string;
}) => (
    <Flex vertical gap={2} className={`min-w-0 ${className}`}>
        <Text className="!text-[14px] !leading-[16px] !text-[#94a3b8]">{label}</Text>
        <Text className={`!text-[14px] break-words ${valueClassName}`}>{value || '—'}</Text>
    </Flex>
);

const PanPreview = ({ values, businessName, entityType, businessAddress, onEdit }: PanPreviewProps) => {
    const authorizedPersonLabel = values.authorizedPerson
        ? [values.salutation, values.authorizedPerson].filter(Boolean).join(' ')
        : '';
    const verification = values.authorizedPerson
        ? `I, ${values.authorizedPerson}, solemnly affirm and declare that the information submitted herein is authentic, accurate, and complete to the best of my knowledge and belief. This document, prepared on the basis of the provided information, is intended for submission to the relevant regulatory authorities. I confirm that I have thoroughly reviewed and understood all the contents of this document prior to its filing.`
        : '';

    return (
        <Flex vertical gap={20}>
            <Flex justify="space-between" align="center">
                <Text strong className="!text-[16px] !text-[#1e293b]">
                    PAN Card Application
                </Text>
                <Button type="link" onClick={() => onEdit(0)} className="!p-0 !h-auto !text-[#ff4f4f]">
                    Edit
                </Button>
            </Flex>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <PreviewRow label="Business Name" value={businessName} />
                <PreviewRow label="Entity Type" value={entityType} />
                <PreviewRow label="Address" value={businessAddress} />
                <PreviewRow label="Authorized Person" value={authorizedPersonLabel} />
                <PreviewRow label="DSC Available" value={values.dscAvailable} />
                <PreviewRow label="Date" value={new Date().toLocaleDateString('en-GB')} />
                <PreviewRow label="Verification" value={verification} className="sm:col-span-2" />
            </div>
        </Flex>
    );
};

export default PanPreview;
