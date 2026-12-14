import { Col, Row, Skeleton, Typography } from 'antd';
import { RcFile } from 'antd/es/upload';

import { VendorServiceDocument } from '../../apis';
import { FssaiUploadedDocument } from '../../types';
import ObjectionDocumentUploadField from '../objection/ObjectionDocumentUploadField';

const { Title, Paragraph } = Typography;

interface FssaiLicenseDocumentsStepProps {
    documents: Record<string, FssaiUploadedDocument | null>;
    requiredDocuments: VendorServiceDocument[];
    isLoadingDocuments: boolean;
    isUploadingDocument: Record<string, boolean>;
    showErrors?: boolean;
    onFileSelect: (doc: VendorServiceDocument) => (file: RcFile) => boolean;
    onRemove: (documentNid: string) => void;
}

const FssaiLicenseDocumentsStep = ({
    documents,
    requiredDocuments,
    isLoadingDocuments,
    isUploadingDocument,
    showErrors,
    onFileSelect,
    onRemove,
}: FssaiLicenseDocumentsStepProps) => {
    const renderBody = () => {
        if (isLoadingDocuments) return <Skeleton active paragraph={{ rows: 4 }} />;

        if (requiredDocuments.length === 0) {
            return (
                <Paragraph className="!mb-0 text-[#8C8C8C]">
                    No documents are configured for this license yet.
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
                                error={showErrors && !uploaded?.docUrl ? `Please upload ${doc.doc_name}` : undefined}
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
                    Upload every document listed below
                </Paragraph>
            </div>

            {renderBody()}
        </div>
    );
};

export default FssaiLicenseDocumentsStep;
