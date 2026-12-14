import { Flex, Typography } from 'antd';

import { PfApplicantDetailsValues } from '../../types';

const { Text } = Typography;

interface PfPreviewProps {
    values: PfApplicantDetailsValues;
    businessName: string;
}

const PreviewRow = ({ label, value }: { label: string; value?: string | null }) => (
    <Flex vertical gap={2} className="min-w-0">
        <Text className="!text-[14px] !leading-[16px] !text-[#94a3b8]">{label}</Text>
        <Text className="!text-[14px] !text-[#1e293b] break-words">{value || '—'}</Text>
    </Flex>
);

const PfPreview = ({ values, businessName }: PfPreviewProps) => (
    <Flex vertical gap={20}>
        <Text strong className="!text-[16px] !text-[#1e293b]">
            Live Preview
        </Text>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <PreviewRow label="Business Name" value={businessName} />
            <PreviewRow label="Male Employee Count" value={values.maleEmployeeCount} />
            <PreviewRow label="Female Employee Count" value={values.femaleEmployeeCount} />
            <PreviewRow label="Total Employee Count" value={values.totalEmployeeCount} />
            <PreviewRow label="Primary Email ID" value={values.primaryEmail} />
            <PreviewRow label="Secondary Email ID" value={values.secondaryEmail} />
            <PreviewRow label="Primary Mobile Number" value={values.primaryMobile} />
            <PreviewRow label="Secondary Mobile Number" value={values.secondaryMobile} />
            <PreviewRow label="Nature of Business" value={values.natureOfBusiness} />
            <PreviewRow label="Business Activities" value={values.businessActivities} />
        </div>
        <Text className="!text-[13px] !text-[#475569]">
            {`I, ${businessName || '—'}, solemnly affirm and declare that the information submitted herein is authentic, accurate, and complete to the best of my knowledge and belief. This document, prepared on the basis of the provided information, is intended for submission to the relevant regulatory authorities. I confirm that I have thoroughly reviewed and understood all the contents of this document prior to its filing.`}
        </Text>
    </Flex>
);

export default PfPreview;
