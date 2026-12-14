import { Col, Row, Skeleton, Typography } from 'antd';
import { RcFile } from 'antd/es/upload';

import { VendorServiceDocument } from '../../apis';
import { EsiUploadedDocument } from '../../types';
import ObjectionDocumentUploadField from '../objection/ObjectionDocumentUploadField';

const { Title, Paragraph } = Typography;

// Target for a Documents-step upload/remove — entity-level Service Document (document_Nid alone).
export interface EsiDocumentUploadTarget {
    key: string;
    documentNid: number | string;
    docName: string;
}

interface EsiDocumentsStepProps {
    documents: Record<string, EsiUploadedDocument | null>;
    requiredDocuments: VendorServiceDocument[];
    isLoadingDocuments: boolean;
    isUploadingDocument: Record<string, boolean>;
    onFileSelect: (target: EsiDocumentUploadTarget) => (file: RcFile) => boolean;
    onRemove: (key: string) => void;
}

// Entity-based mandatory documents for ESI Registration (see getEsiRequiredDocuments in
// utils/esiForm.ts) — same ObjectionDocumentUploadField ("Browse File" chip) UI GST Registration's
// own Documents step uses.
const EsiDocumentsStep = ({
    documents,
    requiredDocuments,
    isLoadingDocuments,
    isUploadingDocument,
    onFileSelect,
    onRemove,
}: EsiDocumentsStepProps) => {
    const renderEntityDocuments = () => {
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
                                onFileSelect={(file) =>
                                    onFileSelect({ key, documentNid: doc.document_Nid, docName: doc.doc_name })(
                                        file as RcFile
                                    )
                                }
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

            {renderEntityDocuments()}
        </div>
    );
};

export default EsiDocumentsStep;
