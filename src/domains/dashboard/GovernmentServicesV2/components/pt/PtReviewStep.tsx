import { Button, Divider, Flex, Table, Typography } from 'antd';

import { VendorDirector, VendorServiceDocument } from '../../apis';
import { PtApplicationValues } from '../../types';
import { directorDisplayName } from '../../utils/vendorDirector';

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

interface PtReviewStepProps {
    values: PtApplicationValues;
    businessName: string;
    entityType: string;
    directors: VendorDirector[];
    vendorDocuments: VendorServiceDocument[];
    isChennai: boolean;
    onEdit: (step: number) => void;
}

// §9's live preview, assembled here as a read-only Review & Submit step instead of a
// persistent side panel on every step — same adaptation every other GovernmentServicesV2 service
// makes (RelationshipManagerCard sits aside during data entry; the dedicated Preview/Review
// component only appears on the final step — see TrademarkPreview.tsx/ObjectionPreview.tsx/
// CancellationPreview.tsx). filingConfirmed's checkbox renders outside this card, in
// PtRegistrationForm.tsx, same as every other service's review step.
const PtReviewStep = ({
    values,
    businessName,
    entityType,
    directors,
    vendorDocuments,
    isChennai,
    onEdit,
}: PtReviewStepProps) => {
    // §9 — "Holds an empty name in the declaration until a person is chosen" — the empty-name
    // state is itself the review signal the doc calls out, so this is built the same way even
    // before an authorized person has been picked.
    const authorizedPersonLabel = values.authorizedPerson
        ? [values.salutation, values.authorizedPerson].filter(Boolean).join(' ')
        : '';
    const verification = `I, ${authorizedPersonLabel}, solemnly affirm and declare that the information submitted herein is authentic, accurate, and complete to the best of my knowledge and belief. This document, prepared on the basis of the provided information, is intended for submission to the relevant regulatory authorities. I confirm that I have thoroughly reviewed and understood all the contents of this document prior to its filing.`;

    const promoterColumns = [
        { title: 'Name', dataIndex: 'name', key: 'name' },
        { title: 'Date of Birth', dataIndex: 'dob', key: 'dob' },
        { title: 'DIN', dataIndex: 'din', key: 'din' },
        { title: 'PAN', dataIndex: 'pan', key: 'pan' },
    ];
    const promoterRows = directors.map((director, index) => ({
        key: director.people_id ?? director.id ?? index,
        name: directorDisplayName(director),
        dob: director.dob || '—',
        din: director.din || '—',
        pan: director.pan || '—',
    }));

    return (
        <div className="flex flex-col gap-4 w-full">
            <Flex vertical gap={20}>
                <Flex vertical gap={12}>
                    <SectionHeader title="Main Details" onEdit={() => onEdit(0)} />
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <PreviewRow label="Business Name" value={businessName} />
                        <PreviewRow label="Entity Type" value={entityType} />
                        <PreviewRow label="Professional Tax Certificate Type" value={values.certificateType} />
                        <PreviewRow label="Authorized Person" value={authorizedPersonLabel} />
                        <PreviewRow
                            label="Nature of Business Activity"
                            value={values.natureOfBusinessActivity.join(', ')}
                        />
                        <PreviewRow label="Female Employees Count" value={values.femaleEmployeesCount} />
                        <PreviewRow label="Male Employees Count" value={values.maleEmployeesCount} />
                        {isChennai && (
                            <>
                                <PreviewRow label="Category Type" value={values.categoryType} />
                                <PreviewRow label="Date of Commencement" value={values.dateOfCommencement} />
                                <PreviewRow
                                    label="Half-Yearly Gross Income"
                                    value={values.halfYearlyGrossIncome}
                                />
                            </>
                        )}
                    </div>
                </Flex>

                <Divider className="!my-0" />

                <Flex vertical gap={12}>
                    <Text strong className="!text-[16px] !text-[#1e293b]">
                        Promoters
                    </Text>
                    <Table
                        size="small"
                        pagination={false}
                        columns={promoterColumns}
                        dataSource={promoterRows}
                    />
                </Flex>

                <Divider className="!my-0" />

                <Flex vertical gap={12}>
                    <SectionHeader title="Documents" onEdit={() => onEdit(1)} />
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {vendorDocuments.map(doc => (
                            <PreviewRow
                                key={doc.document_Nid}
                                label={doc.doc_name}
                                value={values.documents[String(doc.document_Nid)]?.fileName || 'Not uploaded'}
                            />
                        ))}
                    </div>
                </Flex>

                <Divider className="!my-0" />

                <Flex vertical gap={12}>
                    <Text strong className="!text-[16px] !text-[#1e293b]">
                        Verification
                    </Text>
                    <Text className="!text-[14px] !text-[#1e293b]">{verification}</Text>
                    <PreviewRow label="Date" value={new Date().toLocaleDateString('en-GB')} />
                </Flex>
            </Flex>
        </div>
    );
};

export default PtReviewStep;
