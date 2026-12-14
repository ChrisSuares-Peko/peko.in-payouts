import { Flex, Typography } from 'antd';

import { UdyamValues } from '../../types';

const { Text } = Typography;

interface UdyamPreviewPanelProps {
    values: UdyamValues;
    // The picker's display name. Kept separate from values.nameAsPerAadhaar, which the user may
    // edit away from it (doc §7).
    authorisedPersonName: string;
    applicationDate: string;
}

const Row = ({ label, value }: { label: string; value?: string | null }) => (
    <Flex gap={16} className="px-4 py-3 border-b border-[#f0f0f0] last:border-b-0" align="flex-start">
        <Text className="!text-[13px] !text-[#8c8c8c] w-[150px] shrink-0">{label}</Text>
        <Text className="!text-[13px] !text-[#1e293b] break-words min-w-0">{value || '—'}</Text>
    </Flex>
);

// Doc §8's glossary. The same panel shows on all three steps — Forms 2 and 3 keep displaying the
// Form 1 facts while the user edits addresses and NIC codes, and address lines are deliberately
// not added as extra rows.
const UdyamPreviewPanel = ({ values, authorisedPersonName, applicationDate }: UdyamPreviewPanelProps) => {
    const declarant = values.nameAsPerAadhaar || authorisedPersonName;
    const verification = declarant
        ? `I, ${declarant}, solemnly affirm and declare that the information submitted herein is authentic, accurate, and complete to the best of my knowledge and belief. This document, prepared on the basis of the provided information, is intended for submission to the relevant regulatory authorities. I confirm that I have thoroughly reviewed and understood all the contents of this document prior to its filing.`
        : '';

    return (
        <div className="rounded-[10px] border border-[#f0f0f0] bg-white">
            <Row label="Company Name" value={values.companyName} />
            <Row label="Authorized Person" value={authorisedPersonName} />
            <Row label="Name" value={values.nameAsPerAadhaar} />
            <Row label="Aadhaar Number" value={values.aadhaarNumber} />
            <Row label="Business Activity" value={values.businessActivity} />
            {/* Loaded from the business's bank record. No vendor field supplies these yet, so
                they stay blank rather than being typed on Form 1 (doc §16). */}
            <Row label="Bank Name" value={values.bank.bankName} />
            <Row label="Bank Account Number" value={values.bank.bankAccountNumber} />
            <Row label="IFSC Code" value={values.bank.ifscCode} />
            <Row label="Verification" value={verification} />
            <Row label="Date" value={applicationDate} />
        </div>
    );
};

export default UdyamPreviewPanel;
