import { ReactNode } from 'react';

import { Button, Flex, Typography } from 'antd';

import { VendorServiceDocument } from '../../apis';
import { UploadedStartupIndiaDocument } from '../../hooks/useStartupIndiaApplicationData';
import { KycPerson } from '../../hooks/useStartupIndiaPeopleDocuments';
import { StartupIndiaFormValues } from '../../types/startupIndia';
import { FORM_1_STEP, FORM_2_STEP, STARTUP_INDIA_COUNTRY } from '../../utils/startupIndiaForm';

const { Text } = Typography;

interface StartupIndiaPreviewProps {
    values: StartupIndiaFormValues;
    businessName: string;
    vendorDocuments: VendorServiceDocument[];
    uploadedDocuments: Record<string, UploadedStartupIndiaDocument>;
    peopleDocuments: KycPerson[];
    onEdit: (step: number) => void;
}

const PreviewRow = ({ label, children, isWide }: { label: string; children: ReactNode; isWide?: boolean }) => (
    <Flex vertical gap={2} className={`min-w-0 ${isWide ? 'sm:col-span-2' : ''}`}>
        <Text className="!text-[14px] !leading-[16px] !text-[#94a3b8]">{label}</Text>
        <div className="!text-[14px] text-[#1e293b] break-words whitespace-pre-line">{children || '—'}</div>
    </Flex>
);

const Section = ({ title, onEdit, children }: { title: string; onEdit: () => void; children: ReactNode }) => (
    <Flex vertical gap={12}>
        <Flex justify="space-between" align="center">
            <Text strong className="!text-[16px] !text-[#1e293b]">
                {title}
            </Text>
            <Button type="link" onClick={onEdit} className="!p-0 !h-auto !text-[#ff4f4f]">
                Edit
            </Button>
        </Flex>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">{children}</div>
    </Flex>
);

// Read-only summary for the Review & Submit step, same layout as IecPreview.
const StartupIndiaPreview = ({ values, businessName, vendorDocuments, uploadedDocuments, peopleDocuments, onEdit }: StartupIndiaPreviewProps) => (
    <Flex vertical gap={24}>
        <Section title="Form 1" onEdit={() => onEdit(FORM_1_STEP)}>
            <PreviewRow label="Business Name">{businessName}</PreviewRow>
            <PreviewRow label="Authorized Person">
                {values.authorizedPerson && [values.salutation, values.authorizedPerson].filter(Boolean).join(' ')}
            </PreviewRow>
            <PreviewRow label="Email ID">{values.emailId}</PreviewRow>
            <PreviewRow label="Mobile Number">{values.mobileNumber}</PreviewRow>
            <PreviewRow label="Stage">{values.stage}</PreviewRow>
            <PreviewRow label="Number of Employees">{values.numberOfEmployees}</PreviewRow>
            <PreviewRow label="Industry">{values.industry}</PreviewRow>
            <PreviewRow label="Sector">{values.sector}</PreviewRow>
            <PreviewRow label="Categories" isWide>
                {values.categories.join(', ')}
            </PreviewRow>
            <PreviewRow label="About Company" isWide>
                {values.aboutCompany}
            </PreviewRow>
            <PreviewRow label="Website Link" isWide>
                {values.websiteLink}
            </PreviewRow>
        </Section>

        <Section title="Form 2" onEdit={() => onEdit(FORM_2_STEP)}>
            <PreviewRow label="Who We Are" isWide>
                {values.whoWeAre}
            </PreviewRow>
            <PreviewRow label="Problem Statement" isWide>
                {values.problemStatement}
            </PreviewRow>
            <PreviewRow label="Solution" isWide>
                {values.solution}
            </PreviewRow>
            <PreviewRow label="Uniqueness" isWide>
                {values.uniqueness}
            </PreviewRow>
            <PreviewRow label="Country">{STARTUP_INDIA_COUNTRY}</PreviewRow>
            <PreviewRow label="Revenue / Growth" isWide>
                {values.revenueGrowth}
            </PreviewRow>
        </Section>

        {vendorDocuments.length > 0 && (
            <Section title="Documents" onEdit={() => onEdit(FORM_2_STEP)}>
                {vendorDocuments.map((doc) => (
                    <PreviewRow key={doc.document_Nid} label={doc.doc_name}>
                        {uploadedDocuments[String(doc.document_Nid)]?.fileName}
                    </PreviewRow>
                ))}
            </Section>
        )}

        {peopleDocuments.map((person) => (
            <Section key={person.peopleId} title={`Authorised Person KYC — ${person.name}`} onEdit={() => onEdit(FORM_2_STEP)}>
                {person.documents.map((doc) => (
                    <PreviewRow key={doc.documentNid} label={doc.documentType}>
                        {doc.fileName ?? (doc.docLink ? 'Uploaded' : '')}
                    </PreviewRow>
                ))}
            </Section>
        ))}
    </Flex>
);

export default StartupIndiaPreview;
