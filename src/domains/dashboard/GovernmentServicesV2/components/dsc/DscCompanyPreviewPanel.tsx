import { Flex, Typography } from 'antd';

import { DscCompanyValues } from '../../types/dsc';
import { buildDeliveryAddress } from '../../utils/dscForm';

const { Text } = Typography;

interface DscCompanyPreviewPanelProps {
    values: DscCompanyValues;
    applicationDate: string;
}

const Row = ({ label, value }: { label: string; value?: string | null }) => (
    <Flex gap={16} className="px-4 py-3 border-b border-[#f0f0f0] last:border-b-0" align="flex-start">
        <Text className="!text-[13px] !text-[#8c8c8c] w-[150px] shrink-0">{label}</Text>
        <Text className="!text-[13px] !text-[#1e293b] break-words min-w-0">{value || '—'}</Text>
    </Flex>
);

// Doc §9's glossary table, shared by the working view (Figure 1) and the read-only overview
// (Figure 2). The "Draft / Generate draft" row lands with the Board Resolution generator.
const DscCompanyPreviewPanel = ({ values, applicationDate }: DscCompanyPreviewPanelProps) => {
    const personName = values.authorisedPerson.fullName;
    // Doc §9 — the affirmation names the authorised person, not the business.
    const verification = personName
        ? `I, ${personName.toUpperCase()}, solemnly affirm and declare that the information submitted herein is authentic, accurate, and complete to the best of my knowledge and belief. This document, prepared on the basis of the provided information, is intended for submission to the relevant regulatory authorities. I confirm that I have thoroughly reviewed and understood all the contents of this document prior to its filing.`
        : '';

    return (
        <div className="rounded-[10px] border border-[#f0f0f0] bg-white">
            <Row label="Business Name" value={values.business.businessName} />
            <Row label="PAN" value={values.business.pan} />
            <Row label="Entity Type" value={values.business.entityType} />
            <Row label="Authorized Person" value={personName} />
            <Row label="Certificate Authority" value={values.certificateAuthority} />
            <Row label="Delivery Address" value={buildDeliveryAddress(values)} />
            <Row label="Verification" value={verification} />
            <Row label="Date" value={applicationDate} />
        </div>
    );
};

export default DscCompanyPreviewPanel;
