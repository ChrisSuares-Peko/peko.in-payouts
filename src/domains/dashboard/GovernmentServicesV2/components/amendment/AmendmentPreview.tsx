import { Button, Flex, Typography } from 'antd';

import { GstAmendmentValues } from '../../types';
import { APOB_ADDRESS_CHANGE, BUSINESS_ACTIVITY_CHANGE } from '../../utils/gstAmendmentForm';

const { Text } = Typography;

interface AmendmentPreviewProps {
    values: GstAmendmentValues;
    businessName: string;
    onEdit: (step: number) => void;
    isRevocation: boolean;
}

const PreviewRow = ({ label, value }: { label: string; value?: string | null }) => (
    <Flex vertical gap={2} className="min-w-0">
        <Text className="!text-[14px] !leading-[16px] !text-[#94a3b8]">{label}</Text>
        <Text className="!text-[14px] !text-[#1e293b] break-words">{value || '—'}</Text>
    </Flex>
);

// Read-only summary (GST_Amendment_Work_Flow.docx §A3/§F) — mirrors CancellationPreview.tsx's
// pattern. Business Name comes from the pre-payment business selection
// (useAmendmentApplicationData), not from this step's own Formik values. Business Activity /
// Top 5 - Goods & Services / Additional Place of Address only show when their matching amendment
// type was selected, same conditional rule as the Details step.
const AmendmentPreview = ({ values, businessName, onEdit, isRevocation }: AmendmentPreviewProps) => {
    const verification = values.authorizedPerson
        ? `I, ${values.salutation} ${values.authorizedPerson}, solemnly affirm and declare that the information submitted herein is authentic, accurate, and complete to the best of my knowledge and belief. This document, prepared on the basis of the provided information, is intended for submission to the relevant regulatory authorities. I confirm that I have thoroughly reviewed and understood all the contents of this document prior to its filing.`
        : '';
    const showBusinessActivity = values.amendmentTypes.includes(BUSINESS_ACTIVITY_CHANGE);
    const showApob = isRevocation || values.amendmentTypes.includes(APOB_ADDRESS_CHANGE);

    return (
        <Flex vertical gap={20}>
            <Flex justify="space-between" align="center">
                <Text strong className="!text-[16px] !text-[#1e293b]">
                    Amendment Details
                </Text>
                <Button type="link" onClick={() => onEdit(0)} className="!p-0 !h-auto !text-[#ff4f4f]">
                    Edit
                </Button>
            </Flex>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <PreviewRow label="Business Name" value={businessName} />
                <PreviewRow label="Authorized Person" value={values.authorizedPerson} />
                <PreviewRow label="GSTIN Number" value={values.gstin} />
                <PreviewRow label="Amendment Type" value={values.amendmentTypes.join(', ')} />
                <PreviewRow label="Reason for Amendment" value={values.reasonForAmendment} />
                {showApob && (
                    <PreviewRow
                        label="Additional Place of Address"
                        value={values.additionalPlaceOfAddress}
                    />
                )}
                {showBusinessActivity && (
                    <>
                        <PreviewRow
                            label="Business Activity"
                            value={values.natureOfBusinessActivity.join(', ')}
                        />
                        <PreviewRow
                            label="Top 5 - Goods & Services"
                            value={values.hsnItems.map(item => item.code).join(', ')}
                        />
                    </>
                )}
                <PreviewRow label="Date" value={new Date().toLocaleDateString('en-GB')} />
            </div>
            <PreviewRow label="Verification" value={verification} />
        </Flex>
    );
};

export default AmendmentPreview;
