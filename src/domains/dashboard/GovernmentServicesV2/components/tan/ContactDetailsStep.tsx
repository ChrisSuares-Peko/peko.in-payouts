import { Col, Flex, Row, Spin, Typography } from 'antd';

import ObjectionDocumentUploadField from '../objection/ObjectionDocumentUploadField';

const { Text } = Typography;

export interface TanDocument {
    fileName: string;
    fileBase64: string;
    docType: string;
   
    fileUrl?: string | null;
}

// Keyed by document_Nid (string) — PAN Card and Aadhaar Card, resolved from the vendor's KYC
// Status API for the applicant's people_id, not a fixed client-side list.
export type TanDocumentKey = string;

export interface TanDocField {
    key: TanDocumentKey;
    label: string;
    required: boolean;
    documentNid: number | string;
}

interface ContactDetailsStepProps {
    docFields: TanDocField[];
    isLoadingDocFields: boolean;
    documents: Record<TanDocumentKey, TanDocument | null>;
    uploadingKey: TanDocumentKey | null;
    onFileSelect: (key: TanDocumentKey, file: File) => void;
    onRemove: (key: TanDocumentKey) => void;
}

const ContactDetailsStep = ({
    docFields,
    isLoadingDocFields,
    documents,
    uploadingKey,
    onFileSelect,
    onRemove,
}: ContactDetailsStepProps) => {
    if (isLoadingDocFields) {
        return (
            <Flex justify="center" style={{ padding: 24 }}>
                <Spin />
            </Flex>
        );
    }

    return (
        <Flex vertical gap={16}>
            <Text type="secondary" style={{ fontSize: 13 }}>
                Upload the required documents below. Accepted formats: PDF, JPG, PNG (max 10 MB each).
            </Text>
            <Row gutter={[16, 20]}>
                {docFields.map(({ key, label, required }) => (
                    <Col xs={24} sm={12} key={key}>
                        <ObjectionDocumentUploadField
                            label={label}
                            required={required}
                            fileName={documents[key]?.fileName}
                            isUploading={uploadingKey === key}
                            onFileSelect={(file) => onFileSelect(key, file)}
                            onRemove={() => onRemove(key)}
                        />
                    </Col>
                ))}
            </Row>
        </Flex>
    );
};

export default ContactDetailsStep;
