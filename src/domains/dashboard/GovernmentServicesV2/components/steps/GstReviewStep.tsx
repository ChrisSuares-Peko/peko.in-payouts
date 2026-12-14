import { Button, Divider, Flex, Typography } from 'antd';

import { GstApplicationValues } from '../../types';
import { GST_DOCUMENT_TYPES } from '../../utils/gstForm';

const { Text } = Typography;

const PreviewRow = ({ label, value }: { label: string; value?: string | null }) => (
    <Flex vertical gap={2} className="min-w-0">
        <Text className="!text-[14px] !leading-[16px] !text-[#94a3b8]">{label}</Text>
        <Text className="!text-[14px] !text-[#1e293b] break-words">{value || '—'}</Text>
    </Flex>
);

const SectionHeader = ({ title, onEdit }: { title: string; onEdit: () => void }) => (
    <Flex justify="space-between" align="center">
        <Text strong className="!text-[16px] !text-[#1e293b]">
            {title}
        </Text>
        <Button type="link" onClick={onEdit} className="!p-0 !h-auto !text-[#ff4f4f]">
            Edit
        </Button>
    </Flex>
);

interface GstReviewStepProps {
    values: GstApplicationValues;
    onEdit: (step: number) => void;
}

// Step 5 — Review & Submit. Pure read-only summary of everything entered on Steps 1-4 — follows
// the common SectionHeader/PreviewRow pattern shared by TrademarkPreview.tsx, ObjectionPreview.tsx
// and CancellationPreview.tsx. The filingConfirmed checkbox renders outside this card, in
// GstFormBody.tsx, same as every other service's review step.
const GstReviewStep = ({ values, onEdit }: GstReviewStepProps) => {
    const goodsAndServices = [...values.hsnItems, ...values.sacItems]
        .map(item => `${item.code}${item.description ? ` — ${item.description}` : ''}`)
        .join(', ');

    return (
        <div className="flex flex-col gap-4 w-full">
            <Flex vertical gap={20}>
                <Flex vertical gap={12}>
                    <SectionHeader title="Applicant Details" onEdit={() => onEdit(0)} />
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <PreviewRow label="Applicant Type" value={values.applicantType} />
                        <PreviewRow label="Business Name" value={values.businessName} />
                        <PreviewRow label="PAN" value={values.pan} />
                        <PreviewRow label="Mobile Number" value={values.mobileNumber} />
                        <PreviewRow label="Email" value={values.email} />
                        {values.cin && <PreviewRow label="CIN / LLPIN" value={values.cin} />}
                        {values.doi && <PreviewRow label="Date of Incorporation" value={values.doi} />}
                    </div>
                </Flex>

                <Divider className="!my-0" />

                <Flex vertical gap={12}>
                    <SectionHeader title="Authorized Persons" onEdit={() => onEdit(0)} />
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {values.authorizedPersons.map((person, index) => (
                            <PreviewRow
                                key={person.key}
                                label={`${person.fullName || `Person ${index + 1}`}${
                                    person.key === values.primaryAuthorizedPersonKey ? ' (Primary)' : ''
                                }`}
                                value={`${person.relationship || '--'} · ${person.pan || '--'}`}
                            />
                        ))}
                    </div>
                </Flex>

                <Divider className="!my-0" />

                <Flex vertical gap={12}>
                    <SectionHeader title="Address Details" onEdit={() => onEdit(1)} />
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <PreviewRow label="Principal Place of Business" value={values.address} />
                        <PreviewRow label="GST Applying State" value={values.gstApplyingState} />
                        <PreviewRow label="District" value={values.district} />
                        <PreviewRow label="Pincode" value={values.pincode} />
                        <PreviewRow label="Circle" value={values.circle} />
                        <PreviewRow label="Commissionerate" value={values.commissionerate} />
                        <PreviewRow label="Division" value={values.division} />
                        <PreviewRow label="Range" value={values.range} />
                        {values.electricityBoard && (
                            <PreviewRow label="Electricity Board" value={values.electricityBoard} />
                        )}
                        {values.caNumber && <PreviewRow label="CA Number" value={values.caNumber} />}
                    </div>
                </Flex>

                <Divider className="!my-0" />

                <Flex vertical gap={12}>
                    <SectionHeader title="GST Information" onEdit={() => onEdit(2)} />
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <PreviewRow
                            label="Nature of Business Activity"
                            value={values.natureOfBusinessActivity.join(', ')}
                        />
                        <PreviewRow
                            label="Registration Under Rule 14A"
                            value={values.registrationUnderRule14A}
                        />
                        <PreviewRow label="Top 5 — Goods & Services" value={goodsAndServices} />
                    </div>
                </Flex>

                <Divider className="!my-0" />

                <Flex vertical gap={12}>
                    <SectionHeader title="Documents" onEdit={() => onEdit(3)} />
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {GST_DOCUMENT_TYPES.map(({ key, label }) => (
                            <PreviewRow
                                key={key}
                                label={label}
                                value={values.documents[key]?.fileName || 'Not uploaded'}
                            />
                        ))}
                    </div>
                </Flex>
            </Flex>
        </div>
    );
};

export default GstReviewStep;
