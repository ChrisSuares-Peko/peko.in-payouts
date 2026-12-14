import { Flex, Typography } from 'antd';

import { DscIndividualValues } from '../../types/dsc';
import { IdentityPath, buildDeliveryAddress } from '../../utils/dscForm';

const { Text } = Typography;

interface DscPreviewPanelProps {
    values: DscIndividualValues;
    identityPath: IdentityPath;
    showFilingType: boolean;
    // DD-MM-YYYY. Passed in rather than derived here so the overview can show the filed date
    // instead of today's once the application is locked.
    applicationDate: string;
}

const Row = ({ label, value }: { label: string; value?: string | null }) => (
    <Flex
        gap={16}
        className="px-4 py-3 border-b border-[#f0f0f0] last:border-b-0"
        align="flex-start"
    >
        <Text className="!text-[13px] !text-[#8c8c8c] w-[150px] shrink-0">{label}</Text>
        <Text className="!text-[13px] !text-[#1e293b] break-words min-w-0">{value || '—'}</Text>
    </Flex>
);

// Doc §11's preview table, shared by the working view (Figure 1) and the read-only overview
// (Figure 2) — the same lines in both, so one component serves each.
const DscPreviewPanel = ({ values, identityPath, showFilingType, applicationDate }: DscPreviewPanelProps) => {
    const { person } = values;
    const isNonIndian = identityPath === 'non-indian';

    // Doc §11 — the declaration is read-only and always names the applicant.
    const verification = person.fullName
        ? `I, ${person.fullName.toUpperCase()}, solemnly affirm and declare that the information submitted herein is authentic, accurate, and complete to the best of my knowledge and belief. This document, prepared on the basis of the provided information, is intended for submission to the relevant regulatory authorities. I confirm that I have thoroughly reviewed and understood all the contents of this document prior to its filing.`
        : '';

    return (
        <div className="rounded-[10px] border border-[#f0f0f0] bg-white">
            <Row label="Name" value={person.fullName} />
            {/* PAN and Passport are mutually exclusive by identity path (§11). */}
            {isNonIndian ? (
                <Row label="Passport" value={person.passportNumber} />
            ) : (
                <Row label="PAN" value={person.pan} />
            )}
            <Row label="Date of Birth" value={person.dateOfBirth} />
            <Row label="Mobile Number" value={person.mobile} />
            <Row label="Email" value={person.email} />
            <Row label="Certificate Authority" value={values.certificateAuthority} />
            {showFilingType && <Row label="Filing Type" value={values.filingType} />}
            {!isNonIndian && (
                <Row label="Aadhaar Number" value={values.aadhaarNumber ? `XXXX XXXX ${values.aadhaarNumber.slice(-4)}` : ''} />
            )}
            <Row label="Delivery Address" value={buildDeliveryAddress(values)} />
            <Row label="Verification" value={verification} />
            <Row label="Date" value={applicationDate} />
        </div>
    );
};

export default DscPreviewPanel;
