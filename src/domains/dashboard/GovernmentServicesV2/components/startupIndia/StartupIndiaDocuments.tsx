import { Flex, Skeleton, Typography } from 'antd';

import { VendorServiceDocument } from '../../apis';
import { UploadedStartupIndiaDocument } from '../../hooks/useStartupIndiaApplicationData';
import { isDocumentRequired } from '../../utils/startupIndiaForm';
import ObjectionDocumentUploadField from '../objection/ObjectionDocumentUploadField';

const { Text } = Typography;

interface StartupIndiaDocumentsProps {
    entityType: string;
    vendorDocuments: VendorServiceDocument[];
    isLoadingDocuments: boolean;
    uploadedDocuments: Record<string, UploadedStartupIndiaDocument>;
    uploadingDocNids: Record<string, boolean>;
    documentErrors: Record<string, string>;
    onFileSelect: (doc: VendorServiceDocument, file: File) => void;
    onRemove: (nid: string) => void;
}

// One field per vendor-configured document. Only the constitution proof for this entity type is
// forced; the other constitution paper stays optional (doc §8).
const StartupIndiaDocuments = ({
    entityType,
    vendorDocuments,
    isLoadingDocuments,
    uploadedDocuments,
    uploadingDocNids,
    documentErrors,
    onFileSelect,
    onRemove,
}: StartupIndiaDocumentsProps) => {
    if (isLoadingDocuments) return <Skeleton active paragraph={{ rows: 3 }} />;
    if (vendorDocuments.length === 0) return null;

    return (
        <Flex vertical gap={16}>
            <Text strong className="!text-[16px]">
                Documents
            </Text>
            {vendorDocuments.map((doc) => {
                const nid = String(doc.document_Nid);
                return (
                    <ObjectionDocumentUploadField
                        key={nid}
                        label={doc.doc_name}
                        required={isDocumentRequired(doc, entityType)}
                        fileName={uploadedDocuments[nid]?.fileName}
                        isUploading={uploadingDocNids[nid]}
                        error={documentErrors[nid]}
                        onFileSelect={(file) => onFileSelect(doc, file)}
                        onRemove={() => onRemove(nid)}
                    />
                );
            })}
        </Flex>
    );
};

export default StartupIndiaDocuments;
