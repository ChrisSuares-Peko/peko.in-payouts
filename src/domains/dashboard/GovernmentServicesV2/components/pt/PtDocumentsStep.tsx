import { Col, Row, Skeleton, Typography } from 'antd';
import { RcFile } from 'antd/es/upload';

import { VendorServiceDocument } from '../../apis';
import { PtDocuments } from '../../types';
import ObjectionDocumentUploadField from '../objection/ObjectionDocumentUploadField';

const { Title, Paragraph } = Typography;

interface PtDocumentsStepProps {
    documents: PtDocuments;
    vendorDocuments: VendorServiceDocument[];
    isLoadingDocuments: boolean;
    isUploadingDocument: Record<string, boolean>;
    // doc_name values the missing-document check actually demands (§10.2) — everything else on
    // the tab stays uploadable but doesn't block Continue (§10.1's "visible and required-now are
    // not the same thing").
    requiredDocNames: string[];
    onFileSelect: (doc: VendorServiceDocument) => (file: RcFile) => boolean;
    onRemove: (documentNid: string) => void;
}

// §10 — Document tab lists every configured document type (unlike ESI/PF's Documents step, which
// narrows what's shown to the entity-matched subset) — the entity-type narrowing here only decides
// what blocks Continue (requiredDocNames, computed in usePtFormActions.ts), not what's visible.
const PtDocumentsStep = ({
    documents,
    vendorDocuments,
    isLoadingDocuments,
    isUploadingDocument,
    requiredDocNames,
    onFileSelect,
    onRemove,
}: PtDocumentsStepProps) => {
    const renderBody = () => {
        if (isLoadingDocuments) return <Skeleton active paragraph={{ rows: 4 }} />;

        if (vendorDocuments.length === 0) {
            return (
                <Paragraph className="!mb-0 text-[#8C8C8C]">
                    No documents are configured for this service.
                </Paragraph>
            );
        }

        return (
            <Row gutter={[16, 20]}>
                {vendorDocuments.map(doc => {
                    const key = String(doc.document_Nid);
                    const uploaded = documents[key];
                    return (
                        <Col xs={24} sm={12} key={key}>
                            <ObjectionDocumentUploadField
                                label={doc.doc_name}
                                required={requiredDocNames.includes(doc.doc_name)}
                                fileName={uploaded?.fileName}
                                isUploading={isUploadingDocument[key]}
                                onFileSelect={file => onFileSelect(doc)(file as RcFile)}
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
                    Upload the papers that belong before filing — Registration Certificate is the
                    only paper asked for after filing.
                </Paragraph>
            </div>

            {renderBody()}
        </div>
    );
};

export default PtDocumentsStep;
