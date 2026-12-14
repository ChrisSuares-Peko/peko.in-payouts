import { ReactNode } from 'react';

import { Button, Flex, Typography } from 'antd';

import VirtualOfficePromotersTable from './VirtualOfficePromotersTable';
import { VendorDirector, VendorServiceDocument } from '../../apis';
import { KycPerson, UploadedServiceDocument } from '../../types/peopleKyc';
import { VirtualOfficeFormValues } from '../../types/virtualOffice';
import { FORM_STEP } from '../../utils/virtualOfficeForm';

const { Text } = Typography;

interface VirtualOfficePreviewProps {
    values: VirtualOfficeFormValues;
    businessName: string;
    directors: VendorDirector[];
    vendorDocuments: VendorServiceDocument[];
    uploadedDocuments: Record<string, UploadedServiceDocument>;
    peopleDocuments: KycPerson[];
    onEdit: (step: number) => void;
}

const PreviewRow = ({ label, children }: { label: string; children: ReactNode }) => (
    <Flex vertical gap={2} className="min-w-0">
        <Text className="!text-[14px] !leading-[16px] !text-[#94a3b8]">{label}</Text>
        <div className="!text-[14px] text-[#1e293b] break-words">{children || '—'}</div>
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
        {children}
    </Flex>
);

const withSalutation = (salutation: string, name: string) => (name ? [salutation, name].filter(Boolean).join(' ') : '');

// Review & Submit summary — doc §8 preview content.
const VirtualOfficePreview = ({ values, businessName, directors, vendorDocuments, uploadedDocuments, peopleDocuments, onEdit }: VirtualOfficePreviewProps) => (
    <Flex vertical gap={24}>
        <Section title="Application Details" onEdit={() => onEdit(FORM_STEP)}>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <PreviewRow label="Business Name">{businessName}</PreviewRow>
                <PreviewRow label="Authorized Person">{withSalutation(values.salutation, values.authorizedPerson)}</PreviewRow>
                <PreviewRow label="Witness 1">{withSalutation(values.witness1Salutation, values.witness1)}</PreviewRow>
                <PreviewRow label="Witness 2">{withSalutation(values.witness2Salutation, values.witness2)}</PreviewRow>
                <PreviewRow label="Virtual Office State">{values.virtualOfficeState}</PreviewRow>
            </div>
        </Section>

        <Section title="Promoters" onEdit={() => onEdit(FORM_STEP)}>
            <VirtualOfficePromotersTable directors={directors} />
        </Section>

        {vendorDocuments.length > 0 && (
            <Section title="Documents" onEdit={() => onEdit(FORM_STEP)}>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {vendorDocuments.map((doc) => (
                        <PreviewRow key={doc.document_Nid} label={doc.doc_name}>
                            {uploadedDocuments[String(doc.document_Nid)]?.fileName}
                        </PreviewRow>
                    ))}
                </div>
            </Section>
        )}

        {peopleDocuments.map((person) => (
            <Section key={person.peopleId} title={`Partner KYC — ${person.name}`} onEdit={() => onEdit(FORM_STEP)}>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {person.documents.map((doc) => (
                        <PreviewRow key={doc.documentNid} label={doc.documentType}>
                            {doc.fileName ?? (doc.docLink ? 'Uploaded' : '')}
                        </PreviewRow>
                    ))}
                </div>
            </Section>
        ))}
    </Flex>
);

export default VirtualOfficePreview;
