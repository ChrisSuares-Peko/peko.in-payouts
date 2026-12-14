import { Col, Row, Skeleton, Typography } from 'antd';
import { RcFile } from 'antd/es/upload';

import { VendorServiceDocument } from '../../apis';
import { FssaiUploadedDocument } from '../../types';
import { isFssaiAddressProofDocument } from '../../utils/fssaiForm';
import ObjectionDocumentUploadField from '../objection/ObjectionDocumentUploadField';

const { Title, Paragraph } = Typography;

interface FssaiDocumentsStepProps {
    documents: Record<string, FssaiUploadedDocument | null>;
    requiredDocuments: VendorServiceDocument[];
    isLoadingDocuments: boolean;
    isUploadingDocument: Record<string, boolean>;
    showErrors?: boolean;
    onFileSelect: (doc: VendorServiceDocument) => (file: RcFile) => boolean;
    onRemove: (documentNid: string) => void;
}

// Entity-based mandatory documents for FSSAI Registration (doc "FSSAI Document Rules" §4, see
// getFssaiRequiredDocuments in utils/fssaiForm.ts) — same ObjectionDocumentUploadField ("Browse
// File" chip) UI ESI/GST Registration's own Documents steps use.
const FssaiDocumentsStep = ({
    documents,
    requiredDocuments,
    isLoadingDocuments,
    isUploadingDocument,
    showErrors,
    onFileSelect,
    onRemove,
}: FssaiDocumentsStepProps) => {
    const renderBody = () => {
        if (isLoadingDocuments) return <Skeleton active paragraph={{ rows: 4 }} />;

        if (requiredDocuments.length === 0) {
            return (
                <Paragraph className="!mb-0 text-[#8C8C8C]">
                    No documents are required for this business type.
                </Paragraph>
            );
        }

        const addressProofDocs = requiredDocuments.filter((doc) => isFssaiAddressProofDocument(doc.doc_name));
        const otherDocs = requiredDocuments.filter((doc) => !isFssaiAddressProofDocument(doc.doc_name));
        const isAddressProofUploaded = addressProofDocs.some((doc) => documents[String(doc.document_Nid)]?.docUrl);

        const renderUploadField = (doc: VendorServiceDocument, required: boolean, error?: string) => {
            const key = String(doc.document_Nid);
            const uploaded = documents[key];
            return (
                <Col xs={24} sm={12} key={key}>
                    <ObjectionDocumentUploadField
                        label={doc.doc_name}
                        required={required}
                        fileName={uploaded?.fileName}
                        isUploading={isUploadingDocument[key]}
                        error={error}
                        onFileSelect={(file) => onFileSelect(doc)(file as RcFile)}
                        onRemove={() => onRemove(key)}
                    />
                </Col>
            );
        };

        return (
            <>
                <Row gutter={[16, 20]}>
                    {otherDocs.map((doc) =>
                        renderUploadField(
                            doc,
                            true,
                            showErrors && !documents[String(doc.document_Nid)]?.docUrl ? `Please upload ${doc.doc_name}` : undefined
                        )
                    )}
                </Row>

                {addressProofDocs.length > 0 && (
                    <div className="flex flex-col gap-2 mt-3">
                        <Typography.Text className="!text-[14px] !text-[rgba(0,0,0,0.85)] !leading-[22px]">
                            Business Place Proof
                            <span className="text-[#ff4f4f]"> *</span>
                        </Typography.Text>
                        <Paragraph className="!mb-0 !text-[13px] text-[#8C8C8C]">
                            Upload any one of the following
                        </Paragraph>
                        <Row gutter={[16, 20]}>{addressProofDocs.map((doc) => renderUploadField(doc, false))}</Row>
                        {showErrors && !isAddressProofUploaded && (
                            <Typography.Text className="!text-[14px] !text-[#ff4d4f]">
                                Please upload Business Place Proof
                            </Typography.Text>
                        )}
                    </div>
                )}
            </>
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

export default FssaiDocumentsStep;
