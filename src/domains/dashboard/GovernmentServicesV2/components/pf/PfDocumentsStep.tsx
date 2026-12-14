import { Col, Row, Skeleton, Typography } from 'antd';
import { RcFile } from 'antd/es/upload';

import { VendorServiceDocument } from '../../apis';
import ObjectionDocumentUploadField from '../objection/ObjectionDocumentUploadField';

const { Title, Paragraph, Text } = Typography;

interface PfDocumentsStepProps {
    requiredDocuments: VendorServiceDocument[];
    isLoadingDocuments: boolean;
    uploadedDocuments: Record<string, { fileName: string }>;
    isUploadingDocument: Record<string, boolean>;
    onFileSelect: (doc: VendorServiceDocument) => (file: RcFile) => boolean;
    onRemove: (doc: VendorServiceDocument) => void;
}

const PfDocumentsStep = ({
    requiredDocuments,
    isLoadingDocuments,
    uploadedDocuments,
    isUploadingDocument,
    onFileSelect,
    onRemove,
}: PfDocumentsStepProps) => {
    if (isLoadingDocuments) {
        return <Skeleton active paragraph={{ rows: 6 }} />;
    }

    return (
        <div className="flex flex-col gap-4 w-full">
            <div>
                <Title level={4} className="!mb-1">
                    Documents
                </Title>
                <Paragraph className="!mb-0 text-[#8C8C8C]">
                    Upload the documents required for this application
                </Paragraph>
            </div>

            {requiredDocuments.length === 0 ? (
                <Text type="secondary">No documents are required for this application.</Text>
            ) : (
                <Row gutter={[16, 20]}>
                    {requiredDocuments.map((doc) => {
                        const key = String(doc.document_Nid);
                        return (
                            <Col xs={24} sm={12} key={key}>
                                <ObjectionDocumentUploadField
                                    label={doc.doc_name}
                                    required
                                    fileName={uploadedDocuments[key]?.fileName}
                                    isUploading={isUploadingDocument[key]}
                                    onFileSelect={(file) => onFileSelect(doc)(file as RcFile)}
                                    onRemove={() => onRemove(doc)}
                                />
                            </Col>
                        );
                    })}
                </Row>
            )}
        </div>
    );
};

export default PfDocumentsStep;
