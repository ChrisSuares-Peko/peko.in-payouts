import { Flex, Typography } from 'antd';

import { EsiApplicantDetailsValues } from '../../types';

const { Text } = Typography;

interface EsiPreviewProps {
    values: EsiApplicantDetailsValues;
    businessName: string;
}

const PreviewRow = ({ label, value }: { label: string; value?: string | null }) => (
    <Flex vertical gap={2} className="min-w-0">
        <Text className="!text-[14px] !leading-[16px] !text-[#94a3b8]">{label}</Text>
        <Text className="!text-[14px] !text-[#1e293b] break-words">{value || '—'}</Text>
    </Flex>
);

const EsiPreview = ({ values, businessName }: EsiPreviewProps) => (
    <Flex vertical gap={20}>
        <Text strong className="!text-[16px] !text-[#1e293b]">
            Live Preview
        </Text>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <PreviewRow label="Business Name" value={businessName} />
            <PreviewRow label="Total Employee Count" value={values.totalEmployeeCount} />
            <PreviewRow label="Male Employee Count" value={values.maleEmployeeCount} />
            <PreviewRow label="Female Employee Count" value={values.femaleEmployeeCount} />
            <PreviewRow label="Primary Email ID" value={values.primaryEmail} />
            <PreviewRow label="Secondary Email ID" value={values.secondaryEmail} />
            <PreviewRow label="Primary Mobile Number" value={values.primaryMobile} />
            <PreviewRow label="Secondary Mobile Number" value={values.secondaryMobile} />
            <PreviewRow label="Nature of Business" value={values.natureOfBusiness} />
            <PreviewRow label="Business Activities" value={values.businessActivities} />
        </div>
        <Text className="!text-[13px] !text-[#475569]">
            {`I/We hereby declare that all information provided in this application is true, correct, and complete to the best of my/our knowledge and belief. I/We understand that any false information may result in legal consequences. I/We authorise the engagement team to file this application on behalf of ${businessName || 'the company'}.`}
        </Text>
    </Flex>
);

export default EsiPreview;
