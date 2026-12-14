import { Col, Row, Skeleton, Typography } from 'antd';
import { RcFile } from 'antd/es/upload';

import { VendorServiceDocument } from '../../apis';
import { PanUploadedDocument } from '../../types';
import ObjectionDocumentUploadField from '../objection/ObjectionDocumentUploadField';

const { Title, Paragraph } = Typography;

interface PanDocumentsStepProps {
    documents: Record<string, PanUploadedDocument | null>;
    requiredDocuments: VendorServiceDocument[];
    isLoadingDocuments: boolean;
    isUploadingDocument: Record<string, boolean>;
    errors: Record<string, string>;
    onFileSelect: (doc: VendorServiceDocument) => (file: RcFile) => boolean;
    onRemove: (documentNid: string) => void;
}

const PanDocumentsStep = ({
    documents,
    requiredDocuments,
    isLoadingDocuments,
    isUploadingDocument,
    errors,
    onFileSelect,
    onRemove,
}: PanDocumentsStepProps) => {
    const renderBody = () => {
        if (isLoadingDocuments) return <Skeleton active paragraph={{ rows: 4 }} />;

        if (requiredDocuments.length === 0) {
            return (
                <Paragraph className="!mb-0 text-[#8C8C8C]">
                    No documents are required for this business type.
                </Paragraph>
            );
        }

        return (
            <Row gutter={[16, 20]}>
                {requiredDocuments.map((doc) => {
                    const key = String(doc.document_Nid);
                    const uploaded = documents[key];
                    return (
                        <Col xs={24} sm={12} key={key}>
                            <ObjectionDocumentUploadField
                                label={doc.doc_name}
                                required
                                fileName={uploaded?.fileName}
                                isUploading={isUploadingDocument[key]}
                                error={errors[key]}
                                onFileSelect={(file) => onFileSelect(doc)(file as RcFile)}
                                onRemove={() => onRemove(key)}
                            />
                        </Col>
                    );
                })}
            </Row>
        );
    };

    return (
        <div className="flex flex-col gap-4 w-full">
            <div>
                <Title level={4} className="!mb-1">
                    Documents
                </Title>
                <Paragraph className="!mb-0 text-[#8C8C8C]">
                    Upload the documents required for your business type
                </Paragraph>
            </div>

            {renderBody()}
        </div>
    );
};

export default PanDocumentsStep;
